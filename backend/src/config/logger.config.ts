import { ConsoleLogger } from '@nestjs/common';

export const createLogger = (): ConsoleLogger =>
  new ConsoleLogger({
    json: process.env.NODE_ENV === 'production',
    logLevels: ['error', 'warn', 'log'],
  });
