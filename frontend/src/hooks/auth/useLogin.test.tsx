import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { SignInResponse } from 'next-auth/react';
import { useRouter } from 'next/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useLogin } from './useLogin';

const { signIn, showSuccess } = vi.hoisted(() => ({
  signIn: vi.fn(),
  showSuccess: vi.fn(),
}));

vi.mock('next/router', () => ({ useRouter: vi.fn() }));
vi.mock('next-auth/react', () => ({ signIn }));
vi.mock('@/contexts/ToastContext', () => ({
  useToast: () => ({ showSuccess }),
}));

const push = vi.fn();
const credentials = { email: 'anna@example.com', password: 'secret' };

const createResponse = (
  error: string | null = null
): Pick<SignInResponse, 'error' | 'ok'> => ({ error, ok: !error });

const logIn = async (query: Record<string, string> = {}) => {
  vi.mocked(useRouter, { partial: true }).mockReturnValue({ push, query });
  const client = new QueryClient();
  const { result } = renderHook(() => useLogin(), {
    wrapper: ({ children }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });

  act(() => result.current.mutate(credentials));
  await waitFor(() =>
    expect(['success', 'error']).toContain(result.current.status)
  );
  return result.current;
};

describe('useLogin', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    signIn.mockResolvedValue(createResponse());
  });

  it('signs in without a full page redirect', async () => {
    await logIn();

    expect(showSuccess).toHaveBeenCalledOnce();
    expect(signIn).toHaveBeenCalledExactlyOnceWith('credentials', {
      ...credentials,
      redirect: false,
    });
  });

  it.each<[string, Record<string, string>, string]>([
    ['the dashboard by default', {}, '/dashboard'],
    ['the requested page', { returnTo: '/rent?page=2' }, '/rent?page=2'],
    ['the callback page', { callbackUrl: '/settings' }, '/settings'],
    [
      'returnTo before callbackUrl',
      { returnTo: '/buy', callbackUrl: '/settings' },
      '/buy',
    ],
    [
      'the dashboard instead of another site',
      { returnTo: 'https://evil.example' },
      '/dashboard',
    ],
  ])('opens %s', async (_, query, path) => {
    await logIn(query);

    expect(push).toHaveBeenCalledExactlyOnceWith(path);
  });

  it.each([
    ['CredentialsSignin', /Invalid email or password/],
    ['Callback', /temporarily unavailable/],
    ['Unknown', /^Login failed/],
  ])('explains the "%s" error and stays on the page', async (code, message) => {
    signIn.mockResolvedValue(createResponse(code));

    const { error } = await logIn({ returnTo: '/rent' });

    expect(error?.message).toMatch(message);
    expect(push).not.toHaveBeenCalled();
  });

  it('treats a missing response as a failed login', async () => {
    signIn.mockResolvedValue(undefined);

    const { error } = await logIn();

    expect(error?.message).toMatch(/^Login failed/);
    expect(push).not.toHaveBeenCalled();
  });
});
