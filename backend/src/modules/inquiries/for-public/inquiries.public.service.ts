import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ExceptionConstants } from '../../../exceptions';
import { EmailQueueService } from '../../emails/email-queue.service';
import { Property } from '../../properties/entities/property.entity';
import { Inquiry } from '../entities/inquiry.entity';
import { InquiryPublicCreateDto } from './dto/inquiry-public-create.dto';

@Injectable()
export class InquiriesPublicService {
  constructor(
    @InjectRepository(Property)
    private propertyRepository: Repository<Property>,
    private emailQueue: EmailQueueService,
  ) {}

  async create({
    propertySlug,
    ...inquiry
  }: InquiryPublicCreateDto): Promise<void> {
    const property = await this.propertyRepository.findOne({
      where: { slug: propertySlug, isActive: true },
      relations: ['owner'],
    });

    if (!property) {
      throw new NotFoundException(
        ExceptionConstants.PropertyErrors.propertyNotFound,
      );
    }

    await this.propertyRepository.manager.transaction(async (manager) => {
      await manager.insert(Inquiry, {
        ...inquiry,
        property: { id: property.id },
      });

      if (!property.owner) {
        return;
      }

      await this.emailQueue.add(
        {
          recipient: property.owner.email,
          subject: `New question about ${property.title ?? 'your listing'}`,
          text: `${inquiry.senderName} (${inquiry.senderEmail}) wrote:\n\n${inquiry.message}`,
        },
        manager,
      );
    });
  }
}
