import { Controller, Get } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CurrentUser } from '../../decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../../types/authenticated-user.js';

@ApiTags('auth')
@ApiBearerAuth()
@Controller('auth')
export class MeController {
  // No @Public(): the global guard requires a valid access token here.
  @Get('me')
  @ApiOkResponse({ description: 'The authenticated caller: { id }.' })
  @ApiUnauthorizedResponse({
    description: 'Missing, invalid or expired token.',
  })
  me(@CurrentUser() user: AuthenticatedUser): AuthenticatedUser {
    return user;
  }
}
