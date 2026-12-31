import { fireEvent, screen, waitFor } from '@testing-library/react';
import { SessionContextValue, useSession } from 'next-auth/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { inquiriesApi } from '@/lib/inquiries/api';
import { userApi } from '@/lib/user/api';
import { createProperty } from '@/test/factories';
import { renderWithProviders } from '@/test/renderWithProviders';
import { UserInfo } from '@/types/types';
import InquiryForm from './InquiryForm';

vi.mock('next-auth/react', () => ({ useSession: vi.fn(), signOut: vi.fn() }));
vi.mock('@/lib/inquiries/api', () => ({ inquiriesApi: { create: vi.fn() } }));
vi.mock('@/lib/user/api', () => ({ userApi: { getUserInfo: vi.fn() } }));

const signIn = (user: Partial<UserInfo>) => {
  vi.mocked(useSession).mockReturnValue({
    status: 'authenticated',
    data: { accessToken: 'token' },
  } as SessionContextValue);
  vi.mocked(userApi.getUserInfo).mockResolvedValue(user as UserInfo);
};

const renderForm = () =>
  renderWithProviders(<InquiryForm property={createProperty()} />);

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

const send = () =>
  fireEvent.click(screen.getByRole('button', { name: 'Send message' }));

describe('InquiryForm', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(useSession).mockReturnValue({
      status: 'unauthenticated',
      data: null,
    } as SessionContextValue);
    vi.mocked(inquiriesApi.create).mockResolvedValue();
  });

  it('sends the question of a visitor', async () => {
    renderForm();
    type('Name', ' Piotr ');
    type('Email', 'piotr@example.com');
    type('Message', 'Is parking included?');
    send();

    expect(await screen.findByRole('status')).toHaveTextContent('Message sent');
    expect(inquiriesApi.create).toHaveBeenCalledExactlyOnceWith({
      propertySlug: 'sunny-flat',
      senderName: 'Piotr',
      senderEmail: 'piotr@example.com',
      message: 'Is parking included?',
    });
  });

  it('asks for the missing details', async () => {
    renderForm();
    type('Email', 'piotr');
    type('Message', '   ');
    send();

    expect(await screen.findByText('Name is required')).toBeInTheDocument();
    expect(
      screen.getByText('Please enter a valid email address')
    ).toBeInTheDocument();
    expect(screen.getByText('Message is required')).toBeInTheDocument();
    expect(inquiriesApi.create).not.toHaveBeenCalled();
  });

  it('suggests the name and email of a signed-in user', async () => {
    signIn({
      firstName: 'Piotr',
      lastName: 'Kowalski',
      email: 'piotr@example.com',
    });
    renderForm();

    expect(await screen.findByLabelText('Name')).toHaveValue('Piotr Kowalski');
    expect(screen.getByLabelText('Email')).toHaveValue('piotr@example.com');
    type('Name', 'Peter');
    type('Message', 'Is parking included?');
    send();

    await waitFor(() =>
      expect(inquiriesApi.create).toHaveBeenCalledExactlyOnceWith({
        propertySlug: 'sunny-flat',
        senderName: 'Peter',
        senderEmail: 'piotr@example.com',
        message: 'Is parking included?',
      })
    );
  });

  it('is hidden from the owner of the listing', async () => {
    signIn({
      firstName: 'Anna',
      lastName: 'Nowak',
      email: 'owner@example.com',
    });
    renderForm();

    await waitFor(() =>
      expect(screen.queryByText('Ask the owner')).not.toBeInTheDocument()
    );
  });

  it('keeps the message when sending fails', async () => {
    vi.mocked(inquiriesApi.create).mockRejectedValue({
      code: 50001,
      message: 'Property not found',
    });
    renderForm();
    type('Name', 'Piotr');
    type('Email', 'piotr@example.com');
    type('Message', 'Is parking included?');
    send();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Property not found'
    );
    expect(screen.getByLabelText('Message')).toHaveValue(
      'Is parking included?'
    );
    expect(screen.getByRole('button', { name: 'Send message' })).toBeEnabled();
  });
});
