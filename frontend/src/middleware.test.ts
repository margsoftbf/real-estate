// @vitest-environment node
import { encode } from 'next-auth/jwt';
import { NextRequestWithAuth } from 'next-auth/middleware';
import { NextFetchEvent, NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import middleware from './middleware';

const SECRET = 'test-secret';
const ORIGIN = 'http://localhost:3000';

const open = async (path: string, isSignedIn: boolean) => {
  const request = new NextRequest(`${ORIGIN}${path}`);

  if (isSignedIn) {
    const token = await encode({ token: { sub: 'anna' }, secret: SECRET });
    request.cookies.set('next-auth.session-token', token);
  }

  const response = await middleware(
    request as NextRequestWithAuth,
    {} as NextFetchEvent
  );

  return response?.headers.get('location') ?? null;
};

describe('middleware', () => {
  beforeEach(() => {
    vi.stubEnv('NEXTAUTH_SECRET', SECRET);
    vi.stubEnv('NEXTAUTH_URL', ORIGIN);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('sends a signed-in user from the login page to the dashboard', async () => {
    expect(await open('/login', true)).toBe(`${ORIGIN}/dashboard`);
  });

  it('shows the login page to a visitor', async () => {
    expect(await open('/login', false)).toBeNull();
  });

  it('sends a visitor from a protected page to the login page', async () => {
    expect(await open('/settings?tab=account', false)).toBe(
      `${ORIGIN}/login?callbackUrl=${encodeURIComponent('/settings?tab=account')}`
    );
  });

  it('opens a protected page for a signed-in user', async () => {
    expect(await open('/settings', true)).toBeNull();
  });
});
