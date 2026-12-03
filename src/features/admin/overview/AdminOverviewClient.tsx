'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Layers, Newspaper, RefreshCw, ShieldCheck } from 'lucide-react';
import { adminBrowserFetch } from '@/lib/api/browser';
import type {
  ActiveAdminSessionItemDto,
  AdminSectionItemDto,
  FacebookPostItemDto,
} from '@/lib/api/contracts';
import styles from '../../../app/admin/admin.module.css';

export function AdminOverviewClient() {
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [newsCount, setNewsCount] = useState(0);
  const [sessionCount, setSessionCount] = useState(1);
  const [customSlotCount, setCustomSlotCount] = useState(0);
  const [totalSlotCount, setTotalSlotCount] = useState(9);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [newsRes, contentRes, sessionsRes] = await Promise.all([
        adminBrowserFetch<{ ok: true; items: FacebookPostItemDto[] }>('/admin/news'),
        adminBrowserFetch<{ ok: true; sections: AdminSectionItemDto[] }>('/admin/content/home'),
        adminBrowserFetch<{ ok: true; items: ActiveAdminSessionItemDto[] }>('/auth/sessions'),
      ]);
      setNewsCount(newsRes.items.length);
      setSessionCount(sessionsRes.items.length);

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
        <div className={styles.pageHeaderCopy}>
          <h1 className={styles.pageTitle}>Tổng quan</h1>
          <p className={styles.pageDesc}>
            Trạng thái hiện tại của Trang chủ, danh mục bài viết Facebook và phiên đăng nhập.
          </p>
        </div>
        <div className={styles.pageHeaderActions}>
          <button
            type="button"
            className={styles.btnGhost}
            onClick={() => void loadSummary()}
            disabled={loading}
          >
            <RefreshCw size={14} />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className={styles.alertError} role="alert">
          <span>{errorMsg}</span>
        </div>
      )}

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div>
            <span className={styles.statLabel}>Hình ảnh Trang chủ đã thay đổi</span>
            <p className={styles.statValue}>
              {loading ? '—' : `${customSlotCount} / ${totalSlotCount}`}
            </p>
          </div>
          <Link href="/admin/content" className={styles.btnPrimary}>
            <Layers size={15} />
            <span>Quản lý ảnh Trang chủ</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        <div className={styles.statCard}>
          <div>
            <span className={styles.statLabel}>Bài viết Facebook đang hiển thị</span>
            <p className={styles.statValue}>{loading ? '—' : newsCount}</p>
          </div>
          <Link href="/admin/news" className={styles.btnSecondary}>
            <Newspaper size={15} />
            <span>Quản lý Tin Facebook</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        <div className={styles.statCard}>
          <div>
            <span className={styles.statLabel}>Phiên đăng nhập đang hoạt động</span>
            <p className={styles.statValue}>{loading ? '—' : sessionCount}</p>
          </div>
          <Link href="/admin/security" className={styles.btnSecondary}>
            <ShieldCheck size={15} />
            <span>Bảo mật & mật khẩu</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>

      <div className={styles.rowsContainer}>
        <div className={styles.rowItem}>
          <div className={styles.postMeta}>
            <p className={styles.postTitle}>1. Thay ảnh hiển thị trên Trang chủ</p>
            <p className={styles.cardSub}>
              Tải ảnh trực tiếp vào đúng vị trí (Banner, 4 thẻ mèo, Câu chuyện cộng đồng, 3 thẻ cuối trang). Ảnh tự động xóa định vị GPS/EXIF và xuất sang WebP.
            </p>
          </div>
          <Link href="/admin/content" className={styles.btnGhost}>
            <span>Mở Ảnh Trang Chủ</span>
          </Link>
        </div>

        <div className={styles.rowItem}>
          <div className={styles.postMeta}>
            <p className={styles.postTitle}>2. Đăng liên kết bài viết Facebook</p>
            <p className={styles.cardSub}>
              Nhập tiêu đề và đường dẫn HTTPS bài viết công khai để hiển thị tại trang Tin tức.
            </p>
          </div>
          <Link href="/admin/news" className={styles.btnGhost}>
            <span>Mở Tin Facebook</span>
          </Link>
        </div>

        <div className={styles.rowItem}>
          <div className={styles.postMeta}>
            <p className={styles.postTitle}>3. Khóa phiên lạ & đổi mật khẩu</p>
            <p className={styles.cardSub}>
              Kiểm tra thiết bị đang đăng nhập, thu hồi token từ xa hoặc đổi mật khẩu khi cần.
            </p>
          </div>
          <Link href="/admin/security" className={styles.btnGhost}>
            <span>Mở Bảo mật</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
