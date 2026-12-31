import { PaginatedResponse } from '../../../../shared/types/base.dto';
import { InquiryStatus } from '../../entities/inquiry.entity';

class InquiryPropertyDto {
  slug: string;
  title: string | null;
  city: string;
  isActive: boolean;
}

export class InquiryLandlordReadDto {
  id: string;
  senderName: string;
  senderEmail: string;
  message: string;
  status: InquiryStatus;
  createdAt: Date;
  property: InquiryPropertyDto;
}

export class InquiriesLandlordReadManyResponseDto extends PaginatedResponse {
  data: InquiryLandlordReadDto[];
}
