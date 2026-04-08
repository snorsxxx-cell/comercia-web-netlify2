import crypto from 'node:crypto';
import { stores, userKey } from './storage.mjs';

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const HASH_ITERATIONS = 120000;
const HASH_KEYLEN = 64;
const HASH_DIGEST = 'sha512';

const toBase64Url = (input) => Buffer.from(input).toString('base64url');
const fromBase64Url = (input) => Buffer.from(input, 'base64url').toString('utf8');
const secret = () => process.env.SESSION_SECRET || 'cambia-esta-clave-privada';

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, HASH_ITERATIONS, HASH_KEYLEN, HASH_DIGEST).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, storedHash) {
  const [salt, expectedHash] = String(storedHash || '').split(':');
  if (!salt || !expectedHash) return false;
  const calculated = crypto.pbkdf2Sync(password, salt, HASH_ITERATIONS, HASH_KEYLEN, HASH_DIGEST).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(calculated, 'hex'), Buffer.from(expectedHash, 'hex'));
}

export function createToken(user) {
  const payload = {
    userId: user.id,
    username: user.username,
    exp: Date.now() + SESSION_TTL_MS
  };
  const body = toBase64Url(JSON.stringify(payload));
  const signature = crypto.createHmac('sha256', secret()).update(body).digest('base64url');
  return `${body}.${signature}`;
}

export function parseBearerToken(request) {
  const authHeader = request.headers.get('authorization') || '';
  return authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
}

export function verifyToken(token) {
  if (!token || !token.includes('.')) return null;
  const [body, signature] = token.split('.');
  const expected = crypto.createHmac('sha256', secret()).update(body).digest('base64url');
  if (signature !== expected) return null;

  try {
    const payload = JSON.parse(fromBase64Url(body));
    if (!payload?.userId || !payload?.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function requireUser(request) {
  const token = parseBearerToken(request);
  const payload = verifyToken(token);
  if (!payload) return null;
  const user = await stores.app().get(userKey(payload.userId), { type: 'json', consistency: 'strong' });
  return user || null;
}
