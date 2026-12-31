import { useEffect } from 'react';

/** Steps back when the current page no longer exists, for example after its only row was removed. */
export const useLastPageFallback = (
  page: number,
  totalPages: number | undefined,
  setPage: (page: number) => void
) => {
  useEffect(() => {
    if (totalPages !== undefined && page > Math.max(totalPages, 1)) {
      setPage(Math.max(totalPages, 1));
    }
  }, [page, totalPages, setPage]);
};
