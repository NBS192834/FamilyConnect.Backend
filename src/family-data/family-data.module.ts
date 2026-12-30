import { Module } from '@nestjs/common';

import { FamilyDataController } from './family-data.controller';
import { FamilyDataService } from '../services/family-data.service';

@Module({
  controllers: [FamilyDataController],
  providers: [FamilyDataService],
})
export class FamilyDataModule {}
