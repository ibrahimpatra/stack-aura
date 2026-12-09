// Status for the Admin → System check page.
//   GET /api/chat-status          → public: only { configured }  (so the site can hide the chat if it is not set up)
//   GET /api/chat-status (admin)  → full status: which model last worked, cooldowns, last error
//   GET /api/chat-status?test=1   → (admin) one tiny real request, reports exactly what Google answered, in plain words
// Admin = a request carrying the Firebase ID token of NEXT_PUBLIC_ADMIN_EMAIL. Never returns the key.
import { generate, geminiStatus, explain } from '../../lib/gemini';
import { verifyAdmin } from '../../lib/serverAuth';
import { clientIp } from '../../lib/clientIp';
import { makeLimiter } from '../../lib/rateLimit';

const tests = makeLimiter({ windowMs: 10 * 60 * 1000, max: 10 });

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const status = geminiStatus();
  const admin = await verifyAdmin(req);
  if (!admin.ok) return res.status(200).json({ configured: status.configured });
  if (req.query.test !== '1') return res.status(200).json(status);

  if (tests(clientIp(req))) return res.status(429).json({ ...status, ok: false, message: 'Too many tests. Wait a few minutes.' });
  try {
    const out = await generate({ system: 'Reply with the single word: OK', contents: [{ role: 'user', parts: [{ text: 'ping' }] }], maxOutputTokens: 20, profile: 'quick', source: 'test', countsToCap: false, deadlineMs: 20000 });
    return res.status(200).json({ ...geminiStatus(), ok: true, model: out.model, ms: out.ms, tried: out.tried });
  } catch (e) {
    return res.status(200).json({ ...geminiStatus(), ok: false, code: e?.code || 'failed', message: explain(e), raw: e?.message || '', tried: e?.tried || [] });
  }
}
