// Saves a visitor's name + phone from the chat widget (Admin → Assistant → Leads).
import { clientIp } from '../../lib/clientIp';
import { makeLimiter } from '../../lib/rateLimit';
import { normalizePhone } from '../../lib/phone';
import { saveLead } from '../../lib/leads';

const perIp = makeLimiter({ windowMs: 60 * 60 * 1000, max: 6 });

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).end();
  if (perIp(clientIp(req))) return res.status(429).json({ error: 'rate_limited' });

  const { name = '', phone = '', message = '', locale = 'en', page = '' } = req.body || {};
  const n = String(name).trim().slice(0, 80);
  const p = normalizePhone(String(phone).slice(0, 40)).slice(0, 25); // Arabic digits → 0-9
  if (n.length < 2 || !/^[+0-9 ()-]{6,25}$/.test(p)) return res.status(400).json({ error: 'invalid' });
  const r = await saveLead({ name: n, phone: p, message, locale, page: String(page).slice(0, 120) });
  if (r.ok) return res.status(200).json({ ok: true });
  return res.status(r.reason === 'no_db' ? 503 : 502).json({ error: r.reason });
}
