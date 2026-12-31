import { ClassSerializerInterceptor, Module } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerModule } from '@nestjs/throttler';
import { throttlerConfig } from './config/throttler.config';
import { HealthController } from './modules/health/health.controller';
import { InvalidInputFilter } from './exceptions/invalid-input.filter';
import { DatabaseModule } from './db/database.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { PropertiesModule } from './modules/properties/properties.module';
import { ApplicationsModule } from './modules/applications/applications.module';
import { EmailsModule } from './modules/emails/emails.module';
import { InquiriesModule } from './modules/inquiries/inquiries.module';
import { SavedSearchesModule } from './modules/saved-searches/saved-searches.module';
import { PhotosModule } from './modules/photos/photos.module';
import { LlmModule } from './modules/llm/llm.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    ThrottlerModule.forRoot(throttlerConfig),
    ScheduleModule.forRoot(),
    DatabaseModule,
    AuthModule,
    UsersModule,
    PropertiesModule,
    ApplicationsModule,
    LlmModule,
    InquiriesModule,
    SavedSearchesModule,
    EmailsModule,
    PhotosModule,
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_FILTER, useClass: InvalidInputFilter },
    { provide: APP_INTERCEPTOR, useClass: ClassSerializerInterceptor },
  ],
})
export class AppModule {}
