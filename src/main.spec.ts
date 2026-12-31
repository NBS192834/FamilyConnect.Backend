import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter } from '@nestjs/platform-fastify';
import { SwaggerModule } from '@nestjs/swagger';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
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
    useGlobalPipes: jest.fn(),
    useGlobalFilters: jest.fn(),
    enableCors: jest.fn(),
    listen: jest.fn().mockResolvedValue(undefined),
  };

  beforeEach(() => {
    jest.clearAllMocks();

    process.env.PORT = '3000';
    delete process.env.FRONTEND_ORIGIN;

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

    expect(app.useGlobalFilters).toHaveBeenCalledTimes(1);
    expect(app.useGlobalFilters).toHaveBeenCalledWith(
      expect.any(HttpExceptionFilter),
    );

    expect(app.enableCors).toHaveBeenCalledTimes(1);

    const corsOrigins = app.enableCors.mock.calls[0][0]
      .origin as Array<string | RegExp>;

    expect(corsOrigins.slice(0, 2)).toEqual([
      'http://localhost:4200',
      'http://127.0.0.1:4200',
    ]);

    expect(corsOrigins).toHaveLength(3);

    const vercelOriginPattern = corsOrigins.find(
      (origin) => origin instanceof RegExp,
    );

    expect(vercelOriginPattern).toBeInstanceOf(RegExp);

    expect(
      vercelOriginPattern?.test(
        'https://nbs-family-connect-frontend.vercel.app',
      ),
    ).toBe(true);

    expect(
      vercelOriginPattern?.test(
        'https://nbs-family-connect-frontend-git-feature-branch-user.vercel.app',
      ),
    ).toBe(true);

    expect(
      vercelOriginPattern?.test('https://another-project.vercel.app'),
    ).toBe(false);

    expect(
      vercelOriginPattern?.test(
        'http://nbs-family-connect-frontend.vercel.app',
      ),
    ).toBe(false);

    expect(SwaggerModule.createDocument).toHaveBeenCalled();
    expect(SwaggerModule.setup).toHaveBeenCalledWith(
      'api-docs',
      app,
      expect.any(Object),
    );

    expect(app.listen).toHaveBeenCalledWith(3000, '0.0.0.0');
  });

  it('should support multiple configured frontend origins', async () => {
    process.env.FRONTEND_ORIGIN =
      'http://localhost:4200, https://family.example.com';

    await bootstrap();

    const corsOrigins = app.enableCors.mock.calls[0][0]
      .origin as Array<string | RegExp>;

    expect(corsOrigins.slice(0, 2)).toEqual([
      'http://localhost:4200',
      'http://127.0.0.1:4200',
    ]);

    expect(corsOrigins[2]).toBeInstanceOf(RegExp);

    expect(corsOrigins.slice(3)).toEqual([
      'http://localhost:4200',
      'https://family.example.com',
    ]);
  });

  it('should not require a frontend origin', async () => {
    delete process.env.FRONTEND_ORIGIN;

    await bootstrap();

    expect(app.enableCors).toHaveBeenCalledTimes(1);

    const corsOrigins = app.enableCors.mock.calls[0][0]
      .origin as Array<string | RegExp>;

    expect(corsOrigins).toHaveLength(3);
    expect(corsOrigins[0]).toBe('http://localhost:4200');
    expect(corsOrigins[1]).toBe('http://127.0.0.1:4200');
    expect(corsOrigins[2]).toBeInstanceOf(RegExp);
    expect(app.listen).toHaveBeenCalledWith(3000, '0.0.0.0');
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

  it('should use the default port when PORT is absent', async () => {
    delete process.env.PORT;

    await bootstrap();

    expect(app.listen).toHaveBeenCalledWith(3000, '0.0.0.0');
  });

  it('should handle bootstrap errors and set the process exit code', () => {
    const originalExitCode = process.exitCode;
    const error = new Error('Test bootstrap failure');
    const consoleError = jest.spyOn(console, 'error').mockImplementation();

    try {
      handleBootstrapError(error);

      expect(consoleError).toHaveBeenCalledWith(
        'Application bootstrap failed:',
        error,
      );
      expect(process.exitCode).toBe(1);
    } finally {
      process.exitCode = originalExitCode;
      consoleError.mockRestore();
    }
  });

  it('should not start the application when it is not the main module', () => {
    expect(startApplication(false)).toBeUndefined();
    expect(NestFactory.create).not.toHaveBeenCalled();
  });

  it('should start the application through the actual entry point', async () => {
    await expect(startApplication(true)).resolves.toBeUndefined();

    expect(NestFactory.create).toHaveBeenCalled();
    expect(app.listen).toHaveBeenCalledWith(3000, '0.0.0.0');
  });
});
