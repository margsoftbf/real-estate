import { HttpStatus } from '@nestjs/common';
import { AppException } from './app.exception';
import { IException } from './exception.interface';

export class UnauthorizedException extends AppException {
  constructor(exception: IException) {
    super(exception, HttpStatus.UNAUTHORIZED);
  }
}
