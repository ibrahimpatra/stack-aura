// Contact form endpoint. Saves the message in Firestore (collection "messages", read in Admin → Messages) with the
// Firebase Admin SDK, so no public write access is needed, then sends an email alert to the owner if RESEND_API_KEY is set.
// Needs FIREBASE_SERVICE_ACCOUNT (same variable the Claude connector uses).
import { clientIp } from '../../lib/clientIp';
import { makeLimiter } from '../../lib/rateLimit';
import { adminConfigured, adminDb, serverTimestamp } from '../../lib/adminDb';
import { notifyOwner } from '../../lib/notify';

const perIp = makeLimiter({ windowMs: 60 * 60 * 1000, max: 6 });
const everyone = makeLimiter({ windowMs: 60 * 1000, max: 40 });

const str = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
const EMAIL = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/;

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).end();
  if (perIp(clientIp(req)) || everyone('all')) return res.status(429).json({ error: 'rate_limited' });

  const b = req.body && typeof req.body === 'object' ? req.body : {};
  if (str(b.website, 100)) return res.status(200).json({ ok: true }); // hidden field: only bots fill it, so pretend it worked

  const name = str(b.name, 80), email = str(b.email, 120), message = str(b.message, 3000);
  const service = str(b.service, 80), page = str(b.page, 120);
  const locale = b.locale === 'ar' ? 'ar' : 'en';
  if (name.length < 2 || !EMAIL.test(email) || message.length < 3) return res.status(400).json({ error: 'invalid' });

  if (!adminConfigured()) { console.error('[contact] FIREBASE_SERVICE_ACCOUNT is not set'); return res.status(503).json({ error: 'not_configured' }); }

  let saved = false;
  try {
    const db = await adminDb();
    await db.collection('messages').add({ name, email, service, message, locale, page, status: 'new', createdAt: await serverTimestamp() });
    saved = true;
  } catch (e) {
    console.error('[contact] save failed:', e?.code || '', e?.message || e);
  }

  const emailed = await notifyOwner({
    subject: `New website message from ${name}`,
    replyTo: email,
    text: `Name: ${name}\nEmail: ${email}\nService: ${service || '-'}\nLanguage: ${locale}\nPage: ${page || '-'}\n\n${message}\n\n(Saved in Admin → Messages: ${saved ? 'yes' : 'NO, saving failed'})`,
  });

  if (!saved && !emailed) return res.status(502).json({ error: 'failed' });
  return res.status(200).json({ ok: true, saved, emailed });
}
