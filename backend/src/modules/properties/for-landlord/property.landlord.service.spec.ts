import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import {
  createLandlordUser,
  createMockProperty,
} from '../../../../test/test-helpers';
import { User } from '../../users/entities/user.entity';
import { Property, PropertyType } from '../entities/property.entity';
import { PropertyInterestLandlordService } from './property-interest.landlord.service';
import { PropertyHistoryService } from '../history/property-history.service';
import { PropertyLandlordService } from './property.landlord.service';

type StoredProperty = Omit<Property, 'price'> & { price: number | string };

describe('PropertyLandlordService', () => {
  const owner = createLandlordUser();
  const users = { findOne: jest.fn<Promise<User | null>, [object]>() };
  const properties = {
    findOne: jest.fn<Promise<StoredProperty | null>, [object]>(),
    create: (data: Partial<Property>) => data,
    save: jest.fn((property: Property) => Promise.resolve(property)),
    softRemove: jest.fn(),
  };
  const manager = {
    getRepository: () => properties,
    transaction: (run: (transaction: object) => unknown) => run(manager),
  };
  const history = { record: jest.fn(), recordUpdate: jest.fn() };
  let service: PropertyLandlordService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        PropertyLandlordService,
        {
          provide: getRepositoryToken(Property),
          useValue: { ...properties, manager },
        },
        { provide: getRepositoryToken(User), useValue: users },
        { provide: PropertyHistoryService, useValue: history },
        { provide: PropertyInterestLandlordService, useValue: {} },
      ],
    }).compile();
    service = moduleRef.get(PropertyLandlordService);
  });

  beforeEach(() => {
    jest.clearAllMocks();
    users.findOne.mockResolvedValue(owner);
    properties.findOne.mockResolvedValue(null);
  });

  describe('create', () => {
    const input = {
      type: PropertyType.RENT,
      city: 'Warsaw',
      country: 'Poland',
      price: 3100,
    };

    it('builds a slug from the title without special characters', async () => {
      const result = await service.create(
        { ...input, title: '!!Sunny Loft & Studio #42??' },
        owner.id,
      );

      expect(result.slug).toMatch(/^sunny-loft-studio-42-[a-zA-Z0-9]+$/);
    });

    it('uses the property prefix when no title is supplied', async () => {
      const result = await service.create(input, owner.id);

      expect(result.slug).toMatch(/^property-[a-zA-Z0-9]+$/);
    });

    it('saves the listing with its owner and initial price history', async () => {
      await service.create(input, owner.id);

      const [saved] = properties.save.mock.calls[0];
      expect(saved.owner.id).toBe(owner.id);
      expect(saved.priceHistory).toMatchObject([
        { price: input.price, reason: 'Initial listing' },
      ]);
      expect(saved.priceHistory[0].date).toBeInstanceOf(Date);
    });

    it('does not save a listing when the owner is missing', async () => {
      users.findOne.mockResolvedValue(null);

      await expect(service.create(input, owner.id)).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(properties.save).not.toHaveBeenCalled();
    });
  });

  describe.each(['findOne', 'remove', 'update'] as const)('%s', (operation) => {
    function run(slug: string) {
      if (operation === 'update') {
        return service.update(slug, { price: 2900 }, owner.id);
      }
      return service[operation](slug, owner.id);
    }

    it('rejects a missing listing', async () => {
      await expect(run('missing')).rejects.toBeInstanceOf(NotFoundException);
      expect(properties.save).not.toHaveBeenCalled();
      expect(properties.softRemove).not.toHaveBeenCalled();
    });

    it('rejects access to a listing owned by another landlord without changing it', async () => {
      const property = createMockProperty({
        owner: createLandlordUser({ id: 'another-owner' }),
      });
      properties.findOne.mockResolvedValue(property);

      await expect(run(property.slug)).rejects.toBeInstanceOf(
        ForbiddenException,
      );
      expect(properties.save).not.toHaveBeenCalled();
      expect(properties.softRemove).not.toHaveBeenCalled();
    });
  });

  describe('update price history', () => {
    it('appends a dated entry while preserving the original price', async () => {
      const property = createMockProperty({ owner });
      const previousHistory = structuredClone(property.priceHistory);
      properties.findOne.mockResolvedValue(property);
      const change = { price: 2800, priceChangeReason: 'Renovation' };

      await service.update(property.slug, change, owner.id);

      const [saved] = properties.save.mock.calls[0];
      expect(saved.price).toBe(change.price);
      expect(saved.priceHistory).toMatchObject([
        ...previousHistory,
        { price: change.price, reason: change.priceChangeReason },
      ]);
      expect(saved.priceHistory.at(-1)?.date).toBeInstanceOf(Date);
    });

    it.each([
      { format: 'number', price: 2500 },
      { format: 'decimal string', price: '2500' },
    ])(
      'preserves history for an unchanged price stored as a $format',
      async ({ price }) => {
        const property = createMockProperty({ owner });
        properties.findOne.mockResolvedValue({ ...property, price });

        await service.update(
          property.slug,
          { price: 2500, title: 'New title' },
          owner.id,
        );

        const [saved] = properties.save.mock.calls[0];
        expect(saved.title).toBe('New title');
        expect(saved).not.toHaveProperty('priceHistory');
      },
    );
  });
});
