import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { MAX_PRICE } from '../../../properties/entities/property.entity';

export enum PropertyType {
  APARTMENT = 'apartment',
  HOUSE = 'house',
  STUDIO = 'studio',
  ROOM = 'room',
}

export enum ListingType {
  RENT = 'rent',
  SALE = 'sale',
}

export class GenerateDescriptionDto {
  @IsEnum(PropertyType)
  propertyType: PropertyType;

  @IsEnum(ListingType)
  listingType: ListingType;

  @IsNumber()
  @Min(1)
  @Max(100)
  rooms: number;

  @IsNumber()
  @Min(1)
  @Max(100_000)
  area: number;

  @IsString()
  @MaxLength(200)
  location: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(MAX_PRICE)
  price?: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  features?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  additionalInfo?: string;
}

export interface PropertyDescriptionResponse {
  description: string;
  tags: string[];
  highlights: string[];
  title: string;
}
