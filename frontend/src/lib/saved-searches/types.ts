import { PropertySearchType } from '@/lib/properties/query';

export interface SavedSearchCreateDto {
  name: string;
  page: PropertySearchType;
  queryString: string;
}

export interface SavedSearchDto extends SavedSearchCreateDto {
  id: string;
  alertsEnabled: boolean;
  createdAt: string;
}
