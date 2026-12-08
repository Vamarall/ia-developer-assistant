import { LogoutService } from '../contexts/logout/logout.service.js';
import { AuthSessionRepository } from '../repositories/auth-session.repository.js';
import {
  formatRefreshToken,
  generateRefreshSecret,
  hashRefreshSecret,
} from '../shared/refresh-token.js';

describe('LogoutService', () => {
  const sessionId = '6f1c1e9e-8a3b-4c5d-9e2f-1a2b3c4d5e6f';
  let revoke: ReturnType<typeof vi.fn>;
  let service: LogoutService;

  beforeEach(() => {
    revoke = vi.fn().mockResolvedValue(true);
    service = new LogoutService({ revoke } as unknown as AuthSessionRepository);
  });

  it('revokes the session only when the secret matches (proof of possession)', async () => {
    const secret = generateRefreshSecret();
    await service.execute(formatRefreshToken(sessionId, secret));
    expect(revoke).toHaveBeenCalledWith(sessionId, {
      refreshTokenHash: hashRefreshSecret(secret),
    });
  });

  it('is silent for a malformed token', async () => {
    await expect(service.execute('garbage')).resolves.toBeUndefined();
    expect(revoke).not.toHaveBeenCalled();
  });

  it('is idempotent when the session is already revoked', async () => {
    revoke.mockResolvedValue(false);
    await expect(
      service.execute(formatRefreshToken(sessionId, generateRefreshSecret())),
    ).resolves.toBeUndefined();
  });
});
