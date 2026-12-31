import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { OptionalNotNull } from '../../../../utils/optional-not-null.decorator';
import {
  MAX_PRICE,
  PropertyFeatures,
  PropertyType,
} from '../../entities/property.entity';
import { IsPropertyFeatures } from '../../is-property-features.decorator';

export class PropertiesLandlordCreateDto {
  @IsEnum(PropertyType)
  type: PropertyType;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(MAX_PRICE)
  price: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  city: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  country: string;

  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number;

  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @OptionalNotNull()
  @IsArray()
  @ArrayMaxSize(30)
  @IsUrl(
    {
      protocols: ['http', 'https'],
      require_protocol: true,
      require_tld: false,
    },
    { each: true },
  )
  photos?: string[];

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsPropertyFeatures()
  features?: PropertyFeatures;

  @OptionalNotNull()
  @IsBoolean()
  isPopular?: boolean;

  @OptionalNotNull()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  priceChangeReason?: string;
}
