// Public, cached list of technologies for the logo marquee shown on every page.
import { getTaxonomy } from '../../lib/taxonomy';
import { DEFAULT_TECH } from '../../lib/tech';

export default async function handler(req, res) {
  let technologies = DEFAULT_TECH;
  try { technologies = await getTaxonomy('technologies'); } catch {}
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
  res.status(200).json({ technologies });
}
