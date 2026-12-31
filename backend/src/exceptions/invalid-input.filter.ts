import { ArgumentsHost, BadRequestException, Catch } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { QueryFailedError } from 'typeorm';

// Unreadable values and characters such as \u0000, which PostgreSQL does not store.
const INVALID_INPUT_CODES = new Set<unknown>(['22P02', '22021', '22P05']);

/** Turns values that PostgreSQL cannot parse, such as an unknown enum in a filter, into 400. */
@Catch(QueryFailedError)
export class InvalidInputFilter extends BaseExceptionFilter {
  catch(error: QueryFailedError, host: ArgumentsHost): void {
    const isInvalidInput =
      'code' in error.driverError &&
      INVALID_INPUT_CODES.has(error.driverError.code);

    super.catch(
      isInvalidInput ? new BadRequestException('Invalid value') : error,
      host,
    );
  }
}
