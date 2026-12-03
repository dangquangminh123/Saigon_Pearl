import type { Metadata, Viewport } from 'next';
import { connection } from 'next/server';
import type { ReactNode } from 'react';
import { beVietnamPro, fraunces } from '@/lib/fonts';
import styles from './admin.module.css';

export const metadata: Metadata = {
  title: 'Quản trị Saigon Purrs',
  description: 'Bảng điều khiển quản trị nội dung và hình ảnh Saigon Purrs',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export const viewport: Viewport = {
  themeColor: '#F5F3EE',
  width: 'device-width',
  initialScale: 1,
};

export default async function AdminRootLayout({ children }: { children: ReactNode }) {
  await connection();
  return (
    <html lang="vi" className={`${beVietnamPro.variable} ${fraunces.variable}`}>
      <body className={styles.adminBody}>{children}</body>
    </html>
  );
}
