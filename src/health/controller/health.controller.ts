import { Controller, Get, Inject } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { HealthService } from '../service/health.service';

export class HealthController {
  private readonly healthService!: HealthService;

  getHealth() {
    return this.healthService.getHealth();
  }
}

const prototype = HealthController.prototype;
const descriptor = Object.getOwnPropertyDescriptor(prototype, 'getHealth')!;

// Preserve NestJS property dependency injection.
Inject(HealthService)(prototype, 'healthService');

// Preserve Swagger response and operation metadata.
ApiResponse({
  status: 200,
  description: 'API is healthy',
})(prototype, 'getHealth', descriptor);

ApiOperation({
  summary: 'Check API health',
})(prototype, 'getHealth', descriptor);

// Preserve the GET endpoint.
Get()(prototype, 'getHealth', descriptor);

// Preserve controller path and Swagger tag metadata.
Controller('health')(HealthController);
ApiTags('Health')(HealthController);