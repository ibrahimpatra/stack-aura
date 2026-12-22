import Link from 'next/link';
import { useRouter } from 'next/router';
import { useAuth } from '../../lib/AuthContext';
import { LogOut } from 'lucide-react';

const LINKS = [
  ['/admin', 'Dashboard'], ['/admin/messages', 'Messages'], ['/admin/assistant', 'AI Assistant'],
  ['/admin/ai', 'AI usage'], ['/admin/tags', 'Tags & Technologies'], ['/admin/health', 'System check'],
];

// One wrapping top bar for every admin page, so links never overlap on small screens.
export default function AdminNav() {
  const router = useRouter();
  useAuth();
  const logout = async () => {
    const { auth } = await import('../../lib/firebase');
    const { signOut } = await import('firebase/auth');
    await signOut(auth);
    router.push('/');
  };
  return (
    <header className="px-4 sm:px-6 py-3" style={{ background: '#F0EFF2', borderBottom: '1px solid #DDE1EA' }}>
      <div className="max-w-6xl mx-auto flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex items-center gap-2 mr-2">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#DB333D,#c2282f)' }}>
            <span className="text-white font-bold text-xs" style={{ fontFamily: 'Syne,sans-serif' }}>S</span>
          </div>
          <span className="font-semibold text-sm" style={{ fontFamily: 'Syne,sans-serif', color: '#000129' }}>Admin</span>
        </div>
        <nav className="flex flex-wrap items-center gap-x-4 gap-y-1 flex-1 min-w-0">
          {LINKS.map(([href, label]) => {
            const on = router.pathname === href;
            return <Link key={href} href={href} className="text-xs font-semibold whitespace-nowrap" style={{ color: on ? '#000129' : '#DB333D', borderBottom: on ? '2px solid #DB333D' : '2px solid transparent', paddingBottom: 2 }}>{label}</Link>;
          })}
          <Link href="/" className="text-xs whitespace-nowrap" style={{ color: '#6B7280' }}>View Site</Link>
        </nav>
        <button onClick={logout} className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg" style={{ background: '#DDE1EA', color: '#4B5563' }}><LogOut size={13} /> Logout</button>
      </div>
    </header>
  );
}
