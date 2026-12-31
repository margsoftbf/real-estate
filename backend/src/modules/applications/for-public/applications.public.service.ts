import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ApplicationsPublicCreateDto } from './dto/applications-public-create.dto';
import { Property } from '../../properties/entities/property.entity';
import { ApplicationCreatedDto } from '../application-created.dto';
import { ApplicationSubmissionService } from '../application-submission.service';
import { ExceptionConstants } from '../../../exceptions/exceptions.constants';

@Injectable()
export class ApplicationsPublicService {
  constructor(
    @InjectRepository(Property)
    private propertiesRepository: Repository<Property>,
    private applicationSubmission: ApplicationSubmissionService,
  ) {}

  async create({
    propertySlug,
    ...application
  }: ApplicationsPublicCreateDto): Promise<ApplicationCreatedDto> {
    const property = await this.propertiesRepository.findOne({
      where: { slug: propertySlug, isActive: true },
    });

    if (!property) {
      throw new NotFoundException(
        ExceptionConstants.ApplicationsErrors.applicationPropertyNotFound,
      );
    }

    return this.applicationSubmission.submit({
      ...application,
      property,
      applicant: null,
    });
  }
}
