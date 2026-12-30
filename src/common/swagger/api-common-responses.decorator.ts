import { applyDecorators } from '@nestjs/common';
import {
  ApiExtraModels,
  ApiResponse,
  getSchemaPath,
} from '@nestjs/swagger';

import { ApiErrorResponseDto } from '../dto/api-response.dto';

const commonErrorResponses = [
  { status: 400, description: 'Bad Request' },
  { status: 401, description: 'Unauthorized' },
  { status: 403, description: 'Forbidden' },
  { status: 404, description: 'Resource Not Found' },
  { status: 409, description: 'Conflict' },
  { status: 422, description: 'Unprocessable Entity' },
  { status: 429, description: 'Too Many Requests' },
  { status: 500, description: 'Internal Server Error' },
  { status: 503, description: 'Service Unavailable' },
];

export function ApiCommonResponses() {
  return applyDecorators(
    ApiExtraModels(ApiErrorResponseDto),

    ...commonErrorResponses.map(({ status, description }) =>
      ApiResponse({
        status,
        description,
        schema: {
          $ref: getSchemaPath(ApiErrorResponseDto),
        },
      }),
    ),
  );
}