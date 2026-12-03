import type { ApiErrorEnvelope, AuthSessionResponseDto } from './contracts';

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
  skipAutoRefresh?: boolean;
}

type CsrfTokenListener = (nextCsrfToken: string) => void;
const csrfListeners = new Set<CsrfTokenListener>();
let latestRefreshedCsrfToken: string | null = null;
let inflightRefreshPromise: Promise<string | null> | null = null;

export function subscribeCsrfTokenRefresh(listener: CsrfTokenListener): () => void {
  csrfListeners.add(listener);
  return () => {
    csrfListeners.delete(listener);
  };
}

export function getLatestCsrfToken(fallback?: string): string | undefined {
  return latestRefreshedCsrfToken ?? fallback;
}

export function resetClientAuthCache(): void {
  latestRefreshedCsrfToken = null;
}

export async function silentRefreshAdminSession(): Promise<string | null> {
  if (inflightRefreshPromise) {
    return inflightRefreshPromise;
  }

  inflightRefreshPromise = (async () => {
    try {
      const response = await fetch('/backend/auth/refresh', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
        },
        credentials: 'same-origin',
        cache: 'no-store',
        signal: AbortSignal.timeout(10000),
      });

      if (!response.ok) {
        return null;
      }

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        return null;
      }

      const data = (await response.json().catch(() => null)) as Partial<AuthSessionResponseDto> | null;
      if (data?.ok !== true || typeof data.csrfToken !== 'string') {
        return null;
      }

      latestRefreshedCsrfToken = data.csrfToken;
      for (const listener of csrfListeners) {
        listener(data.csrfToken);
      }
      return data.csrfToken;
    } catch {
      return null;
    } finally {
      inflightRefreshPromise = null;
    }
  })();

  return inflightRefreshPromise;
}

async function executeSingleBrowserFetch<T>(
  normalizedPath: string,
  options: BrowserRequestOptions,
  effectiveCsrfToken?: string,
): Promise<T> {
  const method = options.method ?? 'GET';
  const url = `/backend${normalizedPath}`;
  const timeoutMs = options.timeoutMs ?? 20000;

  const headers = new Headers({
    Accept: 'application/json',
  });

  if (effectiveCsrfToken && method !== 'GET') {
    headers.set('x-csrf-token', effectiveCsrfToken);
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

export async function adminBrowserFetch<T>(
  path: string,
  options: BrowserRequestOptions = {},
): Promise<T> {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const isAuthBootstrapRoute =
    normalizedPath === '/auth/login' ||
    normalizedPath === '/auth/refresh' ||
    normalizedPath === '/auth/logout';

  const initialCsrf = getLatestCsrfToken(options.csrfToken);

  try {
    const res = await executeSingleBrowserFetch<T>(normalizedPath, options, initialCsrf);
    if (normalizedPath === '/auth/login') {
      const maybeAuth = res as unknown as Partial<AuthSessionResponseDto>;
      if (typeof maybeAuth?.csrfToken === 'string') {
        latestRefreshedCsrfToken = maybeAuth.csrfToken;
      }
    } else if (normalizedPath === '/auth/logout') {
      resetClientAuthCache();
    }
    return res;
  } catch (err) {
    if (
      err instanceof AdminApiClientError &&
      err.status === 401 &&
      err.code !== 'INVALID_CURRENT_PASSWORD' &&
      !isAuthBootstrapRoute &&
      !options.skipAutoRefresh
    ) {
      const freshCsrf = await silentRefreshAdminSession();
      if (freshCsrf) {
        return executeSingleBrowserFetch<T>(
          normalizedPath,
          { ...options, skipAutoRefresh: true },
          freshCsrf,
        );
      }
      if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) {
        window.location.replace('/admin/login');
      }
    }
    throw err;
  }
}
