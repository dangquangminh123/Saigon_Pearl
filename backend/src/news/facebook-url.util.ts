import { BadRequestException } from '@nestjs/common';

const ALLOWED_FB_HOSTS = new Set([
  'facebook.com',
  'www.facebook.com',
  'm.facebook.com',
  'web.facebook.com',
  'fb.watch',
]);

const PRESERVED_QUERY_KEYS = new Set([
  'story_fbid',
  'id',
  'fbid',
  'v',
  'set',
]);

export interface NormalizedFacebookUrlResult {
  cleanDisplayUrl: string;
  normalizedUrl: string;
}

export function normalizeFacebookPostUrl(rawInput: string): NormalizedFacebookUrlResult {
  if (typeof rawInput !== 'string') {
    throw new BadRequestException({
      error: 'INVALID_FACEBOOK_URL',
      message: 'Đường dẫn Facebook không hợp lệ.',
    });
  }

  const trimmed = rawInput.trim();
  if (trimmed.length < 12 || trimmed.length > 1024) {
    throw new BadRequestException({
      error: 'INVALID_FACEBOOK_URL',
      message: 'Đường dẫn Facebook phải có độ dài từ 12 đến 1024 ký tự.',
    });
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new BadRequestException({
      error: 'INVALID_FACEBOOK_URL',
      message: 'Đường dẫn Facebook không đúng định dạng URL.',
    });
  }

  if (parsed.protocol !== 'https:') {
    throw new BadRequestException({
      error: 'INVALID_FACEBOOK_URL',
      message: 'Chỉ chấp nhận đường dẫn Facebook sử dụng giao thức HTTPS.',
    });
  }

  if (parsed.username || parsed.password || parsed.port) {
    throw new BadRequestException({
      error: 'INVALID_FACEBOOK_URL',
      message: 'Đường dẫn Facebook không được chứa thông tin xác thực hoặc cổng tùy chỉnh.',
    });
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_FB_HOSTS.has(host)) {
    throw new BadRequestException({
      error: 'INVALID_FACEBOOK_URL',
      message: 'Chỉ chấp nhận tên miền chính thức của Facebook (facebook.com / fb.watch).',
    });
  }

  // Collapse duplicate slashes and strip trailing slash
  const rawSegments = parsed.pathname
    .split('/')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  if (rawSegments.length === 0) {
    throw new BadRequestException({
      error: 'INVALID_FACEBOOK_URL',
      message: 'Vui lòng dán đường dẫn trực tiếp đến một bài viết cụ thể trên Facebook.',
    });
  }

  if (host === 'fb.watch') {
    const token = rawSegments[0];
    if (!token || !/^[A-Za-z0-9_-]{4,64}$/.test(token)) {
      throw new BadRequestException({
        error: 'INVALID_FACEBOOK_URL',
        message: 'Đường dẫn rút gọn fb.watch không hợp lệ.',
      });
    }
    const canonical = `https://fb.watch/${token}`;
    return { cleanDisplayUrl: canonical, normalizedUrl: canonical };
  }

  const firstSeg = rawSegments[0].toLowerCase();
  const hasSupportedPath = isSupportedFacebookPostPath(rawSegments, parsed.searchParams);
  if (!hasSupportedPath) {
    throw new BadRequestException({
      error: 'INVALID_FACEBOOK_URL',
      message:
        'Chỉ hỗ trợ link bài viết Facebook (posts, permalink.php, story.php, share, photo, video, reel).',
    });
  }

  // Keep only identity query parameters in deterministic sorted order
  const cleanParams = new URLSearchParams();
  const sortedKeys = Array.from(new Set(Array.from(parsed.searchParams.keys()))).sort();
  for (const key of sortedKeys) {
    const lowerKey = key.toLowerCase();
    if (PRESERVED_QUERY_KEYS.has(lowerKey)) {
      const val = parsed.searchParams.get(key)?.trim();
      if (val) {
        cleanParams.set(lowerKey, val);
      }
    }
  }

  const normalizedPathname =
    firstSeg === 'permalink.php' || firstSeg === 'story.php' || firstSeg === 'photo.php'
      ? `/${firstSeg}`
      : `/${rawSegments.join('/')}`;
  const querySuffix = cleanParams.toString() ? `?${cleanParams.toString()}` : '';
  const canonical = `https://www.facebook.com${normalizedPathname}${querySuffix}`;

  return {
    cleanDisplayUrl: canonical,
    normalizedUrl: canonical,
  };
}

function isSupportedFacebookPostPath(segments: string[], params: URLSearchParams): boolean {
  const lower = segments.map((s) => s.toLowerCase());
  const first = lower[0];

  if (first === 'permalink.php' || first === 'story.php') {
    return Boolean(params.get('story_fbid')?.trim() && params.get('id')?.trim());
  }

  if (first === 'photo.php' || first === 'photo') {
    return Boolean(params.get('fbid')?.trim() || segments.length >= 2);
  }

  if (first === 'watch') {
    return Boolean(params.get('v')?.trim() || segments.length >= 2);
  }

  if (first === 'reel' || first === 'reels') {
    return segments.length >= 2;
  }

  if (first === 'share') {
    return segments.length >= 2;
  }

  // e.g. /<page>/posts/<id>, /<page>/photos/<id>, /<page>/videos/<id>, /groups/<gid>/posts/<id>, /groups/<gid>/permalink/<id>
  if (segments.length >= 3) {
    const second = lower[1];
    if (second === 'posts' || second === 'photos' || second === 'videos' || second === 'reels') {
      return true;
    }
    if (first === 'groups' && segments.length >= 4 && (lower[2] === 'posts' || lower[2] === 'permalink')) {
      return true;
    }
  }

  return false;
}
