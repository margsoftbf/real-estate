import { randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/config/configure-app';
import { EmailWorkerService } from '../src/modules/emails/email-worker.service';
import { EmailSender } from '../src/modules/emails/email-sender';
import {
  DiskPhotoStorage,
  PhotoStorage,
} from '../src/modules/photos/photo-storage';
import { User, UserRole } from '../src/modules/users/entities/user.entity';

export type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1']);

export const PASSWORD = 'Password123!';

// The tests add accounts and listings, so they must not reach a shared database.
const assertLocalDatabase = (): void => {
  const { hostname } = new URL(process.env.DATABASE_URL ?? '');

  if (!LOCAL_HOSTS.has(hostname)) {
    throw new Error(`Refusing to run tests on the database at ${hostname}`);
  }
};

export const createTestApp = async () => {
  assertLocalDatabase();
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(EmailSender)
    .useValue({ send: () => Promise.resolve() })
    .overrideProvider(EmailWorkerService)
    .useValue({})
    .overrideProvider(PhotoStorage)
    .useValue(new DiskPhotoStorage(tmpdir(), 'http://localhost/uploads'))
    .compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>();
  configureApp(app);
  await app.listen(0, '127.0.0.1');

  return app;
};

export const createApiClient = (app: NestExpressApplication) => {
  const send = (
    method: Method,
    path: string,
    token?: string,
    body?: object,
  ) => {
    const pending = request(app.getHttpServer())[method](path);

    return (token ? pending.auth(token, { type: 'bearer' }) : pending).send(
      body,
    );
  };

  const signUp = async (role: UserRole) => {
    const email = `${randomUUID()}@example.com`;
    const registeredRole = role === UserRole.ADMIN ? UserRole.LANDLORD : role;
    await send('post', '/auth/register', undefined, {
      email,
      password: PASSWORD,
      role: registeredRole,
      privacyConsent: true,
    }).expect(204);

    if (role !== registeredRole) {
      await app.get(DataSource).getRepository(User).update({ email }, { role });
    }

    const { body } = await send('post', '/auth/login', undefined, {
      email,
      password: PASSWORD,
    }).expect(201);

    return { email, token: String(body.access_token) };
  };

  return { send, signUp };
};
