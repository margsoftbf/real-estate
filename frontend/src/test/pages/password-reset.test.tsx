import { ReactNode, StrictMode } from 'react';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { signOut } from 'next-auth/react';
import { useRouter } from 'next/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authApi } from '@/lib/auth/api';
import ForgotPasswordPage from '@/pages/forgot-password';
import LoginPage from '@/pages/login';
import ResetPasswordPage from '@/pages/reset-password';
import { renderWithProviders } from '@/test/renderWithProviders';

vi.mock('next-auth/react', () => ({ signOut: vi.fn(), signIn: vi.fn() }));
vi.mock('next/router', () => ({ useRouter: vi.fn() }));
vi.mock('next/head', () => ({
  default: ({ children }: { children: ReactNode }) => children,
}));
vi.mock('@/lib/auth/api', () => ({
  authApi: { forgotPassword: vi.fn(), resetPassword: vi.fn() },
}));
vi.mock('@/components/features/landing/Header', () => ({
  default: () => null,
}));
vi.mock('@/components/login/PropertyLoginSidebar', () => ({
  default: () => null,
}));

const TOKEN = 'header.pay-load.sign_ature';
const NEW_TOKEN = 'header.new-pay-load.sign_ature';
const INVALID_LINK = 'This link is no longer valid, request a new one';
const replace = vi.fn();

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

const press = (name: string) =>
  fireEvent.click(screen.getByRole('button', { name }));

const getRobots = () =>
  document.querySelector('meta[name="robots"]')?.getAttribute('content');

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(useRouter, { partial: true }).mockReturnValue({
    query: {},
    replace,
  });
});

describe('Login page', () => {
  it.each([
    ['password-changed', /^Password changed/],
    ['registration-success', /^Registration successful/],
  ])('explains why it was opened after "%s"', (message, text) => {
    vi.mocked(useRouter, { partial: true }).mockReturnValue({
      query: { message },
      replace,
    });
    renderWithProviders(<LoginPage />);

    expect(screen.getByText(text)).toBeInTheDocument();
  });

  it('links to the password recovery', () => {
    renderWithProviders(<LoginPage />);

    expect(
      screen.getByRole('link', { name: 'Forgot password?' })
    ).toHaveAttribute('href', '/forgot-password');
  });
});

describe('Forgot password page', () => {
  const requestLink = (email: string) => {
    renderWithProviders(<ForgotPasswordPage />);
    type('Email', email);
    press('Send link');
  };

  it('is hidden from search engines', () => {
    renderWithProviders(<ForgotPasswordPage />);

    expect(getRobots()).toContain('noindex');
  });

  it('does not reveal whether the account exists', async () => {
    vi.mocked(authApi.forgotPassword).mockResolvedValue();
    requestLink('anna@example.com');

    expect(await screen.findByRole('status')).toHaveTextContent(
      'If an account exists for this address, we sent a link to it.'
    );
    expect(authApi.forgotPassword).toHaveBeenCalledExactlyOnceWith({
      email: 'anna@example.com',
    });
  });

  it.each([
    ['', 'Email is required'],
    ['anna', 'Please enter a valid email address'],
  ])('does not send the address "%s"', async (email, message) => {
    requestLink(email);

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription(message);
    expect(authApi.forgotPassword).not.toHaveBeenCalled();
  });

  it('shows an API error and lets the user try again', async () => {
    vi.mocked(authApi.forgotPassword).mockRejectedValue({
      code: 429,
      message: 'Too Many Requests',
    });
    requestLink('anna@example.com');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Too Many Requests'
    );
    expect(screen.getByLabelText('Email')).toHaveValue('anna@example.com');
    expect(screen.getByRole('button', { name: 'Send link' })).toBeEnabled();
  });
});

