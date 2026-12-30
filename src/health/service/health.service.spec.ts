import { HealthService } from './health.service';

describe('HealthService', () => {
  let service: HealthService;

  beforeEach(() => {
    service = new HealthService();
  });

  it('should return the standard healthy API response', () => {
    expect(service.getHealth()).toEqual({
      status: 'OK',
      statusCode: 200,
      message: 'Application is running and healthy',
    });
  });

  it('should return status OK', () => {
    expect(service.getHealth().status).toBe('OK');
  });

  it('should return HTTP status code 200', () => {
    expect(service.getHealth().statusCode).toBe(200);
  });

  it('should return the expected health message', () => {
    expect(service.getHealth().message).toBe(
      'Application is running and healthy',
    );
  });
});
