import { Body, Controller, Param, ParseUUIDPipe, Patch } from '@nestjs/common';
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
import { UpdateDocumentDto } from './update-document.dto.js';
import { UpdateDocumentService } from './update-document.service.js';

@ApiTags('documents')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Missing, invalid or expired token.' })
@ApiNotFoundResponse({
  description: 'Project not found (or not owned by the caller).',
})
@Controller('projects/:projectId/documents')
export class UpdateDocumentController {
  constructor(private readonly updateDocumentService: UpdateDocumentService) {}

  @Patch(':id')
  @ApiOkResponse({ description: 'Document updated.' })
  @ApiBadRequestResponse({ description: 'Invalid UUID or payload.' })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDocumentDto,
  ): Promise<Document> {
    return this.updateDocumentService.execute(id, projectId, user.id, dto);
  }
}
