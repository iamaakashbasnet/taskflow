export interface ValidationIssue {
  path: string;
  message: string;
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  get issues(): ValidationIssue[] {
    if (!Array.isArray(this.details)) {
      return [];
    }
    return this.details.filter(
      (item): item is ValidationIssue =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as { path?: unknown }).path === 'string' &&
        typeof (item as { message?: unknown }).message === 'string',
    );
  }
}

type UnauthorizedHandler = (code: string) => void;

let unauthorizedHandler: UnauthorizedHandler | null = null;

/** Registered once by AuthProvider so any 401 clears the session and explains why. */
export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  token?: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * Browser-facing Node.js API base URL, compiled into the Next.js client bundle.
 * Local development falls back to the backend on localhost:4000.
 */
const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL?.trim() || 'http://localhost:4000'
).replace(/\/+$/, '');

/**
 * Thin fetch wrapper around the real backend API: calls the Node.js API
 * directly, attaches the bearer token, unwraps `{ success, data }` and
 * normalizes failures into `ApiError`.
 */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/api/v1${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      'Unable to reach the server. Check your connection and try again.',
    );
  }

  let payload: unknown = null;
  const rawBody = await response.text();
  if (rawBody.length > 0) {
    try {
      payload = JSON.parse(rawBody) as unknown;
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const errorEnvelope = isRecord(payload) && isRecord(payload.error) ? payload.error : null;
    const code = typeof errorEnvelope?.code === 'string' ? errorEnvelope.code : 'REQUEST_FAILED';
    const message =
      typeof errorEnvelope?.message === 'string'
        ? errorEnvelope.message
        : `Request failed with status ${response.status}`;
    const error = new ApiError(response.status, code, message, errorEnvelope?.details);

    if (response.status === 401) {
      unauthorizedHandler?.(code);
    }
    throw error;
  }

  if (!isRecord(payload) || !('data' in payload)) {
    throw new ApiError(
      response.status,
      'INVALID_RESPONSE',
      'The server returned an unexpected response.',
    );
  }

  return payload.data as T;
}
