import { useState, useEffect, useCallback } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useAuth } from '../../lib/AuthContext';
import { adminFetch } from '../../lib/adminFetch';
import { ArrowLeft, RefreshCw, Loader2, CheckCircle2, XCircle, Clock, List } from 'lucide-react';

const when = (ms) => (ms ? new Date(ms).toLocaleTimeString() : '');

// Admin → AI usage: every Gemini call (model, time, result, fallback), cooldowns, the model list your key can use.
export default function AiUsage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [models, setModels] = useState(null);

  useEffect(() => { if (!loading && !user) router.push('/login'); }, [user, loading, router]);

  const load = useCallback(async (withModels) => {
    setBusy(true); setErr('');
    try {
      const r = await adminFetch(`/api/ai-usage${withModels ? '?models=1' : ''}`);
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Could not load');
      setD(j); if (withModels) setModels(j.available || []);
    } catch (e) { setErr(e.message); }
    setBusy(false);
  }, []);
  useEffect(() => { if (user) load(false); }, [user, load]);

  if (loading || !user) return null;
  const inUse = d?.lastGood;

  return (
    <>
      <Head><title>AI usage | stackaura.cc Admin</title><meta name="robots" content="noindex" /></Head>
      <div className="light-ui" dir="ltr" style={{ background: '#FFFFFF', minHeight: '100vh' }}>
        <div className="px-6 py-4 flex items-center gap-3" style={{ background: '#F0EFF2', borderBottom: '1px solid #DDE1EA' }}>
          <Link href="/admin" className="flex items-center gap-1.5" style={{ color: '#4B5563' }}><ArrowLeft size={16} /> Dashboard</Link>
          <span style={{ color: '#9CA3AF' }}>|</span><span className="font-semibold" style={{ fontFamily: 'Syne,sans-serif', color: '#000129' }}>AI usage</span>
        </div>
        <div className="max-w-5xl mx-auto px-6 py-8 space-y-6">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <p style={{ color: '#4B5563' }}>Every call to Google Gemini: which model answered, how long it took, and whether a fallback was used. Slow or retired models show up here before visitors notice.</p>
            <div className="flex gap-2">
              <button onClick={() => load(false)} disabled={busy} className="btn-ghost" style={{ padding: '8px 16px' }}>{busy ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />} Refresh</button>
              <button onClick={() => load(true)} disabled={busy} className="btn-primary" style={{ padding: '8px 16px' }}><List size={16} /> Models available</button>
            </div>
          </div>
          {err && <div className="p-4" style={{ background: '#FEF2F2', border: '1px solid #FCA5A5', color: '#7F1D1D', borderRadius: 8 }}>{err}</div>}

          {d && (<>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                ['API key', d.configured ? 'Set' : 'MISSING'],
                ['Answering model', inUse || '—'],
                ['Calls today (this server)', `${d.day} / ${d.dailyCap}`],
                ['Pinned model (GEMINI_MODEL)', d.envModels?.length ? d.envModels.join(', ') : 'none'],
              ].map(([k, v]) => (
                <div key={k} className="card p-4"><div style={{ color: '#6B7280', fontSize: '0.9rem' }}>{k}</div><div className="font-bold" style={{ color: '#000129', wordBreak: 'break-word' }}>{v}</div></div>
              ))}
            </div>

            {d.lastError && <div className="p-4" style={{ background: '#FEF3C7', color: '#78350F', borderRadius: 8 }}><b>Last failure ({when(d.lastError.at)}): </b>{d.lastError.tried?.map((t) => `${t.model} → ${t.status || 'timeout/network'} ${t.message}`).join(' · ')}</div>}

            {d.cooldowns?.length > 0 && (
              <div className="card p-5">
                <h2 className="font-bold mb-2 flex items-center gap-2" style={{ color: '#000129' }}><Clock size={18} /> Skipped for now</h2>
                {d.cooldowns.map((c) => <div key={c.model} style={{ color: '#374151' }}>{c.model}: {c.kind === 'retired' ? 'not found (retired?), skipped' : 'busy or slow, skipped'} for {c.secondsLeft}s more</div>)}
              </div>
            )}

            {models && (
              <div className="card p-5">
                <h2 className="font-bold mb-2" style={{ color: '#000129' }}>Models your key can call right now</h2>
                {models.length === 0 ? <p style={{ color: '#6B7280' }}>Google returned no list. Check the key.</p> : (
                  <div className="flex flex-wrap gap-2">{models.map((m) => <span key={m} style={{ padding: '4px 10px', borderRadius: 6, background: m === inUse ? '#DB333D' : '#E5E7EE', color: m === inUse ? '#fff' : '#1F2937', fontSize: '0.95rem' }}>{m}{m === inUse ? '  ← in use' : ''}</span>)}</div>
                )}
                <p className="mt-3" style={{ color: '#6B7280', fontSize: '0.92rem' }}>If the model in use is missing here, set GEMINI_MODEL to one of these names.</p>
              </div>
            )}

            <div className="card p-5 overflow-x-auto">
              <h2 className="font-bold mb-3" style={{ color: '#000129' }}>Per model</h2>
              <table style={{ width: '100%', color: '#1F2937', fontSize: '0.98rem' }}>
                <thead><tr style={{ textAlign: 'left', color: '#6B7280' }}><th>Model</th><th>Calls</th><th>OK</th><th>Avg time</th><th>Last result</th></tr></thead>
                <tbody>{d.perModel.length === 0 ? <tr><td colSpan={5} style={{ color: '#6B7280', padding: '8px 0' }}>No calls yet on this server instance.</td></tr> : d.perModel.map((m) => (
                  <tr key={m.model} style={{ borderTop: '1px solid #E5E7EE' }}><td style={{ padding: '6px 8px 6px 0' }}>{m.model}</td><td>{m.calls}</td><td>{m.ok}</td><td>{m.avgMs != null ? `${m.avgMs} ms` : '—'}</td><td>{m.lastStatus === 200 ? 'ok' : `${m.lastStatus || 'timeout'} ${m.lastMessage}`}</td></tr>
                ))}</tbody>
              </table>
            </div>

            <div className="card p-5 overflow-x-auto">
              <h2 className="font-bold mb-3" style={{ color: '#000129' }}>Recent calls</h2>
              <table style={{ width: '100%', color: '#1F2937', fontSize: '0.95rem' }}>
                <thead><tr style={{ textAlign: 'left', color: '#6B7280' }}><th>Time</th><th></th><th>Model</th><th>Took</th><th>Used fallback</th><th>From</th><th>Detail</th></tr></thead>
                <tbody>{d.recent.map((u, i) => (
                  <tr key={i} style={{ borderTop: '1px solid #E5E7EE' }}>
                    <td style={{ padding: '5px 8px 5px 0' }}>{when(u.at)}</td>
                    <td>{u.ok ? <CheckCircle2 size={16} style={{ color: '#059669' }} /> : <XCircle size={16} style={{ color: '#DC2626' }} />}</td>
                    <td>{u.model}</td><td style={{ color: u.ms > 8000 ? '#B91C1C' : undefined }}>{u.ms} ms</td><td>{u.fallback ? 'yes' : 'no'}</td><td>{u.source}</td><td style={{ wordBreak: 'break-word' }}>{u.ok ? '' : `${u.status || 'timeout'} ${u.message}`}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
            <p style={{ color: '#6B7280', fontSize: '0.9rem' }}>{d.note}</p>
          </>)}
        </div>
      </div>
    </>
  );
}
