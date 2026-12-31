import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import {
  FilterOperator,
  paginate,
  PaginateConfig,
  PaginateQuery,
} from 'nestjs-paginate';
import { Property, PropertyType } from '../entities/property.entity';
import { assertCanBeChanged } from '../assert-can-be-changed';
import { PropertyEventType } from '../entities/property-event.entity';
import { findPropertyChanges } from '../history/property-changes';
import { PropertyEventResponseDto } from '../history/property-event.response.dto';
import { PropertyHistoryService } from '../history/property-history.service';
import { findFirstPublication } from '../first-publication';
import { appendPriceChange } from '../price-history';
import { applyPropertyFilters } from '../property.filters';
import { User } from '../../users/entities/user.entity';
import { PropertiesLandlordCreateDto } from './dto/properties-landlord-create.dto';
import { PropertiesLandlordUpdateDto } from './dto/properties-landlord-update.dto';
import {
  PropertyLandlordReadManyDto,
  PropertyLandlordReadManyResponseDto,
} from './dto/properties-landlord-read-many.response.dto';
import { PropertyLandlordReadOneDto } from './dto/properties-landlord-read-one.response.dto';
import { PropertyLandlordStatsDto } from './dto/properties-landlord-stats.response.dto';
import { PropertyInterestLandlordService } from './property-interest.landlord.service';
import { ExceptionConstants } from '../../../exceptions/exceptions.constants';
import { generateRandomString, slugify } from '../../../utils/utils';

export const propertiesLandlordFindAllConfig: PaginateConfig<Property> = {
  sortableColumns: ['createdAt', 'price', 'city'],
  nullSort: 'last',
  relations: [],
  defaultSortBy: [['createdAt', 'DESC']],
  searchableColumns: ['title', 'city', 'country', 'description'],
  filterableColumns: {
    type: [FilterOperator.EQ],
    city: [FilterOperator.EQ],
    country: [FilterOperator.EQ],
    isActive: [FilterOperator.EQ],
  },
};

type RawPropertyStats = Record<keyof PropertyLandlordStatsDto, string | null>;

const IS_RENT = `property.type = '${PropertyType.RENT}'`;
const IS_ACTIVE = 'property.isActive = true';

const toNullableNumber = (value?: string | null): number | null =>
  value == null ? null : Number(value);

@Injectable()
export class PropertyLandlordService {
  constructor(
    @InjectRepository(Property)
    private propertyRepository: Repository<Property>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private propertyHistory: PropertyHistoryService,
    private propertyInterest: PropertyInterestLandlordService,
  ) {}

  async create(
    createPropertyDto: PropertiesLandlordCreateDto,
    ownerId: string,
  ) {
    const owner = await this.userRepository.findOne({ where: { id: ownerId } });
    if (!owner) {
      throw new NotFoundException(ExceptionConstants.UsersErrors.userNotFound);
    }

    const property = this.propertyRepository.create({
      ...createPropertyDto,
      ...findFirstPublication(null, createPropertyDto.isActive ?? true),
      slug: this.buildSlug(createPropertyDto.title),
      owner,
      priceHistory: [
        {
          price: createPropertyDto.price,
          date: new Date(),
          reason: 'Initial listing',
        },
      ],
    });

    return this.propertyRepository.manager.transaction(async (manager) => {
      const savedProperty = await manager
        .getRepository(Property)
        .save(property);
      await this.propertyHistory.record(
        {
          propertyId: savedProperty.id,
          actorId: ownerId,
          type: PropertyEventType.CREATED,
        },
        manager,
      );

      return { id: savedProperty.id, ...this.toReadOneDto(savedProperty) };
    });
  }

  async findAll(
    query: PaginateQuery,
    ownerId: string,
  ): Promise<PropertyLandlordReadManyResponseDto> {
    const queryBuilder = this.propertyRepository
      .createQueryBuilder('property')
      .leftJoin('property.owner', 'owner')
      .where('owner.id = :ownerId', { ownerId });
    applyPropertyFilters(queryBuilder, query.filter);

    const paginatedResult = await paginate(
      query,
      queryBuilder,
      propertiesLandlordFindAllConfig,
    );

    const getInterest = await this.propertyInterest.findFor(
      paginatedResult.data.map(({ id }) => id),
    );
    const mappedProperties: PropertyLandlordReadManyDto[] =
      paginatedResult.data.map((property) => ({
        slug: property.slug,
        type: property.type,
        price: property.price,
        city: property.city,
        country: property.country,
        title: property.title,
        photos: property.photos,
        features: property.features,
        isPopular: property.isPopular,
        isActive: property.isActive,
        availabilityStatus: property.availabilityStatus,
        blockReason: property.blockReason,
        interest: getInterest(property.id),
        createdAt: property.createdAt,
        updatedAt: property.updatedAt,
      }));

    return {
      data: mappedProperties,
      meta: paginatedResult.meta,
      links: paginatedResult.links,
    };
  }

