import { IsEmail } from 'class-validator';
import { Lowercase } from '../../../utils/lowercase.decorator';

export class ForgotPasswordDto {
  @IsEmail()
  @Lowercase()
  email: string;
}
