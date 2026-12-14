import { useEffect, useRef } from 'react';
import { useT } from '../../lib/i18n';

// Mobile-only line above the navbar: the red part is how far the reader has come,
// the dark part is how much page is left. Updates via transform (no re-renders).
export default function ScrollProgress() {
  const bar = useRef(null);
  const { isAr } = useT();
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = document.documentElement;
      const max = el.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      if (bar.current) bar.current.style.transform = `scaleX(${p})`;
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <div aria-hidden="true" className="md:hidden" style={{ position: 'fixed', top: 0, left: 0, right: 0, height: 4, zIndex: 70, background: '#2A2B2F', pointerEvents: 'none' }}>
      <div ref={bar} style={{ height: '100%', background: '#DB333D', transformOrigin: isAr ? 'right' : 'left', transform: 'scaleX(0)', willChange: 'transform' }} />
    </div>
  );
}
