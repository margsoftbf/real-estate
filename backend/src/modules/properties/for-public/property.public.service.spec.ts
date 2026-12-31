import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { createMockProperty } from '../../../../test/test-helpers';
import { Property } from '../entities/property.entity';
import { PropertyPublicService } from './property.public.service';

type StoredProperty = Omit<Property, 'priceHistory'> & {
  priceHistory: Property['priceHistory'] | null;
};

describe('PropertyPublicService.findBySlug', () => {
  const findOne = jest.fn<Promise<StoredProperty | null>, [object]>();
  let service: PropertyPublicService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        PropertyPublicService,
        { provide: getRepositoryToken(Property), useValue: { findOne } },
      ],
    }).compile();
    service = moduleRef.get(PropertyPublicService);
  });

  beforeEach(() => {
    findOne.mockReset();
  });

  it('rejects a missing listing', async () => {
    findOne.mockResolvedValue(null);

    await expect(service.findBySlug('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('limits the lookup to active listings with the requested slug', async () => {
    findOne.mockResolvedValue(createMockProperty());

    await service.findBySlug('city-loft');

    expect(findOne).toHaveBeenCalledWith(
      expect.objectContaining({ where: { slug: 'city-loft', isActive: true } }),
    );
  });

  it('returns an empty price history when none is stored', async () => {
    const property = createMockProperty();
    findOne.mockResolvedValue({ ...property, priceHistory: null });

    await expect(service.findBySlug(property.slug)).resolves.toMatchObject({
      priceHistory: [],
    });
  });

  it('includes the contact details of the owner but no internal fields', async () => {
    const property = createMockProperty();
    findOne.mockResolvedValue(property);

    const result = await service.findBySlug(property.slug);

    expect(result).not.toHaveProperty('id');
    expect(result.owner).toEqual({
      firstName: property.owner.firstName,
      lastName: property.owner.lastName,
      email: property.owner.email,
      phoneNumber: property.owner.phoneNumber,
      avatarUrl: property.owner.avatarUrl,
    });
  });
});
