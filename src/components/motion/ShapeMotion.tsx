'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { motion, useInView, useReducedMotion, useScroll, useSpring } from 'motion/react';

/* ============================================================================
 * 1. SCROLL PROGRESS RIBBON (GPU scaleX — zero layout shift)
 * ========================================================================== */
export function ScrollProgressRibbon() {
  const shouldReduce = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  if (shouldReduce) return null;

  return (
    <motion.span
      aria-hidden="true"
      className="sp-scroll-ribbon"
      style={{ scaleX: smoothProgress }}
    />
  );
}

/* ============================================================================
 * 2. COUNT-UP NUMERIC STAT (Preserves exact SSR text, animates once in view)
 *    Handles values like "100+", "50+", "200+", "100%", "0 VNĐ", "24/7".
 * ========================================================================== */
export function CountUpStat({
  value,
  className = '',
}: {
  value: string;
  className?: string;
}) {
  const shouldReduce = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const parsed = useMemo(() => {
    // Do not animate compound ratios like "24/7" or zero values like "0 VNĐ"
    if (value.includes('/')) return null;
    const match = value.match(/^(\d+)(.*)$/);
    if (!match) return null;
    const target = Number.parseInt(match[1], 10);
    if (!Number.isFinite(target) || target <= 0) return null;
    return { target, suffix: match[2] ?? '' };
  }, [value]);

  const [displayNum, setDisplayNum] = useState<number | null>(null);

  useEffect(() => {
    if (!parsed || shouldReduce || !inView) return;
    let rafId = 0;
    const duration = 1050;
    const start = performance.now();

    const step = (now: number) => {
      const elapsed = Math.min((now - start) / duration, 1);
      // Expo-out curve matching shape_code_all cubic-bezier(0.16, 1, 0.3, 1)
      const eased = 1 - Math.pow(1 - elapsed, 3.6);
      setDisplayNum(Math.round(eased * parsed.target));
      if (elapsed < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        setDisplayNum(parsed.target);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [inView, parsed, shouldReduce]);

  const shownText =
    parsed && displayNum !== null && !shouldReduce
      ? `${displayNum}${parsed.suffix}`
      : value;

  return (
    <span ref={ref} className={className} style={{ fontVariantNumeric: 'tabular-nums' }}>
      {shownText}
    </span>
  );
}

/* ============================================================================
 * 3. SHAPE SPOTLIGHT GROUP & ITEM (Direct from shape_code_all architecture:
 *    - Tri-state active resolution: hovered ?? focused ?? pinned
 *    - Sibling dimming via data-has-active="true"
 *    - Diagonal specular light sweep + active accent bar
 *    - Roving ArrowLeft/Right/Up/Down/Home/End/Escape keyboard navigation
 *    - Polite aria-live readout when pinned)
 * ========================================================================== */
type SpotlightContextValue = {
  activeIndex: number | null;
  pinnedIndex: number | null;
  setHoveredIndex: (index: number | null) => void;
  setFocusedIndex: (index: number | null) => void;
  togglePinnedIndex: (index: number, announcement?: string) => void;
  clearAll: () => void;
  registerItem: (index: number, el: HTMLElement | null) => void;
  onItemKeyDown: (event: KeyboardEvent<HTMLElement>, index: number, announcement?: string) => void;
};

const SpotlightContext = createContext<SpotlightContextValue | null>(null);

export function ShapeSpotlightGroup({
  children,
  className = '',
  count,
  as = 'div',
  ariaLabel,
}: {
  children: ReactNode;
  className?: string;
  count: number;
  as?: 'div' | 'ol' | 'ul';
  ariaLabel?: string;
}) {
  const liveId = useId();
  const itemRefs = useRef<(HTMLElement | null)[]>([]);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const [pinnedIndex, setPinnedIndex] = useState<number | null>(null);
  const [announcement, setAnnouncement] = useState('');

  const activeIndex = hoveredIndex ?? focusedIndex ?? pinnedIndex;

  const clearAll = useCallback(() => {
    setHoveredIndex(null);
    setFocusedIndex(null);
    setPinnedIndex(null);
    setAnnouncement('');
  }, []);

  const togglePinnedIndex = useCallback((index: number, label?: string) => {
    setPinnedIndex((prev) => {
      const next = prev === index ? null : index;
      setAnnouncement(next !== null && label ? label : '');
      return next;
    });
  }, []);

  const registerItem = useCallback((index: number, el: HTMLElement | null) => {
    itemRefs.current[index] = el;
  }, []);

  const onItemKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>, index: number, label?: string) => {
      if (count <= 0) return;
      const next =
        event.key === 'ArrowRight' || event.key === 'ArrowDown'
          ? (index + 1) % count
          : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
            ? (index + count - 1) % count
            : event.key === 'Home'
              ? 0
              : event.key === 'End'
                ? count - 1
                : null;

      if (next !== null) {
        event.preventDefault();
        setHoveredIndex(null);
        itemRefs.current[next]?.focus();
        return;
      }

      if (event.key === 'Escape') {
        event.preventDefault();
        clearAll();
        return;
      }

      // Only intercept Enter/Space when the spotlight item itself (not a nested <a href> or <button>) has focus
      if (
        event.target === event.currentTarget &&
        (event.key === 'Enter' || event.key === ' ')
      ) {
        event.preventDefault();
        if (!event.repeat) togglePinnedIndex(index, label);
      }
    },
    [clearAll, count, togglePinnedIndex],
  );

  const ctx = useMemo<SpotlightContextValue>(
    () => ({
      activeIndex,
      pinnedIndex,
      setHoveredIndex,
      setFocusedIndex,
      togglePinnedIndex,
      clearAll,
      registerItem,
      onItemKeyDown,
    }),
    [activeIndex, clearAll, onItemKeyDown, pinnedIndex, registerItem, togglePinnedIndex],
  );

  const Tag = as;

  return (
    <SpotlightContext.Provider value={ctx}>
      <Tag
        className={`sp-spotlight-group ${className}`.trim()}
        data-has-active={activeIndex !== null ? 'true' : undefined}
        aria-label={ariaLabel}
      >
        {children}
      </Tag>
      <span id={liveId} className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </span>
    </SpotlightContext.Provider>
  );
}

export function ShapeSpotlightItem({
  children,
  index,
  className = '',
  label,
  as = 'div',
  interactive = true,
}: {
  children: ReactNode;
  index: number;
  className?: string;
  label?: string;
  as?: 'div' | 'li' | 'article';
  interactive?: boolean;
}) {
  const ctx = useContext(SpotlightContext);
  const Tag = as;

  if (!ctx) {
    return <Tag className={className}>{children}</Tag>;
  }

  const isActive = ctx.activeIndex === index;
  const isPinned = ctx.pinnedIndex === index;

  return (
    <Tag
      ref={(el: HTMLElement | null) => ctx.registerItem(index, el)}
      className={`sp-spotlight-item sp-sheen-surface${isActive ? ' sp-is-active' : ''}${isPinned ? ' sp-is-pinned' : ''} ${className}`.trim()}
      data-sp-active={isActive ? 'true' : undefined}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-pressed={interactive ? isPinned : undefined}
      aria-label={interactive ? label : undefined}
      onPointerEnter={(e) => {
        if (e.pointerType !== 'touch') ctx.setHoveredIndex(index);
      }}
      onPointerLeave={() => ctx.setHoveredIndex(null)}
      onFocus={() => ctx.setFocusedIndex(index)}
      onBlur={() => ctx.setFocusedIndex(null)}
      onClick={(e) => {
        // Do not hijack clicks on nested links or buttons
        const target = e.target as HTMLElement | null;
        if (target?.closest('a, button')) return;
        if (interactive) ctx.togglePinnedIndex(index, label);
      }}
      onKeyDown={(e) => ctx.onItemKeyDown(e, index, label)}
    >
      {children}
    </Tag>
  );
}

/* ============================================================================
 * 4. ROVING KEYBOARD HELPER FOR FILTER TAB BARS
 * ========================================================================== */
export function handleRovingTabKeyDown<T extends HTMLElement>(
  event: KeyboardEvent<T>,
  index: number,
  refs: (T | null)[],
  onSelect?: (nextIndex: number) => void,
) {
  const count = refs.length;
  if (count <= 0) return;

  const next =
    event.key === 'ArrowRight' || event.key === 'ArrowDown'
      ? (index + 1) % count
      : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
        ? (index + count - 1) % count
        : event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? count - 1
            : null;

  if (next !== null) {
    event.preventDefault();
    refs[next]?.focus();
    onSelect?.(next);
  }
}
