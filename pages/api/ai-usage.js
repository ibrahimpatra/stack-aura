// Admin → AI usage. Admin only (Firebase ID token of NEXT_PUBLIC_ADMIN_EMAIL).
//   GET /api/ai-usage            → recent calls, per-model stats, cooldowns, daily count
//   GET /api/ai-usage?models=1   → asks Google which models this key can call right now
import { usageSnapshot, discoverModels } from '../../lib/gemini';
import { verifyAdmin } from '../../lib/serverAuth';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const admin = await verifyAdmin(req);
  if (!admin.ok) return res.status(401).json({ error: admin.reason });
  const out = usageSnapshot();
  if (req.query.models === '1') out.available = await discoverModels({ force: true });
  return res.status(200).json(out);
}
