import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { AuthConfig } from '../auth.config.js';
import { AuthSessionRepositoryModule } from '../repositories/auth-session-repository.module.js';
import { AccessTokenService } from './access-token.service.js';
import { SessionIssuer } from './session-issuer.service.js';

@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const auth = new AuthConfig(config);
        return {
          secret: auth.accessTokenSecret,
          signOptions: {
            algorithm: 'HS256',
            expiresIn: auth.accessTokenTtlSeconds,
          },
          // Pinning the algorithm rejects tokens signed with anything else
          // ("alg: none", algorithm confusion).
          verifyOptions: { algorithms: ['HS256'] },
        };
      },
    }),
    AuthSessionRepositoryModule,
  ],
  providers: [AuthConfig, AccessTokenService, SessionIssuer],
  exports: [
    AuthConfig,
    AccessTokenService,
    SessionIssuer,
    AuthSessionRepositoryModule,
  ],
})
export class AuthSharedModule {}
