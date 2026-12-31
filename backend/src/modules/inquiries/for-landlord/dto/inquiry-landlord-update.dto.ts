import { IsEnum } from 'class-validator';
import { InquiryStatus } from '../../entities/inquiry.entity';

export class InquiryLandlordUpdateDto {
  @IsEnum(InquiryStatus)
  status: InquiryStatus;
}
