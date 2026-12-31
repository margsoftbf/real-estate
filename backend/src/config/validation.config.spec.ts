import { ValidationPipe } from '@nestjs/common';
import { PropertiesLandlordUpdateDto } from '../modules/properties/for-landlord/dto/properties-landlord-update.dto';
import { UpdateUserDto } from '../modules/users/for-user/dto/user-update.dto';
import { validationConfig } from './validation.config';

describe('validationConfig', () => {
  const pipe = new ValidationPipe(validationConfig);

  it('keeps the first name and strips the role from user updates', async () => {
    const result = await pipe.transform(
      { firstName: 'Alex', role: 'admin' },
      { type: 'body', metatype: UpdateUserDto },
    );

    expect(result).toHaveProperty('firstName', 'Alex');
    expect(result).not.toHaveProperty('role');
  });

  it('keeps the price and strips the id and owner from landlord updates', async () => {
    const result = await pipe.transform(
      { price: 3200, id: 'another-property', owner: { id: 'another-owner' } },
      { type: 'body', metatype: PropertiesLandlordUpdateDto },
    );

    expect(result).toHaveProperty('price', 3200);
    expect(result).not.toHaveProperty('id');
    expect(result).not.toHaveProperty('owner');
  });
});
