import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Not } from 'typeorm';
import { createMockApplication } from '../../../../test/test-helpers';
import { EmailQueueService } from '../../emails/email-queue.service';
import {
  Property,
  PropertyAvailabilityStatus,
} from '../../properties/entities/property.entity';
import { PropertyHistoryService } from '../../properties/history/property-history.service';
import { Application, ApplicationStatus } from '../entities/application.entity';
import { ApplicationsLandlordService } from './applications.landlord.service';

describe('ApplicationsLandlordService.updateApplication', () => {
  const lockQuery = {
    setLock: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    getOne: jest.fn(),
  };
  const manager = {
    createQueryBuilder: jest.fn(() => lockQuery),
    findOneOrFail: jest.fn(),
    existsBy: jest.fn(),
    update: jest.fn(),
    save: jest.fn(),
    transaction: jest.fn(),
  };
  const applications = { findOne: jest.fn(), manager };
  const emailQueue = { add: jest.fn() };
  let service: ApplicationsLandlordService;

  const mockStored = (overrides: Partial<Application> = {}) => {
    let stored = createMockApplication(overrides);
    const read = () => Promise.resolve({ ...stored });
    applications.findOne.mockImplementation(read);
    manager.findOneOrFail.mockImplementation(read);
    manager.save.mockImplementation((saved: Application) => {
      stored = saved;
      return Promise.resolve(saved);
    });

    return stored;
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        ApplicationsLandlordService,
        { provide: getRepositoryToken(Application), useValue: applications },
        { provide: EmailQueueService, useValue: emailQueue },
        {
          provide: PropertyHistoryService,
          useValue: { recordUpdate: jest.fn() },
        },
      ],
    }).compile();
    service = moduleRef.get(ApplicationsLandlordService);
  });

  beforeEach(() => {
    jest.clearAllMocks();
    manager.transaction.mockImplementation((run) => run(manager));
    manager.existsBy.mockResolvedValue(false);
    lockQuery.getOne.mockResolvedValue({});
  });

  it('marks the property as rented when an application is accepted', async () => {
    const { property } = mockStored();

    const result = await service.updateApplication(
      'application',
      { status: ApplicationStatus.ACCEPTED },
      'landlord-id',
    );

    expect(lockQuery.setLock).toHaveBeenCalledWith('pessimistic_write');
    expect(manager.update).toHaveBeenCalledWith(Property, property.id, {
      isActive: false,
      availabilityStatus: PropertyAvailabilityStatus.RENTED,
    });
    expect(result).toMatchObject({
      status: ApplicationStatus.ACCEPTED,
      isCurrentRenter: true,
    });
  });

  it.each([ApplicationStatus.PENDING, ApplicationStatus.REJECTED])(
    'does not make the author of a %s application the renter',
    async (status) => {
      mockStored({ status });

      await expect(
        service.updateApplication(
          'application',
          { isCurrentRenter: true },
          'landlord-id',
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(manager.update).not.toHaveBeenCalled();
      expect(manager.save).not.toHaveBeenCalled();
    },
  );

  it('notifies the applicant about a decision, but not about other changes', async () => {
    const { applicantEmail } = mockStored();

    await service.updateApplication(
      'application',
      { landlordNotes: 'Call back' },
      'landlord-id',
    );
    expect(emailQueue.add).not.toHaveBeenCalled();

    await service.updateApplication(
      'application',
      { status: ApplicationStatus.REJECTED },
      'landlord-id',
    );
    expect(emailQueue.add).toHaveBeenCalledWith(
      expect.objectContaining({
        recipient: applicantEmail,
        subject: expect.stringContaining('rejected'),
      }),
      manager,
    );
  });

  it('does not accept an application for a property with a renter', async () => {
    const { id, property } = mockStored();
    manager.existsBy.mockResolvedValue(true);

    await expect(
      service.updateApplication(
        'application',
        { status: ApplicationStatus.ACCEPTED },
        'landlord-id',
      ),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(manager.existsBy).toHaveBeenCalledWith(Application, {
      id: Not(id),
      property: { id: property.id },
      isCurrentRenter: true,
    });
    expect(manager.update).not.toHaveBeenCalled();
    expect(manager.save).not.toHaveBeenCalled();
  });

  it('does not change the status of a withdrawn application', async () => {
    mockStored({ status: ApplicationStatus.WITHDRAWN });

    await expect(
      service.updateApplication(
        'application',
        { status: ApplicationStatus.ACCEPTED },
        'landlord-id',
      ),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(manager.save).not.toHaveBeenCalled();
  });

  it('stops when the property was removed in the meantime', async () => {
    mockStored();
    lockQuery.getOne.mockResolvedValue(null);

    await expect(
      service.updateApplication(
        'application',
        { status: ApplicationStatus.ACCEPTED },
        'landlord-id',
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(manager.save).not.toHaveBeenCalled();
  });

  it('keeps the property available when an application is rejected', async () => {
    mockStored();

    const result = await service.updateApplication(
      'application',
      { status: ApplicationStatus.REJECTED },
      'landlord-id',
    );

    expect(manager.update).not.toHaveBeenCalled();
    expect(result).toMatchObject({
      status: ApplicationStatus.REJECTED,
      isCurrentRenter: false,
    });
  });

  it('releases the property when an accepted application is rejected', async () => {
    const { property } = mockStored({
      status: ApplicationStatus.ACCEPTED,
      isCurrentRenter: true,
    });

    const result = await service.updateApplication(
      'application',
      { status: ApplicationStatus.REJECTED },
      'landlord-id',
    );

    expect(manager.update).toHaveBeenCalledWith(Property, property.id, {
      availabilityStatus: PropertyAvailabilityStatus.AVAILABLE,
    });
    expect(result.isCurrentRenter).toBe(false);
  });

  it('does not touch the property when only the notes change', async () => {
    mockStored({ status: ApplicationStatus.ACCEPTED, isCurrentRenter: true });

    const result = await service.updateApplication(
      'application',
      { landlordNotes: 'Keys handed over' },
      'landlord-id',
    );

    expect(manager.update).not.toHaveBeenCalled();
    expect(result).toMatchObject({
      landlordNotes: 'Keys handed over',
      isCurrentRenter: true,
    });
  });

  it('does not change anything for an application of another landlord', async () => {
    applications.findOne.mockResolvedValue(null);

    await expect(
      service.updateApplication(
        'application',
        { status: ApplicationStatus.ACCEPTED },
        'another-landlord',
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(applications.findOne).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          slug: 'application',
          property: { owner: { id: 'another-landlord' } },
        },
      }),
    );
    expect(manager.transaction).not.toHaveBeenCalled();
  });
});
