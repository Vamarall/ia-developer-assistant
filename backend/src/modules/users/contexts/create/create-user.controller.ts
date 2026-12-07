import { Body, Controller, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiTags,
} from '@nestjs/swagger';
import { User } from '../../entities/user.entity.js';
import { CreateUserDto } from './create-user.dto.js';
import { CreateUserService } from './create-user.service.js';

@ApiTags('users')
@Controller('users')
export class CreateUserController {
  constructor(private readonly createUserService: CreateUserService) {}

  @Post()
  @ApiCreatedResponse({ description: 'User created.' })
  @ApiBadRequestResponse({ description: 'Invalid payload.' })
  @ApiConflictResponse({ description: 'E-mail already in use.' })
  create(@Body() dto: CreateUserDto): Promise<User> {
    return this.createUserService.execute(dto);
  }
}
