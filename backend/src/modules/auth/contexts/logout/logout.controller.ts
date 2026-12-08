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
  ApiNoContentResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
} from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import { Public } from '../../decorators/public.decorator.js';
import { RefreshTokenDto } from '../refresh/refresh-token.dto.js';
import { LogoutService } from './logout.service.js';

@ApiTags('auth')
@Public() // Uses the refresh token, so it works after the access token expired.
@UseGuards(ThrottlerGuard) // Public and DB-writing: limit it like login and refresh.
@Controller('auth')
export class LogoutController {
  constructor(private readonly logoutService: LogoutService) {}

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({
    description:
      'Session revoked (also returned for unknown tokens). Access tokens already issued remain valid until they expire.',
  })
  @ApiBadRequestResponse({ description: 'Invalid payload.' })
  @ApiTooManyRequestsResponse({ description: 'Too many attempts.' })
  logout(@Body() { refreshToken }: RefreshTokenDto): Promise<void> {
    return this.logoutService.execute(refreshToken);
  }
}
