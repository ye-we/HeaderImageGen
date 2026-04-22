// Verify the auth token from cookie
export function verifyToken(token: string | undefined): boolean {
  if (!token) return false;
  try {
    const decoded = atob(token);
    const [expiresStr, tokenHash] = decoded.split('.');
    const expires = Number(expiresStr);

    // Check expiry
    if (Date.now() > expires) return false;

    // Verify hash
    const secret = process.env.AUTH_SECRET || 'fallback-secret';
    const expected = hash(expires + secret);
    return tokenHash === expected;
  } catch {
    return false;
  }
}

function hash(input: string): string {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h = ((h << 5) - h + ch) | 0;
  }
  return Math.abs(h).toString(36);
}
