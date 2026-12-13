/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  trailingSlash: false,
  // English at /, Arabic at /ar  (one domain = shared SEO strength). No automatic redirects by browser language.
  i18n: { locales: ['en', 'ar'], defaultLocale: 'en', localeDetection: false },
  images: {
    domains: ['i.ibb.co', 'images.unsplash.com', 'firebasestorage.googleapis.com', 'i.imgur.com'],
  },
  async rewrites() {
    // Nice own-domain image URLs: /media/my-photo.webp
    return [
      { source: '/media/:name', destination: '/api/media/:name' },
      // the sitemap is a plain API response (full control of Content-Type), served at the normal sitemap URLs
      { source: '/sitemap.xml', destination: '/api/sitemap' },
      { source: '/sitemap-0.xml', destination: '/api/sitemap' },
      { source: '/server-sitemap.xml', destination: '/api/sitemap' },
    ];
  },
  async headers() {
    return [
      { source: '/images/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
      { source: '/tech/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
    ];
  },
};
module.exports = nextConfig;
