import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

/**
 * Access log: one line per request, written when the response finishes.
 *
 *   POST /auth/login 401 84ms - 127.0.0.1
 *
 * A middleware (not an interceptor) on purpose: middleware runs before
 * guards, so 401s from the auth guard and 404s for unknown routes are logged
 * too; an interceptor only sees requests that reached a handler.
 *
 * Logs only method, path, status, duration and client IP. Never the body,
 * headers or query string: they carry passwords, tokens (Authorization,
 * refreshToken) and other data that must not end up in logs.
 */
@Injectable()
export class RequestLoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(request: Request, response: Response, next: NextFunction): void {
    const start = process.hrtime.bigint();

    response.on('finish', () => {
      const ms = Number(process.hrtime.bigint() - start) / 1_000_000;
      const path = request.originalUrl.split('?')[0];
      const line = `${request.method} ${path} ${response.statusCode} ${ms.toFixed(0)}ms - ${request.ip}`;

      if (response.statusCode >= 500) this.logger.error(line);
      else if (response.statusCode >= 400) this.logger.warn(line);
      else this.logger.log(line);
    });

    next();
  }
}
