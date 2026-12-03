import { cookies, headers } from 'next/headers';
import {
  isFacebookPostItemDto,
  isPublicPageContentResponseDto,
  type AdminIdentityDto,
  type AuthSessionResponseDto,
  type FacebookPostItemDto,
  type PublicPageContentResponseDto,
} from './contracts';

function getBackendOrigin(): string | null {
  const raw = process.env.BACKEND_ORIGIN?.trim().replace(/\/$/, '');
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    return parsed.origin;
  } catch {
    return null;
  }
}

export type PublicFacebookPostsResult =
  | { status: 'unconfigured'; items: [] }
  | { status: 'ok'; items: FacebookPostItemDto[] }
  | { status: 'unavailable'; items: [] };

export async function fetchPublicFacebookPosts(): Promise<PublicFacebookPostsResult> {
  const origin = getBackendOrigin();
  if (!origin) {
    return { status: 'unconfigured', items: [] };
  }

  try {
    const res = await fetch(`${origin}/api/v1/public/news`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(4500),
    });

    if (!res.ok) {
      return { status: 'unavailable', items: [] };
    }
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { status: 'unavailable', items: [] };
    }

    const body = (await res.json()) as { ok?: unknown; items?: unknown };
    if (body?.ok !== true || !Array.isArray(body.items)) {
      return { status: 'unavailable', items: [] };
    }

    const validItems = body.items.filter(isFacebookPostItemDto);
    return { status: 'ok', items: validItems };
  } catch {
    return { status: 'unavailable', items: [] };
  }
}

function getAllowedSupabaseHost(): string | null {
  const raw = (process.env.SUPABASE_PUBLIC_URL || process.env.SUPABASE_URL || '').trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' ? parsed.hostname : null;
  } catch {
    return null;
  }
}

export function resolveSafeNextImageSrc(candidate: string | undefined, fallback: string): string {
  if (!candidate) return fallback;
  if (candidate.startsWith('/images/')) return candidate;
  if (
    process.env.NODE_ENV !== 'production' &&
    candidate.startsWith('/backend/public/local-media/') &&
    !candidate.includes('..')
  ) {
    return candidate;
  }
  try {
    const parsed = new URL(candidate);
    const allowedHost = getAllowedSupabaseHost();
    if (
      parsed.protocol === 'https:' &&
      allowedHost &&
      parsed.hostname === allowedHost &&
      parsed.pathname.startsWith('/storage/v1/object/public/')
    ) {
      return candidate;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export async function fetchPublicHomeContent(): Promise<PublicPageContentResponseDto['sections'] | null> {
  const origin = getBackendOrigin();
  if (!origin) return null;

  try {
    const res = await fetch(`${origin}/api/v1/public/content/home`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(4000),
    });

    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return null;

    const body = await res.json();
    if (!isPublicPageContentResponseDto(body)) return null;
    return body.sections;
  } catch {
    return null;
  }
}

export type AdminServerSessionState =
  | { status: 'unconfigured' }
  | { status: 'unauthenticated' }
  | { status: 'needs_refresh' }
  | { status: 'upstream_unavailable' }
  | { status: 'authenticated'; admin: AdminIdentityDto; csrfToken: string };

export async function verifyAdminServerSession(): Promise<AdminServerSessionState> {
  const origin = getBackendOrigin();
  if (!origin) {
    return { status: 'unconfigured' };
  }

  const cookieStore = await cookies();
  const reqHeaders = await headers();
  const browserUserAgent = reqHeaders.get('user-agent') || '';

  const prodCookie = cookieStore.get('__Host-sp_session');
  const devCookie = cookieStore.get('sp_session_dev');
  const sessionCookie = prodCookie ?? devCookie;

  const prodRefreshCookie = cookieStore.get('__Host-sp_refresh');
  const devRefreshCookie = cookieStore.get('sp_refresh_dev');
  const hasRefreshCookie = Boolean((prodRefreshCookie ?? devRefreshCookie)?.value);

  if (!sessionCookie?.value) {
    return hasRefreshCookie ? { status: 'needs_refresh' } : { status: 'unauthenticated' };
  }

  try {
    // Forward ONLY the exact session cookie and User-Agent fingerprint — never forward unrelated cookies
    const res = await fetch(`${origin}/api/v1/auth/me`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Cookie: `${sessionCookie.name}=${encodeURIComponent(sessionCookie.value)}`,
        ...(browserUserAgent ? { 'User-Agent': browserUserAgent } : {}),
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(6000),
    });

    if (res.status === 401) {
      return hasRefreshCookie ? { status: 'needs_refresh' } : { status: 'unauthenticated' };
    }
    if (!res.ok) {
      return { status: 'upstream_unavailable' };
    }

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { status: 'upstream_unavailable' };
    }

    const data = (await res.json()) as Partial<AuthSessionResponseDto>;
    if (
      data?.ok !== true ||
      !data.admin?.id ||
      !data.admin?.email ||
      typeof data.csrfToken !== 'string'
    ) {
      return { status: 'upstream_unavailable' };
    }

    return {
      status: 'authenticated',
      admin: data.admin,
      csrfToken: data.csrfToken,
    };
  } catch {
    return { status: 'upstream_unavailable' };
  }
}
