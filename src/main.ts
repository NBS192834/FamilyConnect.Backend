import 'reflect-metadata';

import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import {
  FastifyAdapter,
  NestFastifyApplication,
} from '@nestjs/platform-fastify';
import {
  DocumentBuilder,
  SwaggerModule,
} from '@nestjs/swagger';

import { AppModule } from './app.module';
import { environment } from './config/environment';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

export function handleBootstrapError(error: unknown): void {
  console.error('Application bootstrap failed:', error);
  process.exitCode = 1;
}

export async function createApplication(): Promise<NestFastifyApplication> {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter(),
  );

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Apply a consistent error response across the application.
  app.useGlobalFilters(new HttpExceptionFilter());

  // Allow the local Angular development server and the FamilyConnect
  // frontend project deployed on Vercel, including its preview deployments.
  const configuredOrigins = process.env.FRONTEND_ORIGIN
    ?.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  const allowedOrigins: (string | RegExp)[] = [
    'http://localhost:4200',
    'http://127.0.0.1:4200',
    /^https:\/\/nbs-[a-z0-9-]+\.vercel\.app$/i,
    ...(configuredOrigins ?? []),
  ];

  app.enableCors({
    origin: allowedOrigins,
  });
  const swaggerConfig = new DocumentBuilder()
    .setTitle('FamilyConnect API')
    .setDescription('FamilyConnect backend API')
    .setVersion('1.0')
    .build();

  const swaggerDocument = SwaggerModule.createDocument(
    app,
    swaggerConfig,
  );

  SwaggerModule.setup(
    'api-docs',
    app,
    swaggerDocument,
  );

  return app;
}

export async function bootstrap(): Promise<void> {
  const port = Number(process.env.PORT ?? environment.port);

  if (
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535
  ) {
    throw new Error('Invalid PORT configuration.');
  }

  const app = await createApplication();

  await app.listen(port, '0.0.0.0');

  console.log(`FamilyConnect API running on port ${port}`);
  console.log(
    `Swagger documentation: http://localhost:${port}/api-docs`,
  );
}

export function startApplication(
  isMain: boolean,
): Promise<void> | undefined {
  if (!isMain) {
    return undefined;
  }

  return bootstrap().catch(handleBootstrapError);
}

void startApplication(require.main === module);