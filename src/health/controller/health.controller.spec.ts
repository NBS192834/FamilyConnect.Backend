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

  it('loads the controller when Reflect.metadata is unavailable', () => {
    const originalMetadata = Reflect.metadata;

    try {
      Reflect.metadata = undefined as unknown as typeof Reflect.metadata;

      jest.isolateModules(() => {
        const { HealthController: ControllerWithoutMetadata } =
          require('./health.controller');

        expect(ControllerWithoutMetadata).toBeDefined();
      });
    } finally {
      Reflect.metadata = originalMetadata;
    }
  });
});
