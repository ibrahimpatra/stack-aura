// AI assistant endpoint: Google Gemini with automatic model fallback (see lib/gemini.js).
// Needs GEMINI_API_KEY (server side only). Optional: GEMINI_MODEL (override, comma separated), AI_DAILY_CAP, AI_DEADLINE_MS.
// Visitors only ever see a short friendly message; the real reason goes to the server log and Admin → AI usage.
import { staticKnowledge, dynamicKnowledge, SYSTEM_RULES } from '../../lib/knowledge';
import { generate, explain } from '../../lib/gemini';
import { clientIp } from '../../lib/clientIp';
import { makeLimiter } from '../../lib/rateLimit';
import { findPhone, findName, saveLead } from '../../lib/leads';

export const config = { maxDuration: 30 }; // seconds (Vercel). The model deadline below stays safely under this.

const perIp = makeLimiter({ windowMs: 10 * 60 * 1000, max: 24 });
const everyone = makeLimiter({ windowMs: 60 * 1000, max: 120 }); // overall brake for one server instance

async function logChat(entry) {
  try {
    const { db } = await import('../../lib/firebase');
    if (!db) return;
    const { collection, addDoc, serverTimestamp } = await import('firebase/firestore');
    await addDoc(collection(db, 'chatLogs'), { ...entry, resolved: false, createdAt: serverTimestamp() });
  } catch {}
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).end();
  if (perIp(clientIp(req))) return res.status(429).json({ error: 'rate_limited' });
  if (everyone('all')) return res.status(429).json({ error: 'busy' });

  const { messages = [], locale = 'en' } = req.body || {};
  // send less: last 8 turns, 800 characters each
  const contents = (Array.isArray(messages) ? messages : [])
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .slice(-8).map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content.slice(0, 800) }] }));
  while (contents.length && contents[0].role !== 'user') contents.shift();
  if (!contents.length || contents[contents.length - 1].role !== 'user') return res.status(400).json({ error: 'bad_request' });

  // A phone number typed straight into the chat is saved as a lead (this is how most visitors leave it).
  let leadSaved = false;
  const lastText = contents[contents.length - 1].parts[0].text;
  const typedPhone = findPhone(lastText);
  if (typedPhone) {
    const all = contents.filter((m) => m.role === 'user').map((m) => m.parts[0].text);
    const name = all.map(findName).filter(Boolean).pop() || (locale === 'ar' ? 'زائر الشات' : 'Chat visitor');
    const page = String(req.body?.page || '').slice(0, 120);
    leadSaved = (await saveLead({ name, phone: typedPhone, message: all.slice(-3).join(' | '), locale, page })).ok;
  }

  try {
    const knowledge = `${staticKnowledge()}${await dynamicKnowledge()}`;
    const system = `${SYSTEM_RULES}\nThe visitor's site language is: ${locale === 'ar' ? 'Arabic' : 'English'}.\n\nKNOWLEDGE:\n${knowledge}`;
    const out = await generate({ system, contents, maxOutputTokens: 700, profile: 'quick', source: 'chat' });

    let text = out.text;
    const unsure = /\[\[UNSURE\]\]/.test(text);
    text = text.replace(/\[\[UNSURE\]\]/g, '').trim();
    if (!text) return res.status(502).json({ error: 'empty' });

    logChat({ q: contents[contents.length - 1].parts[0].text.slice(0, 500), a: text.slice(0, 2000), unsure, locale: locale === 'ar' ? 'ar' : 'en' });
    return res.status(200).json({ reply: text, unsure, leadSaved });
  } catch (e) {
    console.error('[chat] failed:', e?.code || '', explain(e), JSON.stringify(e?.tried || []));
    const code = e?.code || 'failed';
    const status = code === 'not_configured' ? 503 : code === 'timeout' ? 504 : code === 'daily_cap' ? 429 : 502;
    return res.status(status).json({ error: code });
  }
}
