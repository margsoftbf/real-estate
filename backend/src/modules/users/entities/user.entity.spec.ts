import { instanceToPlain } from 'class-transformer';
import { User } from './user.entity';

describe('User serialization', () => {
  const user = Object.assign(new User(), {
    email: 'owner@example.com',
    passwordHash: 'secret-hash',
  });

  it('never exposes the password hash', () => {
    expect(instanceToPlain(user)).toEqual({ email: 'owner@example.com' });
  });

  it('hides the password hash of a user nested in another response', () => {
    const response = instanceToPlain({ data: [{ owner: user }] });

    expect(JSON.stringify(response)).not.toContain('secret-hash');
  });
});
