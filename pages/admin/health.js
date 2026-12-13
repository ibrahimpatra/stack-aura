import { useState, useEffect, useCallback } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useAuth } from '../../lib/AuthContext';
import { SITE } from '../../lib/seo';
import { adminFetch } from '../../lib/adminFetch';
import { ArrowLeft, CheckCircle2, XCircle, AlertTriangle, Loader2, RefreshCw } from 'lucide-react';

// A 1×1 transparent PNG, used for the upload test
const PNG = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0));

const RULES_HINT = 'Firebase Console → Firestore Database → Rules → paste the contents of firestore.rules from the project → Publish.';
const STORAGE_HINT = 'Firebase Console → Storage → Get started, then Rules → paste storage.rules → Publish. (Storage needs the pay-as-you-go plan.)';
const AI_HINT = 'Add GEMINI_API_KEY to the SERVER environment and redeploy. Vercel: Project → Settings → Environment Variables. Firebase Hosting: put it in a file named .env (not .env.local) in the project root, then deploy again. Get a key at aistudio.google.com/apikey.';

export default function Health() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [rows, setRows] = useState([]);
  const [running, setRunning] = useState(false);

  useEffect(() => { if (!loading && !user) router.push('/login'); }, [user, loading, router]);

  const run = useCallback(async () => {
    setRunning(true); setRows([]);
    const add = (r) => setRows((x) => [...x, r]);
    const err = (e) => `${e?.code ? e.code + ': ' : ''}${e?.message || e}`;

    add({ s: 'ok', t: 'Logged in', d: user?.email || 'yes' });
    add(process.env.NEXT_PUBLIC_ADMIN_EMAIL ? { s: 'ok', t: 'Admin email', d: 'Set. Make sure the same email is written in firestore.rules and storage.rules (isAdmin function), otherwise the database is not locked.' } : { s: 'bad', t: 'Admin email', d: 'NEXT_PUBLIC_ADMIN_EMAIL is not set: nobody can use the admin.', h: 'Set NEXT_PUBLIC_ADMIN_EMAIL to your login email in the environment and redeploy.' });

    const { db, storage } = await import('../../lib/firebase');
    if (!db) { add({ s: 'bad', t: 'Firebase connection', d: 'Not configured.', h: 'Fill in all NEXT_PUBLIC_FIREBASE_* values in your environment and redeploy.' }); setRunning(false); return; }
    add({ s: 'ok', t: 'Firebase connection', d: 'Configured.' });

    const { fetchList } = await import('../../lib/serverData');
    for (const col of ['projects', 'posts']) {
      const r = await fetchList(col, { retries: 0 });
      add(r.error ? { s: 'bad', t: `Read ${col}`, d: r.error, h: RULES_HINT } : { s: 'ok', t: `Read ${col}`, d: `${r.items.length} found` });
    }

    // write + delete test document
    try {
      const { doc, setDoc, deleteDoc, serverTimestamp } = await import('firebase/firestore');
      await setDoc(doc(db, 'taxonomy', '_healthcheck'), { at: serverTimestamp() });
      await deleteDoc(doc(db, 'taxonomy', '_healthcheck'));
      add({ s: 'ok', t: 'Save to database', d: 'Writing and deleting works. Adding projects and posts will work.' });
    } catch (e) { add({ s: 'bad', t: 'Save to database', d: err(e), h: RULES_HINT }); }

    // Cloudflare R2 uploads (preferred) through /api/upload, then served from your own domain
    try {
      const nm = `healthcheck-${Math.random().toString(36).slice(2, 8)}.png`;
      const up = await adminFetch(`/api/upload?name=${nm}`, { method: 'POST', headers: { 'content-type': 'image/png' }, body: new Blob([PNG], { type: 'image/png' }) });
      if (up.status === 501) add({ s: 'warn', t: 'Image uploads (Cloudflare R2)', d: 'R2 is not set up, so uploads use Firebase Storage.', h: 'In Vercel add R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, then redeploy.' });
      else if (!up.ok) add({ s: 'bad', t: 'Image uploads (Cloudflare R2)', d: `Upload failed (status ${up.status}).`, h: 'Check the 4 R2_ variables in Vercel and that the API token has Object Read & Write on this bucket.' });
      else {
        const g = await fetch(`/media/${nm}`);
        add(g.ok ? { s: 'ok', t: 'Image uploads (Cloudflare R2)', d: `Works. Pictures are served from ${SITE.url}/media/<name>. (A tiny test file ${nm} stays in the bucket; delete it any time.)` } : { s: 'bad', t: 'Image uploads (Cloudflare R2)', d: `Uploaded, but /media/${nm} returned ${g.status}.` });
      }
    } catch (e) { add({ s: 'bad', t: 'Image uploads (Cloudflare R2)', d: err(e) }); }

    // storage upload + own-domain image route
    if (!storage) add({ s: 'warn', t: 'Image storage', d: 'Firebase Storage is not available.', h: STORAGE_HINT });
    else {
      const name = `healthcheck-${Math.random().toString(36).slice(2, 8)}.png`;
      try {
        const { ref, uploadBytes, deleteObject } = await import('firebase/storage');
        const r = ref(storage, `media/${name}`);
        await uploadBytes(r, new Blob([PNG], { type: 'image/png' }), { contentType: 'image/png' });
        add({ s: 'ok', t: 'Image upload (Firebase Storage)', d: 'Works.' });
        try {
          const res = await fetch(`/media/${name}`);
          add(res.ok ? { s: 'ok', t: 'Images on your own domain', d: `/media/<name> works (status ${res.status}). Google will index images under ${SITE.url}.` } : { s: 'bad', t: 'Images on your own domain', d: `/media/<name> returned ${res.status}.`, h: 'Check NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET is set on the server, and that storage.rules is published.' });
        } catch (e) { add({ s: 'bad', t: 'Images on your own domain', d: err(e) }); }
        await deleteObject(r).catch(() => add({ s: 'warn', t: 'Image storage cleanup', d: `Could not delete the test file media/${name}. You can remove it in Firebase Console → Storage.` }));
      } catch (e) { add({ s: 'bad', t: 'Image upload (Firebase Storage)', d: err(e), h: STORAGE_HINT + ' Until then uploads fall back to ImgBB if a key is set.' }); }
    }

    // AI (admin-only calls: they carry your login token)
    try {
      const st = await (await adminFetch('/api/chat-status')).json();
      if (!st.configured) add({ s: 'bad', t: 'AI assistant: key', d: 'GEMINI_API_KEY is not available to the server.', h: AI_HINT });
      else if (st.lastGood === undefined) add({ s: 'warn', t: 'AI assistant: key', d: 'Key found, but the server did not accept your admin login for details.', h: 'Check NEXT_PUBLIC_ADMIN_EMAIL is set on the SERVER and equals the email you logged in with.' });
      else {
        add({ s: 'ok', t: 'AI assistant: key', d: 'Key found on the server.' });
        const tt = await (await adminFetch('/api/chat-status?test=1')).json();
        if (tt.ok) add({ s: 'ok', t: 'AI assistant: live test', d: `Answered using ${tt.model} in ${tt.ms} ms. ${tt.tried?.length > 1 ? 'Fell back after: ' + tt.tried.slice(0, -1).map((x) => `${x.model} (${x.status || 'timeout'})`).join(', ') : ''}` });
        else add({ s: 'bad', t: 'AI assistant: live test', d: `${tt.message || 'failed'}${tt.tried?.length ? '\n\nTried: ' + tt.tried.map((x) => `${x.model} → ${x.status || 'timeout'} ${x.message}`).join('\n') : ''}`, h: 'Details and the list of models your key can use: Admin → AI usage.' });
      }
    } catch (e) { add({ s: 'bad', t: 'AI assistant', d: err(e) }); }

    // site settings
    add(SITE.whatsapp === '96500000000' ? { s: 'warn', t: 'WhatsApp number', d: 'Still the placeholder number.', h: 'Set NEXT_PUBLIC_WHATSAPP to your real number (country code, no +), then redeploy.' } : { s: 'ok', t: 'WhatsApp number', d: `+${SITE.whatsapp}` });
    add({ s: 'ok', t: 'Website address', d: SITE.url });
    setRunning(false);
  }, [user]);

  useEffect(() => { if (user) run(); }, [user, run]);

  if (loading || !user) return null;
  const Icon = { ok: <CheckCircle2 size={22} style={{ color: '#059669' }} />, bad: <XCircle size={22} style={{ color: '#DC2626' }} />, warn: <AlertTriangle size={22} style={{ color: '#D97706' }} /> };

  return (
    <>
      <Head><title>System check | stackaura.cc Admin</title><meta name="robots" content="noindex" /></Head>
      <div className="light-ui" dir="ltr" style={{ background: '#FFFFFF', minHeight: '100vh' }}>
        <div className="px-6 py-4 flex items-center gap-3" style={{ background: '#F0EFF2', borderBottom: '1px solid #DDE1EA' }}>
          <Link href="/admin" className="flex items-center gap-1.5" style={{ color: '#4B5563' }}><ArrowLeft size={16} /> Dashboard</Link>
          <span style={{ color: '#9CA3AF' }}>|</span><span className="font-semibold" style={{ fontFamily: 'Syne,sans-serif', color: '#000129' }}>System check</span>
        </div>
        <div className="max-w-3xl mx-auto px-6 py-8">
          <div className="flex items-center justify-between mb-6 gap-4 flex-wrap">
            <p style={{ color: '#4B5563' }}>Tests login, database, image upload and the AI with real requests, and tells you how to fix anything that fails.</p>
            <button onClick={run} disabled={running} className="btn-primary" style={{ padding: '9px 20px', fontSize: '1rem' }}>{running ? <Loader2 size={17} className="animate-spin" /> : <RefreshCw size={17} />} Run again</button>
          </div>
          <div className="space-y-3">
            {rows.map((r, i) => (
              <div key={i} className="card p-4 flex gap-3" style={{ borderColor: r.s === 'bad' ? '#FCA5A5' : r.s === 'warn' ? '#FCD34D' : undefined }}>
                <div className="flex-shrink-0 mt-0.5">{Icon[r.s]}</div>
                <div className="min-w-0">
                  <div className="font-bold" style={{ color: '#000129' }}>{r.t}</div>
                  <div style={{ color: '#374151', whiteSpace: 'pre-line', wordBreak: 'break-word', fontSize: '0.98rem' }}>{r.d}</div>
                  {r.h && <div className="mt-2 p-3" style={{ background: '#FEF3C7', borderRadius: 6, color: '#78350F', fontSize: '0.95rem' }}><b>Fix: </b>{r.h}</div>}
                </div>
              </div>
            ))}
            {running && <div className="flex items-center gap-2" style={{ color: '#6B7280' }}><Loader2 size={18} className="animate-spin" /> Checking…</div>}
          </div>
        </div>
      </div>
    </>
  );
}
