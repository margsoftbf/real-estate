import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ApplicationsTenantCreateDto } from './applications-tenant-create.dto';

const validateProposedRent = (proposedRent: unknown) =>
  validate(
    plainToInstance(ApplicationsTenantCreateDto, {
      propertySlug: 'flat-krakow',
      proposedRent,
    }),
  );

describe('ApplicationsTenantCreateDto', () => {
  it.each([0, 900, 900.5, 900.55, undefined])(
    'accepts %p as the proposed rent',
    async (proposedRent) => {
      await expect(validateProposedRent(proposedRent)).resolves.toEqual([]);
    },
  );

  it.each([-1, 0.001, true, '', '900', Number.NaN])(
    'rejects %p as the proposed rent',
    async (proposedRent) => {
      const [error] = await validateProposedRent(proposedRent);

      expect(error.property).toBe('proposedRent');
    },
  );
});
