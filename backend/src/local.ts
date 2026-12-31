import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { configureApp } from './config/configure-app';
import { createLogger } from './config/logger.config';
import { setupSwagger } from './config/swagger.config';
import { UPLOADS_DIRECTORY, UPLOADS_PATH } from './config/uploads.config';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: createLogger(),
  });

  configureApp(app);
  app.set('trust proxy', Number(process.env.TRUSTED_PROXIES ?? 0));
  setupSwagger(app);
  app.useStaticAssets(UPLOADS_DIRECTORY, { prefix: UPLOADS_PATH });
  await app.listen(process.env.PORT || 3001);
}
// eslint-disable-next-line @typescript-eslint/no-floating-promises, unicorn/prefer-top-level-await
bootstrap();
