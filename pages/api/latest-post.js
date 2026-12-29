// Public: the newest blog post (title, slug, cover) for the small "New on the blog" card. Cached at the CDN for 5 minutes.
export default async function handler(req, res) {
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).json({ error: 'Method not allowed' }); }
  const { fetchList } = await import('../../lib/serverData');
  const { publicCache } = await import('../../lib/cache');
  const { items, error } = await fetchList('posts', { max: 50, retries: 1 });
  if (error || !items.length) { res.setHeader('Cache-Control', 'no-store'); return res.status(200).json({ post: null }); }
  publicCache(res, { s: 300, swr: 3600 });
  const p = items[0];
  return res.status(200).json({ post: { slug: p.slug || p.id, title: p.title || '', title_ar: p.title_ar || '', tag: p.tag || (p.tags && p.tags[0]) || '' } });
}
