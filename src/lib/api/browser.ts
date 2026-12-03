import type { ApiErrorEnvelope } from './contracts';

export class AdminApiClientError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'AdminApiClientError';
    this.status = status;
    this.code = code;
  }
}

interface BrowserRequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  csrfToken?: string;
  jsonBody?: unknown;
  formData?: FormData;
  timeoutMs?: number;
}

export async function adminBrowserFetch<T>(
  path: string,
  options: BrowserRequestOptions = {},
): Promise<T> {
  const method = options.method ?? 'GET';
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `/backend${normalizedPath}`;
  const timeoutMs = options.timeoutMs ?? 20000;

  const headers = new Headers({
    Accept: 'application/json',
  });

  if (options.csrfToken && method !== 'GET') {
    headers.set('x-csrf-token', options.csrfToken);
  }

  let body: BodyInit | undefined;
  if (options.formData) {
    // Never set multipart Content-Type manually so browser sets the exact boundary
    body = options.formData;
  } else if (options.jsonBody !== undefined) {
    headers.set('Content-Type', 'application/json');
    body = JSON.stringify(options.jsonBody);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method,
      headers,
      body,
      credentials: 'same-origin',
      cache: 'no-store',
      signal: controller.signal,
    });

    const contentType = response.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');
    const parsed = isJson ? await response.json().catch(() => null) : null;

    if (!response.ok) {
      const errBody = parsed as Partial<ApiErrorEnvelope> | null;
      if (response.status === 404 && !isJson) {
        throw new AdminApiClientError(
          503,
          'BACKEND_NOT_CONFIGURED',
          'Chưa cấu hình kết nối BACKEND_ORIGIN hoặc máy chủ API đang khởi động.',
        );
      }
      throw new AdminApiClientError(
        response.status,
        errBody?.error || `HTTP_${response.status}`,
        errBody?.message || 'Yêu cầu không thành công. Vui lòng thử lại.',
      );
    }

    if (!parsed) {
      throw new AdminApiClientError(
        502,
        'NON_JSON_UPSTREAM',
        'Máy chủ API đang thức dậy (cold start). Vui lòng đợi vài giây rồi thử lại.',
      );
    }

    return parsed as T;
  } catch (err) {
    if (err instanceof AdminApiClientError) {
      throw err;
    }
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new AdminApiClientError(
        504,
        'REQUEST_TIMEOUT',
        'Máy chủ phản hồi quá thời gian chờ (có thể đang khởi động lại). Vui lòng thử lại.',
      );
    }
    throw new AdminApiClientError(
      503,
      'NETWORK_ERROR',
      'Không thể kết nối tới máy chủ quản trị. Vui lòng kiểm tra mạng và thử lại.',
    );
  } finally {
    clearTimeout(timer);
  }
}
