import type { GetServerSidePropsContext } from 'next';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { propertiesApi } from '@/lib/properties/api';
import { getServerSideProps } from '@/pages/sitemap.xml';

vi.mock('@/lib/properties/api', () => ({
  propertiesApi: { findAll: vi.fn() },
}));

const readSitemap = async (): Promise<string> => {
  const res = { setHeader: vi.fn(), end: vi.fn() };
  await getServerSideProps({ res } as unknown as GetServerSidePropsContext);

  return res.end.mock.calls[0][0];
};

const mockPages = (...pages: string[][]) => {
  vi.mocked(propertiesApi.findAll).mockImplementation(
    async ({ page = 1 } = {}) =>
      ({
        data: pages[page - 1].map((slug) => ({ slug })),
        meta: { totalPages: pages.length },
      }) as Awaited<ReturnType<typeof propertiesApi.findAll>>
  );
};

describe('sitemap', () => {
  beforeEach(() => vi.resetAllMocks());

  it('lists listings from every page', async () => {
    mockPages(['loft', 'villa'], ['studio']);

    const sitemap = await readSitemap();

    ['/rent', '/properties/loft', '/properties/studio'].forEach((path) =>
      expect(sitemap).toContain(`${path}</loc>`)
    );
    expect(propertiesApi.findAll).toHaveBeenCalledTimes(2);
  });

  it('keeps the static pages when there are no listings', async () => {
    mockPages([]);

    await expect(readSitemap()).resolves.toContain('/buy</loc>');
  });
});
