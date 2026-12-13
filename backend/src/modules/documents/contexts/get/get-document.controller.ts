import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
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
import { Document } from '../../entities/document.entity.js';
import { GetDocumentService } from './get-document.service.js';

@ApiTags('documents')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Missing, invalid or expired token.' })
@ApiNotFoundResponse({
  description: 'Project not found (or not owned by the caller).',
})
@Controller('projects/:projectId/documents')
export class GetDocumentController {
  constructor(private readonly getDocumentService: GetDocumentService) {}

  @Get(':id')
  @ApiOkResponse({ description: 'Document found, with its content.' })
  @ApiBadRequestResponse({ description: 'Invalid UUID.' })
  findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<Document> {
    return this.getDocumentService.execute(id, projectId, user.id);
  }
}
