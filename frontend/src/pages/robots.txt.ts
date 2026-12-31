import { GetServerSideProps } from 'next';
import { SITE_URL } from '@/lib/site';

const PRIVATE_PATHS = [
  '/admin',
  '/api/',
  '/dashboard',
  '/landlord/',
  '/saved',
  '/settings',
  '/*?*',
];

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  res.setHeader('Content-Type', 'text/plain');
  res.end(
    [
      'User-agent: *',
      ...PRIVATE_PATHS.map((path) => `Disallow: ${path}`),
      '',
      `Sitemap: ${SITE_URL}/sitemap.xml`,
      '',
    ].join('\n')
  );

  return { props: {} };
};

export default function Robots() {
  return null;
}
