// Browser helper: fetch an admin-only API route with the logged-in user's Firebase ID token.
export async function adminFetch(url, opts = {}) {
  const { auth } = await import('./firebase');
  const token = auth?.currentUser ? await auth.currentUser.getIdToken() : '';
  return fetch(url, { ...opts, headers: { ...(opts.headers || {}), authorization: `Bearer ${token}` } });
}
