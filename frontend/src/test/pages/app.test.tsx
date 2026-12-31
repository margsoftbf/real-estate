import { ReactNode } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import type { AppProps } from 'next/app';
import { useRouter } from 'next/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useLogin } from '@/hooks/auth';
import App from '@/pages/_app';
import LoginPage from '@/pages/login';

vi.mock('next/router', () => ({ useRouter: vi.fn() }));
vi.mock('next-auth/react', () => ({
  SessionProvider: ({ children }: { children: ReactNode }) => children,
  useSession: () => ({ data: null, status: 'unauthenticated' }),
}));
vi.mock('@/hooks/auth', () => ({ useLogin: vi.fn() }));
vi.mock('@/components/features/landing/Header', () => ({
  default: () => null,
}));
vi.mock('@/components/login/PropertyLoginSidebar', () => ({
  default: () => null,
}));

type RouteHandler = (url: string, options: { shallow: boolean }) => void;

const handlers = new Map<string, RouteHandler>();
const events = {
  on: (event: string, handler: RouteHandler) => handlers.set(event, handler),
  off: vi.fn(),
  emit: vi.fn(),
};

const navigate = (event: string, shallow = false) =>
  act(() => handlers.get(event)?.('/rent', { shallow }));

const renderApp = (Component: AppProps['Component']) =>
  render(<App {...({ Component, pageProps: {} } as AppProps)} />);

describe('App', () => {
  beforeEach(() => {
    handlers.clear();
    vi.mocked(useRouter, { partial: true }).mockReturnValue({
      events,
      query: {},
      replace: vi.fn(),
    });
  });

  it('keeps the page and its state under the loading overlay', () => {
    renderApp(() => <input aria-label="Message" />);
    fireEvent.change(screen.getByLabelText('Message'), {
      target: { value: 'Hello' },
    });

    navigate('routeChangeStart');
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByLabelText('Message')).toHaveValue('Hello');

    navigate('routeChangeComplete');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('shows no loading for a shallow change', () => {
    renderApp(() => null);

    navigate('routeChangeStart', true);

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('shows a login error in one toast', () => {
    vi.mocked(useLogin, { partial: true }).mockReturnValue({
      isError: true,
      error: new Error('Wrong password'),
    });
    const { container } = renderApp(LoginPage);

    expect(container.querySelectorAll('.fixed')).toHaveLength(1);
    expect(container.querySelector('.fixed')).toHaveTextContent(
      'Wrong password'
    );
  });
});
