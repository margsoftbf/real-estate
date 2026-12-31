import { IsBoolean, IsIn, IsOptional, IsString } from 'class-validator';
import { OptionalNotNull } from '../../../../utils/optional-not-null.decorator';
import { ApplicationStatus } from '../../entities/application.entity';

const LANDLORD_STATUSES = [
  ApplicationStatus.PENDING,
  ApplicationStatus.ACCEPTED,
  ApplicationStatus.REJECTED,
] as const;

export class ApplicationsLandlordUpdateDto {
  @OptionalNotNull()
  @IsIn(LANDLORD_STATUSES)
  status?: (typeof LANDLORD_STATUSES)[number];

  @IsOptional()
  @IsString()
  landlordNotes?: string;

  @OptionalNotNull()
  @IsBoolean()
  isCurrentRenter?: boolean;
}
