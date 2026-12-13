import { sitemapProps } from '../../lib/sitemapXml';

export default async function handler(req, res) {
  await sitemapProps({ res });
}
