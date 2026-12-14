import Link from 'next/link';
import { waLink } from '../../lib/whatsapp';
import Navbar from '../../components/ui/Navbar';
import Footer from '../../components/ui/Footer';
import SEOHead from '../../components/ui/SEOHead';
import ImageCarousel from '../../components/ui/ImageCarousel';
import ContactSection from '../../components/sections/ContactSection';
import TechPill from '../../components/ui/TechPill';
import { normImages, absUrl } from '../../lib/media';
import { useT, loc } from '../../lib/i18n';
import { useScrollReveal } from '../../lib/useScrollReveal';
import { pageSEO, SITE } from '../../lib/seo';
import { seoOverrides } from '../../lib/seoFields';
import { ArrowLeft, ExternalLink, Github, CheckCircle2, Calendar, Tag } from 'lucide-react';

function formatDate(ts, locale = 'en') {
  if (!ts) return '';
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleDateString(locale === 'ar' ? 'ar-KW' : 'en-US', { year: 'numeric', month: 'long' });
}

export default function ProjectPage({ project: rawProject }) {
  useScrollReveal();
  const { t, locale } = useT();
  const isAr = locale === 'ar';

  if (!rawProject) return (
    <div style={{ background: 'var(--bg)', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="text-center">
        <p className="text-xl mb-4" style={{ fontFamily: 'Syne,sans-serif', color: 'var(--ink)' }}>{isAr ? 'المشروع غير موجود' : 'Project not found'}</p>
        <Link href="/projects" style={{ color: '#DB333D' }}>{locale === 'ar' ? 'كل المشاريع' : 'All Projects'}</Link>
      </div>
    </div>
  );

  const project = { ...rawProject, title: loc(rawProject, 'title', locale) || rawProject.title, excerpt: loc(rawProject, 'excerpt', locale) || rawProject.excerpt, description: loc(rawProject, 'description', locale) || rawProject.description };

  const ov = seoOverrides(rawProject, locale);
  const plainDesc = (project.description || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160);
  const seo = pageSEO({
    title: ov.title || `${project.title}${project.client ? ` — ${project.client}` : ''}`,
    description: ov.description || project.excerpt || plainDesc || `${project.title} — a project by stackaura.cc.`,
    path: `/projects/${project.slug}`,
    locale,
    extraKeywords: [
      ...ov.keywords,
      project.client ? `${project.client} website` : '',
      project.client ? `${project.client} web development` : '',
      ...(project.tags || []),
      'web development case study', 'stackaura digital project',
    ].filter(Boolean),
    ogImage: project.images?.[0] ? absUrl(normImages(project.images)[0].src) : undefined,
  });

  // Rich structured data for the project — helps surface in search
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: project.title,
    description: ov.description || project.excerpt || plainDesc,
    creator: { '@type': 'Organization', name: SITE.name, url: SITE.url },
    ...(project.client && { contributor: { '@type': 'Organization', name: project.client } }),
    ...(project.liveUrl && { url: project.liveUrl }),
    ...(project.images?.length && { image: normImages(project.images).map((im) => ({ '@type': 'ImageObject', contentUrl: absUrl(im.src), url: absUrl(im.src), name: im.title || im.alt || project.title, caption: im.caption || im.alt || project.title, description: im.alt || project.title, creator: { '@type': 'Organization', name: SITE.name }, representativeOfPage: false })) }),
    keywords: [...ov.keywords, ...(project.tags || [])].join(', '),
  };

  return (
    <>
      <SEOHead {...seo} structuredData={structuredData} />
      <div style={{ background: 'var(--bg)', minHeight: '100vh' }}>
        <Navbar />

        <section className="light" style={{ background: 'var(--bg)' }}>
        <div className="max-w-5xl mx-auto px-6 pt-32 pb-16">
          {/* Back */}
          <Link href="/projects" className="inline-flex items-center gap-2 text-sm mb-8 reveal"
            style={{ color: 'var(--body)', fontFamily: 'IBM Plex Sans,sans-serif' }}>
            <ArrowLeft size={15} />{' '}{t('projects.all2')}
          </Link>

          {/* Header */}
          <div className="mb-8 reveal delay-1">
            {project.client && (
              <div className="flex items-center gap-2 mb-3">
                <span className="text-xs px-2 py-1 rounded-md" style={{ background: 'rgba(219,51,61,0.1)', color: '#DB333D', fontFamily: 'IBM Plex Sans,sans-serif' }}>
                  Client: {project.client}
                </span>
              </div>
            )}
            <h1 className="font-bold mb-3" style={{ fontFamily: 'Syne,sans-serif', fontSize: 'clamp(2rem,5vw,3rem)', color: 'var(--ink)', lineHeight: 1.15 }}>
              {project.title}
            </h1>
            {project.excerpt && (
              <p className="text-lg" style={{ color: 'var(--body)', fontFamily: 'IBM Plex Sans,sans-serif', lineHeight: 1.7 }}>
                {project.excerpt}
              </p>
            )}
          </div>

          {/* Meta bar */}
          <div className="flex flex-wrap items-center gap-4 mb-8 pb-6 reveal delay-2" style={{ borderBottom: '1px solid var(--line)' }}>
            {project.tags?.map((t) => <TechPill key={t} name={t} />)}
            {project.date && <span className="flex items-center gap-1 text-xs" style={{ color: 'var(--mute)', fontFamily: 'IBM Plex Sans,sans-serif' }}><Calendar size={11} />{project.date}</span>}
            <div className="flex gap-3 ml-auto">
              {project.liveUrl && (
                <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className="btn-primary text-xs px-4 py-2">
                  <ExternalLink size={13} /> Live Site
                </a>
              )}
              {project.githubUrl && (
                <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost text-xs px-4 py-2">
                  <Github size={13} /> Code
                </a>
              )}
            </div>
          </div>

          {/* Carousel */}
          {project.images?.length > 0 && (
            <div className="mb-12 reveal">
              <ImageCarousel images={project.images} title={project.title} />
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
            {/* Content */}
            <div className="lg:col-span-2">
              {project.description && (
                <div className="prose-custom mb-10 reveal" dangerouslySetInnerHTML={{ __html: project.description }} />
              )}

              {/* Features */}
              {project.features?.length > 0 && (
                <div className="mb-8 reveal delay-1">
                  <h2 className="font-bold mb-4" style={{ fontFamily: 'Syne,sans-serif', fontSize: '1.3rem', color: 'var(--ink)' }}>{t('projects.features')}</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {project.features.map((f) => (
                      <div key={f} className="flex items-start gap-2.5 p-3 rounded-xl" style={{ background: 'var(--bg2)', border: '1px solid var(--line)' }}>
                        <CheckCircle2 size={14} style={{ color: '#DB333D', flexShrink: 0, marginTop: 1 }} />
                        <span className="text-sm" style={{ color: 'var(--body)', fontFamily: 'IBM Plex Sans,sans-serif' }}>{f}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Results */}
              {project.results?.length > 0 && (
                <div className="mb-8 reveal delay-2">
                  <h2 className="font-bold mb-4" style={{ fontFamily: 'Syne,sans-serif', fontSize: '1.3rem', color: 'var(--ink)' }}>{t('projects.results')}</h2>
                  <div className="space-y-3">
                    {project.results.map((r) => (
                      <div key={r} className="flex items-start gap-2.5 p-4 rounded-xl" style={{ background: 'rgba(219,51,61,0.05)', border: '1px solid rgba(219,51,61,0.15)' }}>
                        <CheckCircle2 size={15} style={{ color: '#DB333D', flexShrink: 0, marginTop: 1 }} />
                        <span className="text-sm" style={{ color: 'var(--body)', fontFamily: 'IBM Plex Sans,sans-serif' }}>{r}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Sidebar */}
            <div className="reveal-right">
              <div className="card p-6 mb-6" style={{ position: 'sticky', top: '100px' }}>
                <h3 className="font-bold mb-4 text-sm" style={{ fontFamily: 'Syne,sans-serif', color: 'var(--ink)' }}>{t('projects.details')}</h3>
                <div className="space-y-3">
                  {project.client && (
                    <div>
                      <span className="text-xs" style={{ color: 'var(--mute)', fontFamily: 'IBM Plex Sans,sans-serif' }}>{t('common.clientLabel')}</span>
                      <p className="text-sm font-medium" style={{ color: 'var(--body)', fontFamily: 'IBM Plex Sans,sans-serif' }}>{project.client}</p>
                    </div>
                  )}
                  {project.date && (
                    <div>
                      <span className="text-xs" style={{ color: 'var(--mute)', fontFamily: 'IBM Plex Sans,sans-serif' }}>{isAr ? 'تاريخ الإنجاز' : 'Completed'}</span>
                      <p className="text-sm font-medium" style={{ color: 'var(--body)', fontFamily: 'IBM Plex Sans,sans-serif' }}>{project.date}</p>
                    </div>
                  )}
                  {project.tags?.length > 0 && (
                    <div>
                      <span className="text-xs mb-2 block" style={{ color: 'var(--mute)', fontFamily: 'IBM Plex Sans,sans-serif' }}>{t('projects.tech')}</span>
                      <div className="flex flex-wrap gap-1.5">
                        {project.tags.map((t) => <TechPill key={t} name={t} />)}
                      </div>
                    </div>
                  )}
                </div>
                <div className="h-px my-5" style={{ background: 'var(--line)' }} />
                <a href={waLink(t('wa.msg'))} target="_blank" rel="noopener noreferrer" className="btn-primary w-full justify-center">{isAr ? 'أبي مشروع مثله' : 'Build Something Similar'}</a>
              </div>
            </div>
          </div>

          {/* Nav between projects */}
          <div className="mt-16 pt-8 flex items-center justify-between reveal" style={{ borderTop: '1px solid var(--line)' }}>
            <Link href="/projects" className="btn-ghost"><ArrowLeft size={15} className="flip-rtl" /> {t('projects.all2')}</Link>
            <a href={waLink(t('wa.msg'))} target="_blank" rel="noopener noreferrer" className="btn-primary">{t('common.quote')}</a>
          </div>
        </div>
        </section>

        <ContactSection />
        <Footer />
      </div>
    </>
  );
}

export async function getServerSideProps({ params, res }) {
  const { slug } = params;
  let cleanHtml = (h) => String(h || '').replace(/<[^>]*>/g, ' ');   // safe fallback if the sanitizer cannot load: text only, never raw HTML
  try { cleanHtml = (await import('../../lib/safe')).cleanHtml; } catch (e) { console.error('[project page] sanitizer failed to load:', e?.message); }
  const { safeUrl } = await import('../../lib/safeUrl');
  const { publicCache, failed, plain } = await import('../../lib/cache');
  try {
    const { db } = await import('../../lib/firebase');
    if (!db) { failed(res); return { props: { project: null } }; }   // temporary problem → Google retries later
    const { collection, getDocs, getDoc, doc, query, where, limit } = await import('firebase/firestore');
    let d = null;
    try {
      const snap = await getDocs(query(collection(db, 'projects'), where('slug', '==', slug), limit(1)));
      if (!snap.empty) d = snap.docs[0];
      else { const byId = await getDoc(doc(db, 'projects', slug)); if (byId.exists()) d = byId; }   // entries saved without a slug use their id
    } catch (qe) {
      // the filtered query failed: read the whole list (the same call the /projects page uses, which works) and pick the project here
      console.error('[project page] query failed, using list fallback:', slug, qe?.code, qe?.message);
      const all = await getDocs(collection(db, 'projects'));
      d = all.docs.find((x) => x.data().slug === slug || x.id === slug) || null;
    }
    if (!d) return { notFound: true };                                                              // really missing → real 404
    const data = d.data();
    const project = {
      id: d.id,
      metaTitle: data.metaTitle || '',
      metaDescription: data.metaDescription || '',
      metaTitle_ar: data.metaTitle_ar || '',
      metaDescription_ar: data.metaDescription_ar || '',
      keywords: Array.isArray(data.keywords) ? data.keywords : [],
      
      title: data.title || '', title_ar: data.title_ar || '',
      slug: data.slug || slug,
      client: data.client || '',
      excerpt: data.excerpt || '', excerpt_ar: data.excerpt_ar || '',
      description: cleanHtml(data.description || ''), description_ar: cleanHtml(data.description_ar || ''),
      images: data.images || [],
      tags: data.tags || [],
      features: data.features || [],
      results: data.results || [],
      liveUrl: safeUrl(data.liveUrl),
      githubUrl: safeUrl(data.githubUrl),
      featured: data.featured || false,
      date: data.createdAt?.toDate?.()?.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) || '',
    };
    publicCache(res, { s: 60, swr: 600 });
    return { props: { project: plain(project) } };
  } catch (e) { console.error('[project page]', slug, e?.code, e?.message, String(e?.stack || '').split('\n').slice(0, 3).join(' | ')); failed(res); return { props: { project: null } }; }
}
