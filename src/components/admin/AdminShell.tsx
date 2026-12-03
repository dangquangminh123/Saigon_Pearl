'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ExternalLink,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Newspaper,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  adminBrowserFetch,
  silentRefreshAdminSession,
  subscribeCsrfTokenRefresh,
} from '@/lib/api/browser';
import type { AdminIdentityDto } from '@/lib/api/contracts';
import styles from '../../app/admin/admin.module.css';

interface AdminSessionContextValue {
  admin: AdminIdentityDto;
  csrfToken: string;
}

const AdminSessionContext = createContext<AdminSessionContextValue | null>(null);

export function useAdminSession(): AdminSessionContextValue {
  const ctx = useContext(AdminSessionContext);
  if (!ctx) {
    throw new Error('useAdminSession must be used within AdminShell');
  }
  return ctx;
}

const NAV_ITEMS = [
  { href: '/admin', label: 'Tổng quan', icon: LayoutDashboard },
  { href: '/admin/content', label: 'Ảnh Trang Chủ', icon: Layers },
  { href: '/admin/news', label: 'Tin Facebook', icon: Newspaper },
  { href: '/admin/security', label: 'Bảo mật', icon: ShieldCheck },
] as const;

export function SessionRefreshBootstrap() {
  const router = useRouter();

  useEffect(() => {
    let active = true;
    void silentRefreshAdminSession().then((csrf) => {
      if (!active) return;
      if (csrf) {
        router.refresh();
      } else {
        router.replace('/admin/login');
      }
    });
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <div className={styles.centeredScreen}>
      <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: 0 }}>
        Đang gia hạn phiên bảo mật...
      </p>
    </div>
  );
}

export function AdminShell({
  admin,
  csrfToken: initialCsrfToken,
  children,
}: {
  admin: AdminIdentityDto;
  csrfToken: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [csrfToken, setCsrfToken] = useState(initialCsrfToken);

  useEffect(() => {
    setCsrfToken(initialCsrfToken);
  }, [initialCsrfToken]);

  useEffect(() => {
    return subscribeCsrfTokenRefresh((nextCsrf) => {
      setCsrfToken(nextCsrf);
    });
  }, []);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await adminBrowserFetch('/auth/logout', {
        method: 'POST',
        csrfToken,
      });
    } catch {
      // Navigate back to login regardless
    } finally {
      router.replace('/admin/login');
      router.refresh();
    }
  };

  return (
    <AdminSessionContext.Provider value={{ admin, csrfToken }}>
      <div className={styles.shellLayout}>
        {drawerOpen && (
          <div
            className={styles.drawerBackdrop}
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
        )}

        <aside
          className={`${styles.sidebar} ${drawerOpen ? styles.sidebarOpen : ''}`}
          aria-label="Menu quản trị"
        >
          <div className={styles.sidebarBrand}>
            <p className={styles.sidebarBrandTitle}>Saigon Purrs</p>
            <p className={styles.sidebarBrandSub}>Quản trị hệ thống</p>
          </div>

          <nav className={styles.navList}>
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active =
                href === '/admin' ? pathname === '/admin' : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`${styles.navItem} ${active ? styles.navItemActive : ''}`}
                  onClick={() => setDrawerOpen(false)}
                >
                  <Icon size={17} />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>

          <div className={styles.sidebarFooter}>
            <div className={styles.adminAccountBox}>
              <span className={styles.adminAccountLabel}>Tài khoản</span>
              <span className={styles.adminAccountEmail} title={admin.email}>
                {admin.email}
              </span>
            </div>

            <a
              href="/vi"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.btnSecondary}
            >
              <span>Xem website</span>
              <ExternalLink size={14} />
            </a>

            <button
              type="button"
              className={styles.btnGhost}
              onClick={handleLogout}
              disabled={loggingOut}
            >
              <LogOut size={15} />
              <span>{loggingOut ? 'Đang thoát...' : 'Đăng xuất'}</span>
            </button>
          </div>
        </aside>

        <div className={styles.mainArea}>
          <header className={styles.mobileBar}>
            <button
              type="button"
              className={styles.mobileMenuBtn}
              aria-label={drawerOpen ? 'Đóng menu' : 'Mở menu'}
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen((v) => !v)}
            >
              {drawerOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <span className={styles.sidebarBrandTitle}>Saigon Purrs</span>
            <a
              href="/vi"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.btnGhost}
              aria-label="Mở website công khai"
            >
              <ExternalLink size={15} />
            </a>
          </header>

          <main id="admin-main" className={styles.pageContent}>
            {children}
          </main>
        </div>
      </div>
    </AdminSessionContext.Provider>
  );
}
