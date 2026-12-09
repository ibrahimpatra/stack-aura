import { useState, useEffect } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import { isAdminEmail, ADMIN_EMAIL } from '../lib/adminEmail';

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { user, denied } = useAuth();
  useEffect(() => { if (user) router.replace('/admin'); }, [user, router]);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { auth } = await import('../lib/firebase');
      if (!auth) {
        setError('Firebase is not configured on this site yet.');
        setLoading(false);
        return;
      }
      const { signInWithEmailAndPassword, signOut } = await import('firebase/auth');
      const result = await signInWithEmailAndPassword(auth, form.email.trim(), form.password);
      if (result.user) {
        if (!isAdminEmail(result.user.email)) { await signOut(auth); setError('This account is not allowed to use the admin.'); setLoading(false); return; }
        router.push('/admin');
      }
    } catch (err) {
      // Provide helpful error messages based on Firebase error codes
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        setError('Invalid email or password.');
      } else if (err.code === 'auth/invalid-email') {
        setError('Please enter a valid email address.');
      } else if (err.code === 'auth/too-many-requests') {
        setError('Too many failed attempts. Please wait a few minutes and try again.');
      } else if (err.code === 'auth/network-request-failed') {
        setError('Network error. Check your internet connection.');
      } else if (err.code === 'auth/api-key-not-valid') {
        setError('Sign-in is not available right now. Please try again later.');
      } else {
        setError(`Error: ${err.message || 'Unknown error. Check browser console.'}`);
      }
    }
    setLoading(false);
  };

  return (
    <>
      <Head><title>Admin Login | stackaura.cc</title><meta name="robots" content="noindex" /></Head>
      <div dir="ltr" className="light-ui min-h-screen flex items-center justify-center px-6" style={{ background: '#F0EFF2' }}>
        <div className="w-full max-w-sm">
          <div className="flex items-center justify-center gap-2 mb-10">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: '#DB333D' }}>
              <span className="text-white font-bold text-sm" style={{ fontFamily: 'Syne,sans-serif' }}>S</span>
            </div>
            <span className="font-bold" style={{ color: '#000129', fontFamily: 'Syne,sans-serif' }}>stackaura.cc</span>
          </div>
          <div className="card p-8">
            <h1 className="font-bold text-xl mb-2 text-center" style={{ fontFamily: 'Syne,sans-serif', color: '#000129' }}>Admin Login</h1>
            <p className="text-xs text-center mb-6" style={{ color: '#6B7280', fontFamily: 'IBM Plex Sans,sans-serif' }}>
              Sign in with the admin account
            </p>
            {!ADMIN_EMAIL && <div className="mb-4 p-3 rounded-xl text-sm" style={{ background: '#FEF3C7', color: '#78350F' }}>Admin sign-in is switched off until NEXT_PUBLIC_ADMIN_EMAIL is set on the server.</div>}
            {denied && !error && <div className="mb-4 p-3 rounded-xl text-sm" style={{ background: 'rgba(219,51,61,0.06)', border: '1px solid rgba(219,51,61,0.2)', color: '#DB333D' }}>That account is not allowed to use the admin.</div>}
            {error && (
              <div className="mb-4 p-3 rounded-xl text-sm" style={{ background: 'rgba(219,51,61,0.06)', border: '1px solid rgba(219,51,61,0.2)', color: '#DB333D', fontFamily: 'IBM Plex Sans,sans-serif', lineHeight: 1.5 }}>
                {error}
              </div>
            )}
            <form onSubmit={submit} className="space-y-4">
              <div>
                <label className="text-xs mb-1.5 block" style={{ color: '#4B5563', fontFamily: 'IBM Plex Sans,sans-serif' }}>Email</label>
                <input type="email" required className="input" placeholder="you@example.com" autoComplete="username"
                  value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="relative">
                <label className="text-xs mb-1.5 block" style={{ color: '#4B5563', fontFamily: 'IBM Plex Sans,sans-serif' }}>Password</label>
                <input type={show ? 'text' : 'password'} required className="input pr-10" placeholder="••••••••" autoComplete="current-password"
                  value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                <button type="button" onClick={() => setShow(!show)} className="absolute right-3 bottom-3" style={{ color: '#6B7280' }}>
                  {show ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full justify-center" style={{ opacity: loading ? 0.7 : 1 }}>
                <LogIn size={15} /> {loading ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
