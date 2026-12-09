// Best-effort real client IP for rate limiting.
// Trusted platform headers first (they cannot be set by the visitor on that platform), then the LAST entry of
// X-Forwarded-For (the one added by the nearest proxy). The FIRST entry is written by the visitor and must not be trusted.
export function clientIp(req) {
  const h = req.headers || {};
  const one = (v) => (Array.isArray(v) ? v[0] : v || '').toString().trim();
  const direct = one(h['x-vercel-forwarded-for']) || one(h['cf-connecting-ip']) || one(h['fly-client-ip']) || one(h['x-real-ip']);
  if (direct) return direct.split(',')[0].trim();
  const xff = one(h['x-forwarded-for']);
  if (xff) { const parts = xff.split(',').map((s) => s.trim()).filter(Boolean); if (parts.length) return parts[parts.length - 1]; }
  return req.socket?.remoteAddress || 'unknown';
}
