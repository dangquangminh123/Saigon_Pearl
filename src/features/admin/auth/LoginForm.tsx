'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, Eye, EyeOff, PawPrint, RefreshCw } from 'lucide-react';
import { AdminApiClientError, adminBrowserFetch } from '@/lib/api/browser';
import type { AuthSessionResponseDto } from '@/lib/api/contracts';
import styles from '../../../app/admin/admin.module.css';

export function LoginForm({ backendUnconfigured }: { backendUnconfigured: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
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
        <p className={styles.brandEyebrow}>
          <PawPrint size={13} />
          <span>Saigon Purrs</span>
        </p>
        <h1 className={styles.authTitle}>Đăng nhập</h1>

        {backendUnconfigured && (
          <div className={styles.alertInfo} role="status">
            <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              Chưa cấu hình biến môi trường <code>BACKEND_ORIGIN</code> tới máy chủ API.
            </span>
          </div>
        )}

        {errorMsg && (
          <div className={styles.alertError} role="alert">
            <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className={styles.formGrid}>
          <label className={styles.fieldLabel} htmlFor="admin-email">
            Email
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="username"
              maxLength={254}
              className={styles.input}
              placeholder="admin@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          <label className={styles.fieldLabel} htmlFor="admin-password">
            Mật khẩu
            <div className={styles.inputWrap}>
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                minLength={8}
                maxLength={256}
                className={`${styles.input} ${styles.inputWithSuffix}`}
                placeholder="•••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className={styles.passwordToggle}
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          <button
            type="submit"
            className={`${styles.btnPrimary} ${styles.btnLg} ${styles.btnFull}`}
            disabled={submitting || backendUnconfigured}
          >
            <span>{submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}

export function AdminUpstreamFallback({
  reason,
}: {
  reason: 'unconfigured' | 'upstream_unavailable';
}) {
  const router = useRouter();
  return (
    <div className={styles.centeredScreen}>
      <div className={styles.authCard}>
        <p className={styles.brandEyebrow}>
          <PawPrint size={13} />
          <span>Saigon Purrs</span>
        </p>
        <h1 className={styles.authTitle}>
          {reason === 'unconfigured' ? 'Chưa kết nối Backend' : 'Máy chủ đang khởi động'}
        </h1>
        <p className={styles.authSubtitle}>
          {reason === 'unconfigured'
            ? 'Vui lòng cấu hình biến môi trường BACKEND_ORIGIN trên môi trường chạy Next.js.'
            : 'Máy chủ API có thể đang thức dậy sau thời gian nghỉ. Hãy bấm thử lại sau vài giây.'}
        </p>
        <button
          type="button"
          className={`${styles.btnPrimary} ${styles.btnLg} ${styles.btnFull}`}
          onClick={() => router.refresh()}
        >
          <RefreshCw size={15} />
          <span>Thử lại</span>
        </button>
      </div>
    </div>
  );
}
