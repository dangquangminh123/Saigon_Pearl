export const APP_ENV_CONFIG = 'APP_ENV_CONFIG';

export interface AppEnvConfig {
  nodeEnv: 'development' | 'test' | 'production';
  port: number;
  frontendOrigin: string;
  databaseUrl: string;
  supabaseUrl: string;
  supabaseServiceRoleKey: string;
  storageBucket: string;
  accessTokenTtlMinutes: number;
  sessionTtlHours: number;
  sessionCookieName: string;
  refreshCookieName: string;
  isProduction: boolean;
}

export function loadEnvConfig(raw: NodeJS.ProcessEnv = process.env): AppEnvConfig {
  const nodeEnvRaw = (raw.NODE_ENV || 'development').trim();
  const nodeEnv: AppEnvConfig['nodeEnv'] =
    nodeEnvRaw === 'production' || nodeEnvRaw === 'test' ? nodeEnvRaw : 'development';
  const isProduction = nodeEnv === 'production';

  const port = Number(raw.PORT || 4000);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error('Invalid PORT configuration');
  }

  const frontendOrigin = (raw.FRONTEND_ORIGIN || (isProduction ? '' : 'http://localhost:3000'))
    .trim()
    .replace(/\/$/, '');
  if (!frontendOrigin || frontendOrigin === '*') {
    throw new Error('FRONTEND_ORIGIN must be an explicit origin (never wildcard)');
  }
  let parsedOrigin: URL;
  try {
    parsedOrigin = new URL(frontendOrigin);
  } catch {
    throw new Error('FRONTEND_ORIGIN must be a valid URL origin');
  }
  if (parsedOrigin.pathname !== '/' || parsedOrigin.search || parsedOrigin.hash) {
    throw new Error('FRONTEND_ORIGIN must not contain path, query, or hash');
  }
  if (isProduction && parsedOrigin.protocol !== 'https:') {
    throw new Error('FRONTEND_ORIGIN must use HTTPS in production');
  }

  const databaseUrl = (raw.DATABASE_URL || '').trim();
  if (isProduction && !databaseUrl) {
    throw new Error('DATABASE_URL is required in production');
  }

  const supabaseUrl = (raw.SUPABASE_URL || '').trim().replace(/\/$/, '');
  const supabaseServiceRoleKey = (raw.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const storageBucket = (raw.STORAGE_BUCKET || 'site-media').trim();

  if (isProduction && (!supabaseUrl || !supabaseServiceRoleKey)) {
    throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required in production');
  }
  if (supabaseUrl) {
    const parsedSupabase = new URL(supabaseUrl);
    if (isProduction && parsedSupabase.protocol !== 'https:') {
      throw new Error('SUPABASE_URL must use HTTPS in production');
    }
  }

  const accessTokenTtlMinutes = Number(raw.ACCESS_TOKEN_TTL_MINUTES || 15);
  if (
    !Number.isFinite(accessTokenTtlMinutes) ||
    accessTokenTtlMinutes < 5 ||
    accessTokenTtlMinutes > 120
  ) {
    throw new Error('ACCESS_TOKEN_TTL_MINUTES must be between 5 and 120');
  }

  const sessionTtlHours = Number(raw.SESSION_TTL_HOURS || 168);
  if (!Number.isFinite(sessionTtlHours) || sessionTtlHours < 1 || sessionTtlHours > 720) {
    throw new Error('SESSION_TTL_HOURS must be between 1 and 720');
  }

  return {
    nodeEnv,
    port,
    frontendOrigin: parsedOrigin.origin,
    databaseUrl,
    supabaseUrl,
    supabaseServiceRoleKey,
    storageBucket,
    accessTokenTtlMinutes,
    sessionTtlHours,
    sessionCookieName: isProduction ? '__Host-sp_session' : 'sp_session_dev',
    refreshCookieName: isProduction ? '__Host-sp_refresh' : 'sp_refresh_dev',
    isProduction,
  };
}
