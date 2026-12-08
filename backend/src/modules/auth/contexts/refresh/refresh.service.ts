import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { AuthSessionRepository } from '../../repositories/auth-session.repository.js';
import {
  generateRefreshSecret,
  hashRefreshSecret,
  parseRefreshToken,
} from '../../shared/refresh-token.js';
import { SessionIssuer } from '../../shared/session-issuer.service.js';
import { TokenPair } from '../../shared/token-pair.js';

@Injectable()
export class RefreshService {
  private readonly logger = new Logger(RefreshService.name);

  constructor(
    private readonly sessions: AuthSessionRepository,
    private readonly issuer: SessionIssuer,
  ) {}

  /**
   * Rotation: every refresh token works once. It is exchanged for a new pair
   * and the old one stops working in the same atomic UPDATE.
   */
  async execute(refreshToken: string): Promise<TokenPair> {
    const parsed = parseRefreshToken(refreshToken);
    if (!parsed) throw invalidRefreshToken();

    const newSecret = generateRefreshSecret();
    const rotated = await this.sessions.rotate({
      sessionId: parsed.sessionId,
      currentHash: hashRefreshSecret(parsed.secret),
      newHash: hashRefreshSecret(newSecret),
      newExpiresAt: this.issuer.refreshExpiresAt(),
    });

    if (!rotated) {
      // The token did not match. If its session is still active, the secret
      // is an old one: a token was stolen or replayed. Since we cannot tell
      // the attacker from the owner, end the session for both.
      if (await this.sessions.revoke(parsed.sessionId)) {
        this.logger.warn(
          `Refresh token reuse detected; session ${parsed.sessionId} revoked.`,
        );
      }
      throw invalidRefreshToken();
    }

    return this.issuer.buildTokenPair(
      rotated.userId,
      parsed.sessionId,
      newSecret,
    );
  }
}

// One answer for every failure: malformed, unknown, expired, revoked, reused.
const invalidRefreshToken = () =>
  new UnauthorizedException('Invalid refresh token.');