  async getStats(ownerId: string): Promise<PropertyLandlordStatsDto> {
    const stats = await this.propertyRepository
      .createQueryBuilder('property')
      .innerJoin('property.owner', 'owner')
      .select('COUNT(*)', 'totalCount')
      .addSelect(`COUNT(*) FILTER (WHERE ${IS_RENT})`, 'rentCount')
      .addSelect(`COUNT(*) FILTER (WHERE NOT ${IS_RENT})`, 'saleCount')
      .addSelect(`COUNT(*) FILTER (WHERE ${IS_ACTIVE})`, 'activeCount')
      .addSelect(
        `COUNT(*) FILTER (WHERE ${IS_RENT} AND ${IS_ACTIVE})`,
        'activeRentCount',
      )
      .addSelect('ROUND(AVG(property.price))', 'averagePrice')
      .addSelect(
        `ROUND(AVG(property.price) FILTER (WHERE ${IS_RENT} AND ${IS_ACTIVE}))`,
        'averageRent',
      )
      .where('owner.id = :ownerId', { ownerId })
      .getRawOne<RawPropertyStats>();

    return {
      totalCount: Number(stats?.totalCount ?? 0),
      rentCount: Number(stats?.rentCount ?? 0),
      saleCount: Number(stats?.saleCount ?? 0),
      activeCount: Number(stats?.activeCount ?? 0),
      activeRentCount: Number(stats?.activeRentCount ?? 0),
      averagePrice: toNullableNumber(stats?.averagePrice),
      averageRent: toNullableNumber(stats?.averageRent),
    };
  }

  async findOne(
    slug: string,
    ownerId: string,
  ): Promise<PropertyLandlordReadOneDto> {
    return this.toReadOneDto(await this.findOwnedProperty(slug, ownerId));
  }

  async update(
    slug: string,
    updatePropertyDto: PropertiesLandlordUpdateDto,
    ownerId: string,
  ): Promise<PropertyLandlordReadOneDto> {
    const { priceChangeReason, ...update } = updatePropertyDto;

    await this.propertyRepository.manager.transaction(async (manager) => {
      const property = await this.lockOwnedProperty(slug, ownerId, manager);
      assertCanBeChanged(property, update);

      const priceHistory = appendPriceChange(
        property,
        update.price,
        priceChangeReason || 'Price updated',
      );
      const changes = findPropertyChanges(property, update);

      await manager.getRepository(Property).save({
        id: property.id,
        ...update,
        ...findFirstPublication(property.publishedAt, update.isActive),
        ...(priceHistory && { priceHistory }),
      });

      await this.propertyHistory.recordUpdate(
        property.id,
        ownerId,
        changes,
        manager,
      );
    });

    return this.findOne(slug, ownerId);
  }

  async remove(slug: string, ownerId: string) {
    await this.propertyRepository.manager.transaction(async (manager) => {
      const property = await this.lockOwnedProperty(slug, ownerId, manager);

      await manager.getRepository(Property).softRemove(property);
      await this.propertyHistory.record(
        {
          propertyId: property.id,
          actorId: ownerId,
          type: PropertyEventType.REMOVED,
        },
        manager,
      );
    });
  }

  async findHistory(
    slug: string,
    ownerId: string,
  ): Promise<PropertyEventResponseDto[]> {
    const { id } = await this.findOwnedProperty(slug, ownerId);

    return this.propertyHistory.findAll(id);
  }

  private async findOwnedProperty(
    slug: string,
    ownerId: string,
  ): Promise<Property> {
    const property = await this.propertyRepository.findOne({
      where: { slug },
      relations: ['owner'],
    });

    return this.assertOwned(property, ownerId);
  }

  private async lockOwnedProperty(
    slug: string,
    ownerId: string,
    manager: EntityManager,
  ): Promise<Property> {
    const property = await manager.getRepository(Property).findOne({
      where: { slug },
      relations: ['owner'],
      lock: { mode: 'pessimistic_write', tables: ['properties'] },
    });

    return this.assertOwned(property, ownerId);
  }

  private assertOwned(property: Property | null, ownerId: string): Property {
    if (!property) {
      throw new NotFoundException(
        ExceptionConstants.PropertyErrors.propertyNotFound,
      );
    }

    if (property.owner?.id !== ownerId) {
      throw new ForbiddenException(
        ExceptionConstants.PropertyErrors.propertyIsNotYours,
      );
    }

    return property;
  }

  private toReadOneDto(property: Property): PropertyLandlordReadOneDto {
    return {
      slug: property.slug,
      type: property.type,
      price: property.price,
      city: property.city,
      country: property.country,
      title: property.title,
      photos: property.photos,
      description: property.description,
      features: property.features,
      priceHistory: property.priceHistory,
      latitude: property.latitude,
      longitude: property.longitude,
      isPopular: property.isPopular,
      isActive: property.isActive,
      availabilityStatus: property.availabilityStatus,
      blockReason: property.blockReason,
      createdAt: property.createdAt,
      updatedAt: property.updatedAt,
    };
  }

  private buildSlug(title?: string | null): string {
    return `${slugify(title ?? '') || 'property'}-${generateRandomString(8)}`;
  }
}
