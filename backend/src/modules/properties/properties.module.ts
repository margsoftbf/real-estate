import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Property } from './entities/property.entity';
import { PropertyEvent } from './entities/property-event.entity';
import { PropertyHistoryService } from './history/property-history.service';
import { PropertyModerationAdminService } from './for-admin/property-moderation.admin.service';
import { EmailsModule } from '../emails/emails.module';
import { SavedProperty } from './entities/saved-property.entity';
import { User } from '../users/entities/user.entity';

import { PropertyAdminController } from './for-admin/property.admin.controller';
import { PropertyAdminService } from './for-admin/property.admin.service';

import { PropertyLandlordController } from './for-landlord/property.landlord.controller';
import { PropertyLandlordService } from './for-landlord/property.landlord.service';

import { PropertyInterestLandlordService } from './for-landlord/property-interest.landlord.service';

import { PropertyPublicController } from './for-public/property.public.controller';
import { PropertyPublicService } from './for-public/property.public.service';

import { SavedPropertyTenantController } from './for-tenant/saved-property.tenant.controller';
import { SavedPropertyTenantService } from './for-tenant/saved-property.tenant.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Property, PropertyEvent, SavedProperty, User]),
    EmailsModule,
  ],
  controllers: [
    PropertyAdminController,
    PropertyLandlordController,
    PropertyPublicController,
    SavedPropertyTenantController,
  ],
  providers: [
    PropertyAdminService,
    PropertyModerationAdminService,
    PropertyHistoryService,
    PropertyLandlordService,
    PropertyInterestLandlordService,
    PropertyPublicService,
    SavedPropertyTenantService,
  ],
  exports: [
    PropertyHistoryService,
    PropertyAdminService,
    PropertyLandlordService,
    PropertyPublicService,
  ],
})
export class PropertiesModule {}
