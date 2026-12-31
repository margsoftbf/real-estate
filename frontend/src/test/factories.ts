import {
  ApplicationStatus,
  TenantApplicationDto,
} from '@/lib/applications/types';
import { InquiryStatus, LandlordInquiryDto } from '@/lib/inquiries/types';
import { PropertyAdminDto } from '@/lib/properties/for-admin/api';
import { PropertyLandlordDto } from '@/lib/properties/for-landlord/api';
import { PropertyEventDto } from '@/lib/properties/history';
import { SavedSearchDto } from '@/lib/saved-searches/types';
import {
  PropertyPublicDto,
  PropertyType,
} from '@/types/properties/public-types';
import { UserInfo, UserRole } from '@/types/types';

const baseProperty = {
  slug: 'sunny-flat',
  type: PropertyType.RENT,
  price: 1000,
  city: 'Krakow',
  country: 'Poland',
  title: 'Sunny flat',
  photos: [],
  description: null,
  latitude: 50.06,
  longitude: 19.94,
  features: null,
  priceHistory: [],
  isPopular: false,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

export const createUser = (role: UserRole): UserInfo => ({
  slug: 'anna-nowak',
  firstName: 'Anna',
  lastName: 'Nowak',
  email: 'anna@example.com',
  phoneNumber: null,
  avatarUrl: null,
  role,
  address: null,
  city: null,
  postalCode: null,
  emailVerified: true,
  privacyConsent: true,
  marketingConsent: false,
  isActive: true,
  lastLoginAt: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});

export const createListing = (
  overrides: Partial<PropertyLandlordDto> = {}
): PropertyLandlordDto => ({
  ...baseProperty,
  isActive: true,
  availabilityStatus: 'available',
  blockReason: null,
  ...overrides,
});

export const createAdminListing = (
  overrides: Partial<PropertyAdminDto> = {}
): PropertyAdminDto => ({
  id: 'property-1',
  slug: baseProperty.slug,
  type: PropertyType.RENT,
  title: baseProperty.title,
  city: baseProperty.city,
  country: baseProperty.country,
  isActive: true,
  availabilityStatus: 'available',
  blockReason: null,
  owner: { email: 'owner@example.com' },
  ...overrides,
});

export const createPropertyEvent = (
  overrides: Partial<PropertyEventDto> = {}
): PropertyEventDto => ({
  id: 'event-1',
  type: 'updated',
  changes: {},
  actorRole: UserRole.LANDLORD,
  createdAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

export const createTenantApplication = (
  overrides: Partial<TenantApplicationDto> = {}
): TenantApplicationDto => ({
  slug: 'my-application',
  status: ApplicationStatus.PENDING,
  message: null,
  preferredMoveInDate: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  property: {
    slug: baseProperty.slug,
    title: baseProperty.title,
    city: baseProperty.city,
    price: baseProperty.price,
    isActive: true,
  },
  ...overrides,
});

export const createLandlordInquiry = (
  overrides: Partial<LandlordInquiryDto> = {}
): LandlordInquiryDto => ({
  id: 'inquiry-1',
  senderName: 'Piotr',
  senderEmail: 'piotr@example.com',
  message: 'Is parking included?',
  status: InquiryStatus.NEW,
  createdAt: '2026-01-01T00:00:00.000Z',
  property: {
    slug: baseProperty.slug,
    title: baseProperty.title,
    city: baseProperty.city,
    isActive: true,
  },
  ...overrides,
});

export const createSavedSearch = (
  overrides: Partial<SavedSearchDto> = {}
): SavedSearchDto => ({
  id: 'search-1',
  name: 'Flats in Krakow',
  page: 'rent',
  alertsEnabled: false,
  queryString: 'search=Krakow&minPrice=500',
  createdAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

export const createProperty = (
  overrides: Partial<PropertyPublicDto> = {}
): PropertyPublicDto => ({
  ...baseProperty,
  owner: {
    firstName: 'Anna',
    lastName: 'Nowak',
    email: 'owner@example.com',
    phoneNumber: null,
    avatarUrl: null,
  },
  ...overrides,
});
