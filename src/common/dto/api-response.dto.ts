import { ApiProperty } from '@nestjs/swagger';

export class ApiSuccessResponseDto {
  @ApiProperty({
    example: 'OK',
    description: 'Response status',
  })
  status!: string;

  @ApiProperty({
    example: 200,
    description: 'HTTP status code',
  })
  statusCode!: number;

  @ApiProperty({
    example: 'Application is running and healthy',
    description: 'Response message',
  })
  message!: string;
}

export class ApiErrorResponseDto {
  @ApiProperty({
    example: 'ERROR',
    description: 'Response status',
  })
  status!: string;

  @ApiProperty({
    example: 404,
    description: 'HTTP status code',
  })
  statusCode!: number;

  @ApiProperty({
    example: 'Not Found',
    description: 'Error message',
  })
  message!: string;
}