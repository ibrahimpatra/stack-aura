// Server-side Firestore with FULL access (firebase-admin). Used only by the private connector (/api/mcp/<token>).
// Env: FIREBASE_SERVICE_ACCOUNT = the service-account JSON (paste as is, or base64 of it).
import { getApps, initializeApp, cert } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

export const adminConfigured = () => Boolean(process.env.FIREBASE_SERVICE_ACCOUNT);
export { FieldValue };

export function adminDb() {
  if (!getApps().length) {
    let raw = process.env.FIREBASE_SERVICE_ACCOUNT.trim();
    if (!raw.startsWith('{')) raw = Buffer.from(raw, 'base64').toString('utf8');
    const j = JSON.parse(raw);
    if (j.private_key) j.private_key = j.private_key.replace(/\\n/g, '\n');
    initializeApp({ credential: cert(j) });
  }
  return getFirestore();
}
