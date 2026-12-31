import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ThrottlerModule } from '@nestjs/throttler';
import * as request from 'supertest';
import { App } from 'supertest/types';
import { throttlerConfig } from '../../../config/throttler.config';
import { validationConfig } from '../../../config/validation.config';
import { ApplicationStatus } from '../entities/application.entity';
import { ApplicationsPublicController } from './applications.public.controller';
import { ApplicationsPublicService } from './applications.public.service';

describe('POST /applications (e2e)', () => {
  const create = jest.fn();
  const application = {
    propertySlug: 'sunny-loft',
    applicantName: 'Jane Smith',
    applicantEmail: 'jane@example.com',
  };
  let app: INestApplication<App>;

  const send = (body: object) =>
    request(app.getHttpServer()).post('/applications').send(body);

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot(throttlerConfig)],
      controllers: [ApplicationsPublicController],
      providers: [{ provide: ApplicationsPublicService, useValue: { create } }],
    }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe(validationConfig));
    await app.listen(0, '127.0.0.1');
  });

  beforeEach(() => create.mockReset());

  afterAll(() => app.close());

  it('passes a valid application on with a lowercase email', async () => {
    const created = { slug: 'jane-loft', status: ApplicationStatus.PENDING };
    create.mockResolvedValue(created);

    const { body } = await send({
      ...application,
      applicantEmail: 'Jane@Example.com',
      status: 'accepted',
    }).expect(201);

    expect(body).toEqual(created);
    expect(create.mock.calls).toEqual([[application]]);
  });

  it.each([
    ['no property', { propertySlug: undefined }],
    ['an empty name', { applicantName: '' }],
    ['a name longer than the column', { applicantName: 'a'.repeat(101) }],
    ['a malformed email', { applicantEmail: 'jane' }],
    ['a negative rent', { proposedRent: -1 }],
    ['a rent sent as text', { proposedRent: '900' }],
    ['a malformed date', { preferredMoveInDate: 'tomorrow' }],
  ])('rejects %s before it reaches the service', async (_, invalid) => {
    await send({ ...application, ...invalid }).expect(400);

    expect(create).not.toHaveBeenCalled();
  });
});
