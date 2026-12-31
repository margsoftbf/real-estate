export class PaginationMeta {
  itemCount?: number;
  totalItems?: number;
  itemsPerPage: number;
  totalPages?: number;
  currentPage?: number;
  sortBy?: unknown;
  searchBy?: unknown;
  search?: string;
  select?: string[];
  filter?: unknown;
  cursor?: string;
}

export class PaginationLinks {
  first?: string;
  previous?: string;
  current: string;
  next?: string;
  last?: string;
}

export class PaginatedResponse {
  meta: PaginationMeta;
  links: PaginationLinks;
}
