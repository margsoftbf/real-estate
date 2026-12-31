import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ApplicationsLandlordUpdateDto } from './applications-landlord-update.dto';

const getInvalidFields = async (body: object): Promise<string[]> => {
  const errors = await validate(
    plainToInstance(ApplicationsLandlordUpdateDto, body),
  );

  return errors.map(({ property }) => property);
};

describe('ApplicationsLandlordUpdateDto', () => {
  it.each([{}, { status: 'accepted' }, { landlordNotes: null }])(
    'accepts %j',
    async (body) => {
      await expect(getInvalidFields(body)).resolves.toEqual([]);
    },
  );

  it.each([
    [{ status: null }, 'status'],
    [{ status: 'approved' }, 'status'],
    [{ status: 'withdrawn' }, 'status'],
    [{ isCurrentRenter: null }, 'isCurrentRenter'],
    [{ isCurrentRenter: 'yes' }, 'isCurrentRenter'],
  ])('rejects %j', async (body, field) => {
    await expect(getInvalidFields(body)).resolves.toEqual([field]);
  });
});
