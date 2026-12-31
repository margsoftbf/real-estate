import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EmailsModule } from '../emails/emails.module';
import { Property } from '../properties/entities/property.entity';
import { Inquiry } from './entities/inquiry.entity';
import { InquiriesLandlordController } from './for-landlord/inquiries.landlord.controller';
import { InquiriesLandlordService } from './for-landlord/inquiries.landlord.service';
import { InquiriesPublicController } from './for-public/inquiries.public.controller';
import { InquiriesPublicService } from './for-public/inquiries.public.service';

@Module({
  imports: [TypeOrmModule.forFeature([Inquiry, Property]), EmailsModule],
  controllers: [InquiriesPublicController, InquiriesLandlordController],
  providers: [InquiriesPublicService, InquiriesLandlordService],
})
export class InquiriesModule {}
