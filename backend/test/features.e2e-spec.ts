import { JwtService } from '@nestjs/jwt';
import { NestExpressApplication } from '@nestjs/platform-express';
import * as request from 'supertest';
import { App } from 'supertest/types';
import { DataSource, Like } from 'typeorm';
import { Email } from '../src/modules/emails/entities/email.entity';
import { SavedSearchAlertsService } from '../src/modules/saved-searches/saved-search-alerts.service';
import { UserRole } from '../src/modules/users/entities/user.entity';
import { createApiClient, createTestApp, PASSWORD } from './api-client';

type Client = ReturnType<typeof createApiClient>;
type Account = Awaited<ReturnType<Client['signUp']>>;

const LISTING = {
  type: 'rent',
  price: 1000,
  city: 'Krakow',
  country: 'Poland',
  title: 'Sunny loft',
};
const INQUIRY = {
  senderName: 'Jane Smith',
  senderEmail: 'jane@example.com',
  message: 'Is the flat available in March?',
};

describe('Features (e2e)', () => {
  let app: NestExpressApplication;
  let send: Client['send'];
  let owner: Account;
  let otherOwner: Account;
  let tenant: Account;
  let otherTenant: Account;
  let admin: Account;

  beforeAll(async () => {
    app = await createTestApp();
    const client = createApiClient(app);
    send = client.send;
    owner = await client.signUp(UserRole.LANDLORD);
    otherOwner = await client.signUp(UserRole.LANDLORD);
    tenant = await client.signUp(UserRole.TENANT);
    otherTenant = await client.signUp(UserRole.TENANT);
    admin = await client.signUp(UserRole.ADMIN);
  });

  afterAll(() => app.close());

  const createListing = async (): Promise<{ id: string; slug: string }> => {
    const { body } = await send(
      'post',
      '/landlord/properties',
      owner.token,
      LISTING,
    ).expect(201);

    return body;
  };

  const readBody = async (url: string, token?: string) => {
    const { body } = await send('get', url, token).expect(200);

    return body;
  };

  const findSubjects = async (recipient: string): Promise<string[]> => {
    const emails = await app
      .get(DataSource)
      .getRepository(Email)
      .find({ where: { recipient }, order: { createdAt: 'ASC' } });

    return emails.map(({ subject }) => subject);
  };

  it('takes a listing from publication to an accepted application', async () => {
    const { slug } = await createListing();
    const publicPath = `/properties/${slug}`;
    await send('get', publicPath).expect(200);

    const { body: application } = await send(
      'post',
      '/tenant/applications',
      tenant.token,
      { propertySlug: slug, message: 'I would like to rent it.' },
    ).expect(201);
    await expect(findSubjects(owner.email)).resolves.toContain(
      'New application for Sunny loft',
    );

    await send(
      'patch',
      `/landlord/applications/${application.slug}`,
      owner.token,
      { status: 'accepted' },
    ).expect(200);

    const { data } = await readBody(
      '/tenant/applications/rentals',
      tenant.token,
    );
    expect(data).toMatchObject([{ slug: application.slug }]);
    await expect(findSubjects(tenant.email)).resolves.toEqual([
      'Your application was accepted',
    ]);
    await send('get', publicPath).expect(404);
  });

  it('names the listing in a decision and shares only the details sent with an application', async () => {
    const { slug } = await createListing();
    const applicant = await createApiClient(app).signUp(UserRole.TENANT);
    const { body: application } = await send(
      'post',
      '/tenant/applications',
      applicant.token,
      { propertySlug: slug },
    ).expect(201);
    await send('patch', '/users/userinfo', applicant.token, {
      phoneNumber: '+48500600700',
    }).expect(200);

    const { body } = await send(
      'patch',
      `/landlord/applications/${application.slug}`,
      owner.token,
      { status: 'rejected' },
    ).expect(200);
    const email = await app
      .get(DataSource)
      .getRepository(Email)
      .findOneByOrFail({ recipient: applicant.email });

    expect(email.text).toContain('Sunny loft');
    expect(body.applicantEmail).toBe(applicant.email);
    expect(JSON.stringify(body)).not.toContain('+48500600700');
  });

  it('resets a forgotten password with a link that works once', async () => {
    const account = await createApiClient(app).signUp(UserRole.TENANT);
    const reset = { password: 'new-password' };
    await send('post', '/auth/forgot-password', undefined, {
      email: account.email.toUpperCase(),
    }).expect(204);
    const { text } = await app
      .get(DataSource)
      .getRepository(Email)
      .findOneByOrFail({ recipient: account.email });
    const token = /#token=(\S+)/.exec(text)?.[1];

    await send('get', '/users/userinfo', token).expect(401);
    await send('post', '/auth/reset-password', undefined, {
      ...reset,
      token: new JwtService({ secret: 'x' }).sign({ sub: 'not-a-uuid' }),
    }).expect(400);
    await send('post', '/auth/reset-password', undefined, {
      ...reset,
      token,
    }).expect(204);
    await send('post', '/auth/reset-password', undefined, {
      ...reset,
      token,
    }).expect(400);

    await send('post', '/auth/login', undefined, {
      ...reset,
      email: account.email,
    }).expect(201);
  });

  describe('inquiries', () => {
    const inquire = (propertySlug: string, inquiry: object = INQUIRY) =>
      send('post', '/inquiries', undefined, { ...inquiry, propertySlug });

    const readInquiries = async (token: string, slug: string) => {
      const { data } = await readBody('/landlord/inquiries?limit=100', token);

      return data.filter(
        (inquiry: { property: { slug: string } }) =>
          inquiry.property.slug === slug,
      );
    };

    it('delivers a question only to the owner of the listing', async () => {
      const { slug } = await createListing();

      await inquire(slug).expect(204);

      await expect(readInquiries(owner.token, slug)).resolves.toMatchObject([
        { ...INQUIRY, status: 'new' },
      ]);
      await expect(readInquiries(otherOwner.token, slug)).resolves.toEqual([]);
      await expect(findSubjects(owner.email)).resolves.toContain(
        'New question about Sunny loft',
      );
    });

    it('lets only the owner change the status', async () => {
      const { slug } = await createListing();
      await inquire(slug).expect(204);
      const [{ id }] = await readInquiries(owner.token, slug);
      const url = `/landlord/inquiries/${id}`;
      const answered = { status: 'answered' };

      await send('patch', url, otherOwner.token, answered).expect(404);
      await send('patch', url, owner.token, { status: 'unknown' }).expect(400);
      await send('patch', url, owner.token, answered).expect(204);

      await expect(readInquiries(owner.token, slug)).resolves.toMatchObject([
        answered,
      ]);
    });

    it('rejects a question about a missing or hidden listing', async () => {
      const { slug } = await createListing();
      await send('patch', `/landlord/properties/${slug}`, owner.token, {
        isActive: false,
      }).expect(200);

      await inquire(slug).expect(404);
      await inquire('missing').expect(404);
    });

    it.each([
      ['an empty message', { ...INQUIRY, message: '' }],
      ['a wrong email', { ...INQUIRY, senderEmail: 'jane' }],
    ])('rejects %s', async (_, inquiry) => {
      await inquire('any', inquiry).expect(400);
    });
  });

  describe('saved searches', () => {
    const url = '/tenant/saved-searches';
    const search = {
      name: 'Krakow up to 2000',
      page: 'rent',
      queryString: 'city=Krakow&maxPrice=2000',
    };

    it('keeps searches private and removes only own ones', async () => {
      await send('post', url, tenant.token, search).expect(204);
      const [saved] = await readBody(url, tenant.token);
      expect(saved).toMatchObject(search);
      expect(saved).not.toHaveProperty('userId');
      await expect(readBody(url, owner.token)).resolves.toEqual([]);

      await send('delete', `${url}/${saved.id}`, owner.token).expect(204);
      await expect(readBody(url, tenant.token)).resolves.toHaveLength(1);

      await send('delete', `${url}/${saved.id}`, tenant.token).expect(204);
      await expect(readBody(url, tenant.token)).resolves.toEqual([]);
    });

    it('emails about matching listings published after alerts were turned on', async () => {
      const alerts = app.get(SavedSearchAlertsService);
      const emails = app.get(DataSource).getRepository(Email);
      const findAlerts = () =>
        emails.findBy({
          recipient: tenant.email,
          subject: Like('New listings for %'),
        });
      await createListing();
      await send('post', url, tenant.token, search).expect(204);
      const [{ id }] = await readBody(url, tenant.token);
      const setAlerts = (token: string) =>
        send('patch', `${url}/${id}`, token, { alertsEnabled: true });

      await createListing();
      await setAlerts(owner.token).expect(404);
      await setAlerts(tenant.token).expect(204);
      await alerts.sendAlerts();
      await expect(findAlerts()).resolves.toEqual([]);

      const { body: draft } = await send(
        'post',
        '/landlord/properties',
        owner.token,
        { ...LISTING, isActive: false },
      ).expect(201);
      await alerts.sendAlerts();
      await expect(findAlerts()).resolves.toEqual([]);
      await send('patch', `/landlord/properties/${draft.slug}`, owner.token, {
        isActive: true,
      }).expect(200);
      const { slug } = draft;
      await send('post', '/landlord/properties', owner.token, {
        ...LISTING,
        price: 5000,
      }).expect(201);
      await Promise.all([alerts.sendAlerts(), alerts.sendAlerts()]);
      await alerts.sendAlerts();

      const sent = await findAlerts();
      expect(sent.map(({ subject }) => subject)).toEqual([
        'New listings for "Krakow up to 2000": 1',
      ]);
      expect(sent[0].text).toContain(`/properties/${slug}`);
      await send('delete', `${url}/${id}`, tenant.token).expect(204);
    });

    it('stops at 20 searches', async () => {
      for (let count = 0; count < 20; count++) {
        await send('post', url, otherOwner.token, search).expect(204);
      }

      await send('post', url, otherOwner.token, search).expect(409);
    });

    it.each([
      { queryString: 'city=Krakow#https://example.com' },
      { page: 'admin' },
      { name: '' },
    ])('rejects %o', async (change) => {
      await send('post', url, tenant.token, { ...search, ...change }).expect(
        400,
      );
    });
  });

  it('ends other sessions when the password changes', async () => {
    const { token } = await createApiClient(app).signUp(UserRole.TENANT);
    const change = { currentPassword: PASSWORD, password: 'Changed123' };
    const url = '/auth/change-password';
    await new Promise((resolve) => setTimeout(resolve, 1000));

    await send('post', url, token, {
      ...change,
      currentPassword: 'wrong',
    }).expect(400);
    await send('post', url, token, change).expect(204);
    await send('get', '/users/userinfo', token).expect(401);
  });

  it('shows the landlord how many people are interested in a listing', async () => {
    const { slug } = await createListing();
    const { slug: otherSlug } = await createListing();
    const apply = (token: string) =>
      send('post', '/tenant/applications', token, {
        propertySlug: slug,
      }).expect(201);
    await send('put', `/tenant/saved-properties/${slug}`, tenant.token).expect(
      204,
    );
    await send('post', '/inquiries', undefined, {
      ...INQUIRY,
      propertySlug: slug,
    }).expect(204);
    await apply(tenant.token);
    const { body: withdrawn } = await apply(otherTenant.token);
    await send(
      'post',
      `/tenant/applications/${withdrawn.slug}/withdraw`,
      otherTenant.token,
    );

    const { data } = await readBody('/landlord/properties', owner.token);
    const findInterest = (listingSlug: string) =>
      data.find((listing: { slug: string }) => listing.slug === listingSlug)
        .interest;

    expect(findInterest(slug)).toEqual({
      saved: 1,
      inquiries: 1,
      applications: 1,
    });
    expect(findInterest(otherSlug)).toEqual({
      saved: 0,
      inquiries: 0,
      applications: 0,
    });
  });

  it('lets a landlord publish a rented home only after the rental ends', async () => {
    const { slug } = await createListing();
    const { body: application } = await send(
      'post',
      '/tenant/applications',
      tenant.token,
      { propertySlug: slug },
    ).expect(201);
    const updateApplication = (changes: object) =>
      send(
        'patch',
        `/landlord/applications/${application.slug}`,
        owner.token,
        changes,
      ).expect(200);
    const publish = () =>
      send('patch', `/landlord/properties/${slug}`, owner.token, {
        isActive: true,
      });
    await updateApplication({ status: 'accepted' });

    await publish().expect(409);
    await send('patch', `/landlord/properties/${slug}`, owner.token, {
      type: 'sell',
    }).expect(409);
    await send('patch', `/landlord/properties/${slug}`, owner.token, {
      type: 'rent',
      title: 'Rented loft',
    }).expect(200);
    await updateApplication({ isCurrentRenter: false });
    await publish().expect(200);
    await send('get', `/properties/${slug}`).expect(200);
  });

  it('saves one application when the button is clicked twice', async () => {
    const { slug } = await createListing();
    const apply = () =>
      send('post', '/tenant/applications', tenant.token, {
        propertySlug: slug,
      });

    const responses = await Promise.all([apply(), apply()]);

    expect(responses.map(({ status }) => status).sort()).toEqual([201, 409]);
  });

  it('answers 400 to an unknown value in a filter', async () => {
    await send(
      'get',
      '/landlord/inquiries?filter.status=unknown',
      owner.token,
    ).expect(400);
    await send('get', '/properties/%00').expect(400);
  });

  it('accepts a reset link once when it is used twice at the same time', async () => {
    const { email } = await createApiClient(app).signUp(UserRole.TENANT);
    await send('post', '/auth/forgot-password', undefined, { email }).expect(
      204,
    );
    const { text } = await app
      .get(DataSource)
      .getRepository(Email)
      .findOneByOrFail({ recipient: email });
    const token = /#token=(\S+)/.exec(text)?.[1];

    const responses = await Promise.all(
      ['first-password', 'second-password'].map((password) =>
        send('post', '/auth/reset-password', undefined, { token, password }),
      ),
    );

    expect(responses.map(({ status }) => status).sort()).toEqual([204, 400]);
  });

  it('sends at most three password reset emails an hour', async () => {
    const { email } = await createApiClient(app).signUp(UserRole.TENANT);

    await Promise.all(
      Array.from({ length: 6 }, () =>
        send('post', '/auth/forgot-password', undefined, { email }).expect(204),
      ),
    );

    await expect(
      app.get(DataSource).getRepository(Email).countBy({ recipient: email }),
    ).resolves.toBe(3);
  });

  describe('moderation', () => {
    it('hides a blocked listing until an admin unblocks it', async () => {
      const { id, slug } = await createListing();
      const publish = () =>
        send('patch', `/landlord/properties/${slug}`, owner.token, {
          isActive: true,
        });
      const reason = 'The photos show another flat';
      const block = () =>
        send('put', `/admin/properties/${id}/block`, admin.token, {
          reason,
        }).expect(204);

      await block();
      await block();

      await send('get', `/properties/${slug}`).expect(404);
      await publish().expect(409);
      await expect(
        readBody(`/landlord/properties/${slug}`, owner.token),
      ).resolves.toMatchObject({ isActive: false, blockReason: reason });
      await expect(findSubjects(owner.email)).resolves.toContain(
        'Your listing was blocked',
      );
      const history = await readBody(
        `/admin/properties/${id}/history`,
        admin.token,
      );
      expect(history).toHaveLength(2);

      await send('delete', `/admin/properties/${id}/block`, admin.token).expect(
        204,
      );
      await send('get', `/properties/${slug}`).expect(404);
      await publish().expect(200);
      await send('get', `/properties/${slug}`).expect(200);
    });

    it('requires a reason', async () => {
      const { id } = await createListing();

      await send('put', `/admin/properties/${id}/block`, admin.token, {
        reason: '',
      }).expect(400);
    });
  });

  describe('listing history', () => {
    it('records who changed what, newest first', async () => {
      const { id, slug } = await createListing();
      await send('patch', `/landlord/properties/${slug}`, owner.token, {
        price: 1200,
        city: LISTING.city,
      }).expect(200);
      await send('patch', `/landlord/properties/${slug}`, owner.token, {
        price: 1200,
      }).expect(200);
      await send('patch', `/admin/properties/${id}`, admin.token, {
        title: 'Loft',
      }).expect(200);

      const history = await readBody(
        `/landlord/properties/${slug}/history`,
        owner.token,
      );

      expect(history).toMatchObject([
        {
          type: 'updated',
          actorRole: 'admin',
          changes: { title: { from: 'Sunny loft', to: 'Loft' } },
        },
        {
          type: 'updated',
          actorRole: 'landlord',
          changes: { price: { from: 1000, to: 1200 } },
        },
        { type: 'created', actorRole: 'landlord', changes: {} },
      ]);
      await send(
        'get',
        `/landlord/properties/${slug}/history`,
        otherOwner.token,
      ).expect(403);
      await expect(
        readBody(`/admin/properties/${id}/history`, admin.token),
      ).resolves.toEqual(history);
    });

    it('keeps the full price history when prices change at the same time', async () => {
      const { slug } = await createListing();
      const url = `/landlord/properties/${slug}`;

      await Promise.all(
        [1100, 1200, 1300].map((price) =>
          send('patch', url, owner.token, { price }).expect(200),
        ),
      );

      const { priceHistory } = await readBody(url, owner.token);
      expect(priceHistory).toHaveLength(4);
    });
  });

  describe('photos', () => {
    const upload = (content: Buffer, fileName: string) =>
      request(app.getHttpServer())
        .post('/landlord/photos')
        .auth(owner.token, { type: 'bearer' })
        .attach('photo', content, fileName);

    it('saves a photo under a new name', async () => {
      const png = Buffer.from('89504e470d0a1a0a00', 'hex');

      const { body } = await upload(png, '../../name.html').expect(201);

      expect(body.url).toMatch(/\/uploads\/[\da-f-]{36}\.png$/);
    });

    it('rejects a page pretending to be a photo', async () => {
      await upload(Buffer.from('<script></script>'), 'photo.png').expect(415);
    });

    it('rejects a photo over 4 MB', async () => {
      await upload(Buffer.alloc(4 * 1024 * 1024 + 1), 'big.png').expect(413);
    });

    it('rejects a request without a photo', async () => {
      await send('post', '/landlord/photos', owner.token).expect(400);
    });
  });
});
