import { ValidationPipe } from '@nestjs/common';
import { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface';
import { NestExpressApplication } from '@nestjs/platform-express';
import { requestLogger } from './request-logger.middleware';
import { validationConfig } from './validation.config';

export const configureApp = (
  app: NestExpressApplication,
  corsOptions?: CorsOptions,
): void => {
  app.disable('x-powered-by');
  app.enableCors(corsOptions);
  app.use(requestLogger);
  app.useGlobalPipes(new ValidationPipe(validationConfig));
};
