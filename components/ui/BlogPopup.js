import { useEffect, useState } from 'react';
import Link from 'next/link';
import { X, ArrowRight } from 'lucide-react';
import { useT, loc } from '../../lib/i18n';

const KEY = 'stackaura_blog_popup_seen';
const SKIP = /^\/(blog|admin|login|contact)/;

// A slim "New on the blog" bar that drops in once, a few seconds after a visitor lands. Closing it (or opening the post)
// remembers the post, so it only comes back when a newer article is published. Nothing blocks the page.
export default function BlogPopup({ path }) {
  const { t, locale } = useT();
  const [post, setPost] = useState(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (SKIP.test(path)) { setShow(false); return undefined; }
    let dead = false, timer, hide;
    (async () => {
      try {
        const r = await fetch('/api/latest-post');
        const { post: p } = await r.json();
        if (dead || !p || !p.slug) return;
        let seen = ''; try { seen = localStorage.getItem(KEY) || ''; } catch {}
        if (seen === p.slug) return;
        setPost(p);
        timer = setTimeout(() => { if (!dead) { setShow(true); hide = setTimeout(() => { if (!dead) setShow(false); }, 14000); } }, 6000);
      } catch {}
    })();
    return () => { dead = true; clearTimeout(timer); clearTimeout(hide); };
  }, [path]);

  const close = () => { setShow(false); try { localStorage.setItem(KEY, post?.slug || ''); } catch {} };
  if (!post || !show) return null;
  const title = loc(post, 'title', locale);
  if (!title) return null;
  return (
    <>
      <style>{`.blog-bar{position:fixed;z-index:85;top:88px;left:50%;transform:translateX(-50%);width:min(640px,calc(100vw - 24px));animation:blogbar .45s ease both}
      @media (max-width:1023px){.blog-bar{top:74px}}
      @keyframes blogbar{from{opacity:0;transform:translate(-50%,-14px)}to{opacity:1;transform:translate(-50%,0)}}
      @media (prefers-reduced-motion:reduce){.blog-bar{animation:none}}
      .blog-bar .bl{display:inline-block}
      @media (max-width:640px){.blog-bar .bl{display:none}}
      .blog-bar .bt{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}`}</style>
      <aside className="blog-bar" role="status" aria-label={t('blogPopup.label')}
        style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#000129', color: '#fff', borderRadius: 999, boxShadow: '0 8px 24px rgba(0,1,41,.28)', padding: '8px 8px 8px 16px' }}>
        <span className="bl" style={{ flex: 'none', background: '#DB333D', color: '#fff', font: '700 0.7rem IBM Plex Sans,sans-serif', letterSpacing: '0.1em', textTransform: 'uppercase', borderRadius: 999, padding: '4px 10px' }}>{t('blogPopup.label')}</span>
        <span className="bt" style={{ flex: 1, minWidth: 0, font: '600 0.92rem IBM Plex Sans,sans-serif' }}>{title}</span>
        <Link href={`/blog/${post.slug}`} onClick={close} className="font-bold" style={{ flex: 'none', background: '#fff', color: '#000129', borderRadius: 999, padding: '7px 14px', fontSize: '0.88rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          {t('blogPopup.read')} <ArrowRight size={14} className="flip-rtl" />
        </Link>
        <button onClick={close} aria-label={t('blogPopup.close')} style={{ flex: 'none', background: 'none', border: 0, cursor: 'pointer', color: '#C9CCEC', padding: 6, display: 'flex' }}><X size={16} /></button>
      </aside>
    </>
  );
}
