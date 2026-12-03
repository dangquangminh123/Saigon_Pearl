'use client';

import { useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, Search, BookOpen } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { handleRovingTabKeyDown } from '@/components/motion/ShapeMotion';
import type { Article } from '@/data/articles';
import type { Locale } from '@/lib/i18n';
import { routeFor } from '@/lib/i18n';
import {
  newsCopy,
  newsTopics,
  newsEditorial,
  topicForArticle,
  type NewsTopic,
} from '@/data/news-editorial';
import styles from '../news.module.css';

function normalize(value: string) {
  return value.toLocaleLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

type Props = {
  locale: Locale;
  items: Article[];
};

export function NewsExplorer({ locale, items }: Props) {
  const copy = newsCopy[locale];
  const shouldReduce = useReducedMotion();
  const [topic, setTopic] = useState<NewsTopic>('all');
  const [term, setTerm] = useState('');
  const [visibleCount, setVisibleCount] = useState(6);
  const topicRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const shown = useMemo(() => {
    const query = normalize(term.trim());
    return items.filter((article) => {
      const matchesTopic =
        topic === 'all' || topicForArticle(article.slug) === topic;
      const text = normalize([
        article.title[locale],
        article.description[locale],
        article.category[locale],
      ].join(' '));
      return matchesTopic && (!query || text.includes(query));
    });
  }, [items, locale, term, topic]);

  const availableTopics = newsTopics.filter((candidate) =>
    candidate === 'all' ||
    items.some((item) => topicForArticle(item.slug) === candidate)
  );

  return (
    <>
      <div className={styles.explorerTools}>
        <div className={styles.topicList} aria-label={copy.filterTitle}>
          {availableTopics.map((item, idx) => {
            const isActive = topic === item;
            return (
              <button
                key={item}
                ref={(el) => {
                  topicRefs.current[idx] = el;
                }}
                type="button"
                className={`${styles.topicButton} ${isActive ? styles.topicActive : ''}`}
                data-motion-pill={shouldReduce ? undefined : 'true'}
                onClick={() => {
                  setTopic(item);
                  setVisibleCount(6);
                }}
                onKeyDown={(e) =>
                  handleRovingTabKeyDown(e, idx, topicRefs.current, (nextIdx) => {
                    const nextTopic = availableTopics[nextIdx];
                    if (nextTopic) {
                      setTopic(nextTopic);
                      setVisibleCount(6);
                    }
                  })
                }
                aria-pressed={isActive}
              >
                {isActive && !shouldReduce && (
                  <motion.span
                    layoutId="newsTopicPill"
                    className={styles.topicPillBg}
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                  />
                )}
                <span style={{ position: 'relative', zIndex: 1 }}>{copy.category[item]}</span>
              </button>
            );
          })}
        </div>
        <label className={styles.searchBox}>
          <Search size={19} aria-hidden="true" />
          <span className={styles.visuallyHidden}>{copy.searchLabel}</span>
          <input
            type="search"
            value={term}
            onChange={(event) => {
              setTerm(event.target.value);
              setVisibleCount(6);
            }}
            placeholder={copy.searchPlaceholder}
          />
        </label>
      </div>

      <motion.div layout className={styles.postGrid} aria-live="polite">
        <AnimatePresence mode="popLayout" initial={false}>
          {shown.slice(0, visibleCount).map((article, idx) => (
            <motion.article
              layout={!shouldReduce}
              className={`${styles.postCard} sp-sheen-surface`}
              key={article.slug}
              initial={shouldReduce ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={shouldReduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, transition: { duration: 0.16, ease: [0.4, 0, 1, 1] } }}
              transition={{ duration: 0.28, delay: shouldReduce ? 0 : Math.min(idx * 0.035, 0.18), ease: [0.22, 1, 0.36, 1] }}
            >
              <Link
                className={styles.postImageLink}
                href={routeFor(locale, `/news/${article.slug}`)}
                aria-label={article.title[locale]}
              >
                <Image
                  src={article.image}
                  alt={
                    newsEditorial[article.slug]?.imageVerified
                      ? (newsEditorial[article.slug]?.imageAlt?.[locale] ?? copy.imagePlaceholder)
                      : copy.imagePlaceholder
                  }
                  fill
                  sizes="(max-width: 700px) 100vw, (max-width: 1040px) 48vw, 31vw"
                  className={styles.coverImage}
                />
              </Link>
              <div className={styles.postBody}>
                <span className={styles.categoryLabel}>
                  {copy.category[topicForArticle(article.slug)]}
                </span>
                <h3 className={styles.postTitle}>
                  <Link href={routeFor(locale, `/news/${article.slug}`)}>
                    {article.title[locale]}
                  </Link>
                </h3>
                <p className={styles.postExcerpt}>{article.description[locale]}</p>
                <Link
                  className={styles.readLink}
                  href={routeFor(locale, `/news/${article.slug}`)}
                >
                  {copy.read}
                  <ArrowUpRight size={17} aria-hidden="true" />
                </Link>
              </div>
            </motion.article>
          ))}
        </AnimatePresence>
      </motion.div>

      {shown.length === 0 && (
        <div className={styles.emptyState} role="status">
          <BookOpen size={34} strokeWidth={1.5} aria-hidden="true" />
          <p>{copy.empty}</p>
        </div>
      )}

      {visibleCount < shown.length && (
        <div className={styles.loadMoreWrap}>
          <button
            type="button"
            className={styles.outlineButton}
            onClick={() => setVisibleCount((n) => n + 6)}
          >
            {copy.loadMore}
            <ArrowUpRight size={17} aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  );
}

