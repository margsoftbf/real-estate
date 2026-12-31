import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { Lowercase } from '../../../../utils/lowercase.decorator';

export class InquiryPublicCreateDto {
  @IsString()
  propertySlug: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  senderName: string;

  @IsEmail()
  @Lowercase()
  @MaxLength(255)
  senderEmail: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  message: string;
}
