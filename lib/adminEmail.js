// The one admin account. Same value is used by the browser (hide the admin screens), the API routes (verify the login token)
// and — written into firestore.rules / storage.rules — by Firebase itself. Only the rules are the real lock.
export const ADMIN_EMAIL = String(process.env.NEXT_PUBLIC_ADMIN_EMAIL || process.env.ADMIN_EMAIL || '').trim().toLowerCase();
export const isAdminEmail = (email) => Boolean(ADMIN_EMAIL) && String(email || '').trim().toLowerCase() === ADMIN_EMAIL;
