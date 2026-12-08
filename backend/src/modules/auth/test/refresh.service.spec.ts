import { UnauthorizedException } from '@nestjs/common';
import { RefreshService } from '../contexts/refresh/refresh.service.js';
import { AuthSessionRepository } from '../repositories/auth-session.repository.js';
import {
  formatRefreshToken,
  generateRefreshSecret,
  hashRefreshSecret,
} from '../shared/refresh-token.js';
import { SessionIssuer } from '../shared/session-issuer.service.js';

describe('RefreshService', () => {
  const sessionId = '6f1c1e9e-8a3b-4c5d-9e2f-1a2b3c4d5e6f';
  const secret = generateRefreshSecret();
  const token = formatRefreshToken(sessionId, secret);
  const expiresAt = new Date('2030-01-01T00:00:00Z');

  let rotate: ReturnType<typeof vi.fn>;
  let revoke: ReturnType<typeof vi.fn>;
  let buildTokenPair: ReturnType<typeof vi.fn>;
  let service: RefreshService;

  beforeEach(() => {
    rotate = vi.fn();
    revoke = vi.fn();
    buildTokenPair = vi.fn().mockResolvedValue({ accessToken: 'new' });
    service = new RefreshService(
      { rotate, revoke } as unknown as AuthSessionRepository,
      {
        buildTokenPair,
        refreshExpiresAt: () => expiresAt,
      } as unknown as SessionIssuer,
    );
  });

  it('rotates the session to a new secret and returns a new pair', async () => {
    rotate.mockResolvedValue({ userId: 'user-1' });

    await expect(service.execute(token)).resolves.toEqual({
      accessToken: 'new',
    });

    const call = rotate.mock.calls[0][0];
    expect(call).toMatchObject({
      sessionId,
      currentHash: hashRefreshSecret(secret),
      newExpiresAt: expiresAt,
    });
    expect(call.newHash).not.toBe(call.currentHash);
    const [userId, sid, newSecret] = buildTokenPair.mock.calls[0];
    expect([userId, sid]).toEqual(['user-1', sessionId]);
    expect(hashRefreshSecret(newSecret)).toBe(call.newHash);
    expect(revoke).not.toHaveBeenCalled();
  });

  it('rejects a malformed token without touching the database', async () => {
    await expect(service.execute('garbage')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(rotate).not.toHaveBeenCalled();
  });

  it('revokes the session when an old (reused) token is presented', async () => {
    rotate.mockResolvedValue(null);
    revoke.mockResolvedValue(true);

    await expect(service.execute(token)).rejects.toThrow(
      'Invalid refresh token.',
    );
    expect(revoke).toHaveBeenCalledWith(sessionId);
    expect(buildTokenPair).not.toHaveBeenCalled();
  });

  it('answers the same for an unknown, expired or revoked session', async () => {
    rotate.mockResolvedValue(null);
    revoke.mockResolvedValue(false);

    await expect(service.execute(token)).rejects.toThrow(
      'Invalid refresh token.',
    );
  });
});
