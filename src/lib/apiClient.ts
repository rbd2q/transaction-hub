/** The server answered with an error status. `code` is stable and documented in docs/api.md. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: Record<string, unknown>;

  constructor(
    status: number,
    code: string,
    message: string,
    details: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/** No HTTP response at all: offline, blocked or aborted. */
export class NetworkError extends Error {
  constructor(options?: ErrorOptions) {
    super('No response from the server.', options);
    this.name = 'NetworkError';
  }
}

interface RequestOptions {
  signal?: AbortSignal;
}

interface MutationOptions extends RequestOptions {
  idempotencyKey?: string;
}

interface ErrorBody {
  error?: { code?: string; message?: string; details?: Record<string, unknown> };
}

async function request<T>(path: string, init: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(new URL(path, window.location.origin), init);
  } catch (cause) {
    if (init.signal?.aborted) throw cause;
    throw new NetworkError({ cause });
  }

  if (!response.ok) {
    // a gateway in front of the API may answer with an HTML page
    const body = (await response.json().catch(() => ({}))) as ErrorBody;
    throw new ApiError(
      response.status,
      body.error?.code ?? 'UNEXPECTED_ERROR',
      body.error?.message ?? 'Something went wrong. Please try again.',
      body.error?.details,
    );
  }

  return (await response.json()) as T;
}

export const apiClient = {
  get<T>(path: string, { signal }: RequestOptions = {}) {
    return request<T>(path, { method: 'GET', signal });
  },

  post<T>(path: string, body: unknown, { signal, idempotencyKey }: MutationOptions = {}) {
    const headers = new Headers({ 'Content-Type': 'application/json' });
    if (idempotencyKey) headers.set('Idempotency-Key', idempotencyKey);
    return request<T>(path, { method: 'POST', headers, body: JSON.stringify(body), signal });
  },
};
