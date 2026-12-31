import { getToken } from 'next-auth/jwt';
import { NextRequestWithAuth, withAuth } from 'next-auth/middleware';
import { NextFetchEvent, NextResponse } from 'next/server';

const LOGIN_PATH = '/login';

const requireSession = withAuth({ pages: { signIn: LOGIN_PATH } });

export default async function middleware(
  req: NextRequestWithAuth,
  event: NextFetchEvent
) {
  // withAuth never checks the session on its own sign-in page.
  if (req.nextUrl.pathname !== LOGIN_PATH) {
    return requireSession(req, event);
  }

  if (await getToken({ req })) {
    return NextResponse.redirect(new URL('/dashboard', req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/dashboard/:path*',
    '/login',
    '/landlord/:path*',
    '/settings/:path*',
    '/saved/:path*',
  ],
};
