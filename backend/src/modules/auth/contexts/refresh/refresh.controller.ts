import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiOkResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import { Public } from '../../decorators/public.decorator.js';
import { TokenPair } from '../../shared/token-pair.js';
import { RefreshTokenDto } from './refresh-token.dto.js';
import { RefreshService } from './refresh.service.js';

@ApiTags('auth')
@Public() // Authenticated by the refresh token in the body, not by a JWT.
@UseGuards(ThrottlerGuard)
@Controller('auth')
export class RefreshController {
  constructor(private readonly refreshService: RefreshService) {}

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: TokenPair, description: 'New token pair.' })
  @ApiBadRequestResponse({ description: 'Invalid payload.' })
  @ApiUnauthorizedResponse({
    description: 'Refresh token invalid, expired, revoked or already used.',
  })
  @ApiTooManyRequestsResponse({ description: 'Too many attempts.' })
  refresh(@Body() { refreshToken }: RefreshTokenDto): Promise<TokenPair> {
    return this.refreshService.execute(refreshToken);
  }
}
