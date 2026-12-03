'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Clock, AlertTriangle, X, ShieldCheck } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { handleRovingTabKeyDown } from '@/components/motion/ShapeMotion';
import type { Locale } from '@/lib/i18n';
import type { GuideCategory, GuideArticle } from '@/data/rescue-guide';
import styles from '../rescue.module.css';

type Props = {
  locale: Locale;
  categories: { key: GuideCategory; label: string }[];
  articles: GuideArticle[];
  readMoreLabel: string;
  featuredBadgeLabel: string;
};

export function RescueCatalog({
  locale,
  categories,
  articles,
  readMoreLabel,
  featuredBadgeLabel,
}: Props) {
  const shouldReduce = useReducedMotion();
  const [selectedCategory, setSelectedCategory] = useState<GuideCategory>('all');
  const [activeArticle, setActiveArticle] = useState<GuideArticle | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const pillRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (!activeArticle) {
      document.body.style.overflow = '';
      return;
    }
    const previouslyFocused = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveArticle(null);
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusable = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
          )
        );
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!first || !last) return;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
      previouslyFocused?.focus();
    };
  }, [activeArticle]);

  const filteredArticles = selectedCategory === 'all'
    ? articles
    : articles.filter((a) => a.category === selectedCategory);

  const featuredArticle = filteredArticles.find((a) => a.featured) || (selectedCategory === 'all' ? articles[0] : null);
  const regularArticles = featuredArticle
    ? filteredArticles.filter((a) => a.id !== featuredArticle.id)
    : filteredArticles;

  return (
    <>
      {/* 1. Category Filter Pills */}
      <nav className={styles.filterBar} aria-label={locale === 'vi' ? 'Lọc chuyên mục cẩm nang' : 'Filter guide categories'}>
        {categories.map((cat, idx) => {
          const isSelected = selectedCategory === cat.key;
          return (
            <button
              type="button"
              key={cat.key}
              ref={(el) => {
                pillRefs.current[idx] = el;
              }}
              className={`${styles.filterPill} ${isSelected ? styles.filterPillActive : ''}`}
              data-motion-pill={shouldReduce ? undefined : 'true'}
              onClick={() => setSelectedCategory(cat.key)}
              onKeyDown={(e) =>
                handleRovingTabKeyDown(e, idx, pillRefs.current, (nextIdx) => {
                  const nextCat = categories[nextIdx];
                  if (nextCat) setSelectedCategory(nextCat.key);
                })
              }
              aria-pressed={isSelected}
            >
              {isSelected && !shouldReduce && (
                <motion.span
                  layoutId="rescueFilterPill"
                  className={styles.filterPillBg}
                  transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                />
              )}
              <span style={{ position: 'relative', zIndex: 1 }}>{cat.label}</span>
            </button>
          );
        })}
      </nav>

      {/* 2. Articles List / Grid */}
      <div className={styles.articlesList}>
        {/* Featured Large Card */}
        <AnimatePresence mode="popLayout" initial={false}>
          {featuredArticle && (
            <motion.article
              key={featuredArticle.id}
              layout={!shouldReduce}
              initial={shouldReduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                shouldReduce
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.97, transition: { duration: 0.16, ease: [0.4, 0, 1, 1] } }
              }
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className={`${styles.card} ${styles.cardLarge} sp-sheen-surface`}
              onClick={() => setActiveArticle(featuredArticle)}
            >
              <div className={styles.cardLargeImageWrap}>
                <Image
                  src={featuredArticle.image}
                  alt={featuredArticle.alt[locale]}
                  fill
                  sizes="(max-width: 768px) 100vw, 55vw"
                  className={styles.cardImage}
                />
                <span className={styles.featuredBadge}>
                  <AlertTriangle size={13} aria-hidden="true" />
                  {featuredBadgeLabel}
                </span>
              </div>

              <div className={styles.cardLargeBody}>
                <div className={styles.cardCategoryRow}>
                  <span className={styles.readTime}>
                    <Clock size={13} aria-hidden="true" />
                    {featuredArticle.readTime[locale]}
                  </span>
                  <span className={styles.categoryBadge}>{featuredArticle.categoryLabel[locale]}</span>
                </div>

                <h2 className={styles.cardLargeTitle}>
                  <button type="button" className={styles.titleLink}>
                    {featuredArticle.title[locale]}
                  </button>
                </h2>

                <p className={styles.cardSummary}>{featuredArticle.summary[locale]}</p>

                <div className={styles.cardFooter}>
                  <time className={styles.cardDate}>{featuredArticle.date}</time>
                  <span className={styles.readMoreBtn}>
                    {readMoreLabel}
                    <ArrowRight size={15} aria-hidden="true" className={styles.arrowIcon} />
                  </span>
                </div>
              </div>
            </motion.article>
          )}
        </AnimatePresence>

        {/* Regular Horizontal Cards Grid */}
        <motion.div layout className={styles.horizontalCardsGrid}>
          <AnimatePresence mode="popLayout" initial={false}>
            {regularArticles.map((article, idx) => (
              <motion.article
                key={article.id}
                layout={!shouldReduce}
                initial={shouldReduce ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={
                  shouldReduce
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.96, transition: { duration: 0.16, ease: [0.4, 0, 1, 1] } }
                }
                transition={{
                  duration: 0.26,
                  delay: shouldReduce ? 0 : Math.min(idx * 0.035, 0.18),
                  ease: [0.22, 1, 0.36, 1],
                }}
                className={`${styles.card} ${styles.cardHorizontal} sp-sheen-surface`}
                onClick={() => setActiveArticle(article)}
              >
                <div className={styles.cardHorizontalImageWrap}>
                  <Image
                    src={article.image}
                    alt={article.alt[locale]}
                    fill
                    sizes="(max-width: 480px) 130px, 240px"
                    className={styles.cardImage}
                  />
                </div>

                <div className={styles.cardHorizontalBody}>
                  <div className={styles.cardCategoryRow}>
                    <span className={styles.readTime}>
                      <Clock size={12} aria-hidden="true" />
                      {article.readTime[locale]}
                    </span>
                    <span className={styles.categoryBadge}>{article.categoryLabel[locale]}</span>
                  </div>

                  <h3 className={styles.cardHorizontalTitle}>
                    <button type="button" className={styles.titleLink}>
                      {article.title[locale]}
                    </button>
                  </h3>

                  <p className={styles.cardSummaryHorizontal}>{article.summary[locale]}</p>

                  <div className={styles.cardFooter}>
                    <time className={styles.cardDate}>{article.date}</time>
                    <span className={styles.readMoreBtn}>
                      {readMoreLabel}
                      <ArrowRight size={14} aria-hidden="true" className={styles.arrowIcon} />
                    </span>
                  </div>
                </div>
              </motion.article>
            ))}
          </AnimatePresence>
        </motion.div>
      </div>

      {/* 3. Detail Lightbox Modal when clicking an article */}
      <AnimatePresence>
        {activeArticle && (
          <motion.div
            className={styles.modalOverlay}
            role="presentation"
            onClick={() => setActiveArticle(null)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            <motion.div
              ref={dialogRef}
              className={styles.modalDialog}
              role="dialog"
              aria-modal="true"
              aria-labelledby="modal-title"
              onClick={(e) => e.stopPropagation()}
              initial={shouldReduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                shouldReduce
                  ? { opacity: 0 }
                  : { opacity: 0, y: 10, scale: 0.97, transition: { duration: 0.16, ease: [0.4, 0, 1, 1] } }
              }
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              <button
                ref={closeBtnRef}
                type="button"
                className={styles.modalCloseBtn}
                onClick={() => setActiveArticle(null)}
                aria-label={locale === 'vi' ? 'Đóng cửa sổ' : 'Close modal'}
              >
                <X size={20} aria-hidden="true" />
              </button>

              <div className={styles.modalHeader}>
                <span className={styles.categoryBadge}>{activeArticle.categoryLabel[locale]}</span>
                <h2 id="modal-title" className={styles.modalTitle}>
                  {activeArticle.title[locale]}
                </h2>
                <div className={styles.modalMeta}>
                  <span>{activeArticle.date}</span>
                  <span>&bull;</span>
                  <span>{activeArticle.readTime[locale]}</span>
                </div>
              </div>

              <div className={styles.modalImageWrap}>
                <Image
                  src={activeArticle.image}
                  alt={activeArticle.alt[locale]}
                  fill
                  sizes="800px"
                  className={styles.cardImage}
                />
              </div>

              <div className={styles.modalBody}>
                <p className={styles.modalLead}>{activeArticle.summary[locale]}</p>

                <div className={styles.modalNotice}>
                  <ShieldCheck size={22} className={styles.modalNoticeIcon} aria-hidden="true" />
                  <p>
                    {locale === 'vi'
                      ? 'Mọi hướng dẫn trên nhằm phục vụ sơ cấp cứu ban đầu. Đối với các tình huống chấn thương nặng hoặc bệnh lý phức tạp, hãy đưa mèo đến phòng khám thú y gần nhất càng sớm càng tốt.'
                      : 'All instructions are intended for initial first aid. In cases of severe trauma or complex illnesses, transport the cat to the nearest veterinary hospital promptly.'}
                  </p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

