import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { inquiriesApi } from '@/lib/inquiries/api';
import { InquiryStatus, LandlordInquiryDto } from '@/lib/inquiries/types';
import { createLandlordInquiry } from '@/test/factories';
import { renderWithProviders } from '@/test/renderWithProviders';
import LandlordInquiries from './LandlordInquiries';

vi.mock('@/lib/inquiries/api', () => ({
  inquiriesApi: { findForLandlord: vi.fn(), updateStatus: vi.fn() },
}));

let inquiries: LandlordInquiryDto[];

const findStatusSelect = (sender: string) =>
  screen.findByLabelText(`Status of the message from ${sender}`);

const changeStatus = async (sender: string, status: InquiryStatus) =>
  fireEvent.change(await findStatusSelect(sender), {
    target: { value: status },
  });

describe('LandlordInquiries', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    inquiries = [
      createLandlordInquiry(),
      createLandlordInquiry({
        id: 'inquiry-2',
        senderName: 'Ewa',
        status: InquiryStatus.CLOSED,
      }),
    ];
    vi.mocked(inquiriesApi.findForLandlord).mockImplementation(
      async ({ page, limit, status }) => {
        const matching = inquiries.filter(
          (inquiry) => !status || inquiry.status === status
        );

        return {
          data: matching.slice((page - 1) * limit, page * limit),
          meta: {
            currentPage: page,
            itemsPerPage: limit,
            totalPages: Math.ceil(matching.length / limit),
          },
          links: { current: '' },
        };
      }
    );
    vi.mocked(inquiriesApi.updateStatus).mockImplementation(
      async (id, status) => {
        inquiries = inquiries.map((inquiry) =>
          inquiry.id === id ? { ...inquiry, status } : inquiry
        );
      }
    );
  });

  it('shows the message with links to the listing and a reply', async () => {
    inquiries = [createLandlordInquiry({ senderEmail: 'a?bcc=b@example.com' })];
    renderWithProviders(<LandlordInquiries />);

    expect(await screen.findByText('Is parking included?')).toBeInTheDocument();
    expect(screen.getByText('Sent 1/1/2026')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Sunny flat, Krakow' })
    ).toHaveAttribute('href', '/properties/sunny-flat');
    expect(
      screen.getByRole('link', { name: 'Reply by email to Piotr' })
    ).toHaveAttribute(
      'href',
      'mailto:a%3Fbcc%3Db@example.com?subject=Re%3A%20Sunny%20flat'
    );
  });

  it('shows only the title of a hidden listing', async () => {
    const { property } = createLandlordInquiry();
    inquiries = [
      createLandlordInquiry({ property: { ...property, isActive: false } }),
    ];
    renderWithProviders(<LandlordInquiries />);

    const title = await screen.findByText('Sunny flat, Krakow');
    expect(title.closest('a')).toBeNull();
  });

  it('changes the status of a message', async () => {
    renderWithProviders(<LandlordInquiries />);
    await changeStatus('Piotr', InquiryStatus.ANSWERED);

    expect(
      await screen.findByText('Message marked as answered')
    ).toBeInTheDocument();
    expect(inquiriesApi.updateStatus).toHaveBeenCalledExactlyOnceWith(
      'inquiry-1',
      InquiryStatus.ANSWERED
    );
    const select = await findStatusSelect('Piotr');
    await waitFor(() => expect(select).toBeEnabled());
    expect(select).toHaveValue(InquiryStatus.ANSWERED);
  });

  it('restores the status when the change fails', async () => {
    vi.mocked(inquiriesApi.updateStatus).mockRejectedValue({
      code: 90001,
      message: 'Inquiry not found',
    });
    renderWithProviders(<LandlordInquiries />);
    await changeStatus('Piotr', InquiryStatus.ANSWERED);

    expect(await screen.findByText('Inquiry not found')).toBeInTheDocument();
    const select = await findStatusSelect('Piotr');
    await waitFor(() => expect(select).toBeEnabled());
    expect(select).toHaveValue(InquiryStatus.NEW);
  });

  it('filters by status', async () => {
    renderWithProviders(<LandlordInquiries />);
    await screen.findByText('Piotr');
    fireEvent.click(screen.getByRole('button', { name: 'Closed' }));

    expect(await screen.findByText('Ewa')).toBeInTheDocument();
    expect(screen.queryByText('Piotr')).not.toBeInTheDocument();
  });

  it('goes back a page when the last message leaves it', async () => {
    inquiries = Array.from({ length: 11 }, (_, index) =>
      createLandlordInquiry({
        id: `inquiry-${index}`,
        senderName: `Sender ${index}`,
      })
    );
    renderWithProviders(<LandlordInquiries />);
    fireEvent.click(await screen.findByRole('button', { name: 'New' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Next page' }));
    await changeStatus('Sender 10', InquiryStatus.CLOSED);

    expect(await screen.findByText('Sender 0')).toBeInTheDocument();
    expect(screen.queryByText('Sender 10')).not.toBeInTheDocument();
  });

  it('tells the owner when there are no messages', async () => {
    inquiries = [];
    renderWithProviders(<LandlordInquiries />);

    expect(await screen.findByText('No messages found.')).toBeInTheDocument();
  });

  it('offers a retry when the list fails to load', async () => {
    vi.mocked(inquiriesApi.findForLandlord).mockRejectedValueOnce(
      new Error('down')
    );
    renderWithProviders(<LandlordInquiries />);
    fireEvent.click(await screen.findByRole('button', { name: 'Try Again' }));

    expect(await screen.findByText('Piotr')).toBeInTheDocument();
  });
});
