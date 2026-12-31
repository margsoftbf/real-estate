import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EmailsModule } from '../emails/emails.module';
import { ApplicationSubmissionService } from './application-submission.service';
import { Application } from './entities/application.entity';
import { Property } from '../properties/entities/property.entity';
import { User } from '../users/entities/user.entity';
import { PropertiesModule } from '../properties/properties.module';
import { UsersUserService } from '../users/for-user/users.user.service';

import { ApplicationsPublicController } from './for-public/applications.public.controller';
import { ApplicationsPublicService } from './for-public/applications.public.service';

import { ApplicationsLandlordController } from './for-landlord/applications.landlord.controller';
import { ApplicationsLandlordService } from './for-landlord/applications.landlord.service';

import { ApplicationsTenantController } from './for-tenant/applications.tenant.controller';
import { ApplicationsTenantService } from './for-tenant/applications.tenant.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Application, Property, User]),
    EmailsModule,
    PropertiesModule,
  ],
  controllers: [
    ApplicationsPublicController,
    ApplicationsLandlordController,
    ApplicationsTenantController,
  ],
  providers: [
    ApplicationSubmissionService,
    ApplicationsPublicService,
    ApplicationsLandlordService,
    ApplicationsTenantService,
    UsersUserService,
  ],
  exports: [
    ApplicationsPublicService,
    ApplicationsLandlordService,
    ApplicationsTenantService,
  ],
})
export class ApplicationsModule {}
