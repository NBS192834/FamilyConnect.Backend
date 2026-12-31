import { createRequire } from 'node:module';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';

let application: Promise<NestFastifyApplication> | undefined;

function logRuntimeDiagnostics(): void {
  const features = process.features as unknown as {
    require_module?: boolean;
  };

  const runtimeFlags = [
    ...process.execArgv,
    ...(process.env.NODE_OPTIONS?.match(/--[^\s]+/g) ?? []),
  ];

  const requireModuleDisabled = runtimeFlags.some(
    (flag) =>
      flag === '--no-require-module' ||
      flag === '--no-experimental-require-module',
  );

  console.info(
    '[runtime-diagnostic] Node runtime:',
    JSON.stringify({
      nodeVersion: process.version,
      v8Version: process.versions.v8,
      platform: process.platform,
      architecture: process.arch,
      requireModuleSupported: features.require_module ?? null,
      requireModuleDisabled,
      execArgv: process.execArgv,
    }),
  );

  try {
    const rootRequire = createRequire(__filename);
    const middiePath = rootRequire.resolve('@fastify/middie');
    const middieRequire = createRequire(middiePath);
    const pathToRegexpPath = middieRequire.resolve('path-to-regexp');

    console.info(
      '[runtime-diagnostic] Dependency resolution:',
      JSON.stringify({
        middiePath,
        pathToRegexpPath,
      }),
    );

    try {
      middieRequire(pathToRegexpPath);
      console.info(
        '[runtime-diagnostic] path-to-regexp require probe: SUCCESS',
      );
    } catch (error) {
      console.error(
        '[runtime-diagnostic] path-to-regexp require probe: FAILED',
        error,
      );
    }
  } catch (error) {
    console.error(
      '[runtime-diagnostic] Dependency resolution failed:',
      error,
    );
  }
}

async function getApplication(): Promise<NestFastifyApplication> {
  if (!application) {
    application = (async () => {
      // Import NestJS only after runtime diagnostics have been recorded.
      const { createApplication } = await import('../src/main');

      const app = await createApplication();
      await app.init();

      const fastify = app.getHttpAdapter().getInstance();
      await fastify.ready();

      return app;
    })().catch((error) => {
      application = undefined;
      throw error;
    });
  }

  return application;
}

export default async function handler(
  request: IncomingMessage,
  response: ServerResponse,
): Promise<void> {
  logRuntimeDiagnostics();

  const app = await getApplication();
  const fastify = app.getHttpAdapter().getInstance();

  fastify.server.emit('request', request, response);
}