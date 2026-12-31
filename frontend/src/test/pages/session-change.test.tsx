import { ReactNode } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { SessionContextValue, useSession } from 'next-auth/react';
import type { AppProps } from 'next/app';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { userApi } from '@/lib/user/api';
import App from '@/pages/_app';
import SettingsPage from '@/pages/settings';
import { createUser } from '@/test/factories';
import { UserInfo, UserRole } from '@/types/types';

vi.mock('next-auth/react', () => ({
  SessionProvider: ({ children }: { children: ReactNode }) => children,
  useSession: vi.fn(),
  signOut: vi.fn(),
}));
vi.mock('@/lib/user/api', () => ({
  userApi: { getUserInfo: vi.fn(), updateUserInfo: vi.fn() },
}));

const anna = createUser(UserRole.TENANT);
const piotr: UserInfo = {
  ...anna,
  slug: 'piotr-kowalski',
  firstName: 'Piotr',
  lastName: 'Kowalski',
  email: 'piotr@example.com',
};

const signIn = (user: UserInfo) => {
  vi.mocked(useSession, { partial: true }).mockReturnValue({
    status: 'authenticated',
    data: { user: { email: user.email }, accessToken: user.slug, expires: '' },
  } as SessionContextValue);
  vi.mocked(userApi.getUserInfo).mockResolvedValue(user);
};

const signOut = () =>
  vi.mocked(useSession, { partial: true }).mockReturnValue({
    status: 'unauthenticated',
    data: null,
  } as SessionContextValue);

const createApp = (Component: AppProps['Component']) => (
  <App {...({ Component, pageProps: {} } as AppProps)} />
);

const MessagePage = () => <input aria-label="Message" />;

describe('change of the signed-in user', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(userApi.updateUserInfo).mockResolvedValue(piotr);
  });

  it.each([
    ['right after the previous one', false],
    ['after the previous one signed out', true],
  ])('shows and saves only the data of the next user %s', async (_, isGap) => {
    signIn(anna);
    const { rerender } = render(createApp(SettingsPage));
    await screen.findByDisplayValue('Anna');
    fireEvent.change(screen.getByLabelText('City'), {
      target: { value: 'Gdynia' },
    });

    if (isGap) {
      signOut();
      rerender(createApp(SettingsPage));
    }
    signIn(piotr);
    rerender(createApp(SettingsPage));

    expect(screen.queryByDisplayValue('Anna')).not.toBeInTheDocument();
    await screen.findByDisplayValue('Piotr');

    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
    await waitFor(() =>
      expect(userApi.updateUserInfo).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({
          firstName: 'Piotr',
          lastName: 'Kowalski',
          city: '',
        })
      )
    );
  });

  it('keeps the entered text when the same user signs in or out', () => {
    signOut();
    const { rerender } = render(createApp(MessagePage));
    fireEvent.change(screen.getByLabelText('Message'), {
      target: { value: 'Hello' },
    });

    [() => signIn(anna), signOut, () => signIn(anna)].forEach((change) => {
      change();
      rerender(createApp(MessagePage));
      expect(screen.getByLabelText('Message')).toHaveValue('Hello');
    });
  });
});
