'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { useAdminSession } from '@/components/admin/AdminShell';
import { AdminApiClientError, adminBrowserFetch } from '@/lib/api/browser';
import type { FacebookPostItemDto } from '@/lib/api/contracts';
import styles from '../../../app/admin/admin.module.css';

export function AdminNewsManager() {
  const { csrfToken } = useAdminSession();
  const [items, setItems] = useState<FacebookPostItemDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [facebookUrl, setFacebookUrl] = useState('');

  const [editingItem, setEditingItem] = useState<FacebookPostItemDto | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editUrl, setEditUrl] = useState('');

  const [deletingItem, setDeletingItem] = useState<FacebookPostItemDto | null>(null);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminBrowserFetch<{ ok: true; items: FacebookPostItemDto[] }>('/admin/news');
      setItems(res.items);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể tải danh sách bài viết.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPosts();
  }, [loadPosts]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setSaving(true);

    try {
      await adminBrowserFetch<{ ok: true; item: FacebookPostItemDto }>('/admin/news', {
        method: 'POST',
        csrfToken,
        jsonBody: {
          title: title.trim(),
          facebookUrl: facebookUrl.trim(),
        },
      });
      setTitle('');
      setFacebookUrl('');
      setSuccessMsg('Đã thêm bài viết Facebook mới.');
      await loadPosts();
    } catch (err) {
      setErrorMsg(
        err instanceof AdminApiClientError
          ? err.message
          : 'Không thể thêm bài viết. Vui lòng kiểm tra lại đường dẫn.',
      );
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (item: FacebookPostItemDto) => {
    setEditingItem(item);
    setEditTitle(item.title);
    setEditUrl(item.facebookUrl);
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setSaving(true);

    try {
      await adminBrowserFetch<{ ok: true; item: FacebookPostItemDto }>(
        `/admin/news/${editingItem.id}`,
        {
          method: 'PATCH',
          csrfToken,
          jsonBody: {
            title: editTitle.trim(),
            facebookUrl: editUrl.trim(),
          },
        },
      );
      setEditingItem(null);
      setSuccessMsg('Đã lưu thay đổi bài viết.');
      await loadPosts();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Cập nhật không thành công.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingItem) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setSaving(true);

    try {
      await adminBrowserFetch<{ ok: true }>(`/admin/news/${deletingItem.id}`, {
        method: 'DELETE',
        csrfToken,
      });
      setDeletingItem(null);
      setSuccessMsg('Đã gỡ liên kết bài viết khỏi website.');
      await loadPosts();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể xóa bài viết.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className={styles.pageHeader}>
        <div className={styles.pageHeaderCopy}>
          <h1 className={styles.pageTitle}>Bài viết Facebook</h1>
          <p className={styles.pageDesc}>
            Quản lý danh sách liên kết bài viết hiển thị tại mục Chăm sóc & Yêu thương trên trang Tin tức.
          </p>
        </div>

        <div className={styles.pageHeaderActions}>
          <button
            type="button"
            className={styles.btnGhost}
            onClick={() => void loadPosts()}
            disabled={loading}
          >
            <RefreshCw size={14} />
            <span>Làm mới</span>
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

      <section className={styles.card} aria-labelledby="create-fb-post-heading">
        <div className={styles.cardHeaderRow}>
          <h2 id="create-fb-post-heading" className={styles.cardTitle}>
            Thêm bài viết
          </h2>
        </div>

        <form onSubmit={handleCreate} className={styles.formGrid}>
          <div className={styles.formRow2}>
            <label className={styles.fieldLabel} htmlFor="fb-post-title">
              Tên bài viết
              <input
                id="fb-post-title"
                type="text"
                required
                minLength={1}
                maxLength={200}
                className={styles.input}
                placeholder="Nhật ký chăm sóc đàn mèo con tuần đầu tiên"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>

            <label className={styles.fieldLabel} htmlFor="fb-post-url">
              Đường dẫn Facebook (HTTPS)
              <input
                id="fb-post-url"
                type="url"
                required
                maxLength={1024}
                className={styles.input}
                placeholder="https://www.facebook.com/..."
                value={facebookUrl}
                onChange={(e) => setFacebookUrl(e.target.value)}
              />
            </label>
          </div>

          <div>
            <button type="submit" className={styles.btnPrimary} disabled={saving}>
              <Plus size={15} />
              <span>{saving ? 'Đang lưu...' : 'Thêm bài viết'}</span>
            </button>
          </div>
        </form>
      </section>

      <section aria-labelledby="list-fb-post-heading">
        <div className={styles.sectionHeader}>
          <h2 id="list-fb-post-heading" className={styles.sectionTitle}>
            Danh sách đang hiển thị ({items.length})
          </h2>
        </div>

        {loading ? (
          <p className={styles.pageDesc}>Đang tải danh sách bài viết...</p>
        ) : items.length === 0 ? (
          <div className={styles.card}>
            <p className={styles.cardSub} style={{ margin: 0 }}>
              Chưa có bài viết nào. Thêm tiêu đề và liên kết Facebook ở khung phía trên để bắt đầu.
            </p>
          </div>
        ) : (
          <div className={styles.rowsContainer}>
            {items.map((item) => (
              <div key={item.id} className={styles.rowItem}>
                <div className={styles.postMeta}>
                  <p className={styles.postTitle}>{item.title}</p>
                  <div className={styles.postSub}>
                    <span>
                      {new Intl.DateTimeFormat('vi-VN', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      }).format(new Date(item.createdAt))}
                    </span>
                    <a
                      href={item.facebookUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.inlineLink}
                    >
                      <span>Xem trên Facebook</span>
                      <ExternalLink size={12} />
                    </a>
                  </div>
                </div>

                <div className={styles.postActions}>
                  <button
                    type="button"
                    className={styles.btnSecondary}
                    onClick={() => openEdit(item)}
                  >
                    <Pencil size={14} />
                    <span>Sửa</span>
                  </button>
                  <button
                    type="button"
                    className={styles.btnDanger}
                    onClick={() => setDeletingItem(item)}
                  >
                    <Trash2 size={14} />
                    <span>Gỡ</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {editingItem && (
        <div
          className={styles.modalBackdrop}
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingItem(null);
          }}
        >
          <div className={styles.modalPanel} role="dialog" aria-modal="true" aria-label="Sửa bài viết">
            <div className={styles.modalHeader}>
              <h3 className={styles.cardTitle}>Sửa bài viết</h3>
              <button
                type="button"
                className={styles.btnGhost}
                onClick={() => setEditingItem(null)}
                aria-label="Đóng"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleUpdate} className={styles.formGrid}>
              <label className={styles.fieldLabel} htmlFor="edit-fb-title">
                Tên bài viết
                <input
                  id="edit-fb-title"
                  type="text"
                  required
                  minLength={1}
                  maxLength={200}
                  className={styles.input}
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                />
              </label>

              <label className={styles.fieldLabel} htmlFor="edit-fb-url">
                Đường dẫn Facebook (HTTPS)
                <input
                  id="edit-fb-url"
                  type="url"
                  required
                  maxLength={1024}
                  className={styles.input}
                  value={editUrl}
                  onChange={(e) => setEditUrl(e.target.value)}
                />
              </label>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  className={styles.btnGhost}
                  onClick={() => setEditingItem(null)}
                >
                  Hủy
                </button>
                <button type="submit" className={styles.btnPrimary} disabled={saving}>
                  {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deletingItem && (
        <div
          className={styles.modalBackdrop}
          onClick={(e) => {
            if (e.target === e.currentTarget) setDeletingItem(null);
          }}
        >
          <div className={styles.modalPanel} role="dialog" aria-modal="true" aria-label="Xác nhận gỡ bài viết">
            <div className={styles.modalHeader}>
              <h3 className={styles.cardTitle}>Gỡ bài viết khỏi website?</h3>
              <button
                type="button"
                className={styles.btnGhost}
                onClick={() => setDeletingItem(null)}
                aria-label="Đóng"
              >
                <X size={16} />
              </button>
            </div>
            <p className={styles.cardSub} style={{ marginBottom: 20 }}>
              Liên kết <strong>“{deletingItem.title}”</strong> sẽ được gỡ khỏi trang Tin tức (bài đăng gốc trên Facebook không bị ảnh hưởng).
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className={styles.btnGhost}
                onClick={() => setDeletingItem(null)}
              >
                Giữ lại
              </button>
              <button
                type="button"
                className={styles.btnDanger}
                onClick={() => void handleConfirmDelete()}
                disabled={saving}
              >
                <Trash2 size={14} />
                <span>{saving ? 'Đang gỡ...' : 'Xác nhận gỡ'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
