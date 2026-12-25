import { Injectable } from '@nestjs/common';

@Injectable()
export class HealthService {
  getHealth() {
    return {
      status: 'Healthy',
      service: 'FamilyConnect API',
      timestamp: new Date().toISOString()
    };
  }
}
