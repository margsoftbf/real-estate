import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/contexts/ToastContext';
import { propertiesApi } from '@/lib/properties/api';
import { createProperty } from '@/test/factories';
import {
  PropertyPublicDto,
  PropertyType,
} from '@/types/properties/public-types';
import PropertyPageLayout from './PropertyPageLayout';

vi.mock('next-auth/react', () => ({
  useSession: () => ({ status: 'unauthenticated' }),
}));
vi.mock('@/lib/properties/api', () => ({
  propertiesApi: { findByType: vi.fn() },
}));
vi.mock('@/components/shared/LocationMap', () => ({ default: () => null }));

const mockProperties = (properties: PropertyPublicDto[]) =>
  vi.mocked(propertiesApi.findByType).mockResolvedValue({
    data: properties,
    meta: { itemsPerPage: 4 },
    links: { current: '' },
  });

const renderLayout = (property = createProperty()) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ToastProvider>
        <PropertyPageLayout property={property} />
      </ToastProvider>
    </QueryClientProvider>
  );

const findSimilarTitles = async () => {
  const heading = await screen.findByText('Similar listings');
  const titles = heading.parentElement?.querySelectorAll('h3') ?? [];

  return Array.from(titles, ({ textContent }) => textContent);
};

describe('PropertyPageLayout', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockProperties([]);
  });

  it('has one application form for all screen sizes', () => {
    renderLayout();

    expect(screen.getAllByLabelText('Message (optional)')).toHaveLength(1);
  });

  it('keeps the message of the question apart from the application', () => {
    renderLayout();

    expect(screen.getByLabelText('Message')).not.toBe(
      screen.getByLabelText('Message (optional)')
    );
  });

  it.each([
    [PropertyType.RENT, 'rent'],
    [PropertyType.SELL, 'buy'],
  ])('looks for similar listings of the type "%s"', (type, searchType) => {
    renderLayout(createProperty({ type }));

    expect(propertiesApi.findByType).toHaveBeenCalledExactlyOnceWith(
      searchType,
      { page: 1, limit: 4 }
    );
  });

  it('leaves out the viewed listing', async () => {
    mockProperties([
      createProperty(),
      createProperty({ slug: 'other', title: 'Other' }),
    ]);
    renderLayout();

    expect(await findSimilarTitles()).toEqual(['Other']);
  });

  it('shows at most three similar listings', async () => {
    mockProperties(
      ['1', '2', '3', '4'].map((slug) => createProperty({ slug, title: slug }))
    );
    renderLayout();

    expect(await findSimilarTitles()).toEqual(['1', '2', '3']);
  });

  it('does not show features of a similar listing equal to zero', async () => {
    mockProperties([
      createProperty({
        slug: 'other',
        title: 'Other',
        features: { bedrooms: 0, bathrooms: 0, area: 0 },
      }),
    ]);
    renderLayout();

    await findSimilarTitles();

    expect(screen.queryByText('0')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Other/ })).toHaveTextContent(
      /Krakow, Poland$/
    );
  });
});
