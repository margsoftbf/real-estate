import { ServiceUnavailableException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { HealthController } from './health.controller';

describe('HealthController', () => {
  const query = jest.fn();
  let controller: HealthController;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [{ provide: DataSource, useValue: { query } }],
    }).compile();
    moduleRef.useLogger(false);
    controller = moduleRef.get(HealthController);
  });

  it('reports ok when the database responds', async () => {
    query.mockResolvedValue([]);

    await expect(controller.check()).resolves.toEqual({ status: 'ok' });
  });

  it('answers 503 when the database is down', async () => {
    query.mockRejectedValue(new Error('connection refused'));

    await expect(controller.check()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});
