import { GUARDS_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host';
import {
  createAdminUser,
  createLandlordUser,
  createMockUser,
} from '../../../../test/test-helpers';
import { PropertyAdminController } from '../../properties/for-admin/property.admin.controller';
import { User, UserRole } from '../../users/entities/user.entity';
import { JwtAuthGuard } from '../jwt/jwt-auth.guard';
import { Roles, ROLES_KEY } from './roles.decorator';
import { RolesGuard } from './roles.guard';

class TestController {
  open() {}

  @Roles(UserRole.ADMIN, UserRole.LANDLORD)
  restricted() {}
}

describe('RolesGuard', () => {
  const guard = new RolesGuard(new Reflector());

  function contextFor(route: keyof TestController, user?: User) {
    return new ExecutionContextHost(
      [{ user }],
      TestController,
      TestController.prototype[route],
    );
  }

  it('allows requests without a roles decorator', () => {
    expect(guard.canActivate(contextFor('open'))).toBe(true);
  });

  it.each([createAdminUser(), createLandlordUser()])(
    'allows the listed role $role',
    (user) => {
      expect(guard.canActivate(contextFor('restricted', user))).toBe(true);
    },
  );

  it('rejects a role outside the list', () => {
    const context = contextFor('restricted', createMockUser());

    expect(guard.canActivate(context)).toBe(false);
  });

  it('rejects a request without a user on a restricted route', () => {
    expect(guard.canActivate(contextFor('restricted'))).toBe(false);
  });
});

describe('PropertyAdminController authorization', () => {
  const reflector = new Reflector();

  it('requires both JWT authentication and role checks', () => {
    expect(reflector.get(GUARDS_METADATA, PropertyAdminController)).toEqual(
      expect.arrayContaining([JwtAuthGuard, RolesGuard]),
    );
  });

  it('allows only administrators', () => {
    expect(reflector.get(ROLES_KEY, PropertyAdminController)).toEqual([
      UserRole.ADMIN,
    ]);
  });
});
