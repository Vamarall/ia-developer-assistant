import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import {
  DOCUMENT_CONTENT_MAX_LENGTH,
  DOCUMENT_TITLE_MAX_LENGTH,
} from '../../entities/document.entity.js';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

// Only skips validation when the field is absent. Unlike @IsOptional,
// `null` is still validated (and rejected): title and content are required.
const isPresent = (_: object, value: unknown): boolean => value !== undefined;

/**
 * PATCH semantics: absent = unchanged. No projectId: a document cannot move
 * between projects, and the global ValidationPipe rejects unknown properties
 * with 400.
 */
export class UpdateDocumentDto {
  @ApiPropertyOptional({
    example: 'Architecture overview',
    maxLength: DOCUMENT_TITLE_MAX_LENGTH,
  })
  @ValidateIf(isPresent)
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(DOCUMENT_TITLE_MAX_LENGTH)
  title?: string;

  @ApiPropertyOptional({ maxLength: DOCUMENT_CONTENT_MAX_LENGTH })
  @ValidateIf(isPresent)
  @IsString()
  @Matches(/\S/, { message: 'content must not be empty' })
  @MaxLength(DOCUMENT_CONTENT_MAX_LENGTH)
  content?: string;
}
