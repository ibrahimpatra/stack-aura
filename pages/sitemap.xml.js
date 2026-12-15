import { sitemapProps } from '../lib/sitemapXml';

// The sitemap is served directly at /sitemap.xml (a normal page route, not under /api).
// The XML itself is built in lib/sitemapXml.js. /ar/sitemap.xml is not a real sitemap, so it returns 404.
export async function getServerSideProps({ res, locale }) {
  if (locale === 'ar') return { notFound: true };
  return sitemapProps({ res });
}

export default function Sitemap() { return null; }
