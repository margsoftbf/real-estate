import {
  Equals,
  IsBoolean,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Lowercase } from '../../../utils/lowercase.decorator';
import { UserRole } from '../../users/entities/user.entity';

export const SELF_REGISTRATION_ROLES = [
  UserRole.LANDLORD,
  UserRole.TENANT,
] as const;

export class RegisterDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  firstName?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  lastName?: string;

  @IsEmail()
  @Lowercase()
  email: string;

  @IsString()
  @MinLength(6)
  @MaxLength(255)
  password: string;

  @IsIn(SELF_REGISTRATION_ROLES)
  role: (typeof SELF_REGISTRATION_ROLES)[number];

  @Equals(true)
  privacyConsent: boolean;

  @IsOptional()
  @IsBoolean()
  marketingConsent?: boolean;
}
