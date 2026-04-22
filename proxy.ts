import { NextRequest, NextResponse } from 'next/server';

export default function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;

  // Only protect /header-generator routes
  if (!path.startsWith('/header-generator')) {
    return NextResponse.next();
  }

  // Verify auth cookie
  const token = req.cookies.get('sx-auth')?.value;

  if (!token || !isValidToken(token)) {
    const loginUrl = new URL('/login', req.url);
    loginUrl.searchParams.set('from', path + req.nextUrl.search);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

function isValidToken(token: string): boolean {
  try {
    const decoded = atob(token);
    const dotIdx = decoded.indexOf('.');
    if (dotIdx === -1) return false;
    const expires = Number(decoded.slice(0, dotIdx));
    if (Date.now() > expires) return false;

    const secret = process.env.AUTH_SECRET || 'fallback-secret';
    const expectedHash = simpleHash(expires + secret);
    const actualHash = decoded.slice(dotIdx + 1);
    return actualHash === expectedHash;
  } catch {
    return false;
  }
}

function simpleHash(input: string): string {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = ((h << 5) - h + input.charCodeAt(i)) | 0;
  }
  return Math.abs(h).toString(36);
}

export const config = {
  matcher: ['/header-generator/:path*'],
};
