import { useEffect, useState } from 'react';
import Link from 'next/link';
import { X, ArrowRight } from 'lucide-react';
import { useT, loc } from '../../lib/i18n';

const KEY = 'stackaura_blog_popup_seen';
const SKIP = /^\/(blog|admin|login|contact)/;

// A small "New on the blog" card that slides in once, a few seconds after a visitor lands. Closing it (or opening the post)
// remembers the post, so it only comes back when a newer article is published. Nothing blocks the page.
export default function BlogPopup({ path }) {
  const { t, locale } = useT();
  const [post, setPost] = useState(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (SKIP.test(path)) { setShow(false); return undefined; }
    let dead = false, timer;
    (async () => {
      try {
        const r = await fetch('/api/latest-post');
        const { post: p } = await r.json();
        if (dead || !p || !p.slug) return;
        let seen = ''; try { seen = localStorage.getItem(KEY) || ''; } catch {}
        if (seen === p.slug) return;
        setPost(p);
        timer = setTimeout(() => { if (!dead) setShow(true); }, 9000);
      } catch {}
    })();
    return () => { dead = true; clearTimeout(timer); };
  }, [path]);

  const close = () => { setShow(false); try { localStorage.setItem(KEY, post?.slug || ''); } catch {} };
  if (!post || !show) return null;
  const title = loc(post, 'title', locale);
  if (!title) return null;
  return (
    <>
      <style>{`.blog-pop{position:fixed;z-index:85;inset-inline-start:16px;bottom:16px;width:min(360px,calc(100vw - 32px));animation:blogpop .5s cubic-bezier(.2,.9,.3,1.2) both}
      @media (max-width:640px){.blog-pop{bottom:150px}}
      @keyframes blogpop{from{opacity:0;transform:translateY(30px) scale(.96)}to{opacity:1;transform:none}}
      @media (prefers-reduced-motion:reduce){.blog-pop{animation:none}}`}</style>
      <aside className="blog-pop" role="complementary" aria-label={t('blogPopup.label')}
        style={{ background: '#fff', border: '2px solid #DADADF', borderRadius: 8, boxShadow: '6px 6px 0 #DB333D', padding: '16px 18px', color: '#000129' }}>
        <button onClick={close} aria-label={t('blogPopup.close')} style={{ position: 'absolute', top: 8, insetInlineEnd: 8, background: 'none', border: 0, cursor: 'pointer', color: '#6B7280', padding: 6 }}><X size={18} /></button>
        <div style={{ font: '700 0.78rem IBM Plex Sans,sans-serif', letterSpacing: '0.14em', textTransform: 'uppercase', color: '#DB333D', marginBottom: 6 }}>{t('blogPopup.label')}</div>
        <div style={{ font: '800 1.12rem/1.3 Syne,sans-serif', paddingInlineEnd: 22 }}>{title}</div>
        <Link href={`/blog/${post.slug}`} onClick={close} className="inline-flex items-center gap-2 font-bold" style={{ marginTop: 12, color: '#DB333D', fontSize: '1rem' }}>
          {t('blogPopup.read')} <ArrowRight size={16} className="flip-rtl" />
        </Link>
      </aside>
    </>
  );
}
