import { createContext, useContext, useEffect, useState } from 'react';
import { isAdminEmail, ADMIN_EMAIL } from './adminEmail';

const AuthContext = createContext({ user: null, loading: true, denied: false });

// Only NEXT_PUBLIC_ADMIN_EMAIL can use the admin. This hides the screens in the browser; the real lock is in
// firestore.rules / storage.rules (they contain the same email), because browser code can always be bypassed.
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [denied, setDenied] = useState(false);
  useEffect(() => {
    let unsub = () => {};
    (async () => {
      try {
        const { auth } = await import('./firebase');
        if (!auth) { setLoading(false); return; }
        const { onAuthStateChanged, signOut } = await import('firebase/auth');
        unsub = onAuthStateChanged(auth, (u) => {
          if (!u) { setUser(null); setDenied(false); }
          else if (isAdminEmail(u.email)) { setUser(u); setDenied(false); }
          else { setUser(null); setDenied(true); signOut(auth).catch(() => {}); } // wrong account → log it out right away
          setLoading(false);
        });
      } catch { setLoading(false); }
    })();
    return () => unsub();
  }, []);
  return <AuthContext.Provider value={{ user, loading, denied, adminConfigured: Boolean(ADMIN_EMAIL) }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
