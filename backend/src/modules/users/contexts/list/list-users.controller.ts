import { Controller, Get, Query } from '@nestjs/common';
import { ApiBadRequestResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { ListUsersDto } from './list-users.dto.js';
import { ListUsersResult, ListUsersService } from './list-users.service.js';

@ApiTags('users')
@Controller('users')
export class ListUsersController {
  constructor(private readonly listUsersService: ListUsersService) {}

  @Get()
  @ApiOkResponse({ description: 'Paginated list of users: { data, meta }.' })
  @ApiBadRequestResponse({ description: 'Invalid query parameters.' })
  findAll(@Query() query: ListUsersDto): Promise<ListUsersResult> {
    return this.listUsersService.execute(query);
  }
}
