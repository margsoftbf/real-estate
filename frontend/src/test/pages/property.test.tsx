import { ServerResponse } from 'node:http';
import { GetServerSidePropsContext } from 'next';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/contexts/ToastContext';
import { propertiesApi } from '@/lib/properties/api';
import PropertyPage, { getServerSideProps } from '@/pages/properties/[slug]';
import { createProperty } from '@/test/factories';

vi.mock('next-auth/react', () => ({
  useSession: () => ({ status: 'unauthenticated' }),
}));
vi.mock('@/lib/properties/api', () => ({
  propertiesApi: {
    findBySlug: vi.fn(),
    findByType: vi.fn(() => new Promise(() => {})),
  },
}));
vi.mock('@/components/features/landing/Header', () => ({
  default: () => null,
}));
vi.mock('@/components/shared/LocationMap', () => ({ default: () => null }));

const loadPage = async () => {
  const res = { statusCode: 200 } as ServerResponse;
  const result = await getServerSideProps({
    params: { slug: 'sunny-flat' },
    res,
  } as unknown as GetServerSidePropsContext);

  return { result, statusCode: res.statusCode };
};

describe('property page', () => {
  beforeEach(() => {
    vi.mocked(propertiesApi.findBySlug).mockReset();
  });

  it('passes the listing to the page', async () => {
    const property = createProperty();
    vi.mocked(propertiesApi.findBySlug).mockResolvedValue(property);

    expect(await loadPage()).toEqual({
      result: { props: { property } },
      statusCode: 200,
    });
  });

  it.each([50_001, 404])('is not found for the error code %i', async (code) => {
    vi.mocked(propertiesApi.findBySlug).mockRejectedValue({
      code,
      message: 'Property not found',
    });

    expect((await loadPage()).result).toEqual({ notFound: true });
  });

  it.each([{ code: 502, message: 'Bad Gateway' }, new Error('fetch failed')])(
    'responds with 500 when the API fails: %j',
    async (error) => {
      vi.mocked(propertiesApi.findBySlug).mockRejectedValue(error);

      expect(await loadPage()).toEqual({
        result: { props: { property: null } },
        statusCode: 500,
      });
    }
  );

  it('starts an empty application form after moving to another listing', () => {
    const client = new QueryClient();
    const createPage = (slug: string) => (
      <QueryClientProvider client={client}>
        <ToastProvider>
          <PropertyPage property={createProperty({ slug, title: slug })} />
        </ToastProvider>
      </QueryClientProvider>
    );
    const { rerender } = render(createPage('first'));
    fireEvent.change(screen.getByLabelText('Message (optional)'), {
      target: { value: 'Is parking included?' },
    });

    rerender(createPage('second'));

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'second'
    );
    expect(screen.getByLabelText('Message (optional)')).toHaveValue('');
  });

  it('explains that the listing could not be loaded', () => {
    render(<PropertyPage property={null} />);

    expect(screen.getByText('Failed to load property')).toBeInTheDocument();
  });
});
