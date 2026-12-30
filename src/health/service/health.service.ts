import { Injectable } from '@nestjs/common';

import { ApiSuccessResponseDto } from '../../common/dto/api-response.dto';

@Injectable()
export class HealthService {
  getHealth(): ApiSuccessResponseDto {
    return {
      status: 'OK',
      statusCode: 200,
      message: 'Application is running and healthy',
    };
  }
}