import type { ApiError } from '@/types/api';
import { getSession } from 'next-auth/react';
import { API_BASE_URL } from '@/config/apiUrl';

export class BaseApiClient {
  protected async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;
    // On the server getSession has no cookies to read and only adds a request.
    const session = typeof window === 'undefined' ? null : await getSession();

    const response = await fetch(url, {
      ...options,
      headers: {
        // The browser sets the multipart boundary of FormData on its own.
        ...(!(options.body instanceof FormData) && {
          'Content-Type': 'application/json',
        }),
        ...(session?.accessToken && {
          Authorization: `Bearer ${session.accessToken}`,
        }),
        ...options.headers,
      },
    });

    if (!response.ok) {
      throw await this.parseError(response);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return response.json();
  }

  private async parseError(response: Response): Promise<ApiError> {
    const errorText = await response.text();

    try {
      const { code, message } = JSON.parse(errorText);

      return {
        code: code ?? response.status,
        message: Array.isArray(message) ? message.join(', ') : message,
      };
    } catch {
      return {
        code: response.status,
        message: response.statusText || errorText,
      };
    }
  }
}
