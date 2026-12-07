import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  Length,
  MaxLength,
  ValidateIf,
} from 'class-validator';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

// Only skips validation when the field is absent. Unlike @IsOptional,
// `null` is still validated (and rejected), since the columns are NOT NULL.
const isPresent = (_: object, value: unknown): boolean => value !== undefined;

export class UpdateUserDto {
  @ApiPropertyOptional({
    example: 'Ada Lovelace',
    minLength: 2,
    maxLength: 150,
  })
  @ValidateIf(isPresent)
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @Length(2, 150)
  name?: string;

  @ApiPropertyOptional({ example: 'ada@example.com', maxLength: 255 })
  @ValidateIf(isPresent)
  @Transform(trim)
  @IsEmail()
  @MaxLength(255)
  email?: string;
}
