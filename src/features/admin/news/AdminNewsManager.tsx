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

  // Create form state (strictly 2 inputs: title + facebookUrl)
  const [title, setTitle] = useState('');
  const [facebookUrl, setFacebookUrl] = useState('');

  // Edit modal state
  const [editingItem, setEditingItem] = useState<FacebookPostItemDto | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editUrl, setEditUrl] = useState('');

  // Delete confirmation state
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
      setSuccessMsg('Đã thêm bài viết Facebook mới thành công.');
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
      setSuccessMsg('Đã cập nhật thông tin bài viết.');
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
        <h1 className={styles.pageTitle}>Bài viết Chăm sóc & Yêu thương (Facebook)</h1>
        <p className={styles.pageDesc}>
          Thêm tiêu đề và đường dẫn bài viết Facebook để hiển thị tại phần cuối trang Tin tức trên website công khai.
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

      {/* 2-input Create Card */}
      <section className={styles.card} aria-labelledby="create-fb-post-heading">
        <h2 id="create-fb-post-heading" className={styles.cardTitle}>
          Thêm bài viết mới
        </h2>
        <p className={styles.cardSub}>
          Chỉ cần điền đúng 2 thông tin: tên hiển thị và đường dẫn HTTPS tới bài viết công khai trên Facebook.
        </p>

        <form onSubmit={handleCreate} className={styles.formGrid}>
          <div className={styles.formRow2}>
            <label className={styles.fieldLabel} htmlFor="fb-post-title">
              Tên bài viết (1–200 ký tự)
              <input
                id="fb-post-title"
                type="text"
                required
                minLength={1}
                maxLength={200}
                className={styles.input}
                placeholder="Ví dụ: Nhật ký chăm sóc đàn mèo con tuần đầu tiên"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>

            <label className={styles.fieldLabel} htmlFor="fb-post-url">
              Link bài viết Facebook (HTTPS)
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
              <Plus size={16} />
              <span>{saving ? 'Đang lưu...' : 'Đăng lên danh sách Tin tức'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Existing Posts List */}
      <section className={styles.card} aria-labelledby="list-fb-post-heading">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <h2 id="list-fb-post-heading" className={styles.cardTitle} style={{ margin: 0 }}>
            Danh sách bài viết hiện có ({items.length})
          </h2>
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

        {loading ? (
          <p className={styles.cardSub}>Đang tải danh sách bài viết...</p>
        ) : items.length === 0 ? (
          <p className={styles.cardSub} style={{ margin: 0 }}>
            Chưa có bài viết Facebook nào được thêm. Hãy tạo bài viết đầu tiên ở biểu mẫu phía trên.
          </p>
        ) : (
          <div className={styles.postList}>
            {items.map((item) => (
              <div key={item.id} className={styles.postRow}>
                <div className={styles.postMeta}>
                  <p className={styles.postTitle}>{item.title}</p>
                  <div className={styles.postSub}>
                    <span>
                      Đã thêm:{' '}
                      {new Intl.DateTimeFormat('vi-VN', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      }).format(new Date(item.createdAt))}
                    </span>
                    <a
                      href={item.facebookUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: '#9B7862', fontWeight: 700, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                    >
                      <span>Mở bài gốc trên Facebook</span>
                      <ExternalLink size={13} />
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
                    <span>Xóa</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Edit Modal */}
      {editingItem && (
        <div
          className={styles.modalBackdrop}
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingItem(null);
          }}
        >
          <div className={styles.modalPanel} role="dialog" aria-modal="true" aria-label="Sửa bài viết Facebook">
            <div className={styles.modalHeader}>
              <h3 className={styles.cardTitle} style={{ margin: 0 }}>
                Chỉnh sửa bài viết Facebook
              </h3>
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
                Link bài viết Facebook (HTTPS)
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

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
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

      {/* Delete Confirmation Modal */}
      {deletingItem && (
        <div
          className={styles.modalBackdrop}
          onClick={(e) => {
            if (e.target === e.currentTarget) setDeletingItem(null);
          }}
        >
          <div className={styles.modalPanel} role="dialog" aria-modal="true" aria-label="Xác nhận xóa bài viết">
            <h3 className={styles.cardTitle}>Gỡ bài viết khỏi website?</h3>
            <p className={styles.cardSub}>
              Thao tác này chỉ gỡ liên kết <strong>“{deletingItem.title}”</strong> khỏi website Saigon Purrs, không ảnh hưởng tới bài đăng gốc trên Facebook.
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
                <Trash2 size={15} />
                <span>{saving ? 'Đang xóa...' : 'Xác nhận gỡ'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
