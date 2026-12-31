import { Body, Controller, INestApplication, Post } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ThrottlerModule } from '@nestjs/throttler';
import * as request from 'supertest';
import { App } from 'supertest/types';
import {
  LimitRequests,
  LimitSignIns,
  throttlerConfig,
} from './throttler.config';

@Controller()
class LimitedController {
  @Post('login')
  @LimitSignIns()
  login(@Body() body: object) {
    return body;
  }

  @Post('register')
  @LimitRequests()
  register(@Body() body: object) {
    return body;
  }
}

describe('request limits', () => {
  let app: INestApplication<App>;

  const sendMany = async (path: string, email: string, count: number) => {
    const statuses: number[] = [];

    for (let index = 0; index < count; index++) {
      const { status } = await request(app.getHttpServer())
        .post(path)
        .send({ email });
      statuses.push(status);
    }

    return statuses;
  };

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        ThrottlerModule.forRoot({ ...throttlerConfig, skipIf: undefined }),
      ],
      controllers: [LimitedController],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.listen(0, '127.0.0.1');
  });

  afterEach(() => app.close());

  it('blocks repeated sign-ins to one account, also with another letter case', async () => {
    await sendMany('/login', 'a@example.com', 10);

    await expect(sendMany('/login', 'A@example.com', 1)).resolves.toEqual([
      429,
    ]);
    await expect(sendMany('/login', 'b@example.com', 1)).resolves.toEqual([
      201,
    ]);
  });

  it('counts registrations by address, whatever the email', async () => {
    await sendMany('/register', 'a@example.com', 10);

    await expect(sendMany('/register', 'b@example.com', 1)).resolves.toEqual([
      429,
    ]);
  });
});
