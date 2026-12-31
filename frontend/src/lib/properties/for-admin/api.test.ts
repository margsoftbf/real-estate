import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { API_BASE_URL } from '@/config/apiUrl';
import { photosApi } from '@/lib/photos/api';
import { propertiesAdminApi } from './api';

vi.mock('next-auth/react', () => ({ getSession: vi.fn(async () => null) }));

const fetchMock = vi.fn<typeof fetch>();

describe('moderation and photo requests', () => {
  beforeEach(() => {
    fetchMock
      .mockReset()
      .mockImplementation(async () => new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  it.each([
    [undefined, '?page=1&limit=20'],
    [false, '?page=1&limit=20&filter.isActive=false'],
  ])('asks for listings with isActive %s', async (isActive, query) => {
    await propertiesAdminApi.findAll({
      page: 1,
      limit: 20,
      search: '',
      filters: { isActive },
    });

    expect(fetchMock.mock.lastCall?.[0]).toBe(
      `${API_BASE_URL}/admin/properties${query}`
    );
  });

  it('sends the reason of a block', async () => {
    await propertiesAdminApi.block('7', 'Fake photos');

    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
      `${API_BASE_URL}/admin/properties/7/block`,
      expect.objectContaining({
        method: 'PUT',
        body: '{"reason":"Fake photos"}',
      })
    );
  });

  it('removes a block', async () => {
    await propertiesAdminApi.unblock('7');

    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
      `${API_BASE_URL}/admin/properties/7/block`,
      expect.objectContaining({ method: 'DELETE' })
    );
  });

  it('sends a photo in the "photo" field', async () => {
    const file = new File(['x'], 'a.png', { type: 'image/png' });
    fetchMock.mockResolvedValue(Response.json({ url: 'http://api/a.png' }));

    await expect(photosApi.upload(file)).resolves.toEqual({
      url: 'http://api/a.png',
    });

    const [url, options] = fetchMock.mock.lastCall ?? [];
    expect(url).toBe(`${API_BASE_URL}/landlord/photos`);
    expect((options?.body as FormData).get('photo')).toEqual(file);
  });
});
