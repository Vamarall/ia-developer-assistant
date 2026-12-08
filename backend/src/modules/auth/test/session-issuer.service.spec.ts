import { AuthConfig } from '../auth.config.js';
import { AuthSessionRepository } from '../repositories/auth-session.repository.js';
import { AccessTokenService } from '../shared/access-token.service.js';
import {
  hashRefreshSecret,
  parseRefreshToken,
} from '../shared/refresh-token.js';
import { SessionIssuer } from '../shared/session-issuer.service.js';

describe('SessionIssuer', () => {
  const config = {
    accessTokenTtlSeconds: 900,
    refreshTokenTtlSeconds: 3600,
  } as AuthConfig;
  let create: ReturnType<typeof vi.fn>;
  let issuer: SessionIssuer;

  beforeEach(() => {
    create = vi.fn();
    issuer = new SessionIssuer(
      { create } as unknown as AuthSessionRepository,
      {
        sign: vi.fn().mockResolvedValue('jwt'),
      } as unknown as AccessTokenService,
      config,
    );
  });

  it('stores only the hash of the refresh token secret', async () => {
    const pair = await issuer.startSession('user-1');
    const parsed = parseRefreshToken(pair.refreshToken)!;

    expect(pair).toMatchObject({
      accessToken: 'jwt',
      tokenType: 'Bearer',
      expiresIn: 900,
    });
    expect(create).toHaveBeenCalledWith({
      id: parsed.sessionId,
      userId: 'user-1',
      refreshTokenHash: hashRefreshSecret(parsed.secret),
      expiresAt: expect.any(Date),
    });
    expect(JSON.stringify(create.mock.calls)).not.toContain(parsed.secret);
  });

  it('computes the refresh expiry from the configured TTL', () => {
    expect(issuer.refreshExpiresAt(0).getTime()).toBe(3_600_000);
  });
});
