import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export const DEFAULT_ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
export const DEFAULT_REFRESH_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;
export const DEFAULT_AUTH_RATE_LIMIT = 10;

/**
 * Typed view of the auth environment variables. They are validated at
 * startup (src/config/env.validation.ts); this class only reads them.
 */
@Injectable()
export class AuthConfig {
  readonly accessTokenSecret: string;
  readonly accessTokenTtlSeconds: number;
  readonly refreshTokenTtlSeconds: number;

  constructor(config: ConfigService) {
    this.accessTokenSecret = config.getOrThrow<string>('JWT_ACCESS_SECRET');
    this.accessTokenTtlSeconds = Number(
      config.get('JWT_ACCESS_TTL_SECONDS') ?? DEFAULT_ACCESS_TOKEN_TTL_SECONDS,
    );
    this.refreshTokenTtlSeconds = Number(
      config.get('REFRESH_TOKEN_TTL_SECONDS') ??
        DEFAULT_REFRESH_TOKEN_TTL_SECONDS,
    );
  }
}
