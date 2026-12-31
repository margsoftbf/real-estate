import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { SessionContextValue, useSession } from 'next-auth/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { applicationsApi } from '@/lib/applications/api';
import { userApi } from '@/lib/user/api';
import { createProperty, createUser } from '@/test/factories';
import { UserRole } from '@/types/types';
import ApplicationForm from './ApplicationForm';

vi.mock('next-auth/react', () => ({ useSession: vi.fn(), signOut: vi.fn() }));
vi.mock('@/lib/applications/api', () => ({
  applicationsApi: { createAsVisitor: vi.fn(), createAsTenant: vi.fn() },
}));
vi.mock('@/lib/user/api', () => ({ userApi: { getUserInfo: vi.fn() } }));

const property = createProperty({ slug: 'flat-krakow' });

const mockSession = (status: SessionContextValue['status']) =>
  vi.mocked(useSession, { partial: true }).mockReturnValue({ status });

const renderForm = (
  status: SessionContextValue['status'] = 'unauthenticated'
) => {
  mockSession(status);
  const client = new QueryClient();
  const form = (
    <QueryClientProvider client={client}>
      <ApplicationForm property={property} />
    </QueryClientProvider>
  );
  const { rerender } = render(form);

  return {
    changeSession: (nextStatus: SessionContextValue['status']) => {
      mockSession(nextStatus);
      rerender(
        <QueryClientProvider client={client}>
          <ApplicationForm property={property} />
        </QueryClientProvider>
      );
    },
  };
};

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

const send = () =>
  fireEvent.click(screen.getByRole('button', { name: 'Send application' }));

describe('ApplicationForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(applicationsApi.createAsVisitor).mockResolvedValue();
    vi.mocked(applicationsApi.createAsTenant).mockResolvedValue();
  });

  it.each([
    ['is hidden from the owner of the listing', property.owner.email, 0],
    ['is shown to another user', 'piotr@example.com', 1],
  ])('%s', async (_, email, formCount) => {
    vi.mocked(useSession).mockReturnValue({
      status: 'authenticated',
      data: { accessToken: 'token' },
    } as SessionContextValue);
    vi.mocked(userApi.getUserInfo).mockResolvedValue({
      ...createUser(UserRole.LANDLORD),
      email,
    });
    render(
      <QueryClientProvider client={new QueryClient()}>
        <ApplicationForm property={property} />
      </QueryClientProvider>
    );

    expect(
      screen.queryByRole('button', { name: 'Send application' })
    ).not.toBeInTheDocument();
    await waitFor(() => {
      expect(
        screen.queryAllByRole('button', { name: 'Send application' })
      ).toHaveLength(formCount);
      expect(screen.queryAllByText('Apply for this property')).toHaveLength(
        formCount
      );
    });
  });

  it('describes the message field with its error', async () => {
    renderForm('authenticated');
    type('Message (optional)', 'a'.repeat(2001));
    send();

    await waitFor(() =>
      expect(
        screen.getByLabelText('Message (optional)')
      ).toHaveAccessibleDescription('Message is too long')
    );
    expect(applicationsApi.createAsTenant).not.toHaveBeenCalled();
  });

  it('sends only the filled fields of a visitor', async () => {
    renderForm();
    type('Name', 'Anna Nowak');
    type('Email', 'anna@example.com');
    send();

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Application sent'
    );
    expect(applicationsApi.createAsVisitor).toHaveBeenCalledWith({
      propertySlug: 'flat-krakow',
      applicantName: 'Anna Nowak',
      applicantEmail: 'anna@example.com',
    });
  });

  it('asks a visitor for contact details', async () => {
    renderForm();
    type('Name', '   ');
    type('Email', 'anna');
    send();

    expect(await screen.findByText('Name is required')).toBeInTheDocument();
    expect(
      screen.getByText('Please enter a valid email address')
    ).toBeInTheDocument();
    expect(applicationsApi.createAsVisitor).not.toHaveBeenCalled();
  });

  it('uses the account of a signed-in user', async () => {
    renderForm('authenticated');

    expect(screen.queryByLabelText('Email')).not.toBeInTheDocument();
    type('Message (optional)', 'Is parking included?');
    type('Preferred move-in date (optional)', '2027-02-01');
    send();

    await waitFor(() =>
      expect(applicationsApi.createAsTenant).toHaveBeenCalledWith({
        propertySlug: 'flat-krakow',
        message: 'Is parking included?',
        preferredMoveInDate: '2027-02-01',
      })
    );
    expect(applicationsApi.createAsVisitor).not.toHaveBeenCalled();
  });

  it('waits with the form until the session is known', () => {
    const { changeSession } = renderForm('loading');

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();

    changeSession('authenticated');

    expect(screen.getByLabelText('Message (optional)')).toBeInTheDocument();
  });

  it('keeps the entered text when the session changes', () => {
    const { changeSession } = renderForm('authenticated');
    type('Message (optional)', 'Is parking included?');

    changeSession('loading');
    changeSession('unauthenticated');

    expect(screen.getByLabelText('Message (optional)')).toHaveValue(
      'Is parking included?'
    );
  });

  it.each([
    ['unauthenticated', 'createAsVisitor', 'Application already exists'],
    [
      'authenticated',
      'createAsTenant',
      'You cannot apply for your own property',
    ],
  ] as const)(
    'shows why the application was not accepted when %s',
    async (status, method, message) => {
      vi.mocked(applicationsApi[method]).mockRejectedValue({
        code: 80002,
        message,
      });
      renderForm(status);
      if (status === 'unauthenticated') {
        type('Name', 'Anna Nowak');
        type('Email', 'anna@example.com');
      }
      send();

      expect(await screen.findByRole('alert')).toHaveTextContent(message);
      expect(
        screen.getByRole('button', { name: 'Send application' })
      ).toBeEnabled();
    }
  );
});