describe('Reset password page', () => {
  const openLink = (fragment: string) => {
    window.history.replaceState(
      { as: `/reset-password${fragment}`, key: 'entry' },
      '',
      `/reset-password${fragment}`
    );
    renderWithProviders(
      <StrictMode>
        <ResetPasswordPage />
      </StrictMode>
    );
  };

  const pasteLink = (fragment: string) =>
    act(() => {
      window.history.replaceState(null, '', `/reset-password${fragment}`);
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });

  const changePassword = (password: string, confirmation = password) => {
    type('New password', password);
    type('Confirm new password', confirmation);
    press('Change password');
  };

  it('is hidden from search engines', () => {
    openLink(`#token=${TOKEN}`);

    expect(getRobots()).toContain('noindex');
  });

  it('removes the token from the address and the history entry', () => {
    openLink(`#token=${TOKEN}`);

    expect(window.location.href).toMatch(/\/reset-password$/);
    expect(window.history.state).toEqual({
      as: '/reset-password',
      key: 'entry',
    });
  });

  it('changes the password and ends the session of this browser', async () => {
    vi.mocked(authApi.resetPassword).mockResolvedValue();
    openLink(`#token=${TOKEN}`);
    changePassword('Password1');

    await waitFor(() =>
      expect(signOut).toHaveBeenCalledExactlyOnceWith({
        callbackUrl: '/login?message=password-changed',
      })
    );
    expect(authApi.resetPassword).toHaveBeenCalledExactlyOnceWith({
      token: TOKEN,
      password: 'Password1',
    });
  });

  it.each([
    ['Password1', 'Password2', "Passwords don't match"],
    [
      'password1',
      'password1',
      'Password must contain at least one uppercase letter',
    ],
  ])('does not send %s with %s', async (password, confirmation, message) => {
    openLink(`#token=${TOKEN}`);
    changePassword(password, confirmation);

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(authApi.resetPassword).not.toHaveBeenCalled();
  });

  it.each(['', '#token=', '#token=cut-off.link', '#other=1'])(
    'offers a new link when the address ends with "%s"',
    (fragment) => {
      openLink(fragment);

      expect(screen.getByRole('alert')).toHaveTextContent(INVALID_LINK);
      expect(
        screen.getByRole('link', { name: 'Request a new link' })
      ).toHaveAttribute('href', '/forgot-password');
      expect(screen.queryByLabelText('New password')).not.toBeInTheDocument();
    }
  );

  it('offers a new link when the API rejects the token', async () => {
    vi.mocked(authApi.resetPassword).mockRejectedValue({
      code: 60_003,
      message: INVALID_LINK,
    });
    openLink(`#token=${TOKEN}`);
    changePassword('Password1');

    expect(
      await screen.findByRole('link', { name: 'Request a new link' })
    ).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(INVALID_LINK);
    expect(signOut).not.toHaveBeenCalled();
  });

  it.each(['', `#token=${TOKEN}`])(
    'accepts a new link opened in the same tab after "%s" stopped working',
    async (oldFragment) => {
      vi.mocked(authApi.resetPassword).mockRejectedValueOnce({
        code: 60_003,
        message: INVALID_LINK,
      });
      openLink(oldFragment);
      if (oldFragment) {
        changePassword('Password1');
      }
      expect(await screen.findByRole('alert')).toHaveTextContent(INVALID_LINK);

      pasteLink(`#token=${NEW_TOKEN}`);
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(window.location.hash).toBe('');

      vi.mocked(authApi.resetPassword).mockReset().mockResolvedValue();
      changePassword('Password2');
      await waitFor(() =>
        expect(authApi.resetPassword).toHaveBeenCalledExactlyOnceWith({
          token: NEW_TOKEN,
          password: 'Password2',
        })
      );
    }
  );

  it('keeps the form after another API error', async () => {
    vi.mocked(authApi.resetPassword).mockRejectedValue({
      code: 500,
      message: 'Internal server error',
    });
    openLink(`#token=${TOKEN}`);
    changePassword('Password1');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Internal server error'
    );
    expect(screen.getByLabelText('New password')).toHaveValue('Password1');
    expect(
      screen.getByRole('button', { name: 'Change password' })
    ).toBeEnabled();
  });
});
