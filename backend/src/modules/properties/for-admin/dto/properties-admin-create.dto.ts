import { OmitType } from '@nestjs/mapped-types';
import {
  IsNotEmpty,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';
import { PropertiesLandlordCreateDto } from '../../for-landlord/dto/properties-landlord-create.dto';

// The addresses /properties/rent and /properties/buy are lists.
const SLUG_PATTERN = /^(?!(rent|buy)$)[\da-z]+(-[\da-z]+)*$/i;

export class PropertiesAdminCreateDto extends OmitType(
  PropertiesLandlordCreateDto,
  ['priceChangeReason'] as const,
) {
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  @Matches(SLUG_PATTERN)
  slug: string;

  @IsUUID()
  ownerId: string;
}
