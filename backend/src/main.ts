import { NestFactory } from '@nestjs/core';
import { Request, Response } from 'express';
import { AppModule } from './app.module';
import { INestApplication, Logger } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { configureApp } from './config/configure-app';
import { corsConfig } from './config/cors.config';
import { createLogger } from './config/logger.config';

const logger = new Logger('Bootstrap');

let startedApp: Promise<INestApplication> | undefined;

const start = async (): Promise<INestApplication> => {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: createLogger(),
  });

  configureApp(app, corsConfig);
  // Vercel is the only proxy, without this every request has its address.
  app.set('trust proxy', 1);

  return app.init();
};

const bootstrap = (): Promise<INestApplication> => {
  startedApp ??= start().catch((error: unknown) => {
    startedApp = undefined;
    throw error;
  });

  return startedApp;
};

// eslint-disable-next-line unicorn/no-anonymous-default-export
export default async (req: Request, res: Response) => {
  try {
    if (req.method === 'OPTIONS') {
      res.status(200).end();
      return;
    }

    const app = await bootstrap();
    const expressApp = app.getHttpAdapter().getInstance();

    return expressApp(req, res);
  } catch (error) {
    logger.error('Error in serverless function', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};
