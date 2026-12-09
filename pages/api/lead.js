// Saves a visitor's name + phone from the chat widget (Admin → Assistant → Leads).
import { clientIp } from '../../lib/clientIp';
import { makeLimiter } from '../../lib/rateLimit';
import { normalizePhone } from '../../lib/phone';

const perIp = makeLimiter({ windowMs: 60 * 60 * 1000, max: 6 });

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).end();
  if (perIp(clientIp(req))) return res.status(429).json({ error: 'rate_limited' });

  const { name = '', phone = '', message = '', locale = 'en', page = '' } = req.body || {};
  const n = String(name).trim().slice(0, 80);
  const p = normalizePhone(String(phone).slice(0, 40)).slice(0, 25); // Arabic digits → 0-9
  if (n.length < 2 || !/^[+0-9 ()-]{6,25}$/.test(p)) return res.status(400).json({ error: 'invalid' });
  try {
    const { db } = await import('../../lib/firebase');
    if (!db) return res.status(503).json({ error: 'no_db' });
    const { collection, addDoc, serverTimestamp } = await import('firebase/firestore');
    await addDoc(collection(db, 'leads'), { name: n, phone: p, message: String(message).slice(0, 600), locale: locale === 'ar' ? 'ar' : 'en', page: String(page).slice(0, 120), createdAt: serverTimestamp() });
    return res.status(200).json({ ok: true });
  } catch { return res.status(502).json({ error: 'failed' }); }
}
