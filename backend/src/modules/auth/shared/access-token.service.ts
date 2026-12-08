import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthenticatedUser } from '../types/authenticated-user.js';

interface AccessTokenClaims {
  sub?: unknown;
}

/**
 * Signs and verifies access tokens (JWT, HS256). The payload carries only
 * `sub` (user id) plus the standard `iat`/`exp`. JWTs are signed, not
 * encrypted: anyone holding one can read it, so nothing else goes in.
 */
@Injectable()
export class AccessTokenService {
  constructor(private readonly jwt: JwtService) {}

  sign(userId: string): Promise<string> {
    return this.jwt.signAsync({ sub: userId });
  }

  /** The user, or null for a malformed, forged or expired token. */
  async verify(token: string): Promise<AuthenticatedUser | null> {
    try {
      // Algorithm, secret and expiry checks come from the module options.
      const claims = await this.jwt.verifyAsync<AccessTokenClaims>(token);
      return typeof claims.sub === 'string' && claims.sub.length > 0
        ? { id: claims.sub }
        : null;
    } catch {
      return null;
    }
  }
}
