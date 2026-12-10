// Cache headers for server-rendered pages. Without them every visit hits the server and Firestore.
//  publicCache: CDN keeps the page for `s` seconds and may show it for `swr` more seconds while refreshing in the background.
//  failed:      the data could not be loaded → 503 + never cached, so Google/CDN retry instead of keeping an empty page.
export function publicCache(res, { s = 60, swr = 600 } = {}) {
  res.setHeader('Cache-Control', `public, s-maxage=${s}, stale-while-revalidate=${swr}`);
}
export function failed(res) {
  res.statusCode = 503;
  res.setHeader('Retry-After', '120');
  res.setHeader('Cache-Control', 'no-store');
}

// Data could not be loaded, but the page itself (text, services, contact...) still works: answer 200 with what we have
// and keep it in the CDN only a few seconds, so the next visitor retries the database. No visible downtime.
export function degraded(res) {
  res.setHeader('Cache-Control', 'public, s-maxage=5, stale-while-revalidate=0');
}

// Firestore data can hold Timestamps / undefined, which Next cannot send to the browser (that crashes the page). Make it plain JSON.
export const plain = (v) => JSON.parse(JSON.stringify(v ?? null));
