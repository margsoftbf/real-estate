import { randomUUID } from 'node:crypto';
import { JwtService } from '@nestjs/jwt';
import { NestExpressApplication } from '@nestjs/platform-express';
import { UserRole } from '../src/modules/users/entities/user.entity';
import { createApiClient, createTestApp, Method, PASSWORD } from './api-client';

type Route = [method: Method, path: string];
type Account = 'owner' | 'otherOwner' | 'tenant' | 'otherTenant' | 'admin';

const LANDLORD_ROUTES: Route[] = [
  ['post', '/landlord/properties'],
  ['get', '/landlord/properties'],
  ['get', '/landlord/properties/stats'],
  ['get', '/landlord/properties/some-slug'],
  ['patch', '/landlord/properties/some-slug'],
  ['delete', '/landlord/properties/some-slug'],
  ['get', '/landlord/properties/some-slug/history'],
  ['get', '/landlord/inquiries'],
  ['patch', '/landlord/inquiries/some-id'],
  ['post', '/landlord/photos'],
  ['get', '/landlord/applications'],
  ['get', '/landlord/applications/renters'],
  ['get', '/landlord/applications/some-slug'],
  ['patch', '/landlord/applications/some-slug'],
];
const ADMIN_ROUTES: Route[] = [
  ['post', '/admin/properties'],
  ['get', '/admin/properties'],
  ['get', '/admin/properties/some-id'],
  ['patch', '/admin/properties/some-id'],
  ['delete', '/admin/properties/some-id'],
  ['get', '/admin/properties/some-id/history'],
  ['put', '/admin/properties/some-id/block'],
  ['delete', '/admin/properties/some-id/block'],
];
const LLM_ROUTES: Route[] = [['post', '/llm/properties/generate-description']];
const SIGNED_IN_ROUTES: Route[] = [
  ['post', '/tenant/applications'],
  ['get', '/tenant/applications'],
  ['get', '/tenant/applications/rentals'],
  ['post', '/tenant/applications/some-slug/withdraw'],
  ['get', '/tenant/saved-properties'],
  ['put', '/tenant/saved-properties/some-slug'],
  ['delete', '/tenant/saved-properties/some-slug'],
  ['get', '/tenant/saved-searches'],
  ['post', '/tenant/saved-searches'],
  ['delete', '/tenant/saved-searches/some-id'],
  ['patch', '/tenant/saved-searches/some-id'],
  ['post', '/auth/change-password'],
  ['get', '/users/userinfo'],
  ['patch', '/users/userinfo'],
];

const LISTING = {
  type: 'rent',
  price: 1000,
  city: 'Krakow',
  country: 'Poland',
};

