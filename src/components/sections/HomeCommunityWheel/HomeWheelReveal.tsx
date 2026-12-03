'use client';

import { useEffect } from 'react';

/**
 * Progressive enhancement inspired by shape_code_all (Hfr6Heartwheel / D8pDiamondPetals / Ih8HeartElements):
 * - Content remains 100% visible without JS.
 * - IntersectionObserver triggers bloom entrance.
 * - 2-way bidirectional hover/focus sync between radial wheel stories and companion list.
 * - Full ArrowRight/ArrowDown/ArrowLeft/ArrowUp/Home/End/Escape roving keyboard navigation.
 */
export function HomeWheelReveal() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>('[data-home-community-wheel]');
    if (!root) return;

    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver(
        ([entry]) => {
          if (entry?.isIntersecting) {
            root.dataset.wheelRevealed = 'true';
            obs.disconnect();
          }
        },
        { threshold: 0.12 },
      );
      obs.observe(root);
    }

    const stories = Array.from(root.querySelectorAll<HTMLAnchorElement>('a[data-petal]'));
    const desktopStories = stories.slice(0, 8);
    const mobileStories = stories.slice(8);

    const setActive = (petal: string | null) => {
      if (petal) {
        root.dataset.activePetal = petal;
      } else {
        delete root.dataset.activePetal;
      }
    };

    const cleanups: (() => void)[] = [];

    const bindGroup = (group: HTMLAnchorElement[]) => {
      group.forEach((anchor, idx) => {
        const petal = anchor.dataset.petal ?? null;
        const onEnter = (e: PointerEvent) => {
          if (e.pointerType !== 'touch') setActive(petal);
        };
        const onLeave = () => setActive(null);
        const onFocus = () => setActive(petal);
        const onBlur = () => setActive(null);
        const onKeyDown = (e: KeyboardEvent) => {
          const count = group.length;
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
            group[next]?.focus();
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
    };

    bindGroup(desktopStories);
    bindGroup(mobileStories);

    return () => {
      cleanups.forEach((fn) => fn());
      delete root.dataset.activePetal;
    };
  }, []);

  return null;
}
