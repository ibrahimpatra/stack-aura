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
