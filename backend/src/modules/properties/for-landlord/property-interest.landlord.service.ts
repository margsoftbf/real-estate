import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  Application,
  ApplicationStatus,
} from '../../applications/entities/application.entity';
import { Inquiry } from '../../inquiries/entities/inquiry.entity';
import { Property } from '../entities/property.entity';
import { SavedProperty } from '../entities/saved-property.entity';
import { PropertyInterestDto } from './dto/property-interest.response.dto';

const NO_INTEREST: PropertyInterestDto = {
  saved: 0,
  inquiries: 0,
  applications: 0,
};

type RawInterest = Record<'id' | keyof PropertyInterestDto, string>;

@Injectable()
export class PropertyInterestLandlordService {
  constructor(
    @InjectRepository(Property)
    private propertyRepository: Repository<Property>,
  ) {}

  async findFor(
    propertyIds: string[],
  ): Promise<(propertyId: string) => PropertyInterestDto> {
    if (propertyIds.length === 0) {
      return () => NO_INTEREST;
    }

    const rows = await this.propertyRepository
      .createQueryBuilder('property')
      .select('property.id', 'id')
      .addSelect(
        (query) =>
          query
            .select('COUNT(*)')
            .from(SavedProperty, 'saved')
            .where('saved.propertyId = property.id'),
        'saved',
      )
      .addSelect(
        (query) =>
          query
            .select('COUNT(*)')
            .from(Inquiry, 'inquiry')
            .where('inquiry.property = property.id'),
        'inquiries',
      )
      .addSelect(
        (query) =>
          query
            .select('COUNT(*)')
            .from(Application, 'application')
            .where('application.property = property.id')
            .andWhere('application.status != :withdrawn'),
        'applications',
      )
      .where('property.id IN (:...propertyIds)', { propertyIds })
      .setParameter('withdrawn', ApplicationStatus.WITHDRAWN)
      .getRawMany<RawInterest>();

    const interestById = new Map(
      rows.map(({ id, saved, inquiries, applications }) => [
        id,
        {
          saved: Number(saved),
          inquiries: Number(inquiries),
          applications: Number(applications),
        },
      ]),
    );

    return (propertyId) => interestById.get(propertyId) ?? NO_INTEREST;
  }
}
