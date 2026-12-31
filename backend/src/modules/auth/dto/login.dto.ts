import { IsEmail, IsString } from 'class-validator';
import { Lowercase } from '../../../utils/lowercase.decorator';

export class LoginDto {
  @IsEmail()
  @Lowercase()
  email: string;

  @IsString()
  password: string;
}
