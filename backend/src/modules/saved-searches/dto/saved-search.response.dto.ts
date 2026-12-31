import { SearchPage } from '../entities/saved-search.entity';

export class SavedSearchResponseDto {
  id: string;
  name: string;
  page: SearchPage;
  queryString: string;
  alertsEnabled: boolean;
  createdAt: Date;
}
