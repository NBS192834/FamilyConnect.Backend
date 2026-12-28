import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter } from '@nestjs/platform-fastify';
import { SwaggerModule } from '@nestjs/swagger';
import { bootstrap, handleBootstrapError, startApplication } from './main';

jest.mock('@nestjs/core', () => {
  const actual = jest.requireActual('@nestjs/core');

  return {
    ...actual,
    NestFactory: {
      ...actual.NestFactory,
      create: jest.fn(),
    },
  };
});

describe('Application bootstrap', () => {
  const originalPort = process.env.PORT;
  const originalFrontendOrigin = process.env.FRONTEND_ORIGIN;

  const app = {
    setGlobalPrefix: jest.fn(),
    useGlobalPipes: jest.fn(),
    enableCors: jest.fn(),
    listen: jest.fn().mockResolvedValue(undefined),
  };

  beforeEach(() => {
    jest.clearAllMocks();

    process.env.PORT = '3000';
    process.env.FRONTEND_ORIGIN = 'http://localhost:4200';

    (NestFactory.create as jest.Mock).mockResolvedValue(app);

    jest.spyOn(SwaggerModule, 'createDocument')
      .mockReturnValue({} as any);

    jest.spyOn(SwaggerModule, 'setup')
      .mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(() => {
    if (originalPort === undefined) {
      delete process.env.PORT;
    } else {
      process.env.PORT = originalPort;
    }

    if (originalFrontendOrigin === undefined) {
      delete process.env.FRONTEND_ORIGIN;
    } else {
      process.env.FRONTEND_ORIGIN = originalFrontendOrigin;
    }
  });

  it('should configure and start the application', async () => {
    await bootstrap();

    expect(NestFactory.create).toHaveBeenCalledWith(
      expect.any(Function),
      expect.any(FastifyAdapter),
    );

    expect(app.setGlobalPrefix).toHaveBeenCalledWith('api');

    expect(app.useGlobalPipes).toHaveBeenCalledTimes(1);

    const validationPipe = app.useGlobalPipes.mock.calls[0][0];

    expect(validationPipe).toBeInstanceOf(ValidationPipe);
    expect(validationPipe.validatorOptions).toEqual(
      expect.objectContaining({
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );
    expect(validationPipe).toHaveProperty('isTransformEnabled', true);

    expect(app.enableCors).toHaveBeenCalledWith(
      expect.objectContaining({
        origin: expect.any(Function),
      }),
    );

    expect(SwaggerModule.createDocument).toHaveBeenCalled();
    expect(SwaggerModule.setup).toHaveBeenCalledWith(
      'api-docs',
      app,
      expect.any(Object),
    );

    expect(app.listen).toHaveBeenCalledWith(3000, '0.0.0.0');
  });

  it('should allow the configured frontend origin', async () => {
    await bootstrap();

    const corsOptions = app.enableCors.mock.calls[0][0];
    const callback = jest.fn();

    corsOptions.origin('http://localhost:4200', callback);

    expect(callback).toHaveBeenCalledWith(null, true);
  });

  it('should reject an unconfigured frontend origin', async () => {
    await bootstrap();

    const corsOptions = app.enableCors.mock.calls[0][0];
    const callback = jest.fn();

    corsOptions.origin('http://untrusted.example', callback);

    expect(callback).toHaveBeenCalledWith(expect.any(Error), false);
    expect(callback.mock.calls[0][0].message).toBe(
      'Origin not allowed by CORS.',
    );
  });

  it('should allow requests without an origin', async () => {
    await bootstrap();

    const corsOptions = app.enableCors.mock.calls[0][0];
    const callback = jest.fn();

    corsOptions.origin(undefined, callback);

    expect(callback).toHaveBeenCalledWith(null, true);
  });

  it('should support multiple configured frontend origins', async () => {
    process.env.FRONTEND_ORIGIN =
      'http://localhost:4200, https://family.example.com';

    await bootstrap();

    const corsOptions = app.enableCors.mock.calls[0][0];
    const callback = jest.fn();

    corsOptions.origin('https://family.example.com', callback);

    expect(callback).toHaveBeenCalledWith(null, true);
  });

  it('should reject an invalid port before creating the application', async () => {
    process.env.PORT = '99999';

    await expect(bootstrap()).rejects.toThrow(
      'Invalid PORT configuration.',
    );

    expect(NestFactory.create).not.toHaveBeenCalled();
  });

  it('should reject a non-numeric port', async () => {
    process.env.PORT = 'not-a-port';

    await expect(bootstrap()).rejects.toThrow(
      'Invalid PORT configuration.',
    );

    expect(NestFactory.create).not.toHaveBeenCalled();
  });

  it('uses the default port and frontend origin when environment values are absent', async () => {
    delete process.env.PORT;
    delete process.env.FRONTEND_ORIGIN;

    await bootstrap();

    expect(app.listen).toHaveBeenCalledWith(3000, '0.0.0.0');

    const corsOptions = app.enableCors.mock.calls[0][0];
    const callback = jest.fn();

    corsOptions.origin('http://localhost:4200', callback);

    expect(callback).toHaveBeenCalledWith(null, true);
  });

  it('handles bootstrap errors and sets the process exit code', () => {
    const originalExitCode = process.exitCode;
    const error = new Error('Test bootstrap failure');
    const consoleError = jest.spyOn(console, 'error').mockImplementation();

    try {
      handleBootstrapError(error);

      expect(consoleError).toHaveBeenCalledWith(
        'Application bootstrap failed:',
        error
      );
      expect(process.exitCode).toBe(1);
    } finally {
      process.exitCode = originalExitCode;
      consoleError.mockRestore();
    }
  });

  it('exercises the actual application entry point', async () => {
    expect(startApplication(false)).toBeUndefined();

    await expect(startApplication(true)).resolves.toBeUndefined();

    expect(NestFactory.create).toHaveBeenCalled();
    expect(app.listen).toHaveBeenCalledWith(3000, '0.0.0.0');
  });
});
