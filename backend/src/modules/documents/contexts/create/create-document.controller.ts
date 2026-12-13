import { Body, Controller, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CurrentUser } from '../../../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../../../auth/types/authenticated-user.js';
import { Document } from '../../entities/document.entity.js';
import { CreateDocumentDto } from './create-document.dto.js';
import { CreateDocumentService } from './create-document.service.js';

@ApiTags('documents')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Missing, invalid or expired token.' })
@ApiNotFoundResponse({
  description: 'Project not found (or not owned by the caller).',
})
@Controller('projects/:projectId/documents')
export class CreateDocumentController {
  constructor(private readonly createDocumentService: CreateDocumentService) {}

  @Post()
  @ApiCreatedResponse({ description: 'Document created.' })
  @ApiBadRequestResponse({ description: 'Invalid UUID or payload.' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Body() dto: CreateDocumentDto,
  ): Promise<Document> {
    return this.createDocumentService.execute(projectId, user.id, dto);
  }
}
