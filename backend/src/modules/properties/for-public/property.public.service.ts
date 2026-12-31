import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { Property, PropertyType } from '../entities/property.entity';
import {
  FilterOperator,
  paginate,
  PaginateConfig,
  PaginateQuery,
} from 'nestjs-paginate';
import { PropertyPublicReadManyResponseDto } from './dto/properties-public-read-many.response.dto';
import { PropertiesPublicReadOneResponseDto } from './dto/properties-public-read-one.response.dto';
import { ExceptionConstants } from '../../../exceptions';
import { toPublicListItem } from './public-list-item';
import { applyPropertyFilters } from '../property.filters';

export const findAllPropertiesPublicConfig: PaginateConfig<Property> = {
  sortableColumns: ['createdAt', 'price', 'city', 'isPopular'],
  nullSort: 'last',
  relations: [],
  defaultSortBy: [
    ['isPopular', 'DESC'],
    ['createdAt', 'DESC'],
  ],
  searchableColumns: ['title', 'description', 'city', 'country'],
  filterableColumns: {
    city: [FilterOperator.EQ],
    country: [FilterOperator.ILIKE],
    type: [FilterOperator.EQ],
  },
  defaultLimit: 10,
  maxLimit: 50,
};

@Injectable()
export class PropertyPublicService {
  constructor(
    @InjectRepository(Property)
    private propertyRepository: Repository<Property>,
  ) {}

  async findAll(
    query: PaginateQuery,
  ): Promise<PropertyPublicReadManyResponseDto> {
    return this.paginateProperties(query, this.createActiveQueryBuilder());
  }

  async findBySlug(slug: string): Promise<PropertiesPublicReadOneResponseDto> {
    const property = await this.propertyRepository.findOne({
      where: { slug, isActive: true },
      relations: ['owner'],
    });

    if (!property) {
      throw new NotFoundException(
        ExceptionConstants.PropertyErrors.propertyNotFound,
      );
    }

    return {
      slug: property.slug,
      type: property.type,
      price: property.price,
      city: property.city,
      country: property.country,
      latitude: property.latitude,
      longitude: property.longitude,
      title: property.title,
      photos: property.photos,
      description: property.description,
      features: property.features,
      isPopular: property.isPopular,
      priceHistory: property.priceHistory || [],
      createdAt: property.createdAt,
      updatedAt: property.updatedAt,
      owner: {
        firstName: property.owner.firstName,
        lastName: property.owner.lastName,
        email: property.owner.email,
        phoneNumber: property.owner.phoneNumber,
        avatarUrl: property.owner.avatarUrl,
      },
    };
  }

  async findRentProperties(
    query: PaginateQuery,
  ): Promise<PropertyPublicReadManyResponseDto> {
    return this.findPropertiesByType(query, PropertyType.RENT);
  }

  async findSellProperties(
    query: PaginateQuery,
  ): Promise<PropertyPublicReadManyResponseDto> {
    return this.findPropertiesByType(query, PropertyType.SELL);
  }

  async findPublished(
    query: PaginateQuery,
    type: PropertyType,
    { after, until }: { after: Date; until: Date },
  ): Promise<PropertyPublicReadManyResponseDto> {
    const queryBuilder = this.createActiveQueryBuilder()
      .andWhere('property.type = :type', { type })
      .andWhere('property.publishedAt > :after', { after })
      .andWhere('property.publishedAt <= :until', { until });

    return this.paginateProperties(query, queryBuilder);
  }

  async findEntityBySlug(slug: string): Promise<Property | null> {
    return this.propertyRepository.findOne({
      where: { slug, isActive: true },
    });
  }

  async isOwnedBy(propertyId: string, userId: string): Promise<boolean> {
    return this.propertyRepository.exists({
      where: { id: propertyId, owner: { id: userId } },
    });
  }

  private async findPropertiesByType(
    query: PaginateQuery,
    propertyType: PropertyType,
  ): Promise<PropertyPublicReadManyResponseDto> {
    const queryBuilder = this.createActiveQueryBuilder().andWhere(
      'property.type = :type',
      { type: propertyType },
    );

    return this.paginateProperties(query, queryBuilder);
  }

  private async paginateProperties(
    query: PaginateQuery,
    queryBuilder: SelectQueryBuilder<Property>,
  ): Promise<PropertyPublicReadManyResponseDto> {
    applyPropertyFilters(queryBuilder, query.filter);

    const paginatedResult = await paginate(
      query,
      queryBuilder,
      findAllPropertiesPublicConfig,
    );

    return {
      data: paginatedResult.data.map((property) => toPublicListItem(property)),
      meta: paginatedResult.meta,
      links: paginatedResult.links,
    };
  }

  private createActiveQueryBuilder(): SelectQueryBuilder<Property> {
    return this.propertyRepository
      .createQueryBuilder('property')
      .where('property.isActive = :isActive', { isActive: true })
      .andWhere('property.deletedAt IS NULL');
  }
}
