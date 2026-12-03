'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  MonitorSmartphone,
  RefreshCw,
} from 'lucide-react';
import { useAdminSession } from '@/components/admin/AdminShell';
import { AdminApiClientError, adminBrowserFetch } from '@/lib/api/browser';
import type { ActiveAdminSessionItemDto } from '@/lib/api/contracts';
import styles from '../../../app/admin/admin.module.css';

export function AdminSecurityManager() {
  const { admin, csrfToken } = useAdminSession();

  const [sessions, setSessions] = useState<ActiveAdminSessionItemDto[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [revokingOthers, setRevokingOthers] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadSessions = useCallback(async () => {
    setLoadingSessions(true);
    try {
      const res = await adminBrowserFetch<{ ok: true; items: ActiveAdminSessionItemDto[] }>(
        '/auth/sessions',
      );
      setSessions(res.items);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể tải danh sách phiên đăng nhập.');
    } finally {
      setLoadingSessions(false);
    }
  }, []);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  const handleRevokeOthers = async () => {
    setRevokingOthers(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await adminBrowserFetch<{ ok: true; revokedCount: number }>(
        '/auth/revoke-others',
        {
          method: 'POST',
          csrfToken,
        },
      );
      setSuccessMsg(
        res.revokedCount > 0
          ? `Đã khóa và đăng xuất từ xa ${res.revokedCount} thiết bị/phiên khác.`
          : 'Không có phiên đăng nhập nào khác ngoài trình duyệt hiện tại.',
      );
      await loadSessions();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể thu hồi các phiên khác.');
    } finally {
      setRevokingOthers(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (newPassword !== confirmPassword) {
      setErrorMsg('Mật khẩu mới và ô xác nhận không khớp.');
      return;
    }

    setChangingPassword(true);
    try {
      const res = await adminBrowserFetch<{ ok: true; revokedOtherSessions: number }>(
        '/auth/change-password',
        {
          method: 'POST',
          csrfToken,
          jsonBody: {
            currentPassword,
            newPassword,
          },
        },
      );
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccessMsg(
        `Đã đổi mật khẩu thành công và vô hiệu hóa toàn bộ token trên các thiết bị khác (${res.revokedOtherSessions} phiên bị thu hồi).`,
      );
      await loadSessions();
    } catch (err) {
      setErrorMsg(
        err instanceof AdminApiClientError ? err.message : 'Đổi mật khẩu không thành công.',
      );
    } finally {
      setChangingPassword(false);
    }
  };

  const otherSessionCount = sessions.filter((s) => !s.isCurrent).length;

  return (
    <div>
      <div className={styles.pageHeader}>
        <div className={styles.pageHeaderCopy}>
          <h1 className={styles.pageTitle}>Bảo mật tài khoản</h1>
          <p className={styles.pageDesc}>
            Quản lý mật khẩu cho <strong>{admin.email}</strong> và giám sát các phiên đăng nhập đang có hiệu lực.
          </p>
        </div>

        <div className={styles.pageHeaderActions}>
          <button
            type="button"
            className={styles.btnGhost}
            onClick={() => void loadSessions()}
            disabled={loadingSessions}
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

      {/* 1. Active Sessions & Remote Revoke */}
      <section className={styles.editorialSection} aria-labelledby="active-sessions-heading">
        <div className={styles.sectionHeader}>
          <div>
            <h2 id="active-sessions-heading" className={styles.sectionTitle}>
              Phiên đăng nhập đang hoạt động ({sessions.length})
            </h2>
            <p className={styles.sectionDesc}>
              Mỗi phiên dùng Access Token ngắn hạn 15 phút và Refresh Token xoay vòng 7 ngày trong HttpOnly cookie, khóa chặt theo trình duyệt.
            </p>
          </div>

          {otherSessionCount > 0 && (
            <button
              type="button"
              className={styles.btnDanger}
              disabled={revokingOthers}
              onClick={() => void handleRevokeOthers()}
            >
              <LogOut size={14} />
              <span>
                {revokingOthers
                  ? 'Đang thu hồi...'
                  : `Thu hồi ${otherSessionCount} phiên khác`}
              </span>
            </button>
          )}
        </div>

        {loadingSessions ? (
          <p className={styles.pageDesc}>Đang kiểm tra các phiên hoạt động...</p>
        ) : (
          <div className={styles.rowsContainer}>
            {sessions.map((item) => (
              <div key={item.id} className={styles.rowItem}>
                <div className={styles.postMeta}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <MonitorSmartphone size={15} />
                    <span className={styles.postTitle} style={{ margin: 0 }}>
                      {item.deviceLabel}
                    </span>
                    {item.isCurrent && <span className={styles.statusPill}>Thiết bị này</span>}
                  </div>
                  <div className={styles.postSub}>
                    <span>
                      Đăng nhập:{' '}
                      {new Intl.DateTimeFormat('vi-VN', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      }).format(new Date(item.createdAt))}
                    </span>
                    <span>
                      Hoạt động gần nhất:{' '}
                      {new Intl.DateTimeFormat('vi-VN', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      }).format(new Date(item.lastUsedAt))}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 2. Change Password (automatically revokes any stolen tokens or other logins) */}
      <section className={styles.card} aria-labelledby="change-password-heading">
        <div className={styles.cardHeaderRow}>
          <div>
            <h2 id="change-password-heading" className={styles.cardTitle}>
              Đổi mật khẩu quản trị
            </h2>
            <p className={styles.cardSub}>
              Khi đổi mật khẩu, hệ thống lập tức hủy toàn bộ phiên đăng nhập và Refresh Token trên mọi trình duyệt khác.
            </p>
          </div>
          <button
            type="button"
            className={styles.btnGhost}
            onClick={() => setShowPasswords((v) => !v)}
          >
            {showPasswords ? <EyeOff size={14} /> : <Eye size={14} />}
            <span>{showPasswords ? 'Ẩn ký tự' : 'Hiện ký tự'}</span>
          </button>
        </div>

        <form onSubmit={handleChangePassword} className={styles.formGrid}>
          <label className={styles.fieldLabel} htmlFor="sec-current-pw">
            Mật khẩu hiện tại
            <input
              id="sec-current-pw"
              type={showPasswords ? 'text' : 'password'}
              required
              autoComplete="current-password"
              minLength={8}
              maxLength={256}
              className={styles.input}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </label>

          <div className={styles.formRowEqual}>
            <label className={styles.fieldLabel} htmlFor="sec-new-pw">
              Mật khẩu mới (tối thiểu 8 ký tự)
              <input
                id="sec-new-pw"
                type={showPasswords ? 'text' : 'password'}
                required
                autoComplete="new-password"
                minLength={8}
                maxLength={256}
                className={styles.input}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </label>

            <label className={styles.fieldLabel} htmlFor="sec-confirm-pw">
              Xác nhận mật khẩu mới
              <input
                id="sec-confirm-pw"
                type={showPasswords ? 'text' : 'password'}
                required
                autoComplete="new-password"
                minLength={8}
                maxLength={256}
                className={styles.input}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </label>
          </div>

          <div>
            <button type="submit" className={styles.btnPrimary} disabled={changingPassword}>
              <KeyRound size={15} />
              <span>{changingPassword ? 'Đang cập nhật...' : 'Lưu mật khẩu mới'}</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
