import { HealthService } from './health.service';

describe('HealthService', () => {
  let service: HealthService;

  beforeEach(() => {
    service = new HealthService();
  });

  it('should return a healthy API response', () => {
    const response = service.getHealth();

    expect(response.status).toBe('Healthy');
    expect(response.service).toBe('FamilyConnect API');
    expect(Number.isNaN(Date.parse(response.timestamp))).toBe(false);
  });

  it('should return a valid ISO timestamp', () => {
    const response = service.getHealth();

    expect(new Date(response.timestamp).toISOString()).toBe(
      response.timestamp
    );
  });
});
