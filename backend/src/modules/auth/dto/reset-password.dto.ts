import { PickType } from '@nestjs/mapped-types';
import { IsJWT } from 'class-validator';
import { RegisterDto } from './register.dto';

export class ResetPasswordDto extends PickType(RegisterDto, [
  'password',
] as const) {
  @IsJWT()
  token: string;
}
