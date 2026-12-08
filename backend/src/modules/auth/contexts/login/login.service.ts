import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UserCredentialsService } from '../../../users/public/user-credentials.service.js';
import { SessionIssuer } from '../../shared/session-issuer.service.js';
import { TokenPair } from '../../shared/token-pair.js';
import { LoginDto } from './login.dto.js';

@Injectable()
export class LoginService {
  constructor(
    private readonly credentials: UserCredentialsService,
    private readonly sessions: SessionIssuer,
  ) {}

  async execute({ email, password }: LoginDto): Promise<TokenPair> {
    const user = await this.credentials.verifyCredentials(email, password);
    // Same status, message and (thanks to the dummy hash) timing for an
    // unknown e-mail and a wrong password: nothing tells them apart.
    if (!user) throw new UnauthorizedException('Invalid credentials.');
    return this.sessions.startSession(user.id);
  }
}
