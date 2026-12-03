'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Image as ImageIcon, Layers, Newspaper, RefreshCw } from 'lucide-react';
import { adminBrowserFetch } from '@/lib/api/browser';
import type {
  AdminSectionItemDto,
  FacebookPostItemDto,
  MediaAssetItemDto,
} from '@/lib/api/contracts';
import styles from '../../../app/admin/admin.module.css';

export function AdminOverviewClient() {
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [newsCount, setNewsCount] = useState(0);
  const [mediaCount, setMediaCount] = useState(0);
  const [customSlotCount, setCustomSlotCount] = useState(0);
  const [totalSlotCount, setTotalSlotCount] = useState(9);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [newsRes, mediaRes, contentRes] = await Promise.all([
        adminBrowserFetch<{ ok: true; items: FacebookPostItemDto[] }>('/admin/news'),
        adminBrowserFetch<{ ok: true; items: MediaAssetItemDto[] }>('/admin/media'),
        adminBrowserFetch<{ ok: true; sections: AdminSectionItemDto[] }>('/admin/content/home'),
      ]);
      setNewsCount(newsRes.items.length);
      setMediaCount(mediaRes.items.length);

      let customized = 0;
      let total = 0;
      for (const sec of contentRes.sections) {
        for (const slot of sec.slots) {
          total += 1;
          if (slot.mediaId !== null) customized += 1;
        }
      }
      setCustomSlotCount(customized);
      setTotalSlotCount(total);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể tải dữ liệu tổng quan.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  return (
    <div>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Bảng điều khiển Saigon Purrs</h1>
        <p className={styles.pageDesc}>
          Quản lý nhanh danh sách bài viết Facebook và toàn bộ hình ảnh hiển thị trên Trang chủ mà không cần sửa mã nguồn.
        </p>
      </div>

      {errorMsg && (
        <div className={styles.alertError} role="alert">
          <span>{errorMsg}</span>
          <button
            type="button"
            className={styles.btnSecondary}
            style={{ marginLeft: 'auto' }}
            onClick={() => void loadSummary()}
          >
            <RefreshCw size={14} />
            <span>Thử lại</span>
          </button>
        </div>
      )}

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Bài viết Facebook đã đăng</span>
          <p className={styles.statValue}>{loading ? '...' : newsCount}</p>
          <Link href="/admin/news" className={styles.btnSecondary} style={{ marginTop: 8 }}>
            <Newspaper size={15} />
            <span>Quản lý Tin Facebook</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        <div className={styles.statCard}>
          <span className={styles.statLabel}>Vị trí ảnh Trang chủ đã tùy chỉnh</span>
          <p className={styles.statValue}>
            {loading ? '...' : `${customSlotCount} / ${totalSlotCount}`}
          </p>
          <Link href="/admin/content" className={styles.btnPrimary} style={{ marginTop: 8 }}>
            <Layers size={15} />
            <span>Đổi ảnh Trang chủ</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        <div className={styles.statCard}>
          <span className={styles.statLabel}>Ảnh đã tải lên Kho lưu trữ</span>
          <p className={styles.statValue}>{loading ? '...' : mediaCount}</p>
          <Link href="/admin/media" className={styles.btnSecondary} style={{ marginTop: 8 }}>
            <ImageIcon size={15} />
            <span>Mở Kho Ảnh</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>

      <div className={styles.card}>
        <h2 className={styles.cardTitle}>Hướng dẫn thao tác nhanh</h2>
        <p className={styles.cardSub}>
          Mọi thay đổi sau khi lưu sẽ cập nhật trực tiếp trên website mà không cần build hay deploy lại:
        </p>
        <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.75, fontSize: 14, color: '#52473E' }}>
          <li>
            <strong>Đổi hình ảnh Trang chủ:</strong> vào mục <em>Ảnh Trang Chủ</em>, chọn khu vực cần thay (Banner đầu trang, 4 thẻ mèo, Câu chuyện của chúng tôi, hoặc 3 thẻ điều hướng cuối trang) rồi bấm <em>Tải ảnh mới</em>.
          </li>
          <li>
            <strong>Thêm bài viết Facebook:</strong> vào mục <em>Tin Facebook</em>, nhập tên bài viết và dán đường dẫn HTTPS của bài viết trên Facebook. Bài viết sẽ tự động hiển thị ở cuối trang <em>Tin tức</em>.
          </li>
          <li>
            <strong>Bảo vệ vị trí các bé mèo:</strong> mọi hình ảnh tải lên đều được hệ thống tự động gỡ bỏ dữ liệu định vị EXIF/GPS và tối ưu sang chuẩn WebP nhẹ mượt.
          </li>
        </ul>
      </div>
    </div>
  );
}
