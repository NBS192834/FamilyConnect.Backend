import { Test } from '@nestjs/testing';
import { AppModule } from './app.module';
import { HealthModule } from './health/health.module';

describe('AppModule', () => {
  it('should compile successfully', async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule]
    }).compile();

    expect(module).toBeDefined();
    expect(module.get(AppModule)).toBeInstanceOf(AppModule);
    expect(module.get(HealthModule)).toBeInstanceOf(HealthModule);
  });
});