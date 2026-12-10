// Google Gemini caller: ordered model fallback, cooldowns, per-model timeouts, one shared deadline,
// automatic model discovery, a usage log and plain-language reasons for admins.
//
// Why: Google renames and retires models often, and a hard-coded name suddenly returns "model not found".
// So we never depend on one model. The rules (same as the Florida project):
//   * Ordered list of models. GEMINI_MODEL (optional, comma separated) is tried first, then the last model that worked.
//   * Busy (429/5xx), timeout, network error  → next model, and skip that model for 1 minute.
//   * "Not found" (404, or 400 "not found/not supported") → next model, and skip that model for 10 minutes.
//   * Bad key (401/403, "API key not valid")  → stop at once, no other model would help.
//   * Thinking is switched off (thinkingBudget: 0) = the biggest speed win. If a model rejects it, retry once without.
//   * Per-model timeout: 12 s (profile "quick") or 25 s ("normal"). All models share ONE total deadline,
//     so a request can never outlive the serverless function limit.
//   * If every name is "not found", ask Google which models this key can use (GET /v1beta/models), at most every 6 hours.
//   * If every model was just busy, one more round after a short pause.
//   * Every call is logged (model, ms, ok, status, fallback) → Admin → AI usage and the server log.

const BASE = () => (process.env.GEMINI_API_BASE || 'https://generativelanguage.googleapis.com').replace(/\/$/, '');
const KEY = () => process.env.GEMINI_API_KEY;
const num = (v, d) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : d; };

// "normal": bigger models first.  "quick": lite models first (they answer in 1-3 s) — used for live chat.
export const CHAIN_NORMAL = [
  'gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash',
  'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite',
  'gemini-flash-latest', 'gemini-flash-lite-latest', // aliases: Google keeps them pointing at a current model
  'gemini-2.5-flash-lite', 'gemini-2.5-flash',
];
export const CHAIN_QUICK = [
  'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite',
  'gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash',
  'gemini-flash-lite-latest', 'gemini-flash-latest',
  'gemini-2.5-flash-lite', 'gemini-2.5-flash',
];
export const DEFAULT_CHAIN = CHAIN_NORMAL;

const TIMEOUT = { quick: 12000, normal: 25000 };
const COOLDOWN = { busy: 60 * 1000, retired: 10 * 60 * 1000 };
const DISCOVERY_EVERY = 6 * 60 * 60 * 1000;
const MIN_ATTEMPT_MS = 1200; // don't start a call with less time than this left

const S = (globalThis.__geminiV3 = globalThis.__geminiV3 || {
  lastGood: null, lastError: null, lastOkAt: 0,
  cool: new Map(),                 // model -> { until, kind }
  discovered: null, discoveredAt: 0, discoverTriedAt: 0,
  usage: [],                       // ring buffer of calls
  day: '', dayCount: 0,
});

const envModels = () => String(process.env.GEMINI_MODEL || '').split(',').map((s) => s.trim()).filter(Boolean);
const dailyCap = () => num(process.env.AI_DAILY_CAP, 2000);
const today = () => new Date().toISOString().slice(0, 10);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// remove the API key from any text before it is stored or shown
const clean = (m = '') => { const k = KEY(); let s = String(m); if (k) s = s.split(k).join('***'); return s.slice(0, 300); };

// ───────────────────────── usage log ─────────────────────────
function record(entry) {
  const e = { at: Date.now(), ...entry };
  S.usage.push(e); if (S.usage.length > 200) S.usage.splice(0, S.usage.length - 200);
  console.log('[gemini]', JSON.stringify({ model: e.model, ms: e.ms, ok: e.ok, status: e.status, fallback: e.fallback, source: e.source, msg: e.ok ? undefined : e.message }));
}

export function usageSnapshot() {
  const perModel = {};
  for (const u of S.usage) {
    const m = (perModel[u.model] = perModel[u.model] || { model: u.model, calls: 0, ok: 0, totalMs: 0, lastStatus: 0, lastMessage: '', lastAt: 0 });
    m.calls++; if (u.ok) { m.ok++; m.totalMs += u.ms; } m.lastStatus = u.status; m.lastMessage = u.ok ? '' : u.message; m.lastAt = u.at;
  }
  const now = Date.now();
  return {
    ...geminiStatus(),
    day: S.day === today() ? S.dayCount : 0, dailyCap: dailyCap(),
    perModel: Object.values(perModel).map((m) => ({ ...m, avgMs: m.ok ? Math.round(m.totalMs / m.ok) : null })).sort((a, b) => b.lastAt - a.lastAt),
    cooldowns: [...S.cool.entries()].filter(([, v]) => v.until > now).map(([model, v]) => ({ model, kind: v.kind, secondsLeft: Math.ceil((v.until - now) / 1000) })),
    recent: S.usage.slice(-60).reverse(),
    note: 'Per server instance: serverless hosts keep separate memory per instance, so counts reset on a cold start. Full history is in your host\'s logs ("[gemini]" lines).',
  };
}

export const geminiStatus = () => ({
  configured: Boolean(KEY()), lastGood: S.lastGood, lastError: S.lastError, lastOkAt: S.lastOkAt,
  envModels: envModels(), chain: CHAIN_QUICK, discovered: S.discovered ? S.discovered.slice(0, 12) : null,
});

// ───────────────────────── helpers ─────────────────────────
async function fetchT(url, opts, ms) {
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), ms);
  try { return await fetch(url, { ...opts, signal: ctrl.signal }); } finally { clearTimeout(t); }
}

// key | retired | busy | bad
export function classify(status, msg = '') {
  if (status === 0) return 'busy'; // network error / timeout
  if (status === 401 || status === 403 || (status === 400 && /API key not valid|API_KEY_INVALID|API key expired/i.test(msg))) return 'key';
  if (status === 404 || (status === 400 && /not found|not supported|no longer available|deprecated|is not a valid model|unknown model/i.test(msg))) return 'retired';
  if (status === 429 || status >= 500) return 'busy';
  return 'bad';
}

// Ask Google which models this key can use, ranked (stable > preview, flash/lite > pro, newer > older). Max once / 6 h.
export async function discoverModels({ force = false } = {}) {
  if (!KEY()) return [];
  if (!force) {
    if (S.discovered && Date.now() - S.discoveredAt < DISCOVERY_EVERY) return S.discovered;
    if (Date.now() - S.discoverTriedAt < DISCOVERY_EVERY) return S.discovered || [];
  }
  S.discoverTriedAt = Date.now();
  try {
    const r = await fetchT(`${BASE()}/v1beta/models?pageSize=200`, { headers: { 'x-goog-api-key': KEY() } }, 10000);
    if (!r.ok) return S.discovered || [];
    const data = await r.json();
    const bad = /embed|imagen|image|tts|audio|live|veo|lyria|robot|computer|omni|banana|learnlm|aqa|gemma|exp|deep-research|nano/;
    const list = (data.models || [])
      .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
      .map((m) => String(m.name).replace(/^models\//, ''))
      .filter((n) => /^gemini/.test(n) && !bad.test(n));
    const score = (n) => {
      const ver = parseFloat((n.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1] || 0);
      return (/preview/.test(n) ? 0 : 100) + (/flash/.test(n) ? 50 : 0) + (/lite/.test(n) ? 10 : 0) - (/pro/.test(n) ? 60 : 0) + ver * 5 + (/latest/.test(n) ? 20 : 0);
    };
    S.discovered = list.sort((a, b) => score(b) - score(a));
    S.discoveredAt = Date.now();
    console.log('[gemini] models available for this key:', S.discovered.join(', '));
    return S.discovered;
  } catch { return S.discovered || []; }
}

async function callModel(model, { system, contents, maxOutputTokens, temperature }, timeoutMs, thinkingOff) {
  const generationConfig = { maxOutputTokens, temperature };
  if (thinkingOff) generationConfig.thinkingConfig = { thinkingBudget: 0 }; // thinking = slow + eats the token budget
  const r = await fetchT(`${BASE()}/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': KEY() },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents, generationConfig }),
  }, timeoutMs);
  let data = {};
  try { data = await r.json(); } catch {}
  const msg = data?.error?.message || '';
  const text = (data?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
  const finish = data?.candidates?.[0]?.finishReason || data?.promptFeedback?.blockReason || '';
  return { status: r.status, ok: r.ok, text, msg, finish };
}

// Plain-language reason for admins (never shown to visitors).
export function explain(e) {
  const tried = e?.tried || [];
  const kinds = tried.map((t) => classify(t.status, t.message));
  if (e?.code === 'not_configured') return 'GEMINI_API_KEY is not set on the server. Add it to the server environment and redeploy.';
  if (e?.code === 'daily_cap') return `Daily AI limit reached (AI_DAILY_CAP=${dailyCap()}). It resets at midnight UTC. Raise AI_DAILY_CAP if this is expected traffic.`;
  if (e?.code === 'key') return 'Google rejected the API key (invalid, expired, disabled or billing problem). Create a new key at aistudio.google.com/apikey and update GEMINI_API_KEY.';
  if (e?.code === 'timeout') return 'The models answered too slowly, so the request ran out of time. Usually a temporary Google slowdown; the next request starts from a different model.';
  if (kinds.length && kinds.every((k) => k === 'retired')) return 'Every model name returned "not found": the names are retired. Set GEMINI_MODEL to a current model name from aistudio.google.com (the app also asked Google for the list, see "Models available").';
  if (kinds.includes('busy')) return 'Google is busy or the free quota is used up (429/503). It recovers by itself; check quota and billing in AI Studio if it keeps happening.';
  return e?.message || 'No model answered.';
}

// ───────────────────────── main entry ─────────────────────────
// → { text, model, ms, tried: [{ model, status, message }] }
// throws { code: 'not_configured'|'daily_cap'|'key'|'timeout'|'all_failed', fatal, message, tried }
export async function generate({ system, contents, maxOutputTokens = 700, temperature = 0.5, profile = 'quick', deadlineMs, source = 'chat', countsToCap = true }) {
  if (!KEY()) throw { fatal: true, code: 'not_configured', message: 'GEMINI_API_KEY is not set on the server.', tried: [] };
  if (S.day !== today()) { S.day = today(); S.dayCount = 0; }
  if (countsToCap && S.dayCount >= dailyCap()) throw { fatal: true, code: 'daily_cap', message: 'Daily AI limit reached.', tried: [] };

  const start = Date.now();
  const deadline = start + num(deadlineMs || process.env.AI_DEADLINE_MS, 25000);
  const perModelTimeout = TIMEOUT[profile] || TIMEOUT.normal;
  const chain = profile === 'normal' ? CHAIN_NORMAL : CHAIN_QUICK;
  const seen = new Set();
  const order = [...envModels(), S.lastGood, ...chain].filter((m) => m && !seen.has(m) && seen.add(m));

  const tried = []; const kinds = {}; let attempts = 0;

  // one model → returns { text, model } on success, otherwise the failure kind ('busy'|'retired'|'bad'|'deadline')
  const tryOne = async (model) => {
    let remaining = deadline - Date.now();
    if (remaining < MIN_ATTEMPT_MS) return 'deadline';
    const fallback = attempts > 0; attempts++;
    let thinkingOff = true, retried = false;
    for (;;) {
      remaining = deadline - Date.now();
      if (remaining < MIN_ATTEMPT_MS) return 'deadline';
      const t0 = Date.now();
      let res;
      try { res = await callModel(model, { system, contents, maxOutputTokens, temperature }, Math.min(perModelTimeout, remaining - 200), thinkingOff); }
      catch (e) {
        const message = e?.name === 'AbortError' ? 'timeout' : clean(e?.message || 'network error');
        tried.push({ model, status: 0, message });
        record({ model, ms: Date.now() - t0, ok: false, status: 0, message, fallback, source, profile });
        S.cool.set(model, { until: Date.now() + COOLDOWN.busy, kind: 'busy' });
        return 'busy';
      }
      const ms = Date.now() - t0;
      if (res.ok && res.text) {
        S.lastGood = model; S.lastOkAt = Date.now(); S.lastError = null; if (countsToCap) S.dayCount++;
        S.cool.delete(model);
        record({ model, ms, ok: true, status: 200, message: 'ok', fallback, source, profile });
        tried.push({ model, status: 200, message: 'ok' });
        return { text: res.text, model, ms: Date.now() - start };
      }
      // the model refused the "thinking off" setting → same model once more without it
      if (thinkingOff && !retried && res.status === 400 && /thinking|invalid argument/i.test(res.msg) && !/API key/i.test(res.msg)) { thinkingOff = false; retried = true; continue; }
      const message = clean(res.msg || (res.finish ? `no text (${res.finish})` : 'empty response'));
      tried.push({ model, status: res.status, message });
      record({ model, ms, ok: false, status: res.status, message, fallback, source, profile });
      const kind = classify(res.status, res.msg);
      if (kind === 'key') throw { fatal: true, code: 'key', message, tried };
      if (kind === 'busy' || kind === 'retired') S.cool.set(model, { until: Date.now() + COOLDOWN[kind], kind });
      return kind;
    }
  };

  const run = async (models) => {
    for (const m of models) {
      const out = await tryOne(m);
      if (out && typeof out === 'object') return out;
      kinds[m] = out;
      if (out === 'deadline') return null;
    }
    return null;
  };

  // Round 1: skip models that are cooling down (unless that leaves nothing)
  const nowMs = Date.now();
  const ready = order.filter((m) => !(S.cool.get(m)?.until > nowMs));
  let out = await run(ready.length ? ready : order);
  if (out) return out;

  // Every name "not found" → ask Google what this key can really use (max once / 6 h)
  const attemptedKinds = Object.values(kinds);
  if (attemptedKinds.length && attemptedKinds.every((k) => k === 'retired') && deadline - Date.now() > 3000) {
    const found = (await discoverModels()).filter((m) => !seen.has(m));
    found.slice(0, 4).forEach((m) => seen.add(m));
    out = await run(found.slice(0, 4));
    if (out) return out;
  }

  // Round 2: everything was only busy → short pause, then one more go at the (non-retired) models
  if (Object.values(kinds).includes('busy') && deadline - Date.now() > 4000) {
    await sleep(700);
    const again = order.filter((m) => kinds[m] === 'busy').slice(0, 3);
    out = await run(again);
    if (out) return out;
  }

  const timedOut = Date.now() >= deadline - MIN_ATTEMPT_MS;
  const last = tried[tried.length - 1];
  S.lastError = { at: Date.now(), tried };
  throw { fatal: false, code: timedOut ? 'timeout' : 'all_failed', message: last ? `${last.model}: ${last.message}` : 'No model answered.', tried };
}
