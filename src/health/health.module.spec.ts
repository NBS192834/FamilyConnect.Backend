import { Test } from '@nestjs/testing';
import { HealthModule } from './health.module';
import { HealthController } from './controller/health.controller';
import { HealthService } from './service/health.service';

describe('HealthModule', () => {
  it('should register the health controller and service', async () => {
    const module = await Test.createTestingModule({
      imports: [HealthModule]
    }).compile();

    expect(module.get(HealthController)).toBeInstanceOf(HealthController);
    expect(module.get(HealthService)).toBeInstanceOf(HealthService);
  });
});