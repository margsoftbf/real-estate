import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { createMockProperty } from '../../../../test/test-helpers';
import { Property } from '../../properties/entities/property.entity';
import { ApplicationSubmissionService } from '../application-submission.service';
import { ApplicationsPublicService } from './applications.public.service';

describe('ApplicationsPublicService', () => {
  const property = createMockProperty({ slug: 'sunny-loft' });
  const contact = {
    applicantName: 'Jane Smith',
    applicantEmail: 'jane@example.com',
  };
  const input = { ...contact, propertySlug: property.slug };
  const properties = { findOne: jest.fn() };
  const submission = { submit: jest.fn() };
  let service: ApplicationsPublicService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        ApplicationsPublicService,
        { provide: getRepositoryToken(Property), useValue: properties },
        { provide: ApplicationSubmissionService, useValue: submission },
      ],
    }).compile();
    service = moduleRef.get(ApplicationsPublicService);
  });

  beforeEach(() => jest.clearAllMocks());

  it('submits the application without an account', async () => {
    properties.findOne.mockResolvedValue(property);

    await service.create(input);

    expect(submission.submit).toHaveBeenCalledWith({
      ...contact,
      property,
      applicant: null,
    });
  });

  it('looks only for an active listing and rejects a missing one', async () => {
    properties.findOne.mockResolvedValue(null);

    await expect(service.create(input)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(properties.findOne).toHaveBeenCalledWith({
      where: { slug: property.slug, isActive: true },
    });
    expect(submission.submit).not.toHaveBeenCalled();
  });
});
