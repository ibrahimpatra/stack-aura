import { SITE } from './seo';
import { normImages, absUrl } from './media';

import fs from 'fs';
import nodePath from 'path';
import IMAGES from './images.json';

const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const imageTag = (im, fallback) =>
  `<image:image><image:loc>${esc(absUrl(im.src))}</image:loc>` +
  `<image:title>${esc(im.title || im.alt || fallback)}</image:title>` +
  `<image:caption>${esc(im.caption || im.alt || fallback)}</image:caption></image:image>`;

// one <url> per language, each pointing at the other with hreflang
const urlTag = (rawPath, lastmod, images = [], priority = '0.7') => ['en', 'ar'].map((l) => {
  const path = esc(rawPath);
  const self = `${SITE.url}${l === 'ar' ? '/ar' : ''}${path}`;
  return `<url><loc>${self}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}<changefreq>weekly</changefreq><priority>${priority}</priority>` +
    `<xhtml:link rel="alternate" hreflang="en" href="${SITE.url}${path}"/><xhtml:link rel="alternate" hreflang="ar" href="${SITE.url}/ar${path}"/><xhtml:link rel="alternate" hreflang="x-default" href="${SITE.url}${path}"/>` +
    `${images.slice(0, 100).join('')}</url>`;
}).join('');

// pull <img src alt> out of a blog post's HTML
function contentImages(html = '') {
  const out = [];
  const re = /<img\b[^>]*>/gi;
  let m;
  while ((m = re.exec(html))) {
    const src = /src=["']([^"']+)["']/i.exec(m[0])?.[1];
    const alt = /alt=["']([^"']*)["']/i.exec(m[0])?.[1] || '';
    if (src) out.push({ src, alt });
  }
  return out;
}


const SERVICE_SLUGS = ['web-development', 'mobile-apps', 'ai-solutions', 'seo-optimisation', 'domain-hosting', 'custom-development', 'ui-ux-design', 'maintenance'];
const STATIC_PAGES = ['', '/about', '/services', '/projects', '/blog', '/contact', ...SERVICE_SLUGS.map((x) => `/services/${x}`)];

// SEO images that belong to a static page (only files that really exist in /public)
const staticImages = (page) => Object.values(IMAGES)
  .filter((img) => img.pages.includes(page || '/') && fs.existsSync(nodePath.join(process.cwd(), 'public', img.src)))
  .map((img) => imageTag({ src: img.src, title: img.title, alt: img.alt, caption: img.alt }, img.title));

// ONE sitemap that updates itself: fixed pages + every project and blog post from the database (+ their images).
// Served at /sitemap.xml (also /sitemap-0.xml and /server-sitemap.xml for older submissions). Cached 30 min at the CDN.
export async function sitemapProps({ res }) {
  const now = new Date().toISOString();
  const urls = STATIC_PAGES.map((p) => urlTag(p, now, staticImages(p), p === '' ? '1.0' : '0.8'));
  let loadFailed = false;
  try {
    const { db } = await import('./firebase');
    if (db) {
      const { fetchList, iso: isoOf } = await import('./serverData');
      const iso = (t) => isoOf(t) || undefined;

      const pr = await fetchList('projects'); const po = await fetchList('posts');
      if (pr.error || po.error) loadFailed = true;
      const projects = { docs: pr.items.map((x) => ({ id: x.id, data: () => x })) };
      projects.docs.forEach((d) => {
        const p = d.data(); const slug = p.slug || d.id;
        const imgs = normImages(p.images).map((im) => imageTag(im, `${p.title} website by stackaura.cc`));
        urls.push(urlTag(`/projects/${slug}`, iso(p.updatedAt) || iso(p.createdAt), imgs, '0.8'));
      });

      const posts = { docs: po.items.map((x) => ({ id: x.id, data: () => x })) };
      posts.docs.forEach((d) => {
        const p = d.data(); const slug = p.slug || d.id;
        const all = [...(p.coverImage ? [{ src: p.coverImage, alt: p.coverAlt || p.title }] : []), ...contentImages(p.content)];
        urls.push(urlTag(`/blog/${slug}`, iso(p.updatedAt) || iso(p.createdAt), all.map((im) => imageTag(im, p.title)), '0.7'));
      });
    }
  } catch { loadFailed = true; }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>`;
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.statusCode = 200;
  res.setHeader('Cache-Control', loadFailed ? 'public, s-maxage=5' : 'public, s-maxage=1800, stale-while-revalidate=86400'); // never a 5xx: the fixed pages are always listed
  res.setHeader('Content-Length', Buffer.byteLength(xml));
  res.end(xml);
  return { props: {} };
}
