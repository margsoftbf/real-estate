import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { applicationsApi } from './api';
import { ApplicationStatus } from './types';

vi.mock('next-auth/react', () => ({ getSession: vi.fn(async () => null) }));

describe('applicationsApi', () => {
  const fetchMock = vi.fn();
  const getRequestedUrl = () => new URL(fetchMock.mock.calls[0][0]);

  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockImplementation(async () => Response.json({ data: [] }));
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('filters by status only when one is given', async () => {
    await applicationsApi.findForLandlord({ page: 2, limit: 10 });

    expect(getRequestedUrl().search).toBe('?page=2&limit=10');
  });

  it('passes the status in the format of the API', async () => {
    await applicationsApi.findForLandlord({
      page: 1,
      limit: 10,
      status: ApplicationStatus.PENDING,
    });

    expect(getRequestedUrl().searchParams.get('filter.status')).toBe(
      '$eq:pending'
    );
  });
});
