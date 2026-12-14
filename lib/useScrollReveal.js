import { useEffect } from 'react';

// Fades content in as it scrolls into view. Safety net: anything still hidden after a moment is shown anyway,
// so a missed observer event (or no IntersectionObserver) can never leave a page looking empty.
export function useScrollReveal() {
  useEffect(() => {
    const sel = '.reveal,.reveal-left,.reveal-right,.reveal-scale';
    const show = (el) => el.classList.add('visible');
    if (typeof IntersectionObserver === 'undefined') { document.querySelectorAll(sel).forEach(show); return undefined; }
    const obs = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && show(e.target)),
      { threshold: 0.05, rootMargin: '0px 0px -40px 0px' }
    );
    document.querySelectorAll(sel).forEach((el) => obs.observe(el));
    const t = setTimeout(() => document.querySelectorAll(sel).forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight + 200) show(el);
    }), 1200);
    return () => { clearTimeout(t); obs.disconnect(); };
  }, []);
}
