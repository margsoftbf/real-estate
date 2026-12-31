import { GetServerSideProps } from 'next';
import { propertiesApi } from '@/lib/properties/api';
import { SITE_URL } from '@/lib/site';

const PAGE_SIZE = 50;
const MAX_PAGES = 100;
const STATIC_PATHS = ['', '/rent', '/buy'];

const findListingPaths = async (): Promise<string[]> => {
  const paths: string[] = [];

  for (let page = 1; page <= MAX_PAGES; page++) {
    const { data, meta } = await propertiesApi.findAll({
      page,
      limit: PAGE_SIZE,
      sortBy: 'createdAt:DESC',
    });
    paths.push(...data.map(({ slug }) => `/properties/${slug}`));

    if (page >= (meta.totalPages ?? 1)) break;
  }

  return paths;
};

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  const paths = [...STATIC_PATHS, ...(await findListingPaths())];
  const urls = paths.map((path) => `<url><loc>${SITE_URL}${path}</loc></url>`);

  res.setHeader('Content-Type', 'application/xml');
  res.setHeader('Cache-Control', 'public, s-maxage=3600');
  res.end(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`
  );

  return { props: {} };
};

export default function Sitemap() {
  return null;
}
