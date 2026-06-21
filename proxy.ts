import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { decrypt, COOKIE_NAME } from './lib/auth';

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const sessionCookie = request.cookies.get(COOKIE_NAME)?.value;
  const session = sessionCookie ? await decrypt(sessionCookie) : null;

  const isLoginPage = pathname === '/login';

  if (session) {
    // Redirect logged-in users away from login page
    if (isLoginPage) {
      return NextResponse.redirect(new URL('/', request.url));
    }

    // Skip verification for unauthorized notification page
    if (pathname === '/unauthorized') {
      return NextResponse.next();
    }

    const role = session.role as string;
    const permissions = session.permissions as any;

    // Admin role bypasses all checks
    if (role !== 'admin') {
      // 1. API Route Guards
      if (pathname.startsWith('/api/')) {
        if (pathname.startsWith('/api/auth')) {
          return NextResponse.next();
        }

        const method = request.method;
        const isWrite = method === 'POST' || method === 'PUT' || method === 'PATCH' || method === 'DELETE';

        if (pathname.startsWith('/api/expenses')) {
          if (!permissions?.expenses?.view || (isWrite && !permissions?.expenses?.edit)) {
            return NextResponse.json({ error: 'Access Denied' }, { status: 403 });
          }
        } else if (pathname.startsWith('/api/categories')) {
          if (!permissions?.categories?.view || (isWrite && !permissions?.categories?.edit)) {
            return NextResponse.json({ error: 'Access Denied' }, { status: 403 });
          }
        } else if (pathname.startsWith('/api/income')) {
          if (!permissions?.income?.view || (isWrite && !permissions?.income?.edit)) {
            return NextResponse.json({ error: 'Access Denied' }, { status: 403 });
          }
        } else if (pathname.startsWith('/api/savings')) {
          if (!permissions?.savings?.view || (isWrite && !permissions?.savings?.edit)) {
            return NextResponse.json({ error: 'Access Denied' }, { status: 403 });
          }
        } else if (pathname.startsWith('/api/loans')) {
          if (!permissions?.loans?.view || (isWrite && !permissions?.loans?.edit)) {
            return NextResponse.json({ error: 'Access Denied' }, { status: 403 });
          }
        } else if (pathname.startsWith('/api/users')) {
          return NextResponse.json({ error: 'Access Denied' }, { status: 403 });
        } else if (pathname.startsWith('/api/dashboard')) {
          if (!permissions?.dashboard?.view) {
            return NextResponse.json({ error: 'Access Denied' }, { status: 403 });
          }
        }
      }
      // 2. UI Route Guards
      else {
        if (pathname === '/') {
          if (!permissions?.dashboard?.view) {
            return NextResponse.redirect(new URL('/unauthorized', request.url));
          }
        } else if (pathname.startsWith('/expenses')) {
          if (!permissions?.expenses?.view) {
            return NextResponse.redirect(new URL('/unauthorized', request.url));
          }
        } else if (pathname.startsWith('/categories')) {
          if (!permissions?.categories?.view) {
            return NextResponse.redirect(new URL('/unauthorized', request.url));
          }
        } else if (pathname.startsWith('/income')) {
          if (!permissions?.income?.view) {
            return NextResponse.redirect(new URL('/unauthorized', request.url));
          }
        } else if (pathname.startsWith('/savings')) {
          if (!permissions?.savings?.view) {
            return NextResponse.redirect(new URL('/unauthorized', request.url));
          }
        } else if (pathname.startsWith('/loans')) {
          if (!permissions?.loans?.view) {
            return NextResponse.redirect(new URL('/unauthorized', request.url));
          }
        } else if (pathname.startsWith('/users')) {
          return NextResponse.redirect(new URL('/unauthorized', request.url));
        }
      }
    }

    return NextResponse.next();
  }

  // Redirect unauthenticated users to login
  if (!isLoginPage) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api/auth|_next/static|_next/image|favicon.ico|api/public).*)',
  ],
};
