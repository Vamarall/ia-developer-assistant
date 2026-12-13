import { Body, Controller, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CurrentUser } from '../../../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../../../auth/types/authenticated-user.js';
import { Project } from '../../entities/project.entity.js';
import { CreateProjectDto } from './create-project.dto.js';
import { CreateProjectService } from './create-project.service.js';

@ApiTags('projects')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Missing, invalid or expired token.' })
@Controller('projects')
export class CreateProjectController {
  constructor(private readonly createProjectService: CreateProjectService) {}

  @Post()
  @ApiCreatedResponse({ description: 'Project created.' })
  @ApiBadRequestResponse({ description: 'Invalid payload.' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateProjectDto,
  ): Promise<Project> {
    return this.createProjectService.execute(user.id, dto);
  }
}
