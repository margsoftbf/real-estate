import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { createMockProperty, createMockUser } from '../../../test/test-helpers';
import { EmailQueueService } from '../emails/email-queue.service';
import { ApplicationSubmissionService } from './application-submission.service';
import { Application, ApplicationStatus } from './entities/application.entity';

describe('ApplicationSubmissionService', () => {
  const property = createMockProperty({ slug: 'sunny-loft' });
  const draft = {
    property,
    applicant: null,
    applicantName: 'Jane Smith',
    applicantEmail: 'jane@example.com',
    preferredMoveInDate: '2027-03-01',
  };
  const manager = {
    save: jest.fn((application: Application) => Promise.resolve(application)),
    findOne: jest.fn(),
    existsBy: jest.fn(),
    transaction: jest.fn(),
  };
  const applications = {
    create: (data: Partial<Application>) => ({
      status: ApplicationStatus.PENDING,
      ...data,
    }),
    manager,
  };
  const emailQueue = { add: jest.fn() };
  let service: ApplicationSubmissionService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        ApplicationSubmissionService,
        { provide: getRepositoryToken(Application), useValue: applications },
        { provide: EmailQueueService, useValue: emailQueue },
      ],
    }).compile();
    service = moduleRef.get(ApplicationSubmissionService);
  });

  beforeEach(() => {
    jest.clearAllMocks();
    manager.existsBy.mockResolvedValue(false);
    manager.transaction.mockImplementation((run) => run(manager));
    manager.findOne.mockResolvedValue(property);
  });

  it('saves the application, returns its slug and status and notifies the owner', async () => {
    const result = await service.submit(draft);

    expect(manager.save.mock.calls[0][0]).toMatchObject({
      applicantEmail: draft.applicantEmail,
      preferredMoveInDate: new Date(draft.preferredMoveInDate),
    });
    expect(emailQueue.add).toHaveBeenCalledWith(
      expect.objectContaining({ recipient: property.owner.email }),
      manager,
    );
    expect(result).toEqual({
      slug: expect.stringMatching(/^jane-smith-sunny-loft-/),
      status: ApplicationStatus.PENDING,
    });
  });

  it('saves an application for a listing without an owner', async () => {
    manager.findOne.mockResolvedValue({ ...property, owner: null });

    await expect(service.submit(draft)).resolves.toHaveProperty('slug');
    expect(emailQueue.add).not.toHaveBeenCalled();
  });

  const tenant = createMockUser();

  it.each([
    ['email', draft, { applicantEmail: draft.applicantEmail }],
    [
      'account',
      { ...draft, applicant: tenant },
      { applicant: { id: tenant.id } },
    ],
  ])(
    'rejects a second pending application from the same %s',
    async (_, repeated, author) => {
      manager.existsBy.mockResolvedValue(true);

      await expect(service.submit(repeated)).rejects.toBeInstanceOf(
        ConflictException,
      );
      expect(manager.existsBy).toHaveBeenCalledWith(Application, {
        ...author,
        property: { id: property.id },
        status: ApplicationStatus.PENDING,
      });
      expect(manager.save).not.toHaveBeenCalled();
    },
  );

  it('rejects an application when the listing was hidden in the meantime', async () => {
    manager.findOne.mockResolvedValue(null);

    await expect(service.submit(draft)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(manager.save).not.toHaveBeenCalled();
  });
});
