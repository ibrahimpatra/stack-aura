// Runs after next-sitemap. Adds exact English / Arabic / x-default alternates to every URL in sitemap.xml,
// then keeps a copy at sitemap-0.xml so any older submitted URL keeps working.
const fs = require('fs');
const path = require('path');
const SITE = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.stackaura.cc').replace(/\/$/, '');
const pub = path.join(__dirname, '..', 'public');
const file = ['sitemap.xml', 'sitemap-0.xml'].map((f) => path.join(pub, f)).find((f) => fs.existsSync(f) && fs.readFileSync(f, 'utf8').includes('<urlset'));
if (!file) { console.log('no urlset sitemap found'); process.exit(0); }

let xml = fs.readFileSync(file, 'utf8');
if (!xml.includes('xmlns:xhtml')) xml = xml.replace('<urlset ', '<urlset xmlns:xhtml="http://www.w3.org/1999/xhtml" ');
xml = xml.replace(/<url>([\s\S]*?)<\/url>/g, (m, inner) => {
  const loc = (inner.match(/<loc>([^<]+)<\/loc>/) || [])[1];
  if (!loc) return m;
  let p = loc.replace(SITE, '') || '/';
  p = p.replace(/^\/ar(\/|$)/, '/');
  const en = SITE + (p === '/' ? '' : p);
  const ar = SITE + '/ar' + (p === '/' ? '' : p);
  const links = `<xhtml:link rel="alternate" hreflang="en" href="${en || SITE}"/><xhtml:link rel="alternate" hreflang="ar" href="${ar}"/><xhtml:link rel="alternate" hreflang="x-default" href="${en || SITE}"/>`;
  const clean = inner.replace(/<xhtml:link[^>]*\/>/g, '');
  return `<url>${clean.replace(/(<priority>[^<]*<\/priority>)/, `$1${links}`)}</url>`;
});
fs.writeFileSync(path.join(pub, 'sitemap.xml'), xml);
fs.writeFileSync(path.join(pub, 'sitemap-0.xml'), xml);
console.log('sitemap.xml ready with hreflang (' + (xml.match(/<url>/g) || []).length + ' URLs), copy kept at sitemap-0.xml');
