import { DataSource } from 'typeorm';
import { NestExpressApplication } from '@nestjs/platform-express';
import * as request from 'supertest';
import { UserRole } from '../src/modules/users/entities/user.entity';
import { createApiClient, createTestApp } from './api-client';
import { Property } from '../src/modules/properties/entities/property.entity';

describe('AppController (e2e)', () => {
  let app: NestExpressApplication;
  let signIn: (role: UserRole) => Promise<string>;

  beforeAll(async () => {
    app = await createTestApp();
    const { signUp } = createApiClient(app);
    signIn = async (role) => {
      const { token } = await signUp(role);

      return token;
    };
  });

  afterAll(() => app.close());

  it('reports that the service is up', async () => {
    const { body } = await request(app.getHttpServer())
      .get('/health')
      .expect(200);

    expect(body).toEqual({ status: 'ok' });
  });

  it('takes a listing from publication to an application and removal', async () => {
    const city = `City${Date.now()}`;
    const landlord = await signIn(UserRole.LANDLORD);
    const tenant = await signIn(UserRole.TENANT);
    const createListing = (price: number, features: object) =>
      request(app.getHttpServer())
        .post('/landlord/properties')
        .auth(landlord, { type: 'bearer' })
        .send({ type: 'rent', price, city, country: 'Poland', features })
        .expect(201);
    const findPrices = async (path: string, filters: object) => {
      const response = await request(app.getHttpServer())
        .get(path)
        .auth(landlord, { type: 'bearer' })
        .query({ 'filter.city': city, ...filters })
        .expect(200);

      return response.body.data.map((listing: { price: string }) =>
        Number(listing.price),
      );
    };

    const { body: studio } = await createListing(1000, { bedrooms: 1 });
    await createListing(3000, { bedrooms: 3 });
    const { body: old } = await createListing(5000, {});
    // Listings saved before the features were validated can hold any value.
    await app
      .get(DataSource)
      .getRepository(Property)
      .update({ slug: old.slug }, { features: { bedrooms: 'many' as never } });

    for (const path of ['/properties/rent', '/landlord/properties']) {
      await expect(
        findPrices(path, { 'filter.features.bedrooms$gte': 2 }),
      ).resolves.toEqual([3000]);
      await expect(
        findPrices(path, { 'filter.price': '$lte:1500' }),
      ).resolves.toEqual([1000]);
    }

    const { text: application } = await request(app.getHttpServer())
      .post('/tenant/applications')
      .auth(tenant, { type: 'bearer' })
      .send({ propertySlug: studio.slug, proposedRent: 950.5 })
      .expect(201);
    expect(application).not.toContain('passwordHash');

    await request(app.getHttpServer())
      .delete(`/landlord/properties/${studio.slug}`)
      .auth(landlord, { type: 'bearer' })
      .expect(204);
    await request(app.getHttpServer())
      .get(`/properties/${studio.slug}`)
      .expect(404);
    await request(app.getHttpServer())
      .get('/tenant/applications')
      .auth(tenant, { type: 'bearer' })
      .expect(200);
  });

  it('accepts only one application and counts it in the statistics', async () => {
    const landlord = await signIn(UserRole.LANDLORD);
    const tenants = await Promise.all([
      signIn(UserRole.TENANT),
      signIn(UserRole.TENANT),
    ]);
    const createListing = (type: string, price: number) =>
      request(app.getHttpServer())
        .post('/landlord/properties')
        .auth(landlord, { type: 'bearer' })
        .send({ type, price, city: 'Krakow', country: 'Poland' })
        .expect(201);
    const { body: studio } = await createListing('rent', 1000);
    await createListing('rent', 2000);
    await createListing('sell', 90_000);

    await request(app.getHttpServer())
      .post('/landlord/properties')
      .auth(tenants[0], { type: 'bearer' })
      .send({ type: 'rent', price: 1, city: 'Krakow', country: 'Poland' })
      .expect(403);

    const applications = await Promise.all(
      tenants.map((tenant) =>
        request(app.getHttpServer())
          .post('/tenant/applications')
          .auth(tenant, { type: 'bearer' })
          .send({ propertySlug: studio.slug })
          .expect(201),
      ),
    );
    const responses = await Promise.all(
      applications.map(({ body }) =>
        request(app.getHttpServer())
          .patch(`/landlord/applications/${body.slug}`)
          .auth(landlord, { type: 'bearer' })
          .send({ status: 'accepted' }),
      ),
    );

    expect(responses.map(({ status }) => status).sort()).toEqual([200, 409]);

    const { body: edited } = await request(app.getHttpServer())
      .patch(`/landlord/properties/${studio.slug}`)
      .auth(landlord, { type: 'bearer' })
      .send({ title: 'Renovated studio' })
      .expect(200);
    expect(edited).toMatchObject({
      title: 'Renovated studio',
      isActive: false,
      priceHistory: [{ price: 1000, reason: 'Initial listing' }],
    });

    const { body: stats } = await request(app.getHttpServer())
      .get('/landlord/properties/stats')
      .auth(landlord, { type: 'bearer' })
      .expect(200);
    expect(stats).toEqual({
      totalCount: 3,
      rentCount: 2,
      saleCount: 1,
      activeCount: 2,
      activeRentCount: 1,
      averagePrice: 31_000,
      averageRent: 2000,
    });
  });
});
