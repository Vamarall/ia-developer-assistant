import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request, Response } from 'express';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator.js';
import { AccessTokenService } from '../shared/access-token.service.js';
import { AuthenticatedUser } from '../types/authenticated-user.js';

export type AuthenticatedRequest = Request & { user?: AuthenticatedUser };

/**
 * Authentication, not authorization: it answers "who is calling?" and
 * rejects unknown callers with 401. Whether that caller may do something is
 * a separate question (403), which no route asks yet.
 *
 * Registered globally (APP_GUARD), so every route is protected unless it is
 * marked @Public(). It verifies the JWT only (signature + expiry), without a
 * database lookup: an access token stays valid until it expires, even after
 * logout. That is why its lifetime is short.
 */
@Injectable()
export class AccessTokenGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly accessTokens: AccessTokenService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(
      IS_PUBLIC_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (isPublic) return true;

    const http = context.switchToHttp();
    const request = http.getRequest<AuthenticatedRequest>();
    const token = extractBearerToken(request.headers.authorization);
    const user = token ? await this.accessTokens.verify(token) : null;

    if (!user) {
      // RFC 6750: tell the client which scheme is expected.
      http.getResponse<Response>().setHeader('WWW-Authenticate', 'Bearer');
      throw new UnauthorizedException(
        token ? 'Invalid or expired access token.' : 'Missing access token.',
      );
    }

    request.user = user;
    return true;
  }
}

export function extractBearerToken(header: string | undefined): string | null {
  if (!header) return null;
  const [scheme, token, ...rest] = header.split(' ');
  if (rest.length > 0 || scheme?.toLowerCase() !== 'bearer' || !token) {
    return null;
  }
  return token;
}
