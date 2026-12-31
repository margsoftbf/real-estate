import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import {
  createMockProperty,
  createMockUser,
} from '../../../../test/test-helpers';
import { PropertyPublicService } from '../../properties/for-public/property.public.service';
import { UsersUserService } from '../../users/for-user/users.user.service';
import { Application } from '../entities/application.entity';
import { ApplicationSubmissionService } from '../application-submission.service';
import { ApplicationsTenantService } from './applications.tenant.service';

describe('ApplicationsTenantService.create', () => {
  const tenant = createMockUser();
  const property = createMockProperty({ slug: 'sunny-loft' });
  const input = { propertySlug: property.slug, proposedRent: 900 };

  const submission = { submit: jest.fn() };
  const properties = { findEntityBySlug: jest.fn(), isOwnedBy: jest.fn() };
  const users = { findById: jest.fn() };
  let service: ApplicationsTenantService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        ApplicationsTenantService,
        { provide: getRepositoryToken(Application), useValue: {} },
        { provide: PropertyPublicService, useValue: properties },
        { provide: UsersUserService, useValue: users },
        { provide: ApplicationSubmissionService, useValue: submission },
      ],
    }).compile();
    service = moduleRef.get(ApplicationsTenantService);
  });

  beforeEach(() => {
    jest.clearAllMocks();
    properties.findEntityBySlug.mockResolvedValue(property);
    properties.isOwnedBy.mockResolvedValue(false);
    users.findById.mockResolvedValue(tenant);
  });

  it('copies the contact details from the tenant account', async () => {
    await service.create(input, tenant.id);

    expect(submission.submit).toHaveBeenCalledWith({
      property,
      applicant: tenant,
      applicantName: 'John Doe',
      applicantEmail: tenant.email,
      applicantPhone: tenant.phoneNumber,
      proposedRent: 900,
    });
  });

  it('uses the email of a tenant who has not provided a name', async () => {
    users.findById.mockResolvedValue({
      ...tenant,
      firstName: null,
      lastName: null,
    });

    await service.create(input, tenant.id);

    expect(submission.submit).toHaveBeenCalledWith(
      expect.objectContaining({ applicantName: tenant.email }),
    );
  });

  it.each([
    ['property', () => properties.findEntityBySlug.mockResolvedValue(null)],
    ['tenant', () => users.findById.mockResolvedValue(null)],
  ])(
    'does not save an application when the %s is missing',
    async (_, arrange) => {
      arrange();

      await expect(service.create(input, tenant.id)).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(submission.submit).not.toHaveBeenCalled();
    },
  );

  it('rejects an application for a property of the same user', async () => {
    properties.isOwnedBy.mockResolvedValue(true);

    await expect(service.create(input, tenant.id)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(properties.isOwnedBy).toHaveBeenCalledWith(property.id, tenant.id);
    expect(submission.submit).not.toHaveBeenCalled();
  });
});
