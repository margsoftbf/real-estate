import {
  IsDateString,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { MAX_PRICE } from '../../../properties/entities/property.entity';

export class ApplicationsTenantCreateDto {
  @IsString()
  propertySlug: string;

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
