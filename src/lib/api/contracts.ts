/**
 * Independent frontend API contracts matching the NestJS `/api/v1` specification.
 * Never import types directly from `backend/` — verified by `scripts/verify-contracts.mjs`.
 */

export interface AdminIdentityDto {
  id: string;
  email: string;
}

export interface AuthSessionResponseDto {
  ok: true;
  admin: AdminIdentityDto;
  csrfToken: string;
}

export interface ActiveAdminSessionItemDto {
  id: string;
  deviceLabel: string;
  createdAt: string;
  lastUsedAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

export interface FacebookPostItemDto {
  id: string;
  title: string;
  facebookUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface MediaAssetItemDto {
  id: string;
  url: string;
  objectKey: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  altText: string | null;
  inUseCount: number;
  createdAt: string;
}

export interface AdminSectionSlotItemDto {
  slotKey: string;
  labelVi: string;
  labelEn: string;
  hintVi: string;
  defaultUrl: string;
  mediaId: string | null;
  customUrl: string | null;
  effectiveUrl: string;
}

export interface AdminSectionItemDto {
  sectionKey: string;
  titleVi: string;
  descriptionVi: string;
  version: number;
  updatedAt: string | null;
  slots: AdminSectionSlotItemDto[];
}

export interface PublicPageContentResponseDto {
  ok: true;
  pageKey: string;
  sections: Record<
    string,
    {
      version: number;
      slots: Record<string, string>;
    }
  >;
}

export interface ApiErrorEnvelope {
  ok: false;
  error: string;
  message: string;
}

export function isFacebookPostItemDto(val: unknown): val is FacebookPostItemDto {
  if (!val || typeof val !== 'object') return false;
  const v = val as Record<string, unknown>;
  return (
    typeof v.id === 'string' &&
    typeof v.title === 'string' &&
    typeof v.facebookUrl === 'string' &&
    v.facebookUrl.startsWith('https://') &&
    typeof v.createdAt === 'string'
  );
}

export function isPublicPageContentResponseDto(val: unknown): val is PublicPageContentResponseDto {
  if (!val || typeof val !== 'object') return false;
  const v = val as Record<string, unknown>;
  return v.ok === true && typeof v.pageKey === 'string' && typeof v.sections === 'object' && v.sections !== null;
}
