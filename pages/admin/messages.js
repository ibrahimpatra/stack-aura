import { useState, useEffect, useCallback } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { useAuth } from '../../lib/AuthContext';
import { adminFetch } from '../../lib/adminFetch';
import AdminNav from '../../components/admin/AdminNav';
import { Mail, Trash2, CheckCircle2, RefreshCw, AlertTriangle } from 'lucide-react';

export default function Messages() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState('new');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (!loading && !user) router.push('/login'); }, [user, loading, router]);

  const load = useCallback(async () => {
    setBusy(true); setErr('');
    try {
      const r = await adminFetch('/api/admin/messages');
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || `Error ${r.status}`);
      setItems(j.items);
    } catch (e) { setErr(String(e.message || e)); }
    setBusy(false);
  }, []);
  useEffect(() => { if (user) load(); }, [user, load]);

  const setStatus = async (id, status) => {
    setItems((l) => l.map((m) => (m.id === id ? { ...m, status } : m)));
    await adminFetch(`/api/admin/messages?id=${id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ status }) });
  };
  const del = async (id) => {
    if (!window.confirm('Delete this message?')) return;
    setItems((l) => l.filter((m) => m.id !== id));
    await adminFetch(`/api/admin/messages?id=${id}`, { method: 'DELETE' });
  };

  if (loading || !user) return null;
  const shown = items.filter((m) => filter === 'all' || m.status === filter);
  const newCount = items.filter((m) => m.status === 'new').length;
  const chip = (k, label) => (
    <button key={k} onClick={() => setFilter(k)} className="text-xs font-semibold px-3 py-1.5 rounded-lg" style={{ background: filter === k ? '#DB333D' : '#DDE1EA', color: filter === k ? '#fff' : '#4B5563' }}>{label}</button>
  );

  return (
    <>
      <Head><title>Messages | Admin</title><meta name="robots" content="noindex" /></Head>
      <div className="light-ui" dir="ltr" style={{ background: '#FFFFFF', minHeight: '100vh' }}>
        <AdminNav />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
          <div className="flex flex-wrap items-center gap-3 mb-6">
            <h1 className="font-bold" style={{ fontFamily: 'Syne,sans-serif', fontSize: '1.5rem', color: '#000129' }}>Contact messages</h1>
            <div className="flex flex-wrap gap-2 flex-1">{chip('new', `New (${newCount})`)}{chip('handled', 'Handled')}{chip('all', `All (${items.length})`)}</div>
            <button onClick={load} disabled={busy} className="btn-ghost" style={{ padding: '6px 14px', fontSize: '0.95rem' }}><RefreshCw size={15} /> Refresh</button>
          </div>
          {err && <div className="mb-6 p-4 rounded-xl flex gap-3" style={{ background: '#FEF2F2', border: '1px solid #FCA5A5', color: '#7F1D1D' }}><AlertTriangle size={20} className="flex-shrink-0" /><span>{err}</span></div>}
          {!err && !busy && !shown.length && <p style={{ color: '#6B7280' }}>No messages here yet. Messages sent from the Contact form on the site appear here.</p>}
          <div className="space-y-4">
            {shown.map((m) => (
              <article key={m.id} className="p-5 rounded-xl" style={{ background: '#F7F7FA', border: `1px solid ${m.status === 'new' ? '#DB333D' : '#DDE1EA'}` }}>
                <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                  <div className="min-w-0">
                    <div className="font-bold break-words" style={{ color: '#000129' }}>{m.name} {m.status === 'new' && <span className="text-xs ml-1 px-2 py-0.5 rounded" style={{ background: '#DB333D', color: '#fff' }}>NEW</span>}</div>
                    <a href={`mailto:${m.email}`} className="text-sm break-all" style={{ color: '#DB333D' }}>{m.email}</a>
                  </div>
                  <div className="text-xs" style={{ color: '#6B7280' }}>{m.createdAt ? new Date(m.createdAt).toLocaleString() : ''}{m.locale ? ` · ${m.locale.toUpperCase()}` : ''}</div>
                </div>
                {m.service && <div className="text-xs mb-2" style={{ color: '#6B7280' }}>Service: {m.service}</div>}
                <p className="break-words" style={{ color: '#1F2937', whiteSpace: 'pre-wrap' }}>{m.message}</p>
                <div className="flex flex-wrap gap-2 mt-4">
                  <a href={`mailto:${m.email}?subject=${encodeURIComponent('Re: your message to stackaura.cc')}`} className="btn-ghost" style={{ padding: '6px 14px', fontSize: '0.95rem' }}><Mail size={15} /> Reply</a>
                  <button onClick={() => setStatus(m.id, m.status === 'new' ? 'handled' : 'new')} className="btn-ghost" style={{ padding: '6px 14px', fontSize: '0.95rem' }}><CheckCircle2 size={15} /> {m.status === 'new' ? 'Mark handled' : 'Mark new'}</button>
                  <button onClick={() => del(m.id)} aria-label="Delete" className="btn-ghost" style={{ padding: '6px 12px', color: '#9CA3AF' }}><Trash2 size={16} /></button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
