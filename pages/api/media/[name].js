// Serves uploaded images from YOUR domain:  https://stackaura.cc/media/<name>  →  Firebase Storage
// (see rewrites in next.config.js). Google then indexes the image under stackaura.cc with a keyword filename.
import { r2, r2Configured, R2_BUCKET } from '../../../lib/r2';
import { GetObjectCommand } from '@aws-sdk/client-s3';

const BUCKET = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
const OK = /^[a-z0-9][a-z0-9-]{0,120}\.(webp|jpg|jpeg|png|gif|avif)$/;

export default async function handler(req, res) {
  const { name } = req.query;
  if (typeof name !== 'string' || !OK.test(name)) return res.status(404).end('Not found');
  // 1) Cloudflare R2 (new uploads)
  if (r2Configured()) {
    try {
      const o = await r2().send(new GetObjectCommand({ Bucket: R2_BUCKET(), Key: `media/${name}` }));
      const buf = Buffer.from(await o.Body.transformToByteArray());
      res.setHeader('Content-Type', o.ContentType || 'image/webp');
      res.setHeader('Cache-Control', 'public, max-age=31536000, s-maxage=31536000, immutable');
      res.setHeader('Content-Length', buf.length);
      return res.status(200).send(buf);
    } catch (e) {
      if (!['NoSuchKey', 'NotFound'].includes(e?.name)) console.error('[media] R2 read failed:', e?.name || '', e?.message || e);
    }
  }
  // 2) Older pictures that were uploaded to Firebase Storage
  if (!BUCKET) return res.status(404).end('Not found');
  try {
    const url = `https://firebasestorage.googleapis.com/v0/b/${BUCKET}/o/${encodeURIComponent(`media/${name}`)}?alt=media`;
    const r = await fetch(url);
    if (!r.ok) return res.status(404).end('Not found');
    const buf = Buffer.from(await r.arrayBuffer());
    res.setHeader('Content-Type', r.headers.get('content-type') || 'image/webp');
    res.setHeader('Cache-Control', 'public, max-age=31536000, s-maxage=31536000, immutable');
    res.setHeader('Content-Length', buf.length);
    res.status(200).send(buf);
  } catch { res.status(502).end('Bad gateway'); }
}
export const config = { api: { responseLimit: false } };
