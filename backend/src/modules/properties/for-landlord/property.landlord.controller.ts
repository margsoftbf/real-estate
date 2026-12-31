import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiPaginationQuery, Paginate, PaginateQuery } from 'nestjs-paginate';
import {
  propertiesLandlordFindAllConfig,
  PropertyLandlordService,
} from './property.landlord.service';
import { PropertiesLandlordCreateDto } from './dto/properties-landlord-create.dto';
import { PropertiesLandlordUpdateDto } from './dto/properties-landlord-update.dto';
import { PropertyEventResponseDto } from '../history/property-event.response.dto';
import { PropertyLandlordStatsDto } from './dto/properties-landlord-stats.response.dto';
import { JwtAuthGuard } from '../../auth/jwt/jwt-auth.guard';
import { AuthUser } from '../../auth/decorator/auth-user.decorator';
import { Roles, RolesGuard } from '../../auth/roles';
import { User, UserRole } from '../../users/entities/user.entity';

@Controller('landlord/properties')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.LANDLORD, UserRole.ADMIN)
export class PropertyLandlordController {
  constructor(
    private readonly propertyLandlordService: PropertyLandlordService,
  ) {}

  @Post()
  create(
    @Body() createPropertyDto: PropertiesLandlordCreateDto,
    @AuthUser() user: User,
  ) {
    return this.propertyLandlordService.create(createPropertyDto, user.id);
  }

  @Get()
  @ApiPaginationQuery(propertiesLandlordFindAllConfig)
  findAll(@Paginate() query: PaginateQuery, @AuthUser() user: User) {
    return this.propertyLandlordService.findAll(query, user.id);
  }

  @Get('stats')
  getStats(@AuthUser() user: User): Promise<PropertyLandlordStatsDto> {
    return this.propertyLandlordService.getStats(user.id);
  }

  @Get(':slug')
  findOne(@Param('slug') slug: string, @AuthUser() user: User) {
    return this.propertyLandlordService.findOne(slug, user.id);
  }

  @Get(':slug/history')
  findHistory(
    @Param('slug') slug: string,
    @AuthUser('id') ownerId: string,
  ): Promise<PropertyEventResponseDto[]> {
    return this.propertyLandlordService.findHistory(slug, ownerId);
  }

  @Patch(':slug')
  update(
    @Param('slug') slug: string,
    @Body() updatePropertyDto: PropertiesLandlordUpdateDto,
    @AuthUser() user: User,
  ) {
    return this.propertyLandlordService.update(
      slug,
      updatePropertyDto,
      user.id,
    );
  }

  @Delete(':slug')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('slug') slug: string, @AuthUser() user: User) {
    return this.propertyLandlordService.remove(slug, user.id);
  }
}
