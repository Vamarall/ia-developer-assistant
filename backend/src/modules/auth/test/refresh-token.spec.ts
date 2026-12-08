import {
  formatRefreshToken,
  generateRefreshSecret,
  hashRefreshSecret,
  parseRefreshToken,
} from '../shared/refresh-token.js';

describe('refresh token helpers', () => {
  const sessionId = '6f1c1e9e-8a3b-4c5d-9e2f-1a2b3c4d5e6f';

  it('generates 256-bit base64url secrets that differ every time', () => {
    const a = generateRefreshSecret();
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(generateRefreshSecret()).not.toBe(a);
  });

  it('round-trips format and parse', () => {
    const secret = generateRefreshSecret();
    expect(parseRefreshToken(formatRefreshToken(sessionId, secret))).toEqual({
      sessionId,
      secret,
    });
  });

  it.each([
    ['empty', ''],
    ['no separator', 'abc'],
    ['bad session id', `not-a-uuid.${'a'.repeat(43)}`],
    ['short secret', `${sessionId}.abc`],
    ['extra part', `${sessionId}.${'a'.repeat(43)}.x`],
    ['a JWT', 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.sig'],
  ])('rejects a malformed token (%s)', (_, token) => {
    expect(parseRefreshToken(token)).toBeNull();
  });

  it('hashes deterministically with SHA-256 (hex), never returning the secret', () => {
    const secret = generateRefreshSecret();
    const hash = hashRefreshSecret(secret);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hashRefreshSecret(secret)).toBe(hash);
    expect(hash).not.toContain(secret);
  });
});
