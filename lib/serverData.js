// Safe Firestore list loading for pages.
// Why: `orderBy('createdAt')` silently DROPS every document that has no createdAt, and a single failed request used to
// give a blank list. Here we load the collection, sort it in code (missing dates are fine), and retry once.

export const toMs = (t) => {
  if (!t) return 0;
  if (typeof t.toMillis === 'function') return t.toMillis();
  if (typeof t.seconds === 'number') return t.seconds * 1000;
  if (typeof t === 'number') return t;
  const d = Date.parse(t); return Number.isNaN(d) ? 0 : d;
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// returns { items: [...newest first], error: null | 'code' }
const LAST_GOOD = new Map(); // per server instance: last successful result of each collection

export async function fetchList(name, { max = 300, retries = 2 } = {}) {
  let last = null;
  for (let i = 0; i <= retries; i++) {
    try {
      const { db } = await import('./firebase');
      if (!db) return { items: [], error: 'firebase-not-configured' };
      const { collection, getDocs, limit, query } = await import('firebase/firestore');
      const snap = await getDocs(query(collection(db, name), limit(max)));
      const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      items.sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt) || String(a.title || '').localeCompare(String(b.title || '')));
      LAST_GOOD.set(name, items);
      return { items, error: null };
    } catch (e) {
      last = e;
      if (e?.code === 'permission-denied') break; // retrying won't help
      await sleep(350 * (i + 1));
    }
  }
  console.error(`[fetchList:${name}]`, last?.code || last?.message || last);
  if (LAST_GOOD.has(name)) return { items: LAST_GOOD.get(name), error: null, stale: true }; // keep showing the last good content
  return { items: [], error: last?.code || String(last?.message || last) };
}

// Convert Firestore Timestamps to ISO strings so Next can pass them to pages
export const iso = (t) => { const ms = toMs(t); return ms ? new Date(ms).toISOString() : null; };
