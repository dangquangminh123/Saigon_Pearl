'use client';

import { useMemo, useRef, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { Locale } from '@/lib/i18n';
import { getDictionary } from '@/lib/dictionaries';
import { cats, type CatStatus } from '@/data/cats';
import { CatCard } from './CatCard';
import { handleRovingTabKeyDown } from './motion/ShapeMotion';

export function CatCatalog({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  const shouldReduce = useReducedMotion();
  const [term, setTerm] = useState('');
  const [status, setStatus] = useState<'all' | CatStatus>('all');
  const filterRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const shown = useMemo(
    () =>
      cats.filter(
        (cat) =>
          (status === 'all' || cat.status === status) &&
          cat.name.toLocaleLowerCase().includes(term.trim().toLocaleLowerCase()),
      ),
    [term, status],
  );

  return (
    <div>
      <div className="catalog-tools">
        <label className="catalog-search">
          <Search size={19} aria-hidden="true" />
          <span className="sr-only">{t.cats.searchLabel}</span>
          <input
            type="search"
            value={term}
            placeholder={t.cats.searchPlaceholder}
            onChange={(e) => setTerm(e.target.value)}
          />
        </label>
        <div className="catalog-filters" aria-label={locale === 'vi' ? 'Lọc trạng thái' : 'Status filter'}>
          <SlidersHorizontal size={17} aria-hidden="true" />
          {([
            ['all', t.cats.filterAll],
            ['looking', t.cats.filterLooking],
            ['care', t.cats.filterCare],
          ] as const).map(([value, label], idx, arr) => {
            const isSelected = status === value;
            return (
              <button
                type="button"
                key={value}
                ref={(el) => {
                  filterRefs.current[idx] = el;
                }}
                className={`${isSelected ? 'is-active' : ''}${!shouldReduce ? ' has-motion-pill' : ''}`.trim()}
                onClick={() => setStatus(value)}
                onKeyDown={(e) =>
                  handleRovingTabKeyDown(e, idx, filterRefs.current, (nextIdx) => {
                    const nextItem = arr[nextIdx];
                    if (nextItem) setStatus(nextItem[0]);
                  })
                }
                aria-pressed={isSelected}
              >
                {isSelected && !shouldReduce && (
                  <motion.span
                    layoutId="catStatusPill"
                    className="sp-filter-pill-bg sp-cat-pill-bg"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                  />
                )}
                <span style={{ position: 'relative', zIndex: 1 }}>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {shown.length > 0 ? (
        <motion.div layout className="cat-grid">
          <AnimatePresence mode="popLayout" initial={false}>
            {shown.map((cat, idx) => (
              <motion.div
                key={cat.slug}
                layout={!shouldReduce}
                initial={shouldReduce ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={
                  shouldReduce
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.95, transition: { duration: 0.16, ease: [0.4, 0, 1, 1] } }
                }
                transition={{
                  duration: 0.26,
                  delay: shouldReduce ? 0 : Math.min(idx * 0.03, 0.18),
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                <CatCard cat={cat} locale={locale} />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      ) : (
        <p className="empty-state">{t.cats.noResults}</p>
      )}
    </div>
  );
}

