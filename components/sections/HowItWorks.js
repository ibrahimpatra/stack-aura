import Link from 'next/link';
import { waLink } from '../../lib/whatsapp';
import { ArrowRight } from 'lucide-react';
import { useT } from '../../lib/i18n';

export default function HowItWorks() {
  const { t } = useT();
  return (
    <section id="how-it-works" className="py-24 px-6 relative z-10 deco-host overflow-hidden" style={{ background: 'var(--bg)' }}>
      <div className="deco-bg stripes" aria-hidden="true" /><div className="deco-bg deco-circle" aria-hidden="true" />
      <div className="max-w-7xl mx-auto">
        <div className="mb-14 reveal">
          <div className="section-label mb-4">{t('how.label')}</div>
          <h2 className="font-extrabold" style={{ fontFamily: 'Syne,sans-serif', fontSize: 'clamp(1.8rem,3.6vw,2.7rem)', color: 'var(--ink)', letterSpacing: '-0.02em' }}>{t('how.title')}</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 relative">
          <div className="hidden md:block absolute" style={{ insetInline: '8%', top: 54, borderTop: '3px dashed #C4C6CC' }} />
          {t('how.steps').map((s, i) => (
            <div key={i} className={`relative reveal delay-${i + 1}`}>
              <div className="font-extrabold mb-5 inline-block px-3 mono-num" style={{ fontSize: '5.2rem', lineHeight: 1, color: 'transparent', WebkitTextStroke: '3px #DB333D', background: 'var(--bg)' }}>0{i + 1}</div>
              <h3 className="font-bold mb-3" style={{ fontFamily: 'Syne,sans-serif', color: 'var(--ink)', fontSize: '1.55rem' }}>{s.title}</h3>
              <p style={{ color: 'var(--body)', fontSize: '1.15rem', lineHeight: 1.75 }}>{s.desc}</p>
            </div>
          ))}
        </div>
        <div className="mt-14 reveal"><a href={waLink(t('wa.msg'))} target="_blank" rel="noopener noreferrer" className="btn-primary">{t('how.cta')} <ArrowRight size={20} className="flip-rtl" /></a></div>
      </div>
    </section>
  );
}
