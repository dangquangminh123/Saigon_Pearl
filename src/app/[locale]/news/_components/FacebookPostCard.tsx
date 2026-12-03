import { ArrowUpRight, AlertCircle, Heart } from 'lucide-react';
import type { FacebookPostItemDto } from '@/lib/api/contracts';
import type { PublicFacebookPostsResult } from '@/lib/api/server';
import type { Locale } from '@/lib/i18n';
import { NewsReveal } from './NewsReveal';
import styles from '../news.module.css';

function FacebookBadgeIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M15.2 4.5h2.6V1h-3.1C11.4 1 9.8 2.9 9.8 6.1v2.6H7v3.6h2.8V23h3.9V12.3h3.1l.6-3.6h-3.7V6.4c0-1.1.4-1.9 1.5-1.9z" />
    </svg>
  );
}

export function FacebookPostCard({
  item,
  locale,
}: {
  item: FacebookPostItemDto;
  locale: Locale;
}) {
  const isVi = locale === 'vi';
  const addedDate = new Intl.DateTimeFormat(isVi ? 'vi-VN' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(item.createdAt));

  return (
    <article className={`${styles.fbPostCard} sp-sheen-surface`}>
      <div className={styles.fbPostTop}>
        <span className={styles.fbSourceBadge}>
          <FacebookBadgeIcon />
          <span>Facebook Saigon Purrs</span>
        </span>
        <span className={styles.fbAddedDate}>
          {isVi ? `Cập nhật ${addedDate}` : `Added ${addedDate}`}
        </span>
      </div>

      <h3 className={styles.fbPostTitle}>{item.title}</h3>

      <a
        href={item.facebookUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={styles.fbReadBtn}
      >
        <span>{isVi ? 'Đọc tin ở Facebook' : 'Read post on Facebook'}</span>
        <ArrowUpRight size={17} aria-hidden="true" />
      </a>
    </article>
  );
}

export function FacebookNewsSection({
  locale,
  result,
}: {
  locale: Locale;
  result: PublicFacebookPostsResult;
}) {
  // When BACKEND_ORIGIN is not configured yet, keep existing public /news page clean
  if (result.status === 'unconfigured') {
    return null;
  }

  // If configured and ok but 0 posts created yet, hide empty section cleanly
  if (result.status === 'ok' && result.items.length === 0) {
    return null;
  }

  const isVi = locale === 'vi';

  return (
    <section
      className={styles.fbCommunitySection}
      aria-labelledby="news-facebook-posts-title"
    >
      <div className={styles.container}>
        <NewsReveal className={styles.sectionHeading}>
          <p className={styles.eyebrow}>
            <Heart size={14} aria-hidden="true" style={{ display: 'inline', verticalAlign: '-2px', marginRight: 6 }} />
            {isVi ? 'NHẬT KÝ FACEBOOK CỘNG ĐỒNG' : 'COMMUNITY FACEBOOK UPDATES'}
          </p>
          <h2 id="news-facebook-posts-title">
            {isVi
              ? 'Bài viết chăm sóc & yêu thương'
              : 'Care & Love Stories on Facebook'}
          </h2>
          <p className={styles.sectionLead}>
            {isVi
              ? 'Những câu chuyện và khoảnh khắc mới nhất từ trang Facebook chính thức của cộng đồng Saigon Purrs.'
              : 'Latest care updates and heartfelt moments shared on the official Saigon Purrs Facebook page.'}
          </p>
        </NewsReveal>

        {result.status === 'unavailable' ? (
          <div className={styles.fbUnavailableNotice} role="status">
            <AlertCircle size={19} aria-hidden="true" />
            <span>
              {isVi
                ? 'Danh sách bài viết Facebook hiện đang tạm thời khởi động lại. Các bài cẩm nang trên website vẫn hoạt động bình thường.'
                : 'Facebook updates are temporarily waking up. Our on-site guides remain available above.'}
            </span>
          </div>
        ) : (
          <div className={styles.fbPostGrid}>
            {result.items.map((item) => (
              <NewsReveal key={item.id}>
                <FacebookPostCard item={item} locale={locale} />
              </NewsReveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
