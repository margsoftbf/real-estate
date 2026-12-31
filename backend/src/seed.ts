import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import * as bcrypt from 'bcrypt';
import { DataSource } from 'typeorm';
import { AppModule } from './app.module';
import { Application } from './modules/applications/entities/application.entity';
import {
  Property,
  PropertyType,
} from './modules/properties/entities/property.entity';
import { Inquiry } from './modules/inquiries/entities/inquiry.entity';
import {
  SavedSearch,
  SearchPage,
} from './modules/saved-searches/entities/saved-search.entity';
import { SavedProperty } from './modules/properties/entities/saved-property.entity';
import { User, UserRole } from './modules/users/entities/user.entity';
import { slugify } from './utils/utils';

const DEMO_PASSWORD = 'Password123!';

const DEMO_USERS = [
  {
    slug: 'demo-landlord',
    email: 'landlord@example.com',
    role: UserRole.LANDLORD,
    firstName: 'Laura',
    lastName: 'Landlord',
    phoneNumber: '+48 500 000 001',
  },
  {
    slug: 'demo-tenant',
    email: 'tenant@example.com',
    role: UserRole.TENANT,
    firstName: 'Tom',
    lastName: 'Tenant',
    phoneNumber: '+48 500 000 002',
  },
  {
    slug: 'demo-admin',
    email: 'admin@example.com',
    role: UserRole.ADMIN,
    firstName: 'Ada',
    lastName: 'Admin',
    phoneNumber: null,
  },
];

const photo = (id: string): string =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&q=80`;

const KRAKOW = { city: 'Krakow', latitude: 50.0614, longitude: 19.9366 };
const WARSAW = { city: 'Warsaw', latitude: 52.2297, longitude: 21.0122 };
const GDANSK = { city: 'Gdansk', latitude: 54.352, longitude: 18.6466 };

const DEMO_LISTINGS = [
  {
    ...KRAKOW,
    title: 'Two-bedroom apartment near the Old Town',
    type: PropertyType.RENT,
    price: 1200,
    isPopular: true,
    photos: [photo('1522708323590-d24dbb6b0267')],
    description:
      'Bright apartment on the second floor, ten minutes on foot from the Main Square. The living room opens to a balcony over a quiet courtyard.',
    features: {
      homeType: 'apartment' as const,
      bedrooms: 2,
      bathrooms: 1,
      area: 58,
      yearBuilt: 2012,
      balcony: true,
      furnished: true,
      internet: true,
    },
  },
  {
    ...WARSAW,
    title: 'Loft with an open living area',
    type: PropertyType.RENT,
    price: 1850,
    isPopular: true,
    photos: [photo('1502672260266-1c1ef2d93688')],
    description:
      'Loft in a converted factory with high ceilings and large windows. A tram stop and a supermarket are on the same street.',
    features: {
      homeType: 'condo' as const,
      bedrooms: 2,
      bathrooms: 2,
      area: 84,
      yearBuilt: 2018,
      elevator: true,
      airConditioning: true,
      dishwasher: true,
    },
  },
  {
    ...GDANSK,
    title: 'Studio ten minutes from the beach',
    type: PropertyType.RENT,
    price: 750,
    photos: [photo('1493809842364-78817add7ffb')],
    description:
      'Compact studio with a separate kitchen, ready to move in. Pets are welcome.',
    features: {
      homeType: 'studio' as const,
      bedrooms: 1,
      bathrooms: 1,
      area: 31,
      yearBuilt: 2006,
      furnished: true,
      petsAllowed: true,
    },
  },
  {
    ...KRAKOW,
    title: 'Family house with a garden',
    type: PropertyType.SELL,
    price: 420_000,
    isPopular: true,
    photos: [photo('1568605114967-8130f3a36994')],
    description:
      'Detached house on a quiet street with a garden, a terrace and a garage for two cars.',
    features: {
      homeType: 'house' as const,
      bedrooms: 4,
      bathrooms: 2,
      area: 165,
      yearBuilt: 2010,
      garden: true,
      garage: true,
      parkingSpaces: 2,
    },
  },
  {
    ...WARSAW,
    title: 'Modern villa with a large terrace',
    type: PropertyType.SELL,
    price: 890_000,
    photos: [photo('1564013799919-ab600027ffc6')],
    description:
      'Two-storey villa with floor heating, a home office and a terrace facing south.',
    features: {
      homeType: 'house' as const,
      bedrooms: 5,
      bathrooms: 3,
      area: 240,
      yearBuilt: 2021,
      garden: true,
      garage: true,
      airConditioning: true,
    },
  },
  {
    ...GDANSK,
    title: 'Townhouse close to the forest',
    type: PropertyType.SELL,
    price: 310_000,
    photos: [photo('1570129477492-45c003edd2be')],
    description:
      'End-of-row townhouse with three bedrooms and a small garden, five minutes from the park.',
    features: {
      homeType: 'townhouse' as const,
      bedrooms: 3,
      bathrooms: 2,
      area: 118,
      yearBuilt: 2015,
      garden: true,
      petsAllowed: true,
    },
  },
];

async function seed() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('The sample accounts have a public password');
  }

  const logger = new Logger('Seed');
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn', 'log'],
  });

  try {
    await app.get(DataSource).transaction(async (manager) => {
      if ((await manager.count(User)) > 0) {
        logger.warn('The database already has users, nothing was added');
        return;
      }

      const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
      const [owner, applicant] = await manager.save(
        User,
        DEMO_USERS.map((user) => ({
          ...user,
          passwordHash,
          privacyConsent: true,
        })),
      );
      const [listing, loft, studio] = await manager.save(
        Property,
        DEMO_LISTINGS.map((demoListing) => ({
          ...demoListing,
          owner,
          country: 'Poland',
          slug: slugify(demoListing.title),
          publishedAt: new Date(),
          priceHistory: [
            {
              price: demoListing.price,
              date: new Date(),
              reason: 'Initial listing',
            },
          ],
        })),
      );
      await manager.update(Property, studio.id, {
        price: 720,
        priceHistory: [
          ...studio.priceHistory,
          { price: 720, date: new Date(), reason: 'Seasonal pricing' },
        ],
      });
      await manager.save(SavedProperty, {
        userId: applicant.id,
        propertyId: loft.id,
      });
      await manager.save(SavedSearch, {
        userId: applicant.id,
        name: 'Rent in Krakow',
        page: SearchPage.RENT,
        queryString: 'city=Krakow',
        alertsEnabled: true,
      });
      await manager.save(Inquiry, {
        property: studio,
        senderName: 'Piotr Zielinski',
        senderEmail: 'piotr@example.com',
        message: 'Are the utilities included in the rent?',
      });
      await manager.save(Application, {
        slug: 'demo-visitor-application',
        property: loft,
        applicantName: 'Anna Nowak',
        applicantEmail: 'anna@example.com',
        message: 'I would like to see the apartment on Saturday.',
      });
      await manager.save(Application, {
        slug: 'demo-application',
        property: listing,
        applicant,
        applicantName: `${applicant.firstName} ${applicant.lastName}`,
        applicantEmail: applicant.email,
        applicantPhone: applicant.phoneNumber,
        message: 'Is the apartment available from the first of next month?',
      });

      logger.log(
        `Added ${DEMO_LISTINGS.length} listings, sign in as ${DEMO_USERS.map(({ email }) => email).join(', ')} with ${DEMO_PASSWORD}`,
      );
    });
  } finally {
    await app.close();
  }
}

// eslint-disable-next-line @typescript-eslint/no-floating-promises, unicorn/prefer-top-level-await
seed();
