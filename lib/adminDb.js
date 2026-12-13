// Server-side Firestore with FULL access (firebase-admin). Used only by the private connector (/api/mcp/<token>).
// Env: FIREBASE_SERVICE_ACCOUNT = the service-account JSON (paste as is, or base64 of it).

export const adminConfigured = () => Boolean(process.env.FIREBASE_SERVICE_ACCOUNT);

// firebase-admin is loaded only when a tool really runs, so the connector handshake can never crash on it.
export async function adminDb() {
  const { getApps, initializeApp, cert } = await import('firebase-admin/app');
  const { getFirestore } = await import('firebase-admin/firestore');
  if (!getApps().length) {
    let raw = process.env.FIREBASE_SERVICE_ACCOUNT.trim();
    if (!raw.startsWith('{')) raw = Buffer.from(raw, 'base64').toString('utf8');
    const j = JSON.parse(raw);
    if (j.private_key) j.private_key = j.private_key.replace(/\\n/g, '\n');
    initializeApp({ credential: cert(j) });
  }
  return getFirestore();
}

export async function serverTimestamp() { return (await import('firebase-admin/firestore')).FieldValue.serverTimestamp(); }
