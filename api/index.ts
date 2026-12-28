import type { IncomingMessage, ServerResponse } from 'node:http';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { createApplication } from '../src/main';

let application: Promise<NestFastifyApplication> | undefined;

async function getApplication(): Promise<NestFastifyApplication> {
  if (!application) {
    application = (async () => {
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
  const app = await getApplication();
  const fastify = app.getHttpAdapter().getInstance();

  fastify.server.emit('request', request, response);
}
