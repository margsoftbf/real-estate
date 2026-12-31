import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Put,
  UseGuards,
} from '@nestjs/common';
import { AuthUser } from '../../auth/decorator/auth-user.decorator';
import { JwtAuthGuard } from '../../auth/jwt/jwt-auth.guard';
import { PropertyPublicReadManyDto } from '../for-public/dto/properties-public-read-many.response.dto';
import { SavedPropertyTenantService } from './saved-property.tenant.service';

@Controller('tenant/saved-properties')
@UseGuards(JwtAuthGuard)
export class SavedPropertyTenantController {
  constructor(
    private readonly savedPropertyTenantService: SavedPropertyTenantService,
  ) {}

  @Get()
  findAll(
    @AuthUser('id') userId: string,
  ): Promise<PropertyPublicReadManyDto[]> {
    return this.savedPropertyTenantService.findAll(userId);
  }

  @Put(':slug')
  @HttpCode(HttpStatus.NO_CONTENT)
  save(
    @Param('slug') slug: string,
    @AuthUser('id') userId: string,
  ): Promise<void> {
    return this.savedPropertyTenantService.save(slug, userId);
  }

  @Delete(':slug')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('slug') slug: string,
    @AuthUser('id') userId: string,
  ): Promise<void> {
    return this.savedPropertyTenantService.remove(slug, userId);
  }
}
