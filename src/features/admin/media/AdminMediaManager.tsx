'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, RefreshCw, Trash2, Upload } from 'lucide-react';
import { useAdminSession } from '@/components/admin/AdminShell';
import { AdminApiClientError, adminBrowserFetch } from '@/lib/api/browser';
import type { MediaAssetItemDto } from '@/lib/api/contracts';
import styles from '../../../app/admin/admin.module.css';

const MAX_CLIENT_BYTES = 3 * 1024 * 1024;

export function AdminMediaManager() {
  const { csrfToken } = useAdminSession();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [assets, setAssets] = useState<MediaAssetItemDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewBlobUrl, setPreviewBlobUrl] = useState<string | null>(null);
  const [altText, setAltText] = useState('');
  const [deletingAsset, setDeletingAsset] = useState<MediaAssetItemDto | null>(null);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadAssets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminBrowserFetch<{ ok: true; items: MediaAssetItemDto[] }>('/admin/media');
      setAssets(res.items);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể tải danh sách hình ảnh.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAssets();
  }, [loadAssets]);

  useEffect(() => {
    return () => {
      if (previewBlobUrl) URL.revokeObjectURL(previewBlobUrl);
    };
  }, [previewBlobUrl]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    const file = e.target.files?.[0] ?? null;
    if (previewBlobUrl) {
      URL.revokeObjectURL(previewBlobUrl);
      setPreviewBlobUrl(null);
    }

    if (!file) {
      setSelectedFile(null);
      return;
    }

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrorMsg('Chỉ chấp nhận tệp ảnh JPG, PNG hoặc WebP.');
      e.target.value = '';
      return;
    }

    if (file.size > MAX_CLIENT_BYTES) {
      setErrorMsg('Dung lượng ảnh vượt quá 3 MiB. Vui lòng chọn ảnh nhẹ hơn.');
      e.target.value = '';
      return;
    }

    setSelectedFile(file);
    setPreviewBlobUrl(URL.createObjectURL(file));
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;

    setUploading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const fd = new FormData();
      fd.append('file', selectedFile);
      if (altText.trim()) {
        fd.append('altText', altText.trim());
      }

      await adminBrowserFetch<{ ok: true; item: MediaAssetItemDto }>('/admin/media', {
        method: 'POST',
        csrfToken,
        formData: fd,
        timeoutMs: 30000,
      });

      if (previewBlobUrl) {
        URL.revokeObjectURL(previewBlobUrl);
        setPreviewBlobUrl(null);
      }
      setSelectedFile(null);
      setAltText('');
      if (fileInputRef.current) fileInputRef.current.value = '';

      setSuccessMsg('Đã tải ảnh lên và tối ưu sang chuẩn WebP an toàn.');
      await loadAssets();
    } catch (err) {
      setErrorMsg(
        err instanceof AdminApiClientError ? err.message : 'Tải ảnh lên không thành công.',
      );
    } finally {
      setUploading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingAsset) return;
    setUploading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      await adminBrowserFetch<{ ok: true }>(`/admin/media/${deletingAsset.id}`, {
        method: 'DELETE',
        csrfToken,
      });
      setDeletingAsset(null);
      setSuccessMsg('Đã xóa hình ảnh khỏi kho lưu trữ.');
      await loadAssets();
    } catch (err) {
      setDeletingAsset(null);
      setErrorMsg(err instanceof Error ? err.message : 'Không thể xóa ảnh.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Kho lưu trữ hình ảnh</h1>
        <p className={styles.pageDesc}>
          Tải lên ảnh JPG, PNG hoặc WebP (tối đa 3 MiB). Hệ thống tự động loại bỏ thông tin vị trí EXIF/GPS và chuyển sang định dạng WebP sắc nét.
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

      <section className={styles.card}>
        <h2 className={styles.cardTitle}>Tải hình ảnh mới lên kho</h2>
        <form onSubmit={handleUpload} className={styles.formGrid}>
          <div className={styles.formRow2}>
            <label className={styles.fieldLabel} htmlFor="media-file-input">
              Chọn tệp ảnh (JPG / PNG / WebP — tối đa 3 MiB)
              <input
                ref={fileInputRef}
                id="media-file-input"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className={styles.input}
                onChange={handleFileChange}
              />
            </label>

            <label className={styles.fieldLabel} htmlFor="media-alt-input">
              Ghi chú mô tả ảnh (không bắt buộc)
              <input
                id="media-alt-input"
                type="text"
                maxLength={240}
                className={styles.input}
                placeholder="Ví dụ: Bé mèo mướp tắm nắng buổi sáng"
                value={altText}
                onChange={(e) => setAltText(e.target.value)}
              />
            </label>
          </div>

          {previewBlobUrl && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <img
                src={previewBlobUrl}
                alt="Xem trước ảnh chuẩn bị tải lên"
                style={{ width: 120, height: 84, objectFit: 'cover', borderRadius: 10, border: '1px solid rgba(155,120,98,0.25)' }}
              />
              <span style={{ fontSize: 13, color: '#6B5E53' }}>
                Sẵn sàng tải lên: <strong>{selectedFile?.name}</strong> (
                {Math.round((selectedFile?.size ?? 0) / 1024)} KB)
              </span>
            </div>
          )}

          <div>
            <button
              type="submit"
              className={styles.btnPrimary}
              disabled={!selectedFile || uploading}
            >
              <Upload size={16} />
              <span>{uploading ? 'Đang xử lý & tải lên...' : 'Tải ảnh lên Kho lưu trữ'}</span>
            </button>
          </div>
        </form>
      </section>

      <section className={styles.card}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <h2 className={styles.cardTitle} style={{ margin: 0 }}>
            Thư viện ảnh đã tải lên ({assets.length})
          </h2>
          <button
            type="button"
            className={styles.btnGhost}
            onClick={() => void loadAssets()}
            disabled={loading}
          >
            <RefreshCw size={14} />
            <span>Làm mới</span>
          </button>
        </div>

        {loading ? (
          <p className={styles.cardSub}>Đang tải thư viện ảnh...</p>
        ) : assets.length === 0 ? (
          <p className={styles.cardSub} style={{ margin: 0 }}>
            Kho ảnh hiện đang trống. Bạn có thể tải ảnh tại đây hoặc tải trực tiếp ngay tại mục <em>Ảnh Trang Chủ</em>.
          </p>
        ) : (
          <div className={styles.mediaGrid}>
            {assets.map((asset) => {
              const inUse = asset.inUseCount > 0;
              return (
                <div key={asset.id} className={styles.mediaCard}>
                  <div className={styles.mediaThumb}>
                    <img
                      src={asset.url}
                      alt={asset.altText || 'Hình ảnh Saigon Purrs'}
                      className={styles.slotThumbImg}
                      loading="lazy"
                    />
                    {inUse && (
                      <span className={styles.slotBadgeCustom}>
                        Đang dùng ({asset.inUseCount})
                      </span>
                    )}
                  </div>
                  <div className={styles.mediaInfo}>
                    <strong style={{ color: '#3D352E' }}>
                      {asset.width} × {asset.height}px · {Math.max(1, Math.round(asset.sizeBytes / 1024))} KB
                    </strong>
                    {asset.altText && <span>{asset.altText}</span>}
                    <button
                      type="button"
                      className={styles.btnDanger}
                      style={{ marginTop: 4 }}
                      disabled={inUse || uploading}
                      title={
                        inUse
                          ? 'Ảnh đang được gắn trên Trang chủ nên không thể xóa'
                          : 'Xóa ảnh khỏi kho lưu trữ'
                      }
                      onClick={() => setDeletingAsset(asset)}
                    >
                      <Trash2 size={14} />
                      <span>{inUse ? 'Đang hiển thị trên web' : 'Xóa ảnh'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {deletingAsset && (
        <div
          className={styles.modalBackdrop}
          onClick={(e) => {
            if (e.target === e.currentTarget) setDeletingAsset(null);
          }}
        >
          <div className={styles.modalPanel} role="dialog" aria-modal="true" aria-label="Xác nhận xóa ảnh">
            <h3 className={styles.cardTitle}>Xóa vĩnh viễn hình ảnh này?</h3>
            <p className={styles.cardSub}>
              Hình ảnh hiện không gắn vào bất kỳ vị trí nào trên Trang chủ. Sau khi xóa sẽ không thể khôi phục.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className={styles.btnGhost}
                onClick={() => setDeletingAsset(null)}
              >
                Hủy
              </button>
              <button
                type="button"
                className={styles.btnDanger}
                onClick={() => void handleConfirmDelete()}
                disabled={uploading}
              >
                <Trash2 size={15} />
                <span>Xác nhận xóa</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
