import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, EntityManager, Repository } from 'typeorm';
import { Property } from '../entities/property.entity';
import { User } from '../../users/entities/user.entity';
import { PropertiesAdminCreateDto } from './dto/properties-admin-create.dto';
import { PropertiesAdminUpdateDto } from './dto/properties-admin-update.dto';
import {
  FilterOperator,
  paginate,
  PaginateConfig,
  PaginateQuery,
} from 'nestjs-paginate';
import { assertCanBeChanged } from '../assert-can-be-changed';
import { PropertyEventType } from '../entities/property-event.entity';
import { findPropertyChanges } from '../history/property-changes';
import { PropertyEventResponseDto } from '../history/property-event.response.dto';
import { PropertyHistoryService } from '../history/property-history.service';
import { findFirstPublication } from '../first-publication';
import { appendPriceChange } from '../price-history';
import { isUniqueViolation } from '../../../db/is-unique-violation';
import { ExceptionConstants } from '../../../exceptions';

export const findAllPropertiesAdminConfig: PaginateConfig<Property> = {
  sortableColumns: ['createdAt', 'price', 'city', 'isPopular', 'isActive'],
  nullSort: 'last',
  relations: ['owner'],
  defaultSortBy: [['createdAt', 'DESC']],
  searchableColumns: ['title', 'description', 'city', 'country', 'owner.email'],
  filterableColumns: {
    city: [FilterOperator.ILIKE],
    country: [FilterOperator.ILIKE],
    type: [FilterOperator.EQ],
    isActive: [FilterOperator.EQ],
    isPopular: [FilterOperator.EQ],
    'owner.id': [FilterOperator.EQ],
  },
  defaultLimit: 20,
  maxLimit: 100,
};

@Injectable()
export class PropertyAdminService {
  constructor(
    @InjectRepository(Property)
    private propertyRepository: Repository<Property>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private propertyHistory: PropertyHistoryService,
  ) {}

  async create(
    createPropertyDto: Omit<PropertiesAdminCreateDto, 'ownerId'>,
    ownerId: string,
    adminId: string,
  ) {
    const owner = await this.userRepository.findOne({ where: { id: ownerId } });
    if (!owner) {
      throw new NotFoundException(ExceptionConstants.UsersErrors.userNotFound);
    }

    const property = this.propertyRepository.create({
      ...createPropertyDto,
      ...findFirstPublication(null, createPropertyDto.isActive ?? true),
      owner,
      priceHistory: [
        {
          price: createPropertyDto.price,
          date: new Date(),
          reason: 'Initial listing by admin',
        },
      ],
    });

    return this.propertyRepository.manager.transaction(async (manager) => {
      const savedProperty = await this.save(property, manager);
      await this.propertyHistory.record(
        {
          propertyId: savedProperty.id,
          actorId: adminId,
          type: PropertyEventType.CREATED,
        },
        manager,
      );

      return savedProperty;
    });
  }

  async findAll(query: PaginateQuery) {
    const queryBuilder = this.propertyRepository
      .createQueryBuilder('property')
      .leftJoinAndSelect('property.owner', 'owner');

    return paginate(query, queryBuilder, findAllPropertiesAdminConfig);
  }

  async findOne(id: string) {
    const property = await this.propertyRepository.findOne({
      where: { id },
      relations: ['owner'],
      withDeleted: true,
    });

    return this.assertFound(property);
  }

  async findHistory(id: string): Promise<PropertyEventResponseDto[]> {
    await this.findOne(id);

    return this.propertyHistory.findAll(id);
  }

  async lock(id: string, manager: EntityManager): Promise<Property> {
    const property = await manager.getRepository(Property).findOne({
      where: { id },
      relations: ['owner'],
      withDeleted: true,
      lock: { mode: 'pessimistic_write', tables: ['properties'] },
    });

    return this.assertFound(property);
  }

  async update(
    id: string,
    updatePropertyDto: PropertiesAdminUpdateDto,
    adminId: string,
  ) {
    await this.propertyRepository.manager.transaction(async (manager) => {
      const property = await this.lock(id, manager);
      const { price, isActive } = updatePropertyDto;
      assertCanBeChanged(property, updatePropertyDto);

      const priceHistory = appendPriceChange(
        property,
        price,
        'Price updated by admin',
      );

      await this.save(
        {
          id,
          ...updatePropertyDto,
          ...findFirstPublication(property.publishedAt, isActive),
          ...(priceHistory && { priceHistory }),
        },
        manager,
      );
      await this.propertyHistory.recordUpdate(
        id,
        adminId,
        findPropertyChanges(property, updatePropertyDto),
        manager,
      );
    });

    return this.findOne(id);
  }

  async remove(id: string, adminId: string): Promise<void> {
    await this.propertyRepository.manager.transaction(async (manager) => {
      const property = await this.lock(id, manager);

      if (property.deletedAt) {
        return;
      }

      await manager.getRepository(Property).softRemove(property);
      await this.propertyHistory.record(
        { propertyId: id, actorId: adminId, type: PropertyEventType.REMOVED },
        manager,
      );
    });
  }

  private assertFound(property: Property | null): Property {
    if (!property) {
      throw new NotFoundException(
        ExceptionConstants.PropertyErrors.propertyNotFound,
      );
    }

    return property;
  }

  private async save<T extends DeepPartial<Property>>(
    property: T,
    manager: EntityManager,
  ) {
    try {
      return await manager.getRepository(Property).save(property);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException(
          ExceptionConstants.PropertyErrors.slugAlreadyTaken,
        );
      }

      throw error;
    }
  }
}
