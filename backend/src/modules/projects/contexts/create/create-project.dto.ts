import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import {
  PROJECT_CONTEXT_MAX_LENGTH,
  PROJECT_DESCRIPTION_MAX_LENGTH,
  PROJECT_NAME_MAX_LENGTH,
} from '../../entities/project.entity.js';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

// No ownerId here: the owner is the authenticated caller. With the global
// ValidationPipe (forbidNonWhitelisted), sending ownerId is a 400.
export class CreateProjectDto {
  @ApiProperty({
    example: 'Billing service',
    maxLength: PROJECT_NAME_MAX_LENGTH,
  })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(PROJECT_NAME_MAX_LENGTH)
  name: string;

  @ApiPropertyOptional({
    example: 'Payments and invoicing backend.',
    maxLength: PROJECT_DESCRIPTION_MAX_LENGTH,
    nullable: true,
  })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(PROJECT_DESCRIPTION_MAX_LENGTH)
  description?: string | null;

  // Not trimmed: free-form text (code, lists) where whitespace may matter.
  @ApiPropertyOptional({
    description: 'Background the assistant should know about the project.',
    maxLength: PROJECT_CONTEXT_MAX_LENGTH,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  @MaxLength(PROJECT_CONTEXT_MAX_LENGTH)
  context?: string | null;
}
