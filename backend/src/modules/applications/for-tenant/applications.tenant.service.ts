import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import {
  FilterOperator,
  paginate,
  PaginateConfig,
  PaginateQuery,
} from 'nestjs-paginate';
import { Application, ApplicationStatus } from '../entities/application.entity';
import { ApplicationsTenantCreateDto } from './dto/applications-tenant-create.dto';
import {
  ApplicationsTenantReadManyDto,
  ApplicationsTenantReadManyResponseDto,
} from './dto/applications-tenant-read-many.response.dto';
import { PropertyPublicService } from '../../properties/for-public/property.public.service';
import { UsersUserService } from '../../users/for-user/users.user.service';
import { ApplicationCreatedDto } from '../application-created.dto';
import { ApplicationSubmissionService } from '../application-submission.service';
import { ExceptionConstants } from '../../../exceptions/exceptions.constants';

export const applicationsTenantPaginateConfig: PaginateConfig<Application> = {
  sortableColumns: ['createdAt', 'status', 'proposedRent'],
  nullSort: 'last',
  relations: ['property', 'property.owner'],
  defaultSortBy: [['createdAt', 'DESC']],
  searchableColumns: ['message'],
  filterableColumns: {
    status: [FilterOperator.EQ],
    'property.city': [FilterOperator.EQ],
    'property.type': [FilterOperator.EQ],
    proposedRent: [FilterOperator.GTE, FilterOperator.LTE],
  },
};

@Injectable()
export class ApplicationsTenantService {
  constructor(
    @InjectRepository(Application)
    private applicationsRepository: Repository<Application>,
    private propertyPublicService: PropertyPublicService,
    private usersUserService: UsersUserService,
    private applicationSubmission: ApplicationSubmissionService,
  ) {}

  async create(
    { propertySlug, ...application }: ApplicationsTenantCreateDto,
    userId: string,
  ): Promise<ApplicationCreatedDto> {
    const property =
      await this.propertyPublicService.findEntityBySlug(propertySlug);

    if (!property) {
      throw new NotFoundException(
        ExceptionConstants.ApplicationsErrors.applicationPropertyNotFound,
      );
    }

    if (await this.propertyPublicService.isOwnedBy(property.id, userId)) {
      throw new BadRequestException(
        ExceptionConstants.ApplicationsErrors.ownProperty,
      );
    }

    const applicant = await this.usersUserService.findById(userId);

    if (!applicant) {
      throw new NotFoundException(ExceptionConstants.UsersErrors.userNotFound);
    }

    const applicantName =
      [applicant.firstName, applicant.lastName].filter(Boolean).join(' ') ||
      applicant.email;

    return this.applicationSubmission.submit({
      ...application,
      property,
      applicant,
      applicantName,
      applicantEmail: applicant.email,
      applicantPhone: applicant.phoneNumber,
    });
  }

  async withdraw(slug: string, userId: string): Promise<void> {
    const ownApplication = { slug, applicant: { id: userId } };
    const { affected } = await this.applicationsRepository.update(
      { ...ownApplication, status: ApplicationStatus.PENDING },
      { status: ApplicationStatus.WITHDRAWN },
    );

    if (affected) {
      return;
    }

    if (await this.applicationsRepository.existsBy(ownApplication)) {
      throw new ConflictException(
        ExceptionConstants.ApplicationsErrors.applicationNotPending,
      );
    }

    throw new NotFoundException(
      ExceptionConstants.ApplicationsErrors.applicationNotFound,
    );
  }

  async findMyApplications(
    query: PaginateQuery,
    userId: string,
  ): Promise<ApplicationsTenantReadManyResponseDto> {
    return this.paginateApplications(
      query,
      this.createTenantQueryBuilder(userId),
    );
  }

  async findMyRentals(
    query: PaginateQuery,
    userId: string,
  ): Promise<ApplicationsTenantReadManyResponseDto> {
    const queryBuilder = this.createTenantQueryBuilder(userId).andWhere(
      'application.status = :status',
      { status: ApplicationStatus.ACCEPTED },
    );

    return this.paginateApplications(query, queryBuilder);
  }

  private createTenantQueryBuilder(
    userId: string,
  ): SelectQueryBuilder<Application> {
    return this.applicationsRepository
      .createQueryBuilder('application')
      .innerJoin('application.property', 'property')
      .leftJoin('property.owner', 'owner')
      .leftJoin('application.applicant', 'applicant')
      .where('applicant.id = :userId', { userId });
  }

  private async paginateApplications(
    query: PaginateQuery,
    queryBuilder: SelectQueryBuilder<Application>,
  ): Promise<ApplicationsTenantReadManyResponseDto> {
    const paginatedResult = await paginate(
      query,
      queryBuilder,
      applicationsTenantPaginateConfig,
    );

    return {
      data: this.mapApplicationsToDto(paginatedResult.data),
      meta: paginatedResult.meta,
      links: paginatedResult.links,
    };
  }

  private mapApplicationsToDto(
    applications: Application[],
  ): ApplicationsTenantReadManyDto[] {
    return applications.map((app) => ({
      slug: app.slug,
      status: app.status,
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
        country: app.property.country,
        price: app.property.price,
        isActive: app.property.isActive,
        photos: app.property.photos,
      },
      landlord: app.property.owner
        ? {
            slug: app.property.owner.slug,
            firstName: app.property.owner.firstName,
            lastName: app.property.owner.lastName,
            email: app.property.owner.email,
            phoneNumber: app.property.owner.phoneNumber,
          }
        : null,
    }));
  }
}
