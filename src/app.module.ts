import { Module } from '@nestjs/common';
import { HealthModule } from './health/health.module';
import { FamilyDataModule } from './family-data/family-data.module';

@Module({
  imports: [HealthModule, FamilyDataModule]
})
export class AppModule {}
