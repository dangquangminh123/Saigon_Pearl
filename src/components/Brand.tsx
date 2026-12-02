import Link from 'next/link';
import { routeFor, type Locale } from '@/lib/i18n';
import { getDictionary } from '@/lib/dictionaries';

export function Brand({ locale, light = false }: { locale: Locale; light?: boolean }) {
  const t = getDictionary(locale);
  return (
    <Link href={routeFor(locale)} className={`brand ${light ? 'brand-light' : ''}`} aria-label={`Saigon Purrs — ${t.nav.home}`}>
      <span className="brand-icon" aria-hidden="true">
        <svg viewBox="0 0 54 50" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" width="44" height="40">
          {/* Cat head silhouette matching mockup */}
          <path d="M12 20 L10 9.5 L20.5 15.2 C23 14.3 25.5 13.9 28 13.9 C30.5 13.9 33 14.3 35.5 15.2 L46 9.5 L44 20 C46.8 23.6 48 27.5 48 31.4 C48 39.2 39.8 44.5 28 44.5 C16.2 44.5 8 39.2 8 31.4 C8 27.5 9.2 23.6 12 20 Z" />
          {/* Inner ear accents */}
          <path d="M13.2 18.2 L12.3 13.3 L17.2 16" strokeWidth={1.5} opacity={0.75} />
          <path d="M42.8 18.2 L43.7 13.3 L38.8 16" strokeWidth={1.5} opacity={0.75} />
          {/* Eyes */}
          <circle cx="21" cy="28.5" r="1.7" fill="currentColor" stroke="none" />
          <circle cx="35" cy="28.5" r="1.7" fill="currentColor" stroke="none" />
          {/* Nose & cute w-smile */}
          <polygon points="28,32.5 25.8,30.2 30.2,30.2" fill="currentColor" stroke="none" />
          <path d="M25.2 34.2 Q28 36.4 28 34 Q28 36.4 30.8 34.2" strokeWidth={1.7} />
          {/* Whiskers */}
          <line x1="5" y1="29" x2="14.5" y2="30" strokeWidth={1.7} />
          <line x1="5.5" y1="34" x2="14.5" y2="32.5" strokeWidth={1.7} />
          <line x1="51" y1="29" x2="41.5" y2="30" strokeWidth={1.7} />
          <line x1="50.5" y1="34" x2="41.5" y2="32.5" strokeWidth={1.7} />
          {/* Cute tiny cheek heart accent */}
          <path
            d="M36.5 36.2 C36.5 35.1 37.4 34.3 38.4 34.3 C39 34.3 39.6 34.6 39.9 35.1 C40.2 34.6 40.8 34.3 41.4 34.3 C42.4 34.3 43.3 35.1 43.3 36.2 C43.3 37.9 39.9 40 39.9 40 C39.9 40 36.5 37.9 36.5 36.2 Z"
            fill="currentColor"
            stroke="none"
            opacity={0.85}
          />
        </svg>
      </span>
      <span className="brand-wordmark">
        <span className="brand-name">Saigon Purrs</span>
        <span className="brand-tagline">{t.common.subtagline}</span>
      </span>
    </Link>
  );
}
