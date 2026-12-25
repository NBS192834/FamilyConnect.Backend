import 'reflect-metadata';
import { HealthController } from './health.controller';
import { HealthService } from '../service/health.service';

describe('HealthController', () => {
  let controller: HealthController;
  let healthService: HealthService;

  beforeEach(() => {
    healthService = new HealthService();
    controller = new HealthController();

    Reflect.set(controller, 'healthService', healthService);
  });

  it('creates the controller', () => {
    expect(controller).toBeDefined();
  });

  it('returns a healthy API response', () => {
    const response = controller.getHealth();

    expect(response.status).toBe('Healthy');
    expect(response.service).toBe('FamilyConnect API');
    expect(Number.isNaN(Date.parse(response.timestamp))).toBe(false);
  });

  it('delegates the health request to HealthService', () => {
    const expected = {
      status: 'Healthy',
      service: 'FamilyConnect API',
      timestamp: '2026-12-25T00:00:00.000Z',
    };

    const getHealth = jest.fn().mockReturnValue(expected);

    Reflect.set(controller, 'healthService', { getHealth });

    expect(controller.getHealth()).toBe(expected);
    expect(getHealth).toHaveBeenCalledTimes(1);
  });
});