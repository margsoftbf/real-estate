import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { LimitRequests } from '../../../config/throttler.config';
import { InquiryPublicCreateDto } from './dto/inquiry-public-create.dto';
import { InquiriesPublicService } from './inquiries.public.service';

@Controller('inquiries')
export class InquiriesPublicController {
  constructor(
    private readonly inquiriesPublicService: InquiriesPublicService,
  ) {}

  @Post()
  @LimitRequests()
  @HttpCode(HttpStatus.NO_CONTENT)
  create(@Body() inquiry: InquiryPublicCreateDto): Promise<void> {
    return this.inquiriesPublicService.create(inquiry);
  }
}
