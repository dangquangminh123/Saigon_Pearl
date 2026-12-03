'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FolderOpen,
  RefreshCw,
  RotateCcw,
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

  const [pickerTarget, setPickerTarget] = useState<{
    sectionKey: string;
    version: number;
    slotKey: string;
    labelVi: string;
  } | null>(null);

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
      setErrorMsg(err instanceof Error ? err.message : 'Không thể tải cấu hình hình ảnh Trang chủ.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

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

      // Refresh media library counts in background
      const mediaRes = await adminBrowserFetch<{ ok: true; items: MediaAssetItemDto[] }>(
        '/admin/media',
      );
      setMediaLibrary(mediaRes.items);
    } catch (err) {
      if (err instanceof AdminApiClientError && err.status === 409) {
        setErrorMsg(
          'Phiên bản khu vực vừa thay đổi ở một tab khác. Đã tự động tải lại dữ liệu mới nhất — vui lòng thao tác lại.',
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
        `Đã tải lên và cập nhật ảnh mới cho "${slotLabel}".`,
      );
    } catch (err) {
      setBusySlotKey(null);
      setErrorMsg(err instanceof Error ? err.message : 'Tải ảnh lên không thành công.');
    }
  };

  return (
    <div>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Quản lý hình ảnh Trang chủ</h1>
        <p className={styles.pageDesc}>
          Thay đổi hình ảnh tùy ý cho từng khu vực trên Trang chủ (cả bản Tiếng Việt & Tiếng Anh): Banner đầu trang, 4 bé mèo tìm mái ấm, Câu chuyện cộng đồng và 3 thẻ điều hướng cuối trang.
        </p>
      </div>

      {errorMsg && (
        <div className={styles.alertError} role="alert">
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className={styles.alertSuccess} role="status">
          <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{successMsg}</span>
        </div>
      )}

      {loading ? (
        <div className={styles.card}>
          <p className={styles.cardSub} style={{ margin: 0 }}>
            Đang tải danh sách khu vực hình ảnh Trang chủ...
          </p>
        </div>
      ) : (
        sections.map((section) => (
          <section key={section.sectionKey} className={styles.card}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 4 }}>
              <h2 className={styles.cardTitle} style={{ margin: 0 }}>
                {section.titleVi}
              </h2>
              <span style={{ fontSize: 12, color: '#7A6D61' }}>
                Phiên bản #{section.version}
              </span>
            </div>
            <p className={styles.cardSub}>{section.descriptionVi}</p>

            <div className={styles.slotsGrid}>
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
                        {isCustom ? 'Ảnh tùy chỉnh' : 'Ảnh mặc định'}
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
                          style={{ opacity: isBusy ? 0.55 : 1, pointerEvents: isBusy ? 'none' : 'auto' }}
                        >
                          <Upload size={14} />
                          <span>{isBusy ? 'Đang xử lý...' : 'Tải ảnh mới'}</span>
                        </label>

                        <button
                          type="button"
                          className={styles.btnSecondary}
                          disabled={isBusy || mediaLibrary.length === 0}
                          title={
                            mediaLibrary.length === 0
                              ? 'Kho ảnh chưa có ảnh nào'
                              : 'Chọn ảnh đã có sẵn trong Kho ảnh'
                          }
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
                          <span>Kho ảnh</span>
                        </button>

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
        ))
      )}

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button
          type="button"
          className={styles.btnGhost}
          onClick={() => void loadAll()}
          disabled={loading}
        >
          <RefreshCw size={14} />
          <span>Đồng bộ lại dữ liệu</span>
        </button>
      </div>

      {/* Media Library Picker Modal */}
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
              <h3 className={styles.cardTitle} style={{ margin: 0 }}>
                Chọn ảnh cho: {pickerTarget.labelVi}
              </h3>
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
                          `Đã gán ảnh từ Kho lưu trữ cho "${target.labelVi}".`,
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
    </div>
  );
}
