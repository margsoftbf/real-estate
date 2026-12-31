interface PaginatedQuery {
  page: number;
  limit: number;
  status?: string;
}

export const buildPaginatedQueryString = ({
  page,
  limit,
  status,
}: PaginatedQuery): string => {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (status) params.append('filter.status', `$eq:${status}`);

  return params.toString();
};
