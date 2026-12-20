import { sitemapProps } from '../lib/sitemapXml';

// Plain-text sitemap at /sitemap.txt: the same pages as /sitemap.xml, one URL per line.
// Google accepts this format too, and it gives Search Console a second, simpler file to read.
export async function getServerSideProps({ res, locale }) {
  if (locale === 'ar') return { notFound: true };
  return sitemapProps({ res, format: 'txt' });
}

export default function SitemapTxt() { return null; }
