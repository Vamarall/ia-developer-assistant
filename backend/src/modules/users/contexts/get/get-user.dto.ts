import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class GetUserDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  id: string;
}
