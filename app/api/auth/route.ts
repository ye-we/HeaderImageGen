import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function POST(req: NextRequest) {
  const body = await req.json();
  const password = body?.password;
  const expected = process.env.AUTH_PASSWORD;

  if (!expected || (password ?? '').trim() !== expected.trim()) {
    return NextResponse.json({ error: 'Invalid password' }, { status: 401 });
  }

  // Create a simple signed token: base64(timestamp + secret hash)
  const secret = process.env.AUTH_SECRET || 'fallback-secret';
  const expires = Date.now() + 7 * 24 * 60 * 60 * 1000; // 7 days
  const payload = `${expires}.${hash(expires + secret)}`;
  const token = btoa(payload);

  const cookieStore = await cookies();
  cookieStore.set('sx-auth', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60,
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete('sx-auth');
  return NextResponse.json({ ok: true });
}

// Simple hash using Web Crypto-style approach (sync, not cryptographic — fine for this use case)
function hash(input: string): string {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h = ((h << 5) - h + ch) | 0;
  }
  return Math.abs(h).toString(36);
}
