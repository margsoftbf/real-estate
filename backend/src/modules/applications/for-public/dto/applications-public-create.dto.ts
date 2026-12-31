import {
  IsDateString,
  IsEmail,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Lowercase } from '../../../../utils/lowercase.decorator';
import { MAX_PRICE } from '../../../properties/entities/property.entity';

export class ApplicationsPublicCreateDto {
  @IsString()
  propertySlug: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  applicantName: string;

  @IsEmail()
  @Lowercase()
  @MaxLength(255)
  applicantEmail: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  applicantPhone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  message?: string;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(MAX_PRICE)
  proposedRent?: number;

  @IsOptional()
  @IsDateString({ strict: true })
  preferredMoveInDate?: string;
}
