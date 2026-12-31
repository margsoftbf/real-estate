import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { QueryFailedError } from 'typeorm';
import {
  createLandlordUser,
  createMockProperty,
} from '../../../../test/test-helpers';
import { User } from '../../users/entities/user.entity';
import { Property, PropertyType } from '../entities/property.entity';
import { PropertyHistoryService } from '../history/property-history.service';
import { PropertyAdminService } from './property.admin.service';

interface FindOptions {
  where: { id?: string };
  withDeleted?: boolean;
}

describe('PropertyAdminService', () => {
  const owner = createLandlordUser();
  const listing = createMockProperty({ owner });
  let stored: Property[];

  const properties = {
    findOne: ({ where, withDeleted }: FindOptions) =>
      Promise.resolve(
        stored.find(
          ({ id, deletedAt }) => id === where.id && (withDeleted || !deletedAt),
        ) ?? null,
      ),
    create: (data: Partial<Property>) => data,
    save: jest.fn((property: Property) => {
      const isSlugTaken = stored.some(
        ({ id, slug }) => slug === property.slug && id !== property.id,
      );

      return isSlugTaken
        ? Promise.reject(
            new QueryFailedError(
              'INSERT',
              [],
              Object.assign(new Error('duplicate key'), { code: '23505' }),
            ),
          )
        : Promise.resolve(property);
    }),
    softRemove: jest.fn((property: Property) => Promise.resolve(property)),
  };
  const users = {
    findOne: ({ where }: FindOptions) =>
      Promise.resolve(where.id === owner.id ? owner : null),
  };
  const manager = {
    getRepository: () => properties,
    transaction: (run: (transaction: object) => unknown) => run(manager),
  };
  const history = { record: jest.fn(), recordUpdate: jest.fn() };
  let service: PropertyAdminService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        PropertyAdminService,
        {
          provide: getRepositoryToken(Property),
          useValue: { ...properties, manager },
        },
        { provide: getRepositoryToken(User), useValue: users },
        { provide: PropertyHistoryService, useValue: history },
      ],
    }).compile();
    service = moduleRef.get(PropertyAdminService);
  });

  beforeEach(() => {
    jest.clearAllMocks();
    stored = [structuredClone(listing)];
  });

  describe('create', () => {
    const input = {
      slug: 'admin-flat',
      type: PropertyType.RENT,
      city: 'Warsaw',
      country: 'Poland',
      price: 0,
    };

    it('saves the listing for the chosen owner with its initial price', async () => {
      await service.create(input, owner.id, 'admin-id');

      const [saved] = properties.save.mock.calls[0];
      expect(saved).toMatchObject({
        ...input,
        owner: { id: owner.id },
        priceHistory: [{ price: 0, reason: 'Initial listing by admin' }],
      });
      expect(saved.priceHistory[0].date).toBeInstanceOf(Date);
    });

    it('rejects a slug used by a removed listing', async () => {
      stored = [{ ...listing, deletedAt: new Date() }];

      await expect(
        service.create({ ...input, slug: listing.slug }, owner.id, 'admin-id'),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(history.record).not.toHaveBeenCalled();
    });

    it('does not save a listing for an unknown owner', async () => {
      await expect(
        service.create(input, 'missing', 'admin-id'),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(properties.save).not.toHaveBeenCalled();
    });
  });

  it('finds a removed listing', async () => {
    stored = [{ ...listing, deletedAt: new Date() }];

    await expect(service.findOne(listing.id)).resolves.toBe(stored[0]);
  });

  it.each([
    ['findOne', () => service.findOne('missing')],
    ['update', () => service.update('missing', { price: 1 }, 'admin-id')],
    ['remove', () => service.remove('missing', 'admin-id')],
  ])('%s rejects a missing listing without changes', async (_name, run) => {
    await expect(run()).rejects.toBeInstanceOf(NotFoundException);
    expect(properties.save).not.toHaveBeenCalled();
    expect(properties.softRemove).not.toHaveBeenCalled();
  });

  it('saves falsy values and only the fields that were sent', async () => {
    const changes = { price: 0, isActive: false, title: '' };

    await service.update(listing.id, changes, 'admin-id');

    const [saved] = properties.save.mock.calls[0];
    expect(saved).toEqual({
      ...changes,
      id: listing.id,
      priceHistory: expect.any(Array),
    });
  });

  it('adds a changed price to the price history', async () => {
    await service.update(listing.id, { price: 3100 }, 'admin-id');

    const [saved] = properties.save.mock.calls[0];
    expect(saved.priceHistory).toMatchObject([
      ...listing.priceHistory,
      { price: 3100, reason: 'Price updated by admin' },
    ]);
  });

  it('keeps the price history when the price stays the same', async () => {
    await service.update(listing.id, { price: listing.price }, 'admin-id');

    const [saved] = properties.save.mock.calls[0];
    expect(saved).not.toHaveProperty('priceHistory');
  });

  it('allows sending the current slug but not one of another listing', async () => {
    stored.push(createMockProperty({ id: 'another', slug: 'taken' }));

    await service.update(listing.id, { slug: listing.slug }, 'admin-id');
    await expect(
      service.update(listing.id, { slug: 'taken' }, 'admin-id'),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(history.recordUpdate).toHaveBeenCalledTimes(1);
  });

  it('soft removes only the requested listing', async () => {
    stored.unshift(createMockProperty({ id: 'another-listing' }));

    await service.remove(listing.id, 'admin-id');

    expect(properties.softRemove.mock.calls).toMatchObject([
      [{ id: listing.id }],
    ]);
  });
});
