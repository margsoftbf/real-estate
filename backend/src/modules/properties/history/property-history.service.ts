import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import {
  PropertyChanges,
  PropertyEvent,
  PropertyEventType,
} from '../entities/property-event.entity';
import { PropertyEventResponseDto } from './property-event.response.dto';

const MAX_EVENTS = 100;

@Injectable()
export class PropertyHistoryService {
  constructor(
    @InjectRepository(PropertyEvent)
    private eventRepository: Repository<PropertyEvent>,
  ) {}

  async record(
    event: Pick<PropertyEvent, 'propertyId' | 'actorId' | 'type'> &
      Partial<Pick<PropertyEvent, 'changes'>>,
    manager: EntityManager,
  ): Promise<void> {
    await manager.getRepository(PropertyEvent).save(event);
  }

  async recordUpdate(
    propertyId: string,
    actorId: string,
    changes: PropertyChanges,
    manager: EntityManager,
  ): Promise<void> {
    if (Object.keys(changes).length === 0) {
      return;
    }

    await this.record(
      { propertyId, actorId, type: PropertyEventType.UPDATED, changes },
      manager,
    );
  }

  async findAll(propertyId: string): Promise<PropertyEventResponseDto[]> {
    const events = await this.eventRepository.find({
      where: { propertyId },
      relations: { actor: true },
      order: { createdAt: 'DESC' },
      take: MAX_EVENTS,
    });

    return events.map(({ id, type, changes, actor, createdAt }) => ({
      id,
      type,
      changes,
      actorRole: actor?.role ?? null,
      createdAt,
    }));
  }
}
