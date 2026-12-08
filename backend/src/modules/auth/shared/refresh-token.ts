import { createHash, randomBytes } from 'node:crypto';

/**
 * Refresh tokens are opaque strings: `<sessionId>.<secret>`.
 *
 * - The secret is 32 random bytes (256 bits) in base64url (43 chars).
 * - Only SHA-256(secret) is stored. A fast hash is enough here, unlike
 *   passwords: with 256 bits of entropy brute force is infeasible, and a
 *   deterministic hash can be compared directly in the WHERE clause.
 * - The session id lets the server find the session even when the secret no
 *   longer matches, which is how reuse of an old token is detected.
 */
export interface ParsedRefreshToken {
  sessionId: string;
  secret: string;
}

const SECRET_BYTES = 32;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SECRET = /^[A-Za-z0-9_-]{43}$/;

export function generateRefreshSecret(): string {
  return randomBytes(SECRET_BYTES).toString('base64url');
}

export function formatRefreshToken(sessionId: string, secret: string): string {
  return `${sessionId}.${secret}`;
}

/** Null when the token is not shaped like one of ours. */
export function parseRefreshToken(token: string): ParsedRefreshToken | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [sessionId, secret] = parts;
  if (!UUID.test(sessionId) || !SECRET.test(secret)) return null;
  return { sessionId: sessionId.toLowerCase(), secret };
}

export function hashRefreshSecret(secret: string): string {
  return createHash('sha256').update(secret).digest('hex');
}
