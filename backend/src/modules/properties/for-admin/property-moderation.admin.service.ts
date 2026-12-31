import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EmailQueueService } from '../../emails/email-queue.service';
import { PropertyEventType } from '../entities/property-event.entity';
import { Property } from '../entities/property.entity';
import { PropertyHistoryService } from '../history/property-history.service';
import { PropertyAdminService } from './property.admin.service';

@Injectable()
export class PropertyModerationAdminService {
  constructor(
    @InjectRepository(Property)
    private propertyRepository: Repository<Property>,
    private propertyAdminService: PropertyAdminService,
    private propertyHistory: PropertyHistoryService,
    private emailQueue: EmailQueueService,
  ) {}

  async block(id: string, reason: string, adminId: string): Promise<void> {
    await this.propertyRepository.manager.transaction(async (manager) => {
      const { owner, title, blockReason, deletedAt } =
        await this.propertyAdminService.lock(id, manager);

      if (deletedAt || blockReason === reason) {
        return;
      }

      await manager.update(Property, id, {
        isActive: false,
        blockReason: reason,
      });
      await this.propertyHistory.record(
        {
          propertyId: id,
          actorId: adminId,
          type: PropertyEventType.BLOCKED,
          changes: { blockReason: { from: blockReason, to: reason } },
        },
        manager,
      );

      if (!owner) {
        return;
      }

      await this.emailQueue.add(
        {
          recipient: owner.email,
          subject: 'Your listing was blocked',
          text: `An administrator hid ${title ?? 'your listing'} from the public site.\n\nReason: ${reason}`,
        },
        manager,
      );
    });
  }

  // The listing stays hidden until its owner publishes it again.
  async unblock(id: string, adminId: string): Promise<void> {
    await this.propertyRepository.manager.transaction(async (manager) => {
      const { blockReason } = await this.propertyAdminService.lock(id, manager);

      if (!blockReason) {
        return;
      }

      await manager.update(Property, id, { blockReason: null });
      await this.propertyHistory.record(
        {
          propertyId: id,
          actorId: adminId,
          type: PropertyEventType.UNBLOCKED,
          changes: { blockReason: { from: blockReason, to: null } },
        },
        manager,
      );
    });
  }
}
