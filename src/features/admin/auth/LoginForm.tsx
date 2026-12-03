'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, Lock, PawPrint, RefreshCw } from 'lucide-react';
import { AdminApiClientError, adminBrowserFetch } from '@/lib/api/browser';
import type { AuthSessionResponseDto } from '@/lib/api/contracts';
import styles from '../../../app/admin/admin.module.css';

export function LoginForm({ backendUnconfigured }: { backendUnconfigured: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      await adminBrowserFetch<AuthSessionResponseDto>('/auth/login', {
        method: 'POST',
        jsonBody: { email: email.trim(), password },
      });
      router.replace('/admin');
      router.refresh();
    } catch (err) {
      if (err instanceof AdminApiClientError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Đăng nhập không thành công. Vui lòng thử lại.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.centeredScreen}>
      <div className={styles.authCard}>
        <span className={styles.brandBadge}>
          <PawPrint size={14} />
          Saigon Purrs Admin
        </span>
        <h1 className={styles.authTitle}>Đăng nhập Quản trị</h1>
        <p className={styles.authSubtitle}>
          Quản lý danh sách bài viết Facebook và cập nhật hình ảnh hiển thị trên Trang chủ.
        </p>

        {backendUnconfigured && (
          <div className={styles.alertInfo} role="status">
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              Biến môi trường <code>BACKEND_ORIGIN</code> chưa được cấu hình. Hãy trỏ{' '}
              <code>BACKEND_ORIGIN</code> tới máy chủ NestJS trước khi đăng nhập.
            </span>
          </div>
        )}

        {errorMsg && (
          <div className={styles.alertError} role="alert">
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className={styles.formGrid}>
          <label className={styles.fieldLabel} htmlFor="admin-email">
            Email quản trị
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="username"
              maxLength={254}
              className={styles.input}
              placeholder="admin@saigonpurrs.org"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          <label className={styles.fieldLabel} htmlFor="admin-password">
            Mật khẩu
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              minLength={8}
              maxLength={256}
              className={styles.input}
              placeholder="Nhập mật khẩu của bạn"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          <button
            type="submit"
            className={styles.btnPrimary}
            disabled={submitting || backendUnconfigured}
            style={{ marginTop: 6, width: '100%', padding: '12px 18px' }}
          >
            <Lock size={16} />
            <span>{submitting ? 'Đang xác thực...' : 'Đăng nhập vào Dashboard'}</span>
          </button>
        </form>

        <div style={{ marginTop: 20, textAlign: 'center' }}>
          <a href="/vi" className={styles.btnGhost} style={{ width: '100%' }}>
            Quay về trang công khai Saigon Purrs
          </a>
        </div>
      </div>
    </div>
  );
}

export function AdminUpstreamFallback({ reason }: { reason: 'unconfigured' | 'upstream_unavailable' }) {
  const router = useRouter();
  return (
    <div className={styles.centeredScreen}>
      <div className={styles.authCard}>
        <span className={styles.brandBadge}>
          <PawPrint size={14} />
          Saigon Purrs Admin
        </span>
        <h1 className={styles.authTitle}>
          {reason === 'unconfigured'
            ? 'Chưa kết nối máy chủ Backend'
            : 'Máy chủ API đang khởi động'}
        </h1>
        <p className={styles.authSubtitle}>
          {reason === 'unconfigured'
            ? 'Vui lòng cấu hình biến môi trường BACKEND_ORIGIN trên môi trường chạy Next.js để kích hoạt Admin Dashboard.'
            : 'Máy chủ Render có thể đang thức dậy sau thời gian nghỉ (cold start). Phiên đăng nhập của bạn vẫn được giữ nguyên — hãy bấm thử lại sau vài giây.'}
        </p>
        <div className={styles.formGrid}>
          <button
            type="button"
            className={styles.btnPrimary}
            onClick={() => router.refresh()}
          >
            <RefreshCw size={16} />
            <span>Thử kết nối lại</span>
          </button>
          <a href="/vi" className={styles.btnGhost}>
            Về trang chủ Saigon Purrs
          </a>
        </div>
      </div>
    </div>
  );
}
