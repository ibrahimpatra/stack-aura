import Navbar from '../components/ui/Navbar';
import Footer from '../components/ui/Footer';
import SEOHead from '../components/ui/SEOHead';
import Hero from '../components/sections/Hero';
import Ticker from '../components/sections/Ticker';
import TechMarquee from '../components/sections/TechMarquee';
import ServicesSection from '../components/sections/ServicesSection';
import PlansSection from '../components/sections/PlansSection';
import AreasSection from '../components/sections/AreasSection';
import FaqSection from '../components/sections/FaqSection';
import HowItWorks from '../components/sections/HowItWorks';
import ProjectsSection from '../components/sections/ProjectsSection';
import AboutSection from '../components/sections/AboutSection';
import BlogPreview from '../components/sections/BlogPreview';
import ContactSection from '../components/sections/ContactSection';
import { useScrollReveal } from '../lib/useScrollReveal';
import { pageSEO, SITE } from '../lib/seo';
import { useT } from '../lib/i18n';

export default function Home({ projects, posts, projectClients, technologies }) {
  useScrollReveal();

  const { t, locale } = useT();
  const seo = pageSEO({ title: t('meta.home.title'), description: t('meta.home.description'), locale, projectClients,
    extraKeywords: t('services.items.web-development.keywords') });

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE.name,
    alternateName: 'Stackaura',
    url: SITE.url,
    inLanguage: ['en', 'ar'],
    publisher: { '@id': `${SITE.url}/#organization` },
  };

  return (
    <>
      <SEOHead {...seo} structuredData={structuredData} />
      <div style={{ background: '#000129' }}>
        <Navbar />
        <Hero />
        <Ticker />
        <AboutSection />
        <ServicesSection />
        <PlansSection />
        <HowItWorks />
        <TechMarquee technologies={technologies} />
        <AreasSection />
        <FaqSection />
        <ProjectsSection projects={projects} />
        <BlogPreview posts={posts} />
        <ContactSection />
        <Footer />
      </div>
    </>
  );
}

export async function getServerSideProps({ res }) {
  const { fetchList, iso } = await import('../lib/serverData');
  const { safeUrl } = await import('../lib/safeUrl');
  const { publicCache, degraded } = await import('../lib/cache');
  let technologies = [];
  try { const { getTaxonomy } = await import('../lib/taxonomy'); technologies = await getTaxonomy('technologies'); } catch {}

  const [pr, po] = await Promise.all([fetchList('projects', { max: 60 }), fetchList('posts', { max: 30 })]);
  if (pr.error || po.error) degraded(res); else publicCache(res, { s: 60, swr: 600 });

  // featured projects first (by `order`), then newest. Works even if `featured`/`order`/`createdAt` are missing.
  const projects = [...pr.items]
    .sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || (a.order ?? 999) - (b.order ?? 999))
    .slice(0, 4)
    .map((d) => ({ id: d.id, title: d.title || '', title_ar: d.title_ar || '', excerpt: d.excerpt || '', excerpt_ar: d.excerpt_ar || '', description: d.description || '', description_ar: d.description_ar || '', slug: d.slug || d.id, client: d.client || '', images: d.images || [], tags: d.tags || [], liveUrl: safeUrl(d.liveUrl) }));
  const projectClients = projects.map((p) => p.client).filter(Boolean);

  const posts = po.items.slice(0, 3).map((d) => ({ id: d.id, title: d.title || '', title_ar: d.title_ar || '', excerpt: d.excerpt || '', excerpt_ar: d.excerpt_ar || '', slug: d.slug || d.id, tag: (d.tags && d.tags[0]) || d.tag || 'Article', coverImage: d.coverImage || '', coverAlt: d.coverAlt || '', readTime: d.readTime || '', createdAt: iso(d.createdAt) }));

  return { props: { projects, posts, projectClients, technologies } };
}
