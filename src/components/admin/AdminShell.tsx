'use client';

import React, { createContext, useContext, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ExternalLink,
  Image as ImageIcon,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  Newspaper,
  X,
} from 'lucide-react';
import { adminBrowserFetch } from '@/lib/api/browser';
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
  { href: '/admin/news', label: 'Tin Facebook', icon: Newspaper },
  { href: '/admin/content', label: 'Ảnh Trang Chủ', icon: Layers },
  { href: '/admin/media', label: 'Kho Ảnh', icon: ImageIcon },
] as const;

export function AdminShell({
  admin,
  csrfToken,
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

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await adminBrowserFetch('/auth/logout', {
        method: 'POST',
        csrfToken,
      });
    } catch {
      // Even if network fails, navigate back to login check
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
            <p className={styles.sidebarBrandSub}>Quản trị nội dung & hình ảnh</p>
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
                  <Icon size={18} />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>

          <div className={styles.sidebarFooter}>
            <div className={styles.adminEmailTag} title={admin.email}>
              Đang đăng nhập: <strong>{admin.email}</strong>
            </div>
            <button
              type="button"
              className={styles.btnGhost}
              onClick={handleLogout}
              disabled={loggingOut}
            >
              <LogOut size={16} />
              <span>{loggingOut ? 'Đang thoát...' : 'Đăng xuất'}</span>
            </button>
          </div>
        </aside>

        <div className={styles.mainArea}>
          <header className={styles.topbar}>
            <button
              type="button"
              className={styles.mobileMenuBtn}
              aria-label={drawerOpen ? 'Đóng menu' : 'Mở menu'}
              onClick={() => setDrawerOpen((v) => !v)}
            >
              {drawerOpen ? <X size={20} /> : <Menu size={20} />}
            </button>

            <div className={styles.topbarActions}>
              <a
                href="/vi"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.btnSecondary}
              >
                <span>Xem website</span>
                <ExternalLink size={15} />
              </a>
            </div>
          </header>

          <main className={styles.pageContent}>{children}</main>
        </div>
      </div>
    </AdminSessionContext.Provider>
  );
}
