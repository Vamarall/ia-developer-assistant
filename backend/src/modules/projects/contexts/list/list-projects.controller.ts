import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CurrentUser } from '../../../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../../../auth/types/authenticated-user.js';
import { ListProjectsDto } from './list-projects.dto.js';
import {
  ListProjectsResult,
  ListProjectsService,
} from './list-projects.service.js';

@ApiTags('projects')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Missing, invalid or expired token.' })
@Controller('projects')
export class ListProjectsController {
  constructor(private readonly listProjectsService: ListProjectsService) {}

  @Get()
  @ApiOkResponse({
    description: "The caller's projects, newest first: { data, meta }.",
  })
  @ApiBadRequestResponse({ description: 'Invalid query parameters.' })
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListProjectsDto,
  ): Promise<ListProjectsResult> {
    return this.listProjectsService.execute(user.id, query);
  }
}
