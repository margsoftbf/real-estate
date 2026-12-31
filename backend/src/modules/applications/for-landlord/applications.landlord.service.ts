import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Not, Repository, SelectQueryBuilder } from 'typeorm';
import {
  FilterOperator,
  paginate,
  PaginateConfig,
  PaginateQuery,
} from 'nestjs-paginate';
import { Application, ApplicationStatus } from '../entities/application.entity';
import { EmailQueueService } from '../../emails/email-queue.service';
import { buildDecisionEmail } from '../application-emails';
import { ApplicationsLandlordUpdateDto } from './dto/applications-landlord-update.dto';
import {
  Property,
  PropertyAvailabilityStatus,
} from '../../properties/entities/property.entity';
import { findPropertyChanges } from '../../properties/history/property-changes';
import { PropertyHistoryService } from '../../properties/history/property-history.service';
import { ExceptionConstants } from '../../../exceptions/exceptions.constants';
import {
  ApplicationsLandlordReadManyDto,
  ApplicationsLandlordReadManyResponseDto,
} from './dto/applications-landlord-read-many.response.dto';
import { ApplicationsLandlordReadOneDto } from './dto/applications-landlord-read-one.response.dto';

export const applicationsLandlordPaginateConfig: PaginateConfig<Application> = {
  sortableColumns: ['createdAt', 'status', 'proposedRent'],
  nullSort: 'last',
  relations: ['property'],
  defaultSortBy: [['createdAt', 'DESC']],
  searchableColumns: ['applicantName', 'applicantEmail', 'message'],
  filterableColumns: {
    status: [FilterOperator.EQ],
    'property.type': [FilterOperator.EQ],
    proposedRent: [FilterOperator.GTE, FilterOperator.LTE],
  },
};

@Injectable()
export class ApplicationsLandlordService {
  constructor(
    @InjectRepository(Application)
    private applicationsRepository: Repository<Application>,
    private emailQueue: EmailQueueService,
    private propertyHistory: PropertyHistoryService,
  ) {}

  async findMyPropertyApplications(
    query: PaginateQuery,
    landlordId: string,
  ): Promise<ApplicationsLandlordReadManyResponseDto> {
    return this.paginateApplications(
      query,
      this.createLandlordQueryBuilder(landlordId),
    );
  }

  async findMyRenters(
    query: PaginateQuery,
    landlordId: string,
  ): Promise<ApplicationsLandlordReadManyResponseDto> {
    const queryBuilder = this.createLandlordQueryBuilder(landlordId).andWhere(
      'application.isCurrentRenter = :isCurrentRenter',
      { isCurrentRenter: true },
    );

    return this.paginateApplications(query, queryBuilder);
  }

  async updateApplication(
    slug: string,
    updateApplicationDto: ApplicationsLandlordUpdateDto,
    landlordId: string,
  ): Promise<ApplicationsLandlordReadOneDto> {
    const { id, property, applicant } = await this.findOwnedApplication(
      slug,
      landlordId,
    );

    await this.applicationsRepository.manager.transaction(async (manager) => {
      const lockedProperty = await this.lockProperty(manager, property.id);
      const application = await manager.findOneOrFail(Application, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
        loadEagerRelations: false,
      });

      if (
        application.status === ApplicationStatus.WITHDRAWN &&
        updateApplicationDto.status
      ) {
        throw new ConflictException(
          ExceptionConstants.ApplicationsErrors.applicationWithdrawn,
        );
      }

      const changes = this.withRenterStatus(application, updateApplicationDto);
      const status = changes.status ?? application.status;

      if (changes.isCurrentRenter && status !== ApplicationStatus.ACCEPTED) {
        throw new BadRequestException(
          ExceptionConstants.ApplicationsErrors.renterNotAccepted,
        );
      }

      if (changes.isCurrentRenter) {
        await this.assertNoOtherRenter(manager, id, property.id);
      }

      if (changes.isCurrentRenter && !application.isCurrentRenter) {
        await manager.update(Property, property.id, {
          isActive: false,
          availabilityStatus: PropertyAvailabilityStatus.RENTED,
        });
        await this.propertyHistory.recordUpdate(
          property.id,
          landlordId,
          findPropertyChanges(lockedProperty, { isActive: false }),
          manager,
        );
      }

      if (changes.isCurrentRenter === false && application.isCurrentRenter) {
        await manager.update(Property, property.id, {
          availabilityStatus: PropertyAvailabilityStatus.AVAILABLE,
        });
      }

      const hasNewStatus = status !== application.status;
      await manager.save(Object.assign(application, changes));

      if (hasNewStatus) {
        await this.queueDecisionEmail(
          { ...application, property, applicant },
          manager,
        );
      }
    });

