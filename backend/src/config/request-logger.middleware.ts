import { Logger } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';

const logger = new Logger('Request');

export const requestLogger = (
  request: Request,
  response: Response,
  next: NextFunction,
): void => {
  const startedAt = performance.now();
  const { method, path } = request;

  response.on('finish', () => {
    logger.log({
      method,
      path,
      status: response.statusCode,
      durationMs: Math.round(performance.now() - startedAt),
    });
  });

  next();
};
