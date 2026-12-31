import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { EmailQueueService } from '../emails/email-queue.service';
import { PropertyPublicService } from '../properties/for-public/property.public.service';
import { SavedSearch } from './entities/saved-search.entity';
import { PAGE_PROPERTY_TYPES, toPaginateQuery } from './search-query';

const MAX_LISTINGS_IN_EMAIL = 5;

@Injectable()
export class SavedSearchAlertsService {
  private readonly logger = new Logger(SavedSearchAlertsService.name);

  constructor(
    @InjectRepository(SavedSearch)
    private savedSearchRepository: Repository<SavedSearch>,
    private propertyPublicService: PropertyPublicService,
    private emailQueue: EmailQueueService,
    private configService: ConfigService,
  ) {}

  @Cron(CronExpression.EVERY_HOUR)
  async sendAlerts(): Promise<void> {
    const searches = await this.savedSearchRepository.find({
      where: { alertsEnabled: true, user: { isActive: true } },
      select: { id: true },
    });

    for (const { id } of searches) {
      try {
        await this.savedSearchRepository.manager.transaction((manager) =>
          this.checkSearch(id, manager),
        );
      } catch (error) {
        this.logger.error(`Saved search ${id} could not be checked`, error);
      }
    }
  }

  private async checkSearch(id: string, manager: EntityManager): Promise<void> {
    // With the lock, two instances never report the same listing twice.
    const search = await manager.findOne(SavedSearch, {
      where: { id, alertsEnabled: true },
      relations: ['user'],
      lock: { mode: 'pessimistic_write', tables: ['saved_searches'] },
    });

    if (!search) {
      return;
    }

    const checkedAt = new Date();
    const { data, meta } = await this.propertyPublicService.findPublished(
      { ...toPaginateQuery(search.queryString), limit: MAX_LISTINGS_IN_EMAIL },
      PAGE_PROPERTY_TYPES[search.page],
      { after: search.checkedAt, until: checkedAt },
    );
    await manager.update(SavedSearch, id, { checkedAt });

    if (data.length === 0) {
      return;
    }

    const siteUrl = this.configService.get<string>(
      'FRONTEND_URL',
      'http://localhost:3000',
    );
    const listings = data.map(
      ({ title, city, slug }) =>
        `${title}, ${city}\n${siteUrl}/properties/${slug}`,
    );

    await this.emailQueue.add(
      {
        recipient: search.user.email,
        subject: `New listings for "${search.name}": ${meta.totalItems}`,
        text: [
          ...listings,
          `All results: ${siteUrl}/${search.page}?${search.queryString}`,
          `Turn these emails off: ${siteUrl}/saved`,
        ].join('\n\n'),
      },
      manager,
    );
  }
}
