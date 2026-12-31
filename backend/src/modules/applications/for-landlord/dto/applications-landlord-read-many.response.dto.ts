import { ApplicationStatus } from '../../entities/application.entity';
import { PaginatedResponse } from '../../../../shared/types/base.dto';
import { PropertyType } from '../../../properties/entities/property.entity';

export class ApplicationsLandlordReadManyDto {
  slug: string;
  status: ApplicationStatus;
  applicantName: string | null;
  applicantEmail: string | null;
  applicantPhone: string | null;
  message: string | null;
  proposedRent: number | null;
  preferredMoveInDate: Date | null;
  isCurrentRenter: boolean;
  createdAt: Date;
  updatedAt: Date;

  property: {
    slug: string;
    title: string | null;
    city: string;
    type: PropertyType;
    price: number;
    isActive: boolean;
  };
}

export class ApplicationsLandlordReadManyResponseDto extends PaginatedResponse {
  data: ApplicationsLandlordReadManyDto[];
}
