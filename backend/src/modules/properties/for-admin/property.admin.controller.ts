import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  findAllPropertiesAdminConfig,
  PropertyAdminService,
} from './property.admin.service';
import { PropertiesAdminCreateDto } from './dto/properties-admin-create.dto';
import { PropertiesAdminUpdateDto } from './dto/properties-admin-update.dto';
import { ApiPaginationQuery, Paginate, PaginateQuery } from 'nestjs-paginate';
import { PropertyModerationAdminService } from './property-moderation.admin.service';
import { PropertyBlockDto } from './dto/property-block.dto';
import { PropertyEventResponseDto } from '../history/property-event.response.dto';
import { AuthUser } from '../../auth/decorator/auth-user.decorator';
import { JwtAuthGuard } from '../../auth/jwt/jwt-auth.guard';
import { Roles, RolesGuard } from '../../auth/roles';
import { UserRole } from '../../users/entities/user.entity';

@Controller('admin/properties')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class PropertyAdminController {
  constructor(
    private readonly propertyAdminService: PropertyAdminService,
    private readonly propertyModeration: PropertyModerationAdminService,
  ) {}

  @Post()
  create(
    @Body() createPropertyDto: PropertiesAdminCreateDto,
    @AuthUser('id') adminId: string,
  ) {
    const { ownerId, ...propertyData } = createPropertyDto;
    return this.propertyAdminService.create(propertyData, ownerId, adminId);
  }

  @Get()
  @ApiPaginationQuery(findAllPropertiesAdminConfig)
  findAll(@Paginate() query: PaginateQuery) {
    return this.propertyAdminService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.propertyAdminService.findOne(id);
  }

  @Get(':id/history')
  findHistory(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<PropertyEventResponseDto[]> {
    return this.propertyAdminService.findHistory(id);
  }

  @Put(':id/block')
  @HttpCode(HttpStatus.NO_CONTENT)
  block(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { reason }: PropertyBlockDto,
    @AuthUser('id') adminId: string,
  ): Promise<void> {
    return this.propertyModeration.block(id, reason, adminId);
  }

  @Delete(':id/block')
  @HttpCode(HttpStatus.NO_CONTENT)
  unblock(
    @Param('id', ParseUUIDPipe) id: string,
    @AuthUser('id') adminId: string,
  ): Promise<void> {
    return this.propertyModeration.unblock(id, adminId);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updatePropertyDto: PropertiesAdminUpdateDto,
    @AuthUser('id') adminId: string,
  ) {
    return this.propertyAdminService.update(id, updatePropertyDto, adminId);
  }

  @Delete(':id')
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @AuthUser('id') adminId: string,
  ) {
    return this.propertyAdminService.remove(id, adminId);
  }
}
