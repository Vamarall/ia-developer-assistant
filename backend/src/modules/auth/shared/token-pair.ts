import { ApiProperty } from '@nestjs/swagger';

export class TokenPair {
  @ApiProperty({
    description: 'JWT to send as `Authorization: Bearer <token>`.',
  })
  accessToken: string;

  @ApiProperty({
    description:
      'Opaque, single-use token to obtain a new pair at POST /auth/refresh.',
  })
  refreshToken: string;

  @ApiProperty({ example: 'Bearer' })
  tokenType: 'Bearer';

  @ApiProperty({
    description: 'Access token lifetime in seconds.',
    example: 900,
  })
  expiresIn: number;
}
