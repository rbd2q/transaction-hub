import { HttpResponse, http } from 'msw';
import { describe, expect, it } from 'vitest';
import { server } from '@/mocks/server';
import { ApiError, NetworkError, apiClient } from './apiClient';

describe('apiClient', () => {
  it('sends the idempotency key as a header', async () => {
    let receivedKey: string | null = null;
    server.use(
      http.post('/api/echo', ({ request }) => {
        receivedKey = request.headers.get('Idempotency-Key');
        return HttpResponse.json({});
      }),
    );

    await apiClient.post('/api/echo', {}, { idempotencyKey: 'key-1' });

    expect(receivedKey).toBe('key-1');
  });

  it('turns error responses into ApiError', async () => {
    server.use(
      http.get('/api/echo', () =>
        HttpResponse.json(
          { error: { code: 'TEAPOT', message: 'Short and stout.', details: { cups: 2 } } },
          { status: 418 },
        ),
      ),
    );

    const error = await apiClient.get('/api/echo').catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 418, code: 'TEAPOT', details: { cups: 2 } });
  });

  it('non-JSON error body (e.g. HTML from a proxy)', async () => {
    server.use(
      http.get('/api/echo', () => new HttpResponse('<h1>Bad gateway</h1>', { status: 502 })),
    );

    await expect(apiClient.get('/api/echo')).rejects.toMatchObject({
      status: 502,
      code: 'UNEXPECTED_ERROR',
    });
  });

  it('turns a dropped connection into NetworkError', async () => {
    server.use(http.get('/api/echo', () => HttpResponse.error()));

    await expect(apiClient.get('/api/echo')).rejects.toBeInstanceOf(NetworkError);
  });
});
