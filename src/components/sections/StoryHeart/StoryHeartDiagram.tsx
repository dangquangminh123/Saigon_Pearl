import { HandHeart, Heart, HeartHandshake, House, PawPrint } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { Locale } from '@/lib/i18n';
import {
  rescueHeartCopy,
  rescueHeartSteps,
  type RescueHeartIcon,
} from '@/data/rescue-heart';
import { StoryHeartMotion } from './StoryHeartMotion';
import styles from './StoryHeartDiagram.module.css';

const ICONS: Record<RescueHeartIcon, typeof Heart> = {
  heart: Heart,
  'hand-heart': HandHeart,
  paw: PawPrint,
  house: House,
};

/**
 * Standalone 4-segment SVG Heart infographic displayed on /[locale]/about (Our Story).
 * The four quadrants and concentric core heart use the five ORIGINAL supplied SVG paths,
 * presenting four heartfelt expressions of love, empathy, patience, and devotion for cats.
 */
export function StoryHeartDiagram({ locale }: { locale: Locale }) {
  const copy = rescueHeartCopy[locale];

  return (
    <section className={styles.section} aria-labelledby="story-heart-heading" data-rescue-heart>
      <div className={styles.inner}>
        <header className={styles.heading}>
          <p className={styles.eyebrow}>{copy.eyebrow}</p>
          <h2 id="story-heart-heading">{copy.heading}</h2>
          <p className={styles.intro}>{copy.diagramLabel}</p>
        </header>

        <StoryHeartMotion>
          <div className={styles.diagram} role="group" aria-label={copy.diagramLabel}>
            {rescueHeartSteps.map((step, index) => {
              const Icon = ICONS[step.icon];
              const stepCode = String(index + 1).padStart(2, '0');
              return (
                <article
                  key={step.id}
                  className={`${styles.quadrant} ${styles[step.position]}`}
                  data-heart-step={stepCode}
                  tabIndex={0}
                  role="button"
                  aria-label={`${step.title[locale]}: ${step.description[locale]}`}
                  style={{ '--step-index': index } as CSSProperties}
                >
                  <div className={styles.shapeStack} aria-hidden="true">
                    <span className={styles.shapeEdge} />
                    <span className={styles.shapeFill} />
                    <span className={styles.shapeHighlight} />
                  </div>
                  <div className={styles.quadrantContent}>
                    <Icon className={styles.quadrantIcon} strokeWidth={1.9} aria-hidden="true" />
                    <h3>{step.title[locale]}</h3>
                    <p>{step.description[locale]}</p>
                  </div>
                </article>
              );
            })}

            <div className={styles.centerHeart} aria-label={copy.center}>
              <span className={`${styles.heartLayer} ${styles.heartBacking}`} aria-hidden="true" />
              <span className={`${styles.heartLayer} ${styles.heartOuter}`} aria-hidden="true" />
              <span className={`${styles.heartLayer} ${styles.heartRingOne}`} aria-hidden="true" />
              <span className={`${styles.heartLayer} ${styles.heartRingTwo}`} aria-hidden="true" />
              <span className={`${styles.heartLayer} ${styles.heartRingThree}`} aria-hidden="true" />
              <span className={`${styles.heartLayer} ${styles.heartCore}`} aria-hidden="true" />
              <span className={styles.heartCopy}>
                <HeartHandshake className={styles.heartIcon} size={18} strokeWidth={1.6} aria-hidden="true" />
                <strong>{copy.center}</strong>
                <small>{copy.centerSmall}</small>
              </span>
            </div>
          </div>
        </StoryHeartMotion>

        {/* Readable companion cards shown at small viewport sizes. */}
        <div className={styles.mobileDetails} aria-label={copy.mobileMore}>
          {rescueHeartSteps.map((step, index) => {
            const Icon = ICONS[step.icon];
            const stepCode = String(index + 1).padStart(2, '0');
            return (
              <div
                key={step.id}
                className={styles.detailRow}
                data-heart-mobile={stepCode}
                tabIndex={0}
                role="button"
                aria-label={`${step.title[locale]}: ${step.description[locale]}`}
              >
                <Icon aria-hidden="true" size={21} strokeWidth={1.8} />
                <div>
                  <h3>{step.title[locale]}</h3>
                  <p>{step.description[locale]}</p>
                </div>
              </div>
            );
          })}
        </div>
        <span className={styles.srOnly} data-heart-live aria-live="polite" aria-atomic="true" />
      </div>
    </section>
  );
}
