'use client';

import { useEffect } from 'react';

/**
 * Progressive enhancement inspired by shape_code_all:
 * - All petals remain visible without JavaScript.
 * - IntersectionObserver triggers petal bloom reveal.
 * - Tracks active petal for spotlight sibling dimming & center ring pulse.
 * - Full ArrowRight/ArrowDown/ArrowLeft/ArrowUp/Home/End/Escape roving keyboard navigation.
 */
export function FlowerMotion() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>('[data-rescue-flower]');
    if (!root) return;

    if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry?.isIntersecting) return;
          root.dataset.flowerEntered = 'true';
          observer.disconnect();
        },
        { threshold: 0.05 },
      );
      observer.observe(root);
    }

    const orbits = Array.from(root.querySelectorAll<HTMLElement>('[data-petal] > div > a')).map((anchor) => ({
      anchor: anchor as HTMLAnchorElement,
      petal: anchor.closest<HTMLElement>('[data-petal]')?.dataset.petal ?? null,
    }));

    const setActive = (petal: string | null) => {
      if (petal) {
        root.dataset.activePetal = petal;
      } else {
        delete root.dataset.activePetal;
      }
    };

    const cleanups: (() => void)[] = [];

    orbits.forEach(({ anchor, petal }, idx) => {
      const onEnter = (e: PointerEvent) => {
        if (e.pointerType !== 'touch') setActive(petal);
      };
      const onLeave = () => setActive(null);
      const onFocus = () => setActive(petal);
      const onBlur = () => setActive(null);
      const onKeyDown = (e: KeyboardEvent) => {
        const count = orbits.length;
        if (!count) return;
        const next =
          e.key === 'ArrowRight' || e.key === 'ArrowDown'
            ? (idx + 1) % count
            : e.key === 'ArrowLeft' || e.key === 'ArrowUp'
              ? (idx + count - 1) % count
              : e.key === 'Home'
                ? 0
                : e.key === 'End'
                  ? count - 1
                  : null;
        if (next !== null) {
          e.preventDefault();
          orbits[next]?.anchor.focus();
        } else if (e.key === 'Escape') {
          setActive(null);
          anchor.blur();
        }
      };

      anchor.addEventListener('pointerenter', onEnter);
      anchor.addEventListener('pointerleave', onLeave);
      anchor.addEventListener('focus', onFocus);
      anchor.addEventListener('blur', onBlur);
      anchor.addEventListener('keydown', onKeyDown);

      cleanups.push(() => {
        anchor.removeEventListener('pointerenter', onEnter);
        anchor.removeEventListener('pointerleave', onLeave);
        anchor.removeEventListener('focus', onFocus);
        anchor.removeEventListener('blur', onBlur);
        anchor.removeEventListener('keydown', onKeyDown);
      });
    });

    return () => {
      cleanups.forEach((fn) => fn());
      delete root.dataset.activePetal;
    };
  }, []);

  return null;
}
