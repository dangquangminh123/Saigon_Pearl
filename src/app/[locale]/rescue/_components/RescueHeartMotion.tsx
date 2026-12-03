'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import styles from './RescueHeartDiagram.module.css';

/**
 * Progressive-enhancement motion & 2-way interactive controller inspired by shape_code_all (Ih8HeartElements / Hfr6Heartwheel):
 * - Server-rendered content remains 100% visible without JS.
 * - IntersectionObserver triggers staggered quadrant & heart entrance.
 * - Tri-state active resolution (hovered ?? focused ?? pinned) syncs quadrants <-> mobile companion rows.
 * - ArrowRight/ArrowDown/ArrowLeft/ArrowUp/Home/End/Escape roving keyboard navigation + aria-live readout.
 */
export function RescueHeartMotion({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = rootRef.current;
    if (!node) return;
    const section = node.closest<HTMLElement>('[data-rescue-heart]');

    if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const rect = node.getBoundingClientRect();
      if (!(rect.top < window.innerHeight && rect.bottom > 0)) {
        node.dataset.motion = 'waiting';
        const observer = new IntersectionObserver(
          ([entry]) => {
            if (entry?.isIntersecting) {
              node.dataset.motion = 'visible';
              observer.disconnect();
            }
          },
          { threshold: 0.08, rootMargin: '0px 0px 36px 0px' },
        );
        observer.observe(node);
      }
    }

    if (!section) return;

    const quadrants = Array.from(section.querySelectorAll<HTMLElement>('[data-heart-step]'));
    const mobileRows = Array.from(section.querySelectorAll<HTMLElement>('[data-heart-mobile]'));
    const liveEl = section.querySelector<HTMLElement>('[data-heart-live]');

    let hovered: string | null = null;
    let focused: string | null = null;
    let pinned: string | null = null;

    const syncDom = () => {
      const active = hovered ?? focused ?? pinned;
      if (active) {
        section.dataset.activeStep = active;
      } else {
        delete section.dataset.activeStep;
      }

      quadrants.forEach((el) => {
        el.setAttribute('aria-pressed', String(el.dataset.heartStep === pinned));
      });
      mobileRows.forEach((el) => {
        el.setAttribute('aria-pressed', String(el.dataset.heartMobile === pinned));
      });
    };

    const togglePin = (step: string | null, label: string) => {
      if (!step) return;
      pinned = pinned === step ? null : step;
      if (liveEl) {
        liveEl.textContent = pinned ? label : '';
      }
      syncDom();
    };

    const clearAll = () => {
      hovered = null;
      focused = null;
      pinned = null;
      if (liveEl) liveEl.textContent = '';
      syncDom();
    };

    const cleanups: (() => void)[] = [];

    const bindGroup = (items: HTMLElement[], attr: 'heartStep' | 'heartMobile') => {
      items.forEach((el, idx) => {
        const code = el.dataset[attr] ?? null;
        const label = el.getAttribute('aria-label') ?? '';

        const onEnter = (e: PointerEvent) => {
          if (e.pointerType !== 'touch') {
            hovered = code;
            syncDom();
          }
        };
        const onLeave = () => {
          if (hovered === code) {
            hovered = null;
            syncDom();
          }
        };
        const onFocus = () => {
          focused = code;
          syncDom();
        };
        const onBlur = () => {
          if (focused === code) {
            focused = null;
            syncDom();
          }
        };
        const onClick = () => {
          togglePin(code, label);
        };
        const onKeyDown = (e: KeyboardEvent) => {
          const count = items.length;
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
            hovered = null;
            items[next]?.focus();
          } else if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (!e.repeat) togglePin(code, label);
          } else if (e.key === 'Escape') {
            e.preventDefault();
            clearAll();
          }
        };

        el.addEventListener('pointerenter', onEnter);
        el.addEventListener('pointerleave', onLeave);
        el.addEventListener('focus', onFocus);
        el.addEventListener('blur', onBlur);
        el.addEventListener('click', onClick);
        el.addEventListener('keydown', onKeyDown);

        cleanups.push(() => {
          el.removeEventListener('pointerenter', onEnter);
          el.removeEventListener('pointerleave', onLeave);
          el.removeEventListener('focus', onFocus);
          el.removeEventListener('blur', onBlur);
          el.removeEventListener('click', onClick);
          el.removeEventListener('keydown', onKeyDown);
        });
      });
    };

    bindGroup(quadrants, 'heartStep');
    bindGroup(mobileRows, 'heartMobile');
    syncDom();

    return () => {
      cleanups.forEach((fn) => fn());
      delete section.dataset.activeStep;
      node.dataset.motion = 'visible';
    };
  }, []);

  return (
    <div ref={rootRef} className={styles.motionFrame}>
      {children}
    </div>
  );
}
