import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { applicationsApi } from '@/lib/applications/api';
import {
  ApplicationStatus,
  TenantApplicationDto,
} from '@/lib/applications/types';
import { createTenantApplication } from '@/test/factories';
import { renderWithProviders } from '@/test/renderWithProviders';
import TenantApplications from './TenantApplications';

vi.mock('@/lib/applications/api', () => ({
  applicationsApi: { findForTenant: vi.fn(), withdraw: vi.fn() },
}));

let applications: TenantApplicationDto[];

const setStatus = (status: ApplicationStatus) => {
  applications = [createTenantApplication({ status })];
};

const openDialog = async () => {
  fireEvent.click(await screen.findByRole('button', { name: 'Withdraw' }));

  return within(screen.getByText('Withdraw application').closest('.relative')!);
};

const withdraw = async () => {
  const dialog = await openDialog();
  fireEvent.click(dialog.getByRole('button', { name: 'Withdraw' }));
};

const expectNoWithdrawButton = () =>
  waitFor(() =>
    expect(
      screen.queryByRole('button', { name: 'Withdraw' })
    ).not.toBeInTheDocument()
  );

describe('TenantApplications', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setStatus(ApplicationStatus.PENDING);
    vi.mocked(applicationsApi.findForTenant).mockImplementation(
      async ({ page, limit }) => ({
        data: applications,
        meta: { currentPage: page, itemsPerPage: limit, totalPages: 1 },
        links: { current: '' },
      })
    );
    vi.mocked(applicationsApi.withdraw).mockImplementation(async () =>
      setStatus(ApplicationStatus.WITHDRAWN)
    );
  });

  it('withdraws an application after confirmation', async () => {
    renderWithProviders(<TenantApplications />);
    await withdraw();

    expect(
      await screen.findByText('Application withdrawn')
    ).toBeInTheDocument();
    expect(applicationsApi.withdraw).toHaveBeenCalledExactlyOnceWith(
      'my-application'
    );
    expect(await screen.findByText('withdrawn')).toBeInTheDocument();
    await expectNoWithdrawButton();
  });

  it('takes no space for a landlord who has not applied for anything', async () => {
    applications = [];
    renderWithProviders(<TenantApplications isHiddenWhenEmpty />);
    await waitFor(() =>
      expect(applicationsApi.findForTenant).toHaveBeenCalledOnce()
    );

    expect(screen.queryByText('My applications')).not.toBeInTheDocument();
  });

  it('lets a landlord withdraw an own application', async () => {
    renderWithProviders(<TenantApplications isHiddenWhenEmpty />);
    await withdraw();

    expect(await screen.findByText('withdrawn')).toBeInTheDocument();
  });

  it('keeps the application when the dialog is cancelled', async () => {
    renderWithProviders(<TenantApplications />);
    const dialog = await openDialog();
    fireEvent.click(dialog.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByText('Withdraw application')).not.toBeInTheDocument();
    expect(applicationsApi.withdraw).not.toHaveBeenCalled();
  });

  it('shows why the withdrawal failed and the current status', async () => {
    vi.mocked(applicationsApi.withdraw).mockImplementation(() => {
      setStatus(ApplicationStatus.ACCEPTED);
      return Promise.reject({
        code: 409,
        message: 'Application is not pending',
      });
    });
    renderWithProviders(<TenantApplications />);
    await withdraw();

    expect(
      await screen.findByText('Application is not pending')
    ).toBeInTheDocument();
    expect(await screen.findByText('accepted')).toBeInTheDocument();
    await expectNoWithdrawButton();
  });

  it.each([
    ApplicationStatus.ACCEPTED,
    ApplicationStatus.REJECTED,
    ApplicationStatus.WITHDRAWN,
  ])('cannot withdraw when the application is %s', async (status) => {
    setStatus(status);
    renderWithProviders(<TenantApplications />);

    expect(await screen.findByText(status)).toBeInTheDocument();
    await expectNoWithdrawButton();
  });

  it('links to the listing only while it is public', async () => {
    const { property } = createTenantApplication();
    applications = [
      createTenantApplication(),
      createTenantApplication({
        slug: 'accepted-application',
        status: ApplicationStatus.ACCEPTED,
        property: { ...property, title: 'Rented flat', isActive: false },
      }),
    ];
    renderWithProviders(<TenantApplications />);

    expect(
      await screen.findByRole('link', { name: 'Sunny flat' })
    ).toHaveAttribute('href', '/properties/sunny-flat');
    expect(screen.getByText('Rented flat').closest('a')).toBeNull();
  });
});
