import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EmailsModule } from '../emails/emails.module';
import { PropertiesModule } from '../properties/properties.module';
import { SavedSearchAlertsService } from './saved-search-alerts.service';
import { SavedSearch } from './entities/saved-search.entity';
import { SavedSearchesController } from './saved-searches.controller';
import { SavedSearchesService } from './saved-searches.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([SavedSearch]),
    PropertiesModule,
    EmailsModule,
  ],
  controllers: [SavedSearchesController],
  providers: [SavedSearchesService, SavedSearchAlertsService],
})
export class SavedSearchesModule {}
