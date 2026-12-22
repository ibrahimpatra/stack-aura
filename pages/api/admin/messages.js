// Admin-only inbox for contact-form messages (Firestore "messages", written by /api/contact).
import { verifyAdmin } from '../../../lib/serverAuth';
import { adminDb, adminConfigured } from '../../../lib/adminDb';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const auth = await verifyAdmin(req);
  if (!auth.ok) return res.status(401).json({ error: auth.reason });
  if (!adminConfigured()) return res.status(503).json({ error: 'FIREBASE_SERVICE_ACCOUNT is not set on the server.' });
  try {
    const col = (await adminDb()).collection('messages');
    if (req.method === 'GET') {
      const snap = await col.orderBy('createdAt', 'desc').limit(300).get();
      const items = snap.docs.map((d) => {
        const x = d.data();
        return { id: d.id, name: x.name || '', email: x.email || '', service: x.service || '', message: x.message || '', locale: x.locale || '', page: x.page || '', status: x.status || 'new', createdAt: x.createdAt?.toMillis ? x.createdAt.toMillis() : null };
      });
      return res.status(200).json({ items });
    }
    const id = String(req.query.id || '');
    if (!id || id.includes('/')) return res.status(400).json({ error: 'Bad id.' });
    if (req.method === 'PATCH') {
      const status = req.body?.status === 'handled' ? 'handled' : 'new';
      await col.doc(id).update({ status });
      return res.status(200).json({ ok: true });
    }
    if (req.method === 'DELETE') { await col.doc(id).delete(); return res.status(200).json({ ok: true }); }
    res.setHeader('Allow', 'GET, PATCH, DELETE');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (e) { return res.status(500).json({ error: String(e?.message || e).slice(0, 200) }); }
}
