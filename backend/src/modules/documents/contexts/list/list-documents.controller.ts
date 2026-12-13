import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CurrentUser } from '../../../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../../../auth/types/authenticated-user.js';
import { ListDocumentsDto } from './list-documents.dto.js';
import {
  ListDocumentsResult,
  ListDocumentsService,
} from './list-documents.service.js';

@ApiTags('documents')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Missing, invalid or expired token.' })
@ApiNotFoundResponse({
  description: 'Project not found (or not owned by the caller).',
})
@Controller('projects/:projectId/documents')
export class ListDocumentsController {
  constructor(private readonly listDocumentsService: ListDocumentsService) {}

  @Get()
  @ApiOkResponse({
    description:
      "The project's documents, newest first, without content: { data, meta }.",
  })
  @ApiBadRequestResponse({ description: 'Invalid UUID or query parameters.' })
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Query() query: ListDocumentsDto,
  ): Promise<ListDocumentsResult> {
    return this.listDocumentsService.execute(projectId, user.id, query);
  }
}
