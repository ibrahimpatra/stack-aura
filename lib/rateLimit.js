// Tiny in-memory sliding-window limiter. Per server instance (serverless hosts keep separate memory per instance), so treat it
// as a speed bump, not a guarantee; the daily cap and Firestore rules are the hard limits.
export function makeLimiter({ windowMs, max, maxKeys = 5000 }) {
  const hits = new Map();
  return function limited(key = 'global') {
    const now = Date.now();
    const arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
    arr.push(now); hits.set(key, arr);
    if (hits.size > maxKeys) { for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k); if (hits.size > maxKeys) hits.clear(); }
    return arr.length > max;
  };
}
