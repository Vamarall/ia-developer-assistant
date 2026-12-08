import { Injectable } from '@nestjs/common';
import { AuthSessionRepository } from '../../repositories/auth-session.repository.js';
import {
  hashRefreshSecret,
  parseRefreshToken,
} from '../../shared/refresh-token.js';

@Injectable()
export class LogoutService {
  constructor(private readonly sessions: AuthSessionRepository) {}

  /**
   * Revokes the session the refresh token belongs to, only if the token is
   * the session's current one: knowing a session id (from a log line or an
   * old rotated token) is not enough to log someone out.
   *
   * Idempotent and silent (RFC 7009 style): an unknown, malformed, outdated
   * or already-revoked token gets the same answer, so the endpoint reveals
   * nothing about tokens.
   *
   * Access tokens already issued for the session are not revoked: they are
   * stateless and stay valid until they expire (JWT_ACCESS_TTL_SECONDS).
   */
  async execute(refreshToken: string): Promise<void> {
    const parsed = parseRefreshToken(refreshToken);
    if (!parsed) return;
    await this.sessions.revoke(parsed.sessionId, {
      refreshTokenHash: hashRefreshSecret(parsed.secret),
    });
  }
}
