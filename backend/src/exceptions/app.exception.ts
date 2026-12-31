import { HttpException, HttpStatus } from '@nestjs/common';
import { IException } from './exception.interface';

export abstract class AppException extends HttpException {
  readonly code?: number;
  readonly description?: string;
  readonly timestamp = new Date().toISOString();

  protected constructor(exception: IException, status: HttpStatus) {
    super(exception.message, status, {
      cause: exception.cause,
      description: exception.description,
    });
    this.code = exception.code;
    this.description = exception.description;
  }
}
