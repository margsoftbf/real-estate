import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ExceptionConstants } from '../../../exceptions';
import { Property } from '../entities/property.entity';
import { SavedProperty } from '../entities/saved-property.entity';
import { PropertyPublicReadManyDto } from '../for-public/dto/properties-public-read-many.response.dto';
import { toPublicListItem } from '../for-public/public-list-item';

@Injectable()
export class SavedPropertyTenantService {
  constructor(
    @InjectRepository(SavedProperty)
    private savedPropertyRepository: Repository<SavedProperty>,
    @InjectRepository(Property)
    private propertyRepository: Repository<Property>,
  ) {}

  async findAll(userId: string): Promise<PropertyPublicReadManyDto[]> {
    const savedProperties = await this.savedPropertyRepository.find({
      where: { userId, property: { isActive: true } },
      relations: ['property'],
      order: { createdAt: 'DESC' },
    });

    return savedProperties.map(({ property }) => toPublicListItem(property));
  }

  async save(slug: string, userId: string): Promise<void> {
    const property = await this.propertyRepository.findOne({
      where: { slug, isActive: true },
      select: { id: true },
    });

    if (!property) {
      throw new NotFoundException(
        ExceptionConstants.PropertyErrors.propertyNotFound,
      );
    }

    await this.savedPropertyRepository
      .createQueryBuilder()
      .insert()
      .values({ userId, propertyId: property.id })
      .orIgnore()
      .execute();
  }

  async remove(slug: string, userId: string): Promise<void> {
    const property = await this.propertyRepository.findOne({
      where: { slug },
      select: { id: true },
    });

    if (!property) {
      return;
    }

    await this.savedPropertyRepository.delete({
      userId,
      propertyId: property.id,
    });
  }
}
