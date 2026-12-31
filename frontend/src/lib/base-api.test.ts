import { getSession } from 'next-auth/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { API_BASE_URL } from '@/config/apiUrl';
import { BaseApiClient } from './base-api';

vi.mock('next-auth/react', () => ({ getSession: vi.fn() }));

class TestApiClient extends BaseApiClient {
  send(options?: RequestInit) {
    return this.request<unknown>('/items', options);
  }
}

const client = new TestApiClient();
const fetchMock = vi.fn<typeof fetch>();

const getSentHeaders = () => new Headers(fetchMock.mock.lastCall?.[1]?.headers);

describe('BaseApiClient', () => {
  beforeEach(() => {
    fetchMock.mockReset().mockResolvedValue(Response.json({ id: 1 }));
    vi.stubGlobal('fetch', fetchMock);
    vi.mocked(getSession).mockResolvedValue(null);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends the request to the API and returns the parsed body', async () => {
    await expect(client.send({ method: 'POST', body: '{}' })).resolves.toEqual({
      id: 1,
    });

    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
      `${API_BASE_URL}/items`,
      expect.objectContaining({ method: 'POST', body: '{}' })
    );
  });

  it('adds the session token next to the headers of the caller', async () => {
    vi.mocked(getSession).mockResolvedValue({
      accessToken: 'token-1',
      expires: '',
    });

    await client.send({ headers: { 'X-Request-Id': '7' } });

    const headers = getSentHeaders();
    expect(headers.get('Authorization')).toBe('Bearer token-1');
    expect(headers.get('X-Request-Id')).toBe('7');
    expect(headers.get('Content-Type')).toBe('application/json');
  });

  it.each([
    ['there is no session', null],
    ['the session has no token', { expires: '' }],
  ])('sends no token when %s', async (_, session) => {
    vi.mocked(getSession).mockResolvedValue(session);

    await client.send();

    expect(getSentHeaders().has('Authorization')).toBe(false);
  });

  it('does not ask for the session on the server', async () => {
    vi.mocked(getSession).mockClear();
    vi.stubGlobal('window', undefined);

    await expect(client.send()).resolves.toEqual({ id: 1 });

    expect(getSession).not.toHaveBeenCalled();
  });

  it('lets the browser set the content type of a form with files', async () => {
    const body = new FormData();

    await client.send({ method: 'POST', body });

    expect(getSentHeaders().has('Content-Type')).toBe(false);
    expect(fetchMock.mock.lastCall?.[1]?.body).toBe(body);
  });

  it('returns nothing for a 204 response', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await expect(client.send()).resolves.toBeUndefined();
  });

  it('throws the error sent by the API', async () => {
    const error = { code: 80_001, message: 'Property not found' };
    fetchMock.mockResolvedValue(Response.json(error, { status: 404 }));

    await expect(client.send()).rejects.toEqual(error);
  });

  it('uses the HTTP status when the API sends no code of its own', async () => {
    fetchMock.mockResolvedValue(
      Response.json(
        { statusCode: 401, message: 'Unauthorized' },
        { status: 401 }
      )
    );

    await expect(client.send()).rejects.toEqual({
      code: 401,
      message: 'Unauthorized',
    });
  });

  it('joins validation messages into one text', async () => {
    fetchMock.mockResolvedValue(
      Response.json(
        { statusCode: 400, message: ['price is wrong', 'city is empty'] },
        { status: 400 }
      )
    );

    await expect(client.send()).rejects.toEqual({
      code: 400,
      message: 'price is wrong, city is empty',
    });
  });

  it.each([
    ['the status text', 'Bad Gateway', 'Bad Gateway'],
    ['the body when there is no status text', '', '<h1>Down</h1>'],
  ])('describes a non-JSON error with %s', async (_, statusText, message) => {
    fetchMock.mockResolvedValue(
      new Response('<h1>Down</h1>', { status: 502, statusText })
    );

    await expect(client.send()).rejects.toEqual({ code: 502, message });
  });
});
