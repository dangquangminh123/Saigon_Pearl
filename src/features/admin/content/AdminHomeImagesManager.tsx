'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FolderOpen,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useAdminSession } from '@/components/admin/AdminShell';
import { AdminApiClientError, adminBrowserFetch } from '@/lib/api/browser';
import type { AdminSectionItemDto, MediaAssetItemDto } from '@/lib/api/contracts';
import styles from '../../../app/admin/admin.module.css';

const MAX_CLIENT_BYTES = 3 * 1024 * 1024;

export function AdminHomeImagesManager() {
  const { csrfToken } = useAdminSession();
  const [sections, setSections] = useState<AdminSectionItemDto[]>([]);
  const [mediaLibrary, setMediaLibrary] = useState<MediaAssetItemDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [busySlotKey, setBusySlotKey] = useState<string | null>(null);
  const [deletingMediaId, setDeletingMediaId] = useState<string | null>(null);

  const [pickerTarget, setPickerTarget] = useState<{
    sectionKey: string;
    version: number;
    slotKey: string;
    labelVi: string;
  } | null>(null);
  const [libraryDrawerOpen, setLibraryDrawerOpen] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [contentRes, mediaRes] = await Promise.all([
        adminBrowserFetch<{ ok: true; pageKey: string; sections: AdminSectionItemDto[] }>(
          '/admin/content/home',
        ),
        adminBrowserFetch<{ ok: true; items: MediaAssetItemDto[] }>('/admin/media'),
      ]);
      setSections(contentRes.sections);
      setMediaLibrary(mediaRes.items);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Không thể tải cấu hình hình ảnh Trang chủ.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const refreshMediaList = async () => {
    const mediaRes = await adminBrowserFetch<{ ok: true; items: MediaAssetItemDto[] }>(
      '/admin/media',
    );
    setMediaLibrary(mediaRes.items);
  };

  const applySlotMedia = async (
    sectionKey: string,
    currentVersion: number,
    slotKey: string,
    mediaId: string | null,
    successNote: string,
  ) => {
    setBusySlotKey(`${sectionKey}:${slotKey}`);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await adminBrowserFetch<{ ok: true; section: AdminSectionItemDto }>(
        `/admin/content/home/${sectionKey}`,
        {
          method: 'PATCH',
          csrfToken,
          jsonBody: {
            version: currentVersion,
            slots: {
              [slotKey]: mediaId,
            },
          },
        },
      );

      setSections((prev) =>
        prev.map((sec) => (sec.sectionKey === sectionKey ? res.section : sec)),
      );
      setSuccessMsg(successNote);
      await refreshMediaList();
    } catch (err) {
      if (err instanceof AdminApiClientError && err.status === 409) {
        setErrorMsg(
          'Khu vực này vừa được cập nhật ở một cửa sổ khác. Hệ thống đã đồng bộ lại dữ liệu mới nhất.',
        );
        await loadAll();
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Không thể cập nhật hình ảnh.');
      }
    } finally {
      setBusySlotKey(null);
    }
  };

  const handleDirectSlotUpload = async (
    sectionKey: string,
    currentVersion: number,
    slotKey: string,
    slotLabel: string,
    file: File | undefined,
    inputEl: HTMLInputElement,
  ) => {
    inputEl.value = '';
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrorMsg('Chỉ chấp nhận tệp ảnh JPG, PNG hoặc WebP.');
      return;
    }
    if (file.size > MAX_CLIENT_BYTES) {
      setErrorMsg('Dung lượng ảnh vượt quá 3 MiB. Vui lòng chọn ảnh nhẹ hơn.');
      return;
    }

    setBusySlotKey(`${sectionKey}:${slotKey}`);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('altText', slotLabel);

      const uploaded = await adminBrowserFetch<{ ok: true; item: MediaAssetItemDto }>(
        '/admin/media',
        {
          method: 'POST',
          csrfToken,
          formData: fd,
          timeoutMs: 30000,
        },
      );

      await applySlotMedia(
        sectionKey,
        currentVersion,
        slotKey,
        uploaded.item.id,
        `Đã cập nhật ảnh mới cho "${slotLabel}".`,
      );
    } catch (err) {
      setBusySlotKey(null);
      setErrorMsg(err instanceof Error ? err.message : 'Tải ảnh lên không thành công.');
    }
  };

  const handleDeleteUnusedMedia = async (asset: MediaAssetItemDto) => {
    setDeletingMediaId(asset.id);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      await adminBrowserFetch<{ ok: true }>(`/admin/media/${asset.id}`, {
        method: 'DELETE',
        csrfToken,
      });
      setSuccessMsg('Đã xóa ảnh cũ không còn sử dụng.');
      await refreshMediaList();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể xóa ảnh này.');
    } finally {
      setDeletingMediaId(null);
    }
  };

  return (
    <div>
      <div className={styles.pageHeader}>
        <div className={styles.pageHeaderCopy}>
          <h1 className={styles.pageTitle}>Hình ảnh Trang chủ</h1>
          <p className={styles.pageDesc}>
            Chọn đúng ô vị trí bên dưới và bấm Đổi ảnh để cập nhật trực tiếp lên Trang chủ (áp dụng đồng thời cho bản Tiếng Việt và Tiếng Anh).
          </p>
        </div>

        <div className={styles.pageHeaderActions}>
          {mediaLibrary.length > 0 && (
            <button
              type="button"
              className={styles.btnSecondary}
              onClick={() => setLibraryDrawerOpen(true)}
            >
              <FolderOpen size={15} />
              <span>Ảnh đã tải ({mediaLibrary.length})</span>
            </button>
          )}
          <button
            type="button"
            className={styles.btnGhost}
            onClick={() => void loadAll()}
            disabled={loading}
          >
            <RefreshCw size={14} />
            <span>Đồng bộ</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className={styles.alertError} role="alert">
          <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className={styles.alertSuccess} role="status">
          <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{successMsg}</span>
        </div>
      )}

      {loading ? (
        <p className={styles.pageDesc}>Đang tải các vị trí hình ảnh Trang chủ...</p>
      ) : (
        sections.map((section) => {
          const isSingleHero = section.slots.length === 1;
          return (
            <section key={section.sectionKey} className={styles.editorialSection}>
              <div className={styles.sectionHeader}>
                <div>
                  <h2 className={styles.sectionTitle}>{section.titleVi}</h2>
                  <p className={styles.sectionDesc}>{section.descriptionVi}</p>
                </div>
                <span className={styles.versionTag}>v{section.version}</span>
              </div>

              <div className={isSingleHero ? styles.slotsGridHero : styles.slotsGrid}>
                {section.slots.map((slot) => {
                  const isBusy = busySlotKey === `${section.sectionKey}:${slot.slotKey}`;
                  const inputId = `upload-${section.sectionKey}-${slot.slotKey}`;
                  const isCustom = slot.mediaId !== null;

                  return (
                    <div key={slot.slotKey} className={styles.slotCard}>
                      <div className={styles.slotThumbWrap}>
                        <img
                          src={slot.effectiveUrl}
                          alt={slot.labelVi}
                          className={styles.slotThumbImg}
                        />
                        <span
                          className={
                            isCustom ? styles.slotBadgeCustom : styles.slotBadgeDefault
                          }
                        >
                          {isCustom ? 'Ảnh mới' : 'Mặc định'}
                        </span>
                      </div>

                      <div className={styles.slotBody}>
                        <h3 className={styles.slotName}>{slot.labelVi}</h3>
                        <p className={styles.slotHint}>{slot.hintVi}</p>

                        <div className={styles.slotActions}>
                          <input
                            id={inputId}
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className={styles.hiddenFileInput}
                            disabled={isBusy}
                            onChange={(e) =>
                              void handleDirectSlotUpload(
                                section.sectionKey,
                                section.version,
                                slot.slotKey,
                                slot.labelVi,
                                e.target.files?.[0],
                                e.currentTarget,
                              )
                            }
                          />
                          <label
                            htmlFor={inputId}
                            className={styles.btnPrimary}
                            style={{
                              opacity: isBusy ? 0.5 : 1,
                              pointerEvents: isBusy ? 'none' : 'auto',
                            }}
                          >
                            <Upload size={14} />
                            <span>{isBusy ? 'Đang xử lý...' : 'Đổi ảnh'}</span>
                          </label>

                          {mediaLibrary.length > 0 && (
                            <button
                              type="button"
                              className={styles.btnSecondary}
                              disabled={isBusy}
                              onClick={() =>
                                setPickerTarget({
                                  sectionKey: section.sectionKey,
                                  version: section.version,
                                  slotKey: slot.slotKey,
                                  labelVi: slot.labelVi,
                                })
                              }
                            >
                              <FolderOpen size={14} />
                              <span>Chọn ảnh cũ</span>
                            </button>
                          )}

                          {isCustom && (
                            <button
                              type="button"
                              className={styles.btnGhost}
                              disabled={isBusy}
                              onClick={() =>
                                void applySlotMedia(
                                  section.sectionKey,
                                  section.version,
                                  slot.slotKey,
                                  null,
                                  `Đã khôi phục ảnh mặc định cho "${slot.labelVi}".`,
                                )
                              }
                            >
                              <RotateCcw size={14} />
                              <span>Mặc định</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })
      )}

      {/* Modal: Pick from previously uploaded images */}
      {pickerTarget && (
        <div
          className={styles.modalBackdrop}
          onClick={(e) => {
            if (e.target === e.currentTarget) setPickerTarget(null);
          }}
        >
          <div
            className={styles.modalPanel}
            role="dialog"
            aria-modal="true"
            aria-label={`Chọn ảnh cho ${pickerTarget.labelVi}`}
          >
            <div className={styles.modalHeader}>
              <h3 className={styles.cardTitle}>Chọn ảnh cho: {pickerTarget.labelVi}</h3>
              <button
                type="button"
                className={styles.btnGhost}
                onClick={() => setPickerTarget(null)}
                aria-label="Đóng"
              >
                <X size={16} />
              </button>
            </div>

            <div className={styles.mediaGrid}>
              {mediaLibrary.map((asset) => (
                <div key={asset.id} className={styles.mediaCard}>
                  <div className={styles.mediaThumb}>
                    <img
                      src={asset.url}
                      alt={asset.altText || pickerTarget.labelVi}
                      className={styles.slotThumbImg}
                    />
                  </div>
                  <div className={styles.mediaInfo}>
                    <span>
                      {asset.width} × {asset.height}px
                    </span>
                    <button
                      type="button"
                      className={styles.btnPrimary}
                      onClick={() => {
                        const target = pickerTarget;
                        setPickerTarget(null);
                        void applySlotMedia(
                          target.sectionKey,
                          target.version,
                          target.slotKey,
                          asset.id,
                          `Đã gán ảnh cho "${target.labelVi}".`,
                        );
                      }}
                    >
                      Dùng ảnh này
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Manage / clean up unused uploaded images */}
      {libraryDrawerOpen && (
        <div
          className={styles.modalBackdrop}
          onClick={(e) => {
            if (e.target === e.currentTarget) setLibraryDrawerOpen(false);
          }}
        >
          <div
            className={styles.modalPanel}
            role="dialog"
            aria-modal="true"
            aria-label="Các tệp ảnh đã tải lên"
          >
            <div className={styles.modalHeader}>
              <div>
                <h3 className={styles.cardTitle}>Ảnh đã tải lên ({mediaLibrary.length})</h3>
                <p className={styles.cardSub}>
                  Các ảnh đang gắn trên Trang chủ được khóa bảo vệ. Bạn có thể dọn các ảnh cũ không còn dùng.
                </p>
              </div>
              <button
                type="button"
                className={styles.btnGhost}
                onClick={() => setLibraryDrawerOpen(false)}
                aria-label="Đóng"
              >
                <X size={16} />
              </button>
            </div>

            <div className={styles.mediaGrid}>
              {mediaLibrary.map((asset) => {
                const inUse = asset.inUseCount > 0;
                const isDeleting = deletingMediaId === asset.id;
                return (
                  <div key={asset.id} className={styles.mediaCard}>
                    <div className={styles.mediaThumb}>
                      <img
                        src={asset.url}
                        alt={asset.altText || 'Hình ảnh đã tải'}
                        className={styles.slotThumbImg}
                      />
                      {inUse && (
                        <span className={styles.slotBadgeCustom}>
                          Đang hiển thị ({asset.inUseCount})
                        </span>
                      )}
                    </div>
                    <div className={styles.mediaInfo}>
                      <strong>
                        {asset.width} × {asset.height}px ·{' '}
                        {Math.max(1, Math.round(asset.sizeBytes / 1024))} KB
                      </strong>
                      <button
                        type="button"
                        className={styles.btnDanger}
                        disabled={inUse || isDeleting}
                        onClick={() => void handleDeleteUnusedMedia(asset)}
                      >
                        <Trash2 size={13} />
                        <span>
                          {inUse
                            ? 'Đang dùng trên web'
                            : isDeleting
                              ? 'Đang xóa...'
                              : 'Xóa ảnh cũ'}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
