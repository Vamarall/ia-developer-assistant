import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { DEFAULT_AUTH_RATE_LIMIT } from './auth.config.js';
import { LoginModule } from './contexts/login/login.module.js';
import { LogoutModule } from './contexts/logout/logout.module.js';
import { MeModule } from './contexts/me/me.module.js';
import { RefreshModule } from './contexts/refresh/refresh.module.js';
import { AccessTokenGuard } from './guards/access-token.guard.js';
import { AuthSharedModule } from './shared/auth-shared.module.js';

@Module({
  imports: [
    // Brute-force protection for login and refresh (per IP, in memory).
    // Only routes that use ThrottlerGuard are limited.
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => [
        {
          ttl: 60_000,
          limit: Number(
            config.get('AUTH_RATE_LIMIT') ?? DEFAULT_AUTH_RATE_LIMIT,
          ),
        },
      ],
    }),
    AuthSharedModule,
    LoginModule,
    RefreshModule,
    LogoutModule,
    MeModule,
  ],
  providers: [
    // Closed by default: every route of the app requires an access token
    // unless marked @Public().
    { provide: APP_GUARD, useClass: AccessTokenGuard },
  ],
})
export class AuthModule {}
