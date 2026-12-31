import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  applicationsTenantPaginateConfig,
  ApplicationsTenantService,
} from './applications.tenant.service';
import { ApplicationsTenantCreateDto } from './dto/applications-tenant-create.dto';
import { LimitRequests } from '../../../config/throttler.config';
import { JwtAuthGuard } from '../../auth/jwt/jwt-auth.guard';
import { AuthUser } from '../../auth/decorator/auth-user.decorator';
import { ApiPaginationQuery, Paginate, PaginateQuery } from 'nestjs-paginate';

@Controller('tenant/applications')
@UseGuards(JwtAuthGuard)
export class ApplicationsTenantController {
  constructor(
    private readonly applicationsTenantService: ApplicationsTenantService,
  ) {}

  @Post()
  @LimitRequests()
  create(
    @Body() createApplicationDto: ApplicationsTenantCreateDto,
    @AuthUser('id') userId: string,
  ) {
    return this.applicationsTenantService.create(createApplicationDto, userId);
  }

  @Get()
  @ApiPaginationQuery(applicationsTenantPaginateConfig)
  findMyApplications(
    @Paginate() query: PaginateQuery,
    @AuthUser('id') userId: string,
  ) {
    return this.applicationsTenantService.findMyApplications(query, userId);
  }

  @Post(':slug/withdraw')
  @HttpCode(HttpStatus.NO_CONTENT)
  withdraw(@Param('slug') slug: string, @AuthUser('id') userId: string) {
    return this.applicationsTenantService.withdraw(slug, userId);
  }

  @Get('rentals')
  @ApiPaginationQuery(applicationsTenantPaginateConfig)
  findMyRentals(
    @Paginate() query: PaginateQuery,
    @AuthUser('id') userId: string,
  ) {
    return this.applicationsTenantService.findMyRentals(query, userId);
  }
}
