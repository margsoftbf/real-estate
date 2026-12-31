import { Controller, Get, Param } from '@nestjs/common';
import { ApiPaginationQuery, Paginate, PaginateQuery } from 'nestjs-paginate';
import {
  findAllPropertiesPublicConfig,
  PropertyPublicService,
} from './property.public.service';

@Controller('properties')
export class PropertyPublicController {
  constructor(private readonly propertyPublicService: PropertyPublicService) {}

  @Get()
  @ApiPaginationQuery(findAllPropertiesPublicConfig)
  findAll(@Paginate() query: PaginateQuery) {
    return this.propertyPublicService.findAll(query);
  }

  @Get('rent')
  @ApiPaginationQuery(findAllPropertiesPublicConfig)
  findRentProperties(@Paginate() query: PaginateQuery) {
    return this.propertyPublicService.findRentProperties(query);
  }

  @Get('buy')
  @ApiPaginationQuery(findAllPropertiesPublicConfig)
  findBuyProperties(@Paginate() query: PaginateQuery) {
    return this.propertyPublicService.findSellProperties(query);
  }

  @Get(':slug')
  findBySlug(@Param('slug') slug: string) {
    return this.propertyPublicService.findBySlug(slug);
  }
}
