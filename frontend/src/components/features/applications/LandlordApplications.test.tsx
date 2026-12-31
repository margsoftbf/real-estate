import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ToastContainer from '@/components/ui/Toast/ToastContainer';
import { ToastProvider } from '@/contexts/ToastContext';
import { applicationsApi } from '@/lib/applications/api';
import {
  ApplicationStatus,
  LandlordApplicationDto,
} from '@/lib/applications/types';
import { propertyQueryKeys } from '@/lib/properties/query-keys';
import { PropertyType } from '@/types/properties';
import LandlordApplications from './LandlordApplications';

vi.mock('@/lib/applications/api', () => ({
  applicationsApi: {
    findForLandlord: vi.fn(),
    updateStatus: vi.fn(),
    endRental: vi.fn(),
  },
}));

let applications: LandlordApplicationDto[];

const createApplication = (
  slug: string,
  status: ApplicationStatus
): LandlordApplicationDto => ({
  slug,
  status,
  applicantName: slug,
  applicantEmail: `${slug}@example.com`,
  applicantPhone: null,
  isCurrentRenter: false,
  message: null,
  preferredMoveInDate: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  property: {
    slug: 'flat',
    type: PropertyType.RENT,
    title: 'Flat',
    city: 'Krakow',
    price: 1000,
    isActive: true,
  },
});

const renderPage = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <LandlordApplications />
        <ToastContainer />
      </ToastProvider>
    </QueryClientProvider>
  );

  return client;
};

const decide = async (applicant: string, decision: string) => {
  const row = (await screen.findByText(applicant)).closest('li')!;
  fireEvent.click(within(row).getByRole('button', { name: decision }));
};

const confirm = (decision: string) =>
  fireEvent.click(
    within(
      screen.getByText(`${decision} application`).closest('.relative')!
    ).getByRole('button', { name: decision })
  );

describe('LandlordApplications', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    applications = [
      createApplication('anna', ApplicationStatus.PENDING),
      createApplication('piotr', ApplicationStatus.REJECTED),
    ];
    vi.mocked(applicationsApi.findForLandlord).mockImplementation(
      async ({ page, limit, status }) => ({
        data: applications.filter(
          (application) => !status || application.status === status
        ),
        meta: { currentPage: page, itemsPerPage: limit, totalPages: 1 },
        links: { current: '' },
      })
    );
    vi.mocked(applicationsApi.updateStatus).mockImplementation(
      async (slug, status) => {
        applications = applications.map((application) =>
          application.slug === slug ? { ...application, status } : application
        );
      }
    );
  });

  it('accepts an application after confirmation', async () => {
    renderPage();
    await decide('anna', 'Accept');
    expect(applicationsApi.updateStatus).not.toHaveBeenCalled();
    confirm('Accept');

    expect(await screen.findByText('Application accepted')).toBeInTheDocument();
    expect(applicationsApi.updateStatus).toHaveBeenCalledWith(
      'anna',
      ApplicationStatus.ACCEPTED
    );
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Accept' })
      ).not.toBeInTheDocument()
    );
  });

  it('speaks about a sale for a home that is for sale', async () => {
    const pending = createApplication('anna', ApplicationStatus.PENDING);
    const accepted = createApplication('piotr', ApplicationStatus.ACCEPTED);
    const property = { ...pending.property, type: PropertyType.SELL };
    applications = [
      { ...pending, property },
      { ...accepted, property, isCurrentRenter: true },
    ];
    renderPage();

    await decide('anna', 'Accept');
    expect(screen.getByRole('dialog')).toHaveTextContent('marked as sold');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    await decide('piotr', 'Cancel sale');
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Cancel sale',
      })
    );
    expect(await screen.findByText(/^Sale cancelled/)).toBeInTheDocument();
  });

  it('ends a rental after confirmation', async () => {
    applications = [
      {
        ...createApplication('anna', ApplicationStatus.ACCEPTED),
        isCurrentRenter: true,
      },
    ];
    renderPage();
    await decide('anna', 'End rental');
    expect(applicationsApi.endRental).not.toHaveBeenCalled();
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'End rental',
      })
    );

    expect(await screen.findByText(/^Rental ended/)).toBeInTheDocument();
    expect(applicationsApi.endRental).toHaveBeenCalledWith('anna');
  });

  it('refreshes the public lists after a decision', async () => {
    const publicList = propertyQueryKeys.byType('rent', { page: 1 });
    const client = renderPage();
    client.setQueryData(publicList, []);
    await decide('anna', 'Accept');
    confirm('Accept');

    await screen.findByText('Application accepted');
    expect(client.getQueryState(publicList)?.isInvalidated).toBe(true);
  });

  it('links to the listing only while it is public', async () => {
    const { property, ...hidden } = createApplication(
      'piotr',
      ApplicationStatus.ACCEPTED
    );
    applications = [
      createApplication('anna', ApplicationStatus.PENDING),
      {
        ...hidden,
        property: { ...property, title: 'Rented', isActive: false },
      },
    ];
    renderPage();

    expect(
      await screen.findByRole('link', { name: 'Flat, Krakow' })
    ).toHaveAttribute('href', '/properties/flat');
    expect(screen.getByText('Rented, Krakow').closest('a')).toBeNull();
  });

  it('does not let an address add fields to the email', async () => {
    applications = [
      {
        ...createApplication('anna', ApplicationStatus.PENDING),
        applicantEmail: 'a?bcc=b@example.com',
      },
    ];
    renderPage();

    expect(
      await screen.findByRole('link', { name: 'a?bcc=b@example.com' })
    ).toHaveAttribute('href', 'mailto:a%3Fbcc%3Db@example.com');
  });

  it.each([
    ApplicationStatus.ACCEPTED,
    ApplicationStatus.REJECTED,
    ApplicationStatus.WITHDRAWN,
  ])('allows no decision when the application is %s', async (status) => {
    applications = [createApplication('piotr', status)];
    renderPage();
    const row = (await screen.findByText('piotr')).closest('li')!;

    expect(within(row).getByText(status)).toBeInTheDocument();
    expect(within(row).queryByRole('button')).not.toBeInTheDocument();
  });

  it('shows why a decision failed', async () => {
    vi.mocked(applicationsApi.updateStatus).mockRejectedValue({
      code: 80005,
      message: 'Property already has a current renter',
    });
    renderPage();
    await decide('anna', 'Accept');
    confirm('Accept');

    expect(
      await screen.findByText('Property already has a current renter')
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Accept' })).toBeEnabled();
  });

  it('filters by status', async () => {
    renderPage();
    await screen.findByText('anna');
    fireEvent.click(screen.getByRole('button', { name: 'Rejected' }));

    expect(await screen.findByText('piotr')).toBeInTheDocument();
    expect(screen.queryByText('anna')).not.toBeInTheDocument();
  });

  it('offers a retry when the list fails to load', async () => {
    vi.mocked(applicationsApi.findForLandlord).mockRejectedValueOnce(
      new Error('down')
    );
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Try Again' }));

    expect(await screen.findByText('anna')).toBeInTheDocument();
  });
});