describe('Access control (e2e)', () => {
  const tokens = {} as Record<Account, string>;
  let app: NestExpressApplication;
  let send: ReturnType<typeof createApiClient>['send'];

  const read = async (path: string, account: Account) => {
    const { body } = await send('get', path, tokens[account]).expect(200);

    return body;
  };

  const readSlugs = async (path: string, account: Account) => {
    const { data } = await read(path, account);

    return data.map(({ slug }: { slug: string }) => slug);
  };

  const createListing = async () => {
    const { body } = await send(
      'post',
      '/landlord/properties',
      tokens.owner,
      LISTING,
    ).expect(201);

    return { ...body, path: `/landlord/properties/${body.slug}` };
  };

  const apply = (propertySlug: string, account: Account) =>
    send('post', '/tenant/applications', tokens[account], { propertySlug });

  const createApplication = async (
    propertySlug: string,
    account: Account = 'tenant',
  ) => {
    const { body } = await apply(propertySlug, account).expect(201);

    return { slug: body.slug, path: `/landlord/applications/${body.slug}` };
  };

  const decide = (path: string, status: string) =>
    send('patch', path, tokens.owner, { status }).expect(200);

  beforeAll(async () => {
    app = await createTestApp();
    const client = createApiClient(app);
    send = client.send;

    const signIn = async (role: UserRole) => {
      const { token } = await client.signUp(role);

      return token;
    };
    tokens.owner = await signIn(UserRole.LANDLORD);
    tokens.otherOwner = await signIn(UserRole.LANDLORD);
    tokens.tenant = await signIn(UserRole.TENANT);
    tokens.otherTenant = await signIn(UserRole.TENANT);
    tokens.admin = await signIn(UserRole.ADMIN);
  });

  afterAll(() => app.close());

  describe('authentication', () => {
    it.each([
      ...LANDLORD_ROUTES,
      ...ADMIN_ROUTES,
      ...LLM_ROUTES,
      ...SIGNED_IN_ROUTES,
    ])('rejects %s %s without a token', async (method, path) => {
      await send(method, path).expect(401);
    });

    it('rejects a token signed with another secret', async () => {
      const payload = app.get(JwtService).decode<object>(tokens.owner);
      const forged = new JwtService({ secret: 'forged' }).sign(payload);

      await send('get', '/users/userinfo', forged).expect(401);
    });
  });

  describe('roles', () => {
    it.each([...LANDLORD_ROUTES, ...ADMIN_ROUTES, ...LLM_ROUTES])(
      'forbids a tenant to %s %s',
      async (method, path) => {
        await send(method, path, tokens.tenant).expect(403);
      },
    );

    it.each(ADMIN_ROUTES)(
      'forbids a landlord to %s %s',
      async (method, path) => {
        await send(method, path, tokens.owner).expect(403);
      },
    );

    it('lets an admin read any listing without exposing the password hash', async () => {
      const listing = await createListing();

      const body = await read(`/admin/properties/${listing.id}`, 'admin');

      expect(body).toMatchObject({
        slug: listing.slug,
        owner: { role: UserRole.LANDLORD },
      });
      expect(body.owner).not.toHaveProperty('passwordHash');
    });

    it('lets an admin list listings of every landlord', async () => {
      const listing = await createListing();

      await expect(readSlugs('/admin/properties', 'admin')).resolves.toContain(
        listing.slug,
      );
    });

    it('ignores a role sent in a profile update', async () => {
      const { body } = await send('patch', '/users/userinfo', tokens.tenant, {
        city: 'Gdansk',
        role: UserRole.ADMIN,
      }).expect(200);

      expect(body).toMatchObject({ city: 'Gdansk', role: UserRole.TENANT });
    });
  });

  describe('listing ownership', () => {
    it.each<[Method, object]>([
      ['get', {}],
      ['patch', { price: 1, isActive: false }],
      ['delete', {}],
    ])(
      'forbids another landlord to %s a listing and keeps it unchanged',
      async (method, body) => {
        const { path } = await createListing();
        const before = await read(path, 'owner');

        await send(method, path, tokens.otherOwner, body).expect(403);

        await expect(read(path, 'owner')).resolves.toEqual(before);
      },
    );

    it('lists only the listings of the signed-in landlord', async () => {
      const { slug } = await createListing();

      await expect(
        readSlugs('/landlord/properties', 'owner'),
      ).resolves.toContain(slug);
      await expect(
        readSlugs('/landlord/properties', 'otherOwner'),
      ).resolves.toEqual([]);
    });
  });

  describe('application ownership', () => {
    it.each<[Method, object]>([
      ['get', {}],
      ['patch', { status: 'accepted', landlordNotes: 'Changed' }],
    ])(
      'hides an application from another landlord on %s and keeps it unchanged',
      async (method, body) => {
        const listing = await createListing();
        const { path } = await createApplication(listing.slug);
        const before = await read(path, 'owner');

        await send(method, path, tokens.otherOwner, body).expect(404);

        await expect(read(path, 'owner')).resolves.toEqual(before);
      },
    );

    it.each(['/landlord/applications', '/landlord/applications/renters'])(
      'returns applications from %s only to the listing owner',
      async (path) => {
        const listing = await createListing();
        const application = await createApplication(listing.slug);
        await decide(application.path, 'accepted');

        await expect(readSlugs(path, 'owner')).resolves.toContain(
          application.slug,
        );
        await expect(readSlugs(path, 'otherOwner')).resolves.toEqual([]);
      },
    );

    it('shows a tenant only their own applications and rentals', async () => {
      const listing = await createListing();
      const own = await createApplication(listing.slug, 'tenant');
      const other = await createApplication(listing.slug, 'otherTenant');
      await decide(other.path, 'accepted');

      const applications = await readSlugs('/tenant/applications', 'tenant');
      expect(applications).toContain(own.slug);
      expect(applications).not.toContain(other.slug);
      await expect(
        readSlugs('/tenant/applications', 'otherTenant'),
      ).resolves.toEqual([other.slug]);

      const rentals = '/tenant/applications/rentals';
      await expect(readSlugs(rentals, 'otherTenant')).resolves.toEqual([
        other.slug,
      ]);
      await expect(readSlugs(rentals, 'tenant')).resolves.not.toContain(
        other.slug,
      );
    });
  });

  it('keeps contact details and internal ids out of public lists', async () => {
    await createListing();

    const { body } = await send('get', '/properties?limit=1').expect(200);

    expect(body.data[0]).not.toHaveProperty('id');
    expect(body.data[0]).not.toHaveProperty('owner');
  });

  it('answers an application with its slug and status only', async () => {
    const { slug } = await createListing();

    const { body } = await apply(slug, 'tenant').expect(201);

    expect(Object.keys(body).sort()).toEqual(['slug', 'status']);
  });

  it('does not let a landlord apply for their own listing', async () => {
    const { slug } = await createListing();

    await apply(slug, 'owner').expect(400);
  });

  it('filters the admin list and builds its page links', async () => {
    await createListing();

    const matching = await read(
      `/admin/properties?limit=1&filter.city=${LISTING.city}`,
      'admin',
    );
    const missing = await read(
      '/admin/properties?filter.city=Atlantis',
      'admin',
    );

    expect(matching.data).toMatchObject([{ city: LISTING.city }]);
    expect(matching.links.current).toContain('/admin/properties?');
    expect(missing.data).toEqual([]);
  });

  it.each(['get', 'patch', 'delete'] as const)(
    'answers 400 when an admin sends a malformed id to %s',
    async (method) => {
      await send(method, '/admin/properties/not-a-uuid', tokens.admin).expect(
        400,
      );
    },
  );

  it('gives a slug to only one of two listings renamed at the same time', async () => {
    const listings = await Promise.all([createListing(), createListing()]);
    const slug = `shared-${listings[0].slug}`;

    const responses = await Promise.all(
      listings.map(({ id }) =>
        send('patch', `/admin/properties/${id}`, tokens.admin, { slug }),
      ),
    );

    expect(responses.map(({ status }) => status).sort()).toEqual([200, 409]);
  });

  it('answers 409 when an admin repeats a slug', async () => {
    const { id, slug } = await createListing();
    const other = await createListing();

    await send('patch', `/admin/properties/${id}`, tokens.admin, {
      slug: other.slug,
    }).expect(409);
    await send('patch', `/admin/properties/${id}`, tokens.admin, {
      slug,
    }).expect(200);
  });

  describe('withdrawing an application', () => {
    const withdraw = (slug: string, account: Account) =>
      send('post', `/tenant/applications/${slug}/withdraw`, tokens[account]);

    it('withdraws a pending application, blocks later decisions and allows a new one', async () => {
      const listing = await createListing();
      const { slug, path } = await createApplication(listing.slug);

      await withdraw(slug, 'tenant').expect(204);

      await expect(read(path, 'owner')).resolves.toMatchObject({
        status: 'withdrawn',
      });
      await send('patch', path, tokens.owner, { status: 'accepted' }).expect(
        409,
      );
      await withdraw(slug, 'tenant').expect(409);
      await apply(listing.slug, 'tenant').expect(201);
    });

    it('does not withdraw an accepted application', async () => {
      const listing = await createListing();
      const { slug, path } = await createApplication(listing.slug);
      await decide(path, 'accepted');

      await withdraw(slug, 'tenant').expect(409);

      await expect(read(path, 'owner')).resolves.toMatchObject({
        status: 'accepted',
        isCurrentRenter: true,
      });
    });

    it('hides the application of another tenant', async () => {
      const listing = await createListing();
      const { slug, path } = await createApplication(listing.slug);

      await withdraw(slug, 'otherTenant').expect(404);

      await expect(read(path, 'owner')).resolves.toMatchObject({
        status: 'pending',
      });
    });
  });

  describe('saved listings', () => {
    const savedPath = '/tenant/saved-properties';
    const readSaved = async (account: Account): Promise<string[]> => {
      const listings: { slug: string }[] = await read(savedPath, account);

      return listings.map(({ slug }) => slug);
    };

    it('saves a listing once for its user only', async () => {
      const { slug } = await createListing();

      await send('put', `${savedPath}/${slug}`, tokens.tenant).expect(204);
      await send('put', `${savedPath}/${slug}`, tokens.tenant).expect(204);

      const saved = await readSaved('tenant');
      expect(saved.filter((item) => item === slug)).toHaveLength(1);
      await expect(readSaved('otherTenant')).resolves.not.toContain(slug);
    });

    it('removes a saved listing without touching the lists of others', async () => {
      const { slug } = await createListing();
      await send('put', `${savedPath}/${slug}`, tokens.tenant).expect(204);
      await send('put', `${savedPath}/${slug}`, tokens.otherTenant).expect(204);

      await send('delete', `${savedPath}/${slug}`, tokens.tenant).expect(204);
      await send('delete', `${savedPath}/${slug}`, tokens.tenant).expect(204);

      await expect(readSaved('tenant')).resolves.not.toContain(slug);
      await expect(readSaved('otherTenant')).resolves.toContain(slug);
    });

    it('leaves out listings that are no longer available', async () => {
      const hidden = await createListing();
      const removed = await createListing();
      for (const { slug } of [hidden, removed]) {
        await send('put', `${savedPath}/${slug}`, tokens.tenant).expect(204);
      }

      await send('patch', hidden.path, tokens.owner, {
        isActive: false,
      }).expect(200);
      await send('delete', removed.path, tokens.owner).expect(204);

      const saved = await readSaved('tenant');
      expect(saved).not.toContain(hidden.slug);
      expect(saved).not.toContain(removed.slug);
    });

    it('does not save a missing listing', async () => {
      await send('put', `${savedPath}/missing`, tokens.tenant).expect(404);
    });
  });

  describe('repeated application', () => {
    it('rejects a second application while the first is pending', async () => {
      const listing = await createListing();
      await createApplication(listing.slug);

      const { body } = await apply(listing.slug, 'tenant').expect(409);

      expect(body.message).toBe('Application already exists');
    });

    it.each([
      ['accepts', 'rejected', 201],
      ['does not find the listing for', 'accepted', 404],
    ])(
      '%s a second application after the first is %s',
      async (_result, status, expectedCode) => {
        const listing = await createListing();
        const { path } = await createApplication(listing.slug);
        await decide(path, status);

        await apply(listing.slug, 'tenant').expect(expectedCode);
      },
    );
  });

  describe('invalid input', () => {
    it.each([
      { role: 'admin' },
      { email: 'invalid' },
      { email: 123 },
      { password: 'short' },
      { privacyConsent: 'yes' },
    ])('rejects registration with %j', async (invalid) => {
      await send('post', '/auth/register', undefined, {
        email: `${randomUUID()}@example.com`,
        password: PASSWORD,
        role: UserRole.TENANT,
        privacyConsent: true,
        ...invalid,
      }).expect(400);
    });

    it.each([
      { price: -1 },
      { price: '1000' },
      { price: 100_000_000 },
      { latitude: 91 },
      { type: 'lease' },
      { city: '' },
      { features: 'balcony' },
      { features: { homeType: 1 } },
      { features: { balcony: { floor: 2 } } },
    ])('rejects a new listing with %j', async (invalid) => {
      await send('post', '/landlord/properties', tokens.owner, {
        ...LISTING,
        ...invalid,
      }).expect(400);
    });

    it.each([
      { price: -1 },
      { type: 'lease' },
      { price: null },
      { photos: null },
      { isActive: null },
    ])('rejects a listing update with %j', async (invalid) => {
      const { path } = await createListing();

      await send('patch', path, tokens.owner, invalid).expect(400);
    });

    it.each([{ price: -1 }, { type: 'lease' }, { ownerId: 'not-a-uuid' }])(
      'rejects a listing created by an admin with %j',
      async (invalid) => {
        await send('post', '/admin/properties', tokens.admin, {
          ...LISTING,
          slug: randomUUID(),
          ownerId: randomUUID(),
          ...invalid,
        }).expect(400);
      },
    );

    it.each([{ status: 'approved' }, { isCurrentRenter: 'yes' }])(
      'rejects an application update with %j',
      async (invalid) => {
        const listing = await createListing();
        const { path } = await createApplication(listing.slug);

        await send('patch', path, tokens.owner, invalid).expect(400);
      },
    );

    it.each([
      { proposedRent: -1 },
      { preferredMoveInDate: 'tomorrow' },
      { propertySlug: 123 },
    ])('rejects an application with %j', async (invalid) => {
      const { slug } = await createListing();

      await send('post', '/tenant/applications', tokens.tenant, {
        propertySlug: slug,
        ...invalid,
      }).expect(400);
    });

    it.each([
      { phoneNumber: '1'.repeat(31) },
      { marketingConsent: 'yes' },
      { marketingConsent: null },
    ])('rejects a profile update with %j', async (invalid) => {
      await send('patch', '/users/userinfo', tokens.tenant, invalid).expect(
        400,
      );
    });
  });
});
