import { sitemapProps } from '../lib/sitemapXml';

// The same XML sitemap as /sitemap.xml under a name Search Console has never tried.
// Search Console keeps a failed fetch for each exact URL, so a new name gets a clean first attempt.
export async function getServerSideProps({ res, locale }) {
  if (locale === 'ar') return { notFound: true };
  return sitemapProps({ res });
}

export default function StackauraSitemap() { return null; }