    return this.findOne(slug, landlordId);
  }

  async findOne(
    slug: string,
    landlordId: string,
  ): Promise<ApplicationsLandlordReadOneDto> {
    const application = await this.findOwnedApplication(slug, landlordId);

    return {
      slug: application.slug,
      status: application.status,
      applicantName: application.applicantName,
      applicantEmail: application.applicantEmail,
      applicantPhone: application.applicantPhone,
      message: application.message,
      proposedRent: application.proposedRent,
      preferredMoveInDate: application.preferredMoveInDate,
      landlordNotes: application.landlordNotes,
      isCurrentRenter: application.isCurrentRenter,
      createdAt: application.createdAt,
      updatedAt: application.updatedAt,
      property: {
        slug: application.property.slug,
        title: application.property.title,
        city: application.property.city,
        country: application.property.country,
        type: application.property.type,
        price: application.property.price,
        isActive: application.property.isActive,
        photos: application.property.photos,
        description: application.property.description,
        features: application.property.features,
      },
    };
  }

  // Two applications for one property must not be accepted at the same time.
  private async lockProperty(
    manager: EntityManager,
    propertyId: string,
  ): Promise<Property> {
    const property = await manager
      .createQueryBuilder(Property, 'property')
      .setLock('pessimistic_write')
      .where('property.id = :propertyId', { propertyId })
      .getOne();

    if (!property) {
      throw new NotFoundException(
        ExceptionConstants.PropertyErrors.propertyNotFound,
      );
    }

    return property;
  }

  private async queueDecisionEmail(
    application: Application,
    manager: EntityManager,
  ): Promise<void> {
    const email = buildDecisionEmail(application);

    if (email) {
      await this.emailQueue.add(email, manager);
    }
  }

  private withRenterStatus(
    application: Application,
    changes: ApplicationsLandlordUpdateDto,
  ): ApplicationsLandlordUpdateDto {
    if (!changes.status || changes.status === application.status) {
      return changes;
    }

    return {
      ...changes,
      isCurrentRenter: changes.status === ApplicationStatus.ACCEPTED,
    };
  }

  private async assertNoOtherRenter(
    manager: EntityManager,
    applicationId: string,
    propertyId: string,
  ): Promise<void> {
    const hasOtherRenter = await manager.existsBy(Application, {
      id: Not(applicationId),
      property: { id: propertyId },
      isCurrentRenter: true,
    });

    if (hasOtherRenter) {
      throw new ConflictException(
        ExceptionConstants.ApplicationsErrors.propertyAlreadyRented,
      );
    }
  }

  private createLandlordQueryBuilder(
    landlordId: string,
  ): SelectQueryBuilder<Application> {
    return this.applicationsRepository
      .createQueryBuilder('application')
      .leftJoin('application.property', 'property')
      .leftJoin('property.owner', 'owner')
      .where('owner.id = :landlordId', { landlordId });
  }

  private async paginateApplications(
    query: PaginateQuery,
    queryBuilder: SelectQueryBuilder<Application>,
  ): Promise<ApplicationsLandlordReadManyResponseDto> {
    const paginatedResult = await paginate(
      query,
      queryBuilder,
      applicationsLandlordPaginateConfig,
    );

    return {
      data: this.mapApplicationsToDto(paginatedResult.data),
      meta: paginatedResult.meta,
      links: paginatedResult.links,
    };
  }

  private async findOwnedApplication(
    slug: string,
    landlordId: string,
  ): Promise<Application> {
    const application = await this.applicationsRepository.findOne({
      where: {
        slug,
        property: {
          owner: { id: landlordId },
        },
      },
      relations: ['property', 'applicant'],
    });

    if (!application) {
      throw new NotFoundException(
        ExceptionConstants.ApplicationsErrors.applicationNotFound,
      );
    }

    return application;
  }

  private mapApplicationsToDto(
    applications: Application[],
  ): ApplicationsLandlordReadManyDto[] {
    return applications.map((app) => ({
      slug: app.slug,
      status: app.status,
      applicantName: app.applicantName,
      applicantEmail: app.applicantEmail,
      applicantPhone: app.applicantPhone,
      message: app.message,
      proposedRent: app.proposedRent,
      preferredMoveInDate: app.preferredMoveInDate,
      isCurrentRenter: app.isCurrentRenter,
      createdAt: app.createdAt,
      updatedAt: app.updatedAt,
      property: {
        slug: app.property.slug,
        title: app.property.title,
        city: app.property.city,
        type: app.property.type,
        price: app.property.price,
        isActive: app.property.isActive,
      },
    }));
  }
}
