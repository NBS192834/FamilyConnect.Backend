import { Controller, Get } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { ApiSuccessResponseDto } from '../../common/dto/api-response.dto';
import { ApiCommonResponses } from '../../common/swagger/api-common-responses.decorator';
import { HealthService } from '../service/health.service';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly healthService: HealthService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Check API health',
    description: 'Returns the current application health status.',
  })
  @ApiOkResponse({
    description: 'Application is running and healthy',
    type: ApiSuccessResponseDto,
  })
  @ApiCommonResponses()
  getHealth(): ApiSuccessResponseDto {
    return this.healthService.getHealth();
  }
}