import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import {
  PROJECT_CONTEXT_MAX_LENGTH,
  PROJECT_DESCRIPTION_MAX_LENGTH,
  PROJECT_NAME_MAX_LENGTH,
} from '../../entities/project.entity.js';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

// Only skips validation when the field is absent. Unlike @IsOptional,
// `null` is still validated (and rejected): a project always has a name.
const isPresent = (_: object, value: unknown): boolean => value !== undefined;

/**
 * PATCH semantics: absent = unchanged, null = cleared (description and
 * context only). No ownerId: ownership cannot be transferred, and the global
 * ValidationPipe rejects unknown properties with 400.
 */
export class UpdateProjectDto {
  @ApiPropertyOptional({
    example: 'Billing service',
    maxLength: PROJECT_NAME_MAX_LENGTH,
  })
  @ValidateIf(isPresent)
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(PROJECT_NAME_MAX_LENGTH)
  name?: string;

  @ApiPropertyOptional({
    maxLength: PROJECT_DESCRIPTION_MAX_LENGTH,
    nullable: true,
    description: 'Send null to clear it.',
  })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(PROJECT_DESCRIPTION_MAX_LENGTH)
  description?: string | null;

  @ApiPropertyOptional({
    maxLength: PROJECT_CONTEXT_MAX_LENGTH,
    nullable: true,
    description: 'Send null to clear it.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(PROJECT_CONTEXT_MAX_LENGTH)
  context?: string | null;
}
