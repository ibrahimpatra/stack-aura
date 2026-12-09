// Tiny browser-safe helpers (no dependencies).
// Only http(s) links are allowed for "live site" / "code" buttons ("javascript:" etc. become empty).
export function safeUrl(u = '') {
  const s = String(u || '').trim();
  if (!s) return '';
  try { const x = new URL(s); return x.protocol === 'http:' || x.protocol === 'https:' ? x.toString() : ''; } catch { return ''; }
}

// JSON for <script type="application/ld+json">: "<" is escaped so a title containing </script> cannot break out of the tag.
export const jsonLd = (obj) => JSON.stringify(obj).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
