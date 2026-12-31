import { PropertyType } from '@/types/properties';

export enum ApplicationStatus {
  PENDING = 'pending',
  ACCEPTED = 'accepted',
  REJECTED = 'rejected',
  WITHDRAWN = 'withdrawn',
}

export interface TenantApplicationCreateDto {
  propertySlug: string;
  message?: string;
  preferredMoveInDate?: string;
}

export interface VisitorApplicationCreateDto
  extends TenantApplicationCreateDto {
  applicantName: string;
  applicantEmail: string;
  applicantPhone?: string;
}

interface ApplicationDto {
  slug: string;
  status: ApplicationStatus;
  message: string | null;
  preferredMoveInDate: string | null;
  createdAt: string;
  property: {
    slug: string;
    title: string | null;
    city: string;
    price: number;
    isActive: boolean;
  };
}

export interface LandlordApplicationDto extends ApplicationDto {
  property: ApplicationDto['property'] & { type: PropertyType };
  applicantName: string | null;
  applicantEmail: string | null;
  applicantPhone: string | null;
  isCurrentRenter: boolean;
}

export type TenantApplicationDto = ApplicationDto;

export interface ApplicationsQuery {
  page: number;
  limit: number;
  status?: ApplicationStatus;
}
