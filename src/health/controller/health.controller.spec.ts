import 'reflect-metadata';

import { HealthController } from './health.controller';
import { HealthService } from '../service/health.service';

describe('HealthController', () => {
  let controller: HealthController;

  beforeEach(() => {
    controller = new HealthController(new HealthService());
  });

  it('creates the controller', () => {
    expect(controller).toBeDefined();
  });

  it('returns the standard healthy API response', () => {
    expect(controller.getHealth()).toEqual({
      status: 'OK',
      statusCode: 200,
      message: 'Application is running and healthy',
    });
  });

  it('returns status OK', () => {
    expect(controller.getHealth().status).toBe('OK');
  });

  it('returns HTTP status code 200', () => {
    expect(controller.getHealth().statusCode).toBe(200);
  });
});
