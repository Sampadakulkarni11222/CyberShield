import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/server/auth';

const AUTH_REQUIRED_PREFIXES = [
  '/dashboard',
  '/history',
  '/profile',
  '/browser-protection',
  '/messaging-protection',
  '/scanner/email',
  '/scanner/whatsapp',
  '/scanner/file',
  '/scanner/video',
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // API endpoints handle JSON 401/403 directly
  if (pathname.startsWith('/api')) {
    return NextResponse.next();
  }

  const isAdminRoute = pathname.startsWith('/admin');
  const isAnalystRoute = pathname.startsWith('/analyst');
  const isUserRoute = AUTH_REQUIRED_PREFIXES.some((p) => pathname.startsWith(p));

  if (!isAdminRoute && !isAnalystRoute && !isUserRoute) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  if (!session) {
    const loginUrl = new URL('/auth/login', request.url);
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isAdminRoute && session.role !== 'admin') {
    const fallback = session.role === 'analyst' ? '/analyst/dashboard' : '/dashboard';
    return NextResponse.redirect(new URL(fallback, request.url));
  }

  if (isAnalystRoute && session.role !== 'analyst' && session.role !== 'admin') {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
