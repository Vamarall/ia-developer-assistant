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
import { Project } from '../../entities/project.entity.js';
import { UpdateProjectDto } from './update-project.dto.js';
import { UpdateProjectService } from './update-project.service.js';

@ApiTags('projects')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Missing, invalid or expired token.' })
@Controller('projects')
export class UpdateProjectController {
  constructor(private readonly updateProjectService: UpdateProjectService) {}

  @Patch(':id')
  @ApiOkResponse({ description: 'Project updated.' })
  @ApiBadRequestResponse({ description: 'Invalid UUID or payload.' })
  @ApiNotFoundResponse({ description: 'Project not found.' })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProjectDto,
  ): Promise<Project> {
    return this.updateProjectService.execute(id, user.id, dto);
  }
}
