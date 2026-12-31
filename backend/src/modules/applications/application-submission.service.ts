import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { ExceptionConstants } from '../../exceptions/exceptions.constants';
import { EmailQueueService } from '../emails/email-queue.service';
import { Property } from '../properties/entities/property.entity';
import { User } from '../users/entities/user.entity';
import { ApplicationCreatedDto } from './application-created.dto';
import { buildReceivedEmail } from './application-emails';
import { buildApplicationSlug } from './application-slug';
import { Application, ApplicationStatus } from './entities/application.entity';

export interface ApplicationDraft {
  property: Property;
  applicant: User | null;
  applicantName: string;
  applicantEmail: string;
  applicantPhone?: string | null;
  message?: string;
  proposedRent?: number;
  preferredMoveInDate?: string;
}

@Injectable()
export class ApplicationSubmissionService {
  constructor(
    @InjectRepository(Application)
    private applicationsRepository: Repository<Application>,
    private emailQueue: EmailQueueService,
  ) {}

  async submit(draft: ApplicationDraft): Promise<ApplicationCreatedDto> {
    const { property, preferredMoveInDate } = draft;
    const application = this.applicationsRepository.create({
      ...draft,
      slug: buildApplicationSlug(draft.applicantName, property.slug),
      preferredMoveInDate: preferredMoveInDate
        ? new Date(preferredMoveInDate)
        : null,
    });

    return this.applicationsRepository.manager.transaction(async (manager) => {
      // The lock makes a double click wait and then find the first application.
      const lockedProperty = await manager.findOne(Property, {
        where: { id: property.id, isActive: true },
        relations: ['owner'],
        lock: { mode: 'pessimistic_write', tables: ['properties'] },
      });

      if (!lockedProperty) {
        throw new NotFoundException(
          ExceptionConstants.PropertyErrors.propertyNotFound,
        );
      }

      await this.assertNotPending(draft, manager);
      const { slug, status } = await manager.save(application);

      const { owner } = lockedProperty;

      if (owner) {
        await this.emailQueue.add(
          buildReceivedEmail(application, owner.email),
          manager,
        );
      }

      return { slug, status };
    });
  }

  private async assertNotPending(
    { property, applicant, applicantEmail }: ApplicationDraft,
    manager: EntityManager,
  ): Promise<void> {
    const author = applicant
      ? { applicant: { id: applicant.id } }
      : { applicantEmail };
    const isPending = await manager.existsBy(Application, {
      ...author,
      property: { id: property.id },
      status: ApplicationStatus.PENDING,
    });

    if (isPending) {
      throw new ConflictException(
        ExceptionConstants.ApplicationsErrors.applicationAlreadyExists,
      );
    }
  }
}
