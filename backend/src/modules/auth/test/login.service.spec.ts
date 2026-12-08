import { UnauthorizedException } from '@nestjs/common';
import { LoginService } from '../contexts/login/login.service.js';
import { SessionIssuer } from '../shared/session-issuer.service.js';
import { UserCredentialsService } from '../../users/public/user-credentials.service.js';

describe('LoginService', () => {
  const pair = {
    accessToken: 'a',
    refreshToken: 'r',
    tokenType: 'Bearer' as const,
    expiresIn: 900,
  };
  let verifyCredentials: ReturnType<typeof vi.fn>;
  let startSession: ReturnType<typeof vi.fn>;
  let service: LoginService;

  beforeEach(() => {
    verifyCredentials = vi.fn();
    startSession = vi.fn().mockResolvedValue(pair);
    service = new LoginService(
      { verifyCredentials } as unknown as UserCredentialsService,
      { startSession } as unknown as SessionIssuer,
    );
  });

  it('starts a session and returns the token pair for valid credentials', async () => {
    verifyCredentials.mockResolvedValue({ id: 'user-1' });

    await expect(
      service.execute({ email: 'ada@example.com', password: 'pw' }),
    ).resolves.toBe(pair);
    expect(startSession).toHaveBeenCalledWith('user-1');
  });

  it('throws a generic 401 for invalid credentials, without a session', async () => {
    verifyCredentials.mockResolvedValue(null);

    const attempt = service.execute({
      email: 'ada@example.com',
      password: 'x',
    });
    await expect(attempt).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(attempt).rejects.toThrow('Invalid credentials.');
    expect(startSession).not.toHaveBeenCalled();
  });
});
