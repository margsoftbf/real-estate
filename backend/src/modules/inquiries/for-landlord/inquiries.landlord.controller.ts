import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { ApiPaginationQuery, Paginate, PaginateQuery } from 'nestjs-paginate';
import { AuthUser } from '../../auth/decorator/auth-user.decorator';
import { JwtAuthGuard } from '../../auth/jwt/jwt-auth.guard';
import { Roles, RolesGuard } from '../../auth/roles';
import { UserRole } from '../../users/entities/user.entity';
import { InquiriesLandlordReadManyResponseDto } from './dto/inquiries-landlord-read-many.response.dto';
import { InquiryLandlordUpdateDto } from './dto/inquiry-landlord-update.dto';
import {
  inquiriesLandlordPaginateConfig,
  InquiriesLandlordService,
} from './inquiries.landlord.service';

@Controller('landlord/inquiries')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.LANDLORD, UserRole.ADMIN)
export class InquiriesLandlordController {
  constructor(
    private readonly inquiriesLandlordService: InquiriesLandlordService,
  ) {}

  @Get()
  @ApiPaginationQuery(inquiriesLandlordPaginateConfig)
  findAll(
    @Paginate() query: PaginateQuery,
    @AuthUser('id') landlordId: string,
  ): Promise<InquiriesLandlordReadManyResponseDto> {
    return this.inquiriesLandlordService.findAll(query, landlordId);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { status }: InquiryLandlordUpdateDto,
    @AuthUser('id') landlordId: string,
  ): Promise<void> {
    return this.inquiriesLandlordService.updateStatus(id, status, landlordId);
  }
}
