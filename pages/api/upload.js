// Admin-only image upload → Cloudflare R2. The browser sends the (already compressed) image as the raw body
// with ?name=<file name>. The picture is then served from your own domain at /media/<name>.
import { verifyAdmin } from '../../lib/serverAuth';
import { r2, r2Configured, R2_BUCKET } from '../../lib/r2';
import { PutObjectCommand } from '@aws-sdk/client-s3';

export const config = { api: { bodyParser: false, responseLimit: false } };
const OK = /^[a-z0-9][a-z0-9-]{0,120}\.(webp|jpg|jpeg|png|gif|avif)$/;
const TYPES = { webp: 'image/webp', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', avif: 'image/avif' };
const MAX = 4 * 1024 * 1024; // Vercel allows ~4.5 MB per request; the browser compresses to WebP first

async function readBody(req) {
  const chunks = []; let size = 0;
  for await (const c of req) { size += c.length; if (size > MAX) throw Object.assign(new Error('too_big'), { code: 'too_big' }); chunks.push(c); }
  return Buffer.concat(chunks);
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const auth = await verifyAdmin(req);
  if (!auth.ok) return res.status(401).json({ error: auth.reason });
  if (!r2Configured()) return res.status(501).json({ error: 'r2_not_configured' });
  const name = String(req.query.name || '');
  if (!OK.test(name)) return res.status(400).json({ error: 'bad_name' });
  try {
    const body = await readBody(req);
    if (!body.length) return res.status(400).json({ error: 'empty' });
    await r2().send(new PutObjectCommand({
      Bucket: R2_BUCKET(), Key: `media/${name}`, Body: body,
      ContentType: TYPES[name.split('.').pop()], CacheControl: 'public, max-age=31536000, immutable',
    }));
    return res.status(200).json({ ok: true, src: `/media/${name}` });
  } catch (e) {
    if (e?.code === 'too_big') return res.status(413).json({ error: 'too_big' });
    console.error('[upload] R2 failed:', e?.name || '', e?.message || e);
    return res.status(502).json({ error: 'r2_failed' });
  }
}
