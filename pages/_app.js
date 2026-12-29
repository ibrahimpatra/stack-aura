import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { AuthProvider } from '../lib/AuthContext';
import ErrorGuard from '../components/ui/ErrorGuard';
import ChatWidget from '../components/ui/ChatWidget';
import WhatsAppButton from '../components/ui/WhatsAppButton';
import BlogPopup from '../components/ui/BlogPopup';
import '../styles/globals.css';

const PRIVATE = /^\/(admin|login)/;

export default function App({ Component, pageProps }) {
  const router = useRouter();
  const locale = router.locale || 'en';

  // keep <html lang dir> right after client-side language switches
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
  }, [locale]);

  // a page-data request that fails during client-side navigation → load the page normally (full reload) instead of a crash
  useEffect(() => {
    const onErr = (err, url) => { if (!err?.cancelled && typeof url === 'string') window.location.href = url; };
    router.events.on('routeChangeError', onErr);
    return () => router.events.off('routeChangeError', onErr);
  }, [router.events]);

  return (
    <ErrorGuard resetKey={router.asPath}>
      <AuthProvider>
        <Component {...pageProps} />
        {!PRIVATE.test(router.pathname) && <><WhatsAppButton /><ChatWidget /><BlogPopup path={router.pathname} /></>}
      </AuthProvider>
    </ErrorGuard>
  );
}
