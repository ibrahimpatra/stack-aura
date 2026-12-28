// Server-side check that a request comes from the logged-in admin. No firebase-admin needed:
// the browser sends its Firebase ID token and we ask Google's Identity Toolkit who it belongs to.
import { isAdminEmail, ADMIN_EMAIL } from './adminEmail';

const cache = new Map(); // token -> { ok, until }

export async function verifyAdmin(req) {
  if (!ADMIN_EMAIL) return { ok: false, reason: 'Set NEXT_PUBLIC_ADMIN_EMAIL on the server to use admin tools.' };
  const h = String(req.headers.authorization || '');
  const token = h.startsWith('Bearer ') ? h.slice(7).trim() : '';
  if (!token) return { ok: false, reason: 'Not logged in.' };
  const hit = cache.get(token);
  if (hit && hit.until > Date.now()) return hit.ok ? { ok: true } : { ok: false, reason: 'Not the admin account.' };
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey) return { ok: false, reason: 'Firebase is not configured on the server.' };
  try {
    const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ idToken: token }),
    });
    if (!r.ok) return { ok: false, reason: 'Login expired. Log in again.' };
    const u = (await r.json())?.users?.[0];
    // Firebase allows only one account per email, so the admin address cannot be taken by anyone else; an unverified flag
    // (common when the account was created by hand in the console) must not lock the real admin out.
    const ok = Boolean(u) && isAdminEmail(u.email);
    if (cache.size > 200) cache.clear();
    cache.set(token, { ok, until: Date.now() + 60 * 1000 });
    return ok ? { ok: true } : { ok: false, reason: 'Not the admin account.' };
  } catch { return { ok: false, reason: 'Could not verify the login. Try again.' }; }
}
