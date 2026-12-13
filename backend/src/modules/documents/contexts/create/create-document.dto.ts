import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';
import {
  DOCUMENT_CONTENT_MAX_LENGTH,
  DOCUMENT_TITLE_MAX_LENGTH,
} from '../../entities/document.entity.js';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

// No projectId here: it comes from the URL, after the ownership check. With
// the global ValidationPipe (forbidNonWhitelisted), sending it is a 400.
export class CreateDocumentDto {
  @ApiProperty({
    example: 'Architecture overview',
    maxLength: DOCUMENT_TITLE_MAX_LENGTH,
  })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(DOCUMENT_TITLE_MAX_LENGTH)
  title: string;

  // Not trimmed: free-form text (code, Markdown) where whitespace matters.
  // It must still contain at least one non-whitespace character.
  @ApiProperty({
    example: '# Overview\n\nThe billing service is a modular monolith.',
    maxLength: DOCUMENT_CONTENT_MAX_LENGTH,
  })
  @IsString()
  @Matches(/\S/, { message: 'content must not be empty' })
  @MaxLength(DOCUMENT_CONTENT_MAX_LENGTH)
  content: string;
}
