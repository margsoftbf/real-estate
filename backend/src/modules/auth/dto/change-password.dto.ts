import { PickType } from '@nestjs/mapped-types';
import { IsString, MaxLength } from 'class-validator';
import { RegisterDto } from './register.dto';

export class ChangePasswordDto extends PickType(RegisterDto, [
  'password',
] as const) {
  @IsString()
  @MaxLength(255)
  currentPassword: string;
}
