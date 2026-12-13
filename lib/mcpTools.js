// Tools the AI connector can use on YOUR site: blog posts and projects only (no delete, nothing else).
import { adminDb, serverTimestamp } from './adminDb';
import { cleanHtml } from './safe';
import { safeUrl } from './safeUrl';
import { slugFinal } from './slug';

const str = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
const strs = (v, n = 30, len = 120) => (Array.isArray(v) ? v.map((x) => str(x, len)).filter(Boolean).slice(0, n) : undefined);
const ms = (t) => (t?.toMillis ? t.toMillis() : 0);
const brief = (d, kind) => ({ id: d.id, slug: d.slug, title: d.title, title_ar: d.title_ar || '', updated: ms(d.updatedAt) ? new Date(ms(d.updatedAt)).toISOString() : '', url: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://www.stackaura.cc'}/${kind === 'posts' ? 'blog' : 'projects'}/${d.slug}` });
const plain = (d) => JSON.parse(JSON.stringify(d, (k, v) => (v && typeof v.toMillis === 'function' ? new Date(v.toMillis()).toISOString() : v)));

async function list(kind) {
  const snap = await (await adminDb()).collection(kind).limit(300).get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => ms(b.createdAt) - ms(a.createdAt)).map((d) => brief(d, kind));
}
async function find(kind, { id, slug }) {
  const db = await adminDb();
  if (id) { const s = await db.collection(kind).doc(String(id)).get(); return s.exists ? { id: s.id, ...s.data() } : null; }
  if (slug) { const s = await db.collection(kind).where('slug', '==', slugFinal(slug)).limit(1).get(); return s.empty ? null : { id: s.docs[0].id, ...s.docs[0].data() }; }
  return null;
}

const FIELDS = {
  posts: { text: { metaTitle: 120, metaDescription: 320, metaTitle_ar: 120, metaDescription_ar: 320, title: 200, excerpt: 400, title_ar: 200, excerpt_ar: 400, readTime: 30, coverImage: 500, coverAlt: 200 }, html: ['content', 'content_ar'], list: ['tags', 'keywords'] },
  projects: { text: { metaTitle: 120, metaDescription: 320, metaTitle_ar: 120, metaDescription_ar: 320, title: 200, client: 120, excerpt: 400, title_ar: 200, excerpt_ar: 400, liveUrl: 500, githubUrl: 500 }, html: ['description', 'description_ar'], list: ['features', 'results', 'tags', 'keywords'] },
};

async function save(kind, a) {
  const spec = FIELDS[kind]; const data = {};
  for (const [k, n] of Object.entries(spec.text)) if (n && a[k] !== undefined) data[k] = str(a[k], n);
  for (const k of spec.html) if (a[k] !== undefined) data[k] = cleanHtml(String(a[k]).slice(0, 60000));
  for (const k of spec.list) if (a[k] !== undefined) data[k] = strs(a[k]) || [];
  for (const k of ['liveUrl', 'githubUrl']) if (data[k]) data[k] = safeUrl(data[k]) || '';
  if (kind === 'projects') {
    if (a.featured !== undefined) data.featured = Boolean(a.featured);
    if (a.order !== undefined) data.order = Number(a.order) || 0;
    if (Array.isArray(a.images)) data.images = a.images.slice(0, 20).map((i) => (typeof i === 'string' ? { src: i } : { src: str(i?.src, 500), alt: str(i?.alt, 200), caption: str(i?.caption, 200) })).filter((i) => /^(https?:\/\/|\/media\/|\/images\/)/.test(i.src)).map((i) => ({ title: i.alt || '', caption: '', ...i }));
  }
  if (kind === 'posts' && data.tags) { data.tag = data.tags[0] || ''; data.tagColor = '#DB333D'; }
  let existing = await find(kind, { id: a.id, slug: a.id ? '' : a.slug });
  if (a.id && !existing) throw new Error('No item with that id.');
  if (a.slug !== undefined || !existing) data.slug = slugFinal(a.slug || data.title || existing?.title || '');
  if (!existing && (!data.title || !data.slug)) throw new Error('title is required for a new item.');
  if (data.slug) {
    const clash = await find(kind, { slug: data.slug });
    if (clash && clash.id !== existing?.id) throw new Error(`The slug "${data.slug}" is already used by another item. Choose a different slug.`);
  }
  const col = (await adminDb()).collection(kind);
  data.updatedAt = await serverTimestamp();
  if (existing) { await col.doc(existing.id).set(data, { merge: true }); }
  else {
    if (kind === 'posts') { data.readTime = data.readTime || '5 min read'; data.tags = data.tags || []; data.tag = data.tag || ''; data.tagColor = '#DB333D'; }
    else { data.images = data.images || []; data.features = data.features || []; data.results = data.results || []; data.tags = data.tags || []; data.featured = data.featured || false; data.order = data.order || 0; }
    data.createdAt = await serverTimestamp();
    const ref = await col.add(data); existing = { id: ref.id };
  }
  const saved = await find(kind, { id: existing.id });
  return { ok: true, ...brief(saved, kind), note: 'Live on the site now. It is added to the sitemap automatically; in Google Search Console use URL Inspection → Request indexing for this URL to speed it up.' };
}

const TXT = (d) => ({ type: 'string', description: d });
const base = { id: TXT('Existing item id (to update). Omit to create.'), slug: TXT('URL slug, lowercase-hyphens. Auto-made from the title if omitted.') };
const arr = (d) => ({ type: 'array', items: { type: 'string' }, description: d });

export const TOOLS = [
  { name: 'list_posts', description: 'List blog posts on stackaura.cc (newest first) with id, slug, title and URL.', inputSchema: { type: 'object', properties: {} }, run: () => list('posts') },
  { name: 'get_post', description: 'Get one blog post in full, by id or slug.', inputSchema: { type: 'object', properties: { id: TXT('id'), slug: TXT('slug') } }, run: async (a) => { const d = await find('posts', a); if (!d) throw new Error('Not found.'); return plain(d); } },
  { name: 'save_post', description: 'Create or update a blog post. English fields plus Arabic (_ar). content/content_ar are HTML (p, h2, h3, ul, li, a, img, figure, strong...). It goes LIVE immediately: show the user the draft and get approval first. Write natural, helpful, original content for Kuwait customers.', inputSchema: { type: 'object', properties: { ...base, title: TXT('Title'), excerpt: TXT('1-2 sentence summary (meta description)'), content: TXT('Article HTML'), title_ar: TXT('Arabic title'), excerpt_ar: TXT('Arabic summary'), content_ar: TXT('Arabic article HTML'), tags: arr('Tags, first is the main one'), readTime: TXT('e.g. "5 min read"'), coverImage: TXT('Image URL or /images/... or /media/... path'), coverAlt: TXT('Cover image alt text'), metaTitle: TXT('SEO title for Google, max ~60 chars, no brand name'), metaDescription: TXT('SEO description, max ~160 chars'), metaTitle_ar: TXT('Arabic SEO title'), metaDescription_ar: TXT('Arabic SEO description'), keywords: arr('SEO keyword phrases people search for') } }, run: (a) => save('posts', a) },
  { name: 'list_projects', description: 'List projects (portfolio) with id, slug, title and URL.', inputSchema: { type: 'object', properties: {} }, run: () => list('projects') },
  { name: 'get_project', description: 'Get one project in full, by id or slug.', inputSchema: { type: 'object', properties: { id: TXT('id'), slug: TXT('slug') } }, run: async (a) => { const d = await find('projects', a); if (!d) throw new Error('Not found.'); return plain(d); } },
  { name: 'save_project', description: 'Create or update a project. It goes LIVE immediately: show the user the draft and get approval first. Only use facts the user gave you; never invent clients, numbers or results.', inputSchema: { type: 'object', properties: { ...base, title: TXT('Project title'), client: TXT('Client name'), excerpt: TXT('Short summary'), description: TXT('Full description HTML'), title_ar: TXT('Arabic title'), excerpt_ar: TXT('Arabic summary'), description_ar: TXT('Arabic description HTML'), images: { type: 'array', items: { type: 'object', properties: { src: TXT('URL or /media/ path'), alt: TXT('alt text'), caption: TXT('caption') } }, description: 'Project images' }, tags: arr('Tags'), features: arr('Feature bullets'), results: arr('Result bullets (true facts only)'), liveUrl: TXT('Live site link'), githubUrl: TXT('Code link'), featured: { type: 'boolean' }, order: { type: 'number' }, metaTitle: TXT('SEO title for Google, max ~60 chars, no brand name'), metaDescription: TXT('SEO description, max ~160 chars'), metaTitle_ar: TXT('Arabic SEO title'), metaDescription_ar: TXT('Arabic SEO description'), keywords: arr('SEO keyword phrases people search for') } }, run: (a) => save('projects', a) },
];
