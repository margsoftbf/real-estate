import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { PropertiesLandlordUpdateDto } from './properties-landlord-update.dto';

const getInvalidFields = async (body: object): Promise<string[]> => {
  const errors = await validate(
    plainToInstance(PropertiesLandlordUpdateDto, body),
  );

  return errors.map(({ property }) => property);
};

describe('PropertiesLandlordUpdateDto', () => {
  it.each([{}, { price: 0 }, { latitude: null, longitude: null }])(
    'accepts %j',
    async (body) => {
      await expect(getInvalidFields(body)).resolves.toEqual([]);
    },
  );

  it.each([
    [{ price: null }, 'price'],
    [{ price: -1 }, 'price'],
    [{ city: null }, 'city'],
    [{ city: '' }, 'city'],
    [{ type: null }, 'type'],
  ])('rejects %j', async (body, field) => {
    await expect(getInvalidFields(body)).resolves.toEqual([field]);
  });
});
