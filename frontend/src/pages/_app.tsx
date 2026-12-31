import type { AppProps } from 'next/app';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { SessionProvider } from 'next-auth/react';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import '@/styles/globals.css';
import Head from 'next/head';
import { SessionQueryProvider } from '@/contexts/SessionQueryProvider';
import { ToastProvider } from '@/contexts/ToastContext';
import ToastContainer from '@/components/ui/Toast/ToastContainer';
import { PageLoading } from '@/components/ui/Loading';

export default function App({
  Component,
  pageProps: { session, ...pageProps },
}: AppProps) {
  const router = useRouter();
  const [isPageLoading, setIsPageLoading] = useState(false);

  useEffect(() => {
    const handleRouteChangeStart = (
      _url: string,
      { shallow }: { shallow: boolean }
    ) => setIsPageLoading(!shallow);
    const handleRouteChangeComplete = () => setIsPageLoading(false);
    const handleRouteChangeError = () => setIsPageLoading(false);

    router.events.on('routeChangeStart', handleRouteChangeStart);
    router.events.on('routeChangeComplete', handleRouteChangeComplete);
    router.events.on('routeChangeError', handleRouteChangeError);

    return () => {
      router.events.off('routeChangeStart', handleRouteChangeStart);
      router.events.off('routeChangeComplete', handleRouteChangeComplete);
      router.events.off('routeChangeError', handleRouteChangeError);
    };
  }, [router.events]);

  return (
    <>
      <Head>
        <title>RentSmart - Find Your Perfect Property</title>
        <meta
          name="description"
          content="Homes for rent and sale. Filter by price, city and features, then apply to the owner online."
        />
        <meta
          name="keywords"
          content="real estate, property, rent, buy, sell, apartments, houses, homes, rental properties, property search, property management"
        />
        <meta name="author" content="RentSmart" />
        <meta name="robots" content="index, follow" />
        <meta name="language" content="en" />
        <meta name="revisit-after" content="7 days" />

        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin=""
        />
        <meta httpEquiv="Content-Language" content="en" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      </Head>

      <SessionProvider session={session}>
        <ToastProvider>
          <SessionQueryProvider>
            <Component {...pageProps} />
            {isPageLoading && (
              <div
                role="status"
                aria-label="Loading page"
                className="fixed inset-0 z-[9999] bg-white/80"
              >
                <PageLoading />
              </div>
            )}
            <ReactQueryDevtools initialIsOpen={false} />
          </SessionQueryProvider>
          <ToastContainer />
        </ToastProvider>
      </SessionProvider>
    </>
  );
}
