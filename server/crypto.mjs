import crypto from 'node:crypto';

export const SESSION_COOKIE = 'lbm_openlane_session';
export const CSRF_COOKIE = 'lbm_openlane_csrf';
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 14; // 14 days

function b64urlEncode(buf) {
  return Buffer.from(buf).toString('base64url');
}

function b64urlDecode(str) {
  return Buffer.from(str, 'base64url').toString('utf8');
}

export function hmacSign(payload, secret) {
  return crypto.createHmac('sha256', secret).update(payload).digest('base64url');
}

export function safeEqual(a, b) {
  const bufA = Buffer.from(String(a || ''));
  const bufB = Buffer.from(String(b || ''));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Clean-room signed session token: base64url(JSON) + "." + HMAC-SHA256(base64url, secret)
 * No external JWT dependency required; verifies expiration & signature in constant time.
 */
export function signSession(user, secret) {
  const now = Math.floor(Date.now() / 1000);
  const body = {
    uid: user.id,
    handle: user.handle,
    role: user.role,
    color: user.color,
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
  };
  const encoded = b64urlEncode(JSON.stringify(body));
  const sig = hmacSign(encoded, secret);
  return `${encoded}.${sig}`;
}

export function verifySession(token, secret) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = hmacSign(encoded, secret);
  if (!safeEqual(sig, expected)) return null;
  try {
    const parsed = JSON.parse(b64urlDecode(encoded));
    const now = Math.floor(Date.now() / 1000);
    if (!parsed.exp || parsed.exp < now) return null;
    if (!parsed.uid || !parsed.handle) return null;
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Signed double-submit CSRF token: nonce.hmac(nonce, secret)
 */
export function createCsrfToken(secret) {
  const nonce = crypto.randomBytes(24).toString('hex');
  const sig = hmacSign(`csrf:${nonce}`, secret);
  return `${nonce}.${sig}`;
}

export function verifyCsrfToken(token, secret) {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [nonce, sig] = parts;
  if (!nonce || nonce.length < 16) return false;
  const expected = hmacSign(`csrf:${nonce}`, secret);
  return safeEqual(sig, expected);
}

export function parseCookies(cookieHeader = '') {
  const out = {};
  for (const part of String(cookieHeader).split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(val);
  }
  return out;
}

export function serializeCookie(name, value, opts = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`];
  parts.push(`Path=${opts.path || '/'}`);
  if (opts.maxAge !== undefined) parts.push(`Max-Age=${opts.maxAge}`);
  if (opts.httpOnly) parts.push('HttpOnly');
  if (opts.sameSite) parts.push(`SameSite=${opts.sameSite}`);
  if (opts.secure) parts.push('Secure');
  return parts.join('; ');
}
