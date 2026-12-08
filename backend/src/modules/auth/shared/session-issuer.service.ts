import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { AuthConfig } from '../auth.config.js';
import { AuthSessionRepository } from '../repositories/auth-session.repository.js';
import { AccessTokenService } from './access-token.service.js';
import {
  formatRefreshToken,
  generateRefreshSecret,
  hashRefreshSecret,
} from './refresh-token.js';
import { TokenPair } from './token-pair.js';

/** Starts sessions and builds token pairs; shared by login and refresh. */
@Injectable()
export class SessionIssuer {
  constructor(
    private readonly sessions: AuthSessionRepository,
    private readonly accessTokens: AccessTokenService,
    private readonly config: AuthConfig,
  ) {}

  async startSession(userId: string): Promise<TokenPair> {
    const sessionId = randomUUID();
    const secret = generateRefreshSecret();
    await this.sessions.create({
      id: sessionId,
      userId,
      refreshTokenHash: hashRefreshSecret(secret),
      expiresAt: this.refreshExpiresAt(),
    });
    return this.buildTokenPair(userId, sessionId, secret);
  }

  async buildTokenPair(
    userId: string,
    sessionId: string,
    secret: string,
  ): Promise<TokenPair> {
    return {
      accessToken: await this.accessTokens.sign(userId),
      refreshToken: formatRefreshToken(sessionId, secret),
      tokenType: 'Bearer',
      expiresIn: this.config.accessTokenTtlSeconds,
    };
  }

  /** Sliding expiry: each new refresh token is valid for the full TTL. */
  refreshExpiresAt(now = Date.now()): Date {
    return new Date(now + this.config.refreshTokenTtlSeconds * 1000);
  }
}
