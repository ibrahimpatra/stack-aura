// Email alert to the owner when a visitor sends the contact form. Uses Resend's REST API (free tier, no extra package).
// Env (Vercel only, never in the repo):
//   RESEND_API_KEY      required to send; without it nothing is sent and the message is still saved in Admin → Messages
//   CONTACT_NOTIFY_TO   optional, who receives the alert (default: the address in SITE.email)
//   CONTACT_FROM        optional, sender (default: Resend's test sender, which can only deliver to the Resend account's own email)
import { SITE } from './seo';

const oneLine = (s, n) => String(s || '').replace(/[\r\n]+/g, ' ').trim().slice(0, n);

// returns true when the provider accepted the email, otherwise false. Never throws.
export async function notifyOwner({ subject, text, replyTo }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  const base = (process.env.RESEND_API_URL || 'https://api.resend.com').replace(/\/$/, '');
  const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const r = await fetch(`${base}/emails`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM || 'stackaura.cc <onboarding@resend.dev>',
        to: [process.env.CONTACT_NOTIFY_TO || SITE.email],
        subject: oneLine(subject, 150),
        text: String(text || '').slice(0, 6000),
        ...(replyTo ? { reply_to: oneLine(replyTo, 200) } : {}),
      }),
      signal: ctrl.signal,
    });
    if (!r.ok) console.error('[notify] email provider answered', r.status);
    return r.ok;
  } catch (e) {
    console.error('[notify] email failed:', e?.name === 'AbortError' ? 'timeout' : e?.message || e);
    return false;
  } finally { clearTimeout(timer); }
}
