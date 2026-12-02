import Link from 'next/link';
import { Heart } from 'lucide-react';
import { Brand } from './Brand';
import { navigation } from '@/lib/nav';
import { routeFor, type Locale } from '@/lib/i18n';
import { getDictionary } from '@/lib/dictionaries';

function InstagramIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function FacebookIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" stroke="none">
      <path d="M15.2 4.5h2.6V1h-3.1C11.4 1 9.8 2.9 9.8 6.1v2.6H7v3.6h2.8V23h3.9V12.3h3.1l.6-3.6h-3.7V6.4c0-1.1.4-1.9 1.5-1.9z" />
    </svg>
  );
}

function YoutubeIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" stroke="none">
      <path d="M21.8 7.2a2.7 2.7 0 0 0-1.9-1.9C18.2 4.8 12 4.8 12 4.8s-6.2 0-7.9.5a2.7 2.7 0 0 0-1.9 1.9C1.8 8.9 1.8 12 1.8 12s0 3.1.4 4.8a2.7 2.7 0 0 0 1.9 1.9c1.7.5 7.9.5 7.9.5s6.2 0 7.9-.5a2.7 2.7 0 0 0 1.9-1.9c.4-1.7.4-4.8.4-4.8s0-3.1-.4-4.8zM10 15.3V8.7L15.6 12 10 15.3z" />
    </svg>
  );
}

function BotanicalCorner({ flip = false }: { flip?: boolean }) {
  return (
    <svg
      className={`footer-botanical ${flip ? 'footer-botanical-right' : 'footer-botanical-left'}`}
      viewBox="0 0 88 120"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 118 C18 88, 32 62, 54 32" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M22 92 C8 82, 6 66, 18 56 C28 66, 30 82, 22 92 Z" opacity="0.85" />
      <path d="M31 74 C45 68, 56 75, 58 88 C44 90, 34 84, 31 74 Z" opacity="0.75" />
      <path d="M38 56 C24 44, 24 28, 36 18 C46 30, 46 46, 38 56 Z" opacity="0.85" />
      <path d="M46 42 C60 36, 70 42, 74 54 C60 56, 50 50, 46 42 Z" opacity="0.7" />
      <path d="M52 34 C54 20, 64 10, 76 8 C74 22, 64 32, 52 34 Z" opacity="0.8" />
    </svg>
  );
}

export function SiteFooter({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  const footerNav = navigation.filter((item) => item.key !== 'support' && item.key !== 'cats');

  return (
    <footer className="site-footer">
      <BotanicalCorner />
      <BotanicalCorner flip />
      <div className="container footer-top-row">
        <Brand locale={locale} />
        <nav className="footer-nav" aria-label={locale === 'vi' ? 'Điều hướng chân trang' : 'Footer navigation'}>
          {footerNav.map(({ key, path }) => (
            <Link key={key} href={routeFor(locale, path)} className={`footer-nav-link ${key === 'home' ? 'is-home' : ''}`}>
              {t.nav[key]}
            </Link>
          ))}
        </nav>
        <div className="footer-socials" aria-label="Social links">
          <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="social-icon-btn" aria-label="Instagram">
            <InstagramIcon size={17} />
          </a>
          <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" className="social-icon-btn" aria-label="Facebook">
            <FacebookIcon size={16} />
          </a>
          <a href="https://youtube.com" target="_blank" rel="noopener noreferrer" className="social-icon-btn" aria-label="Youtube">
            <YoutubeIcon size={17} />
          </a>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© 2024 Saigon Purrs. {t.common.copyright}</span>
        <div className="footer-quote">
          <span>
            {locale === 'vi' ? 'Những con người tử tế. Những chú mèo hạnh phúc hơn.' : 'Kind people. Happier cats.'}
          </span>
          <span className="footer-quote-strong">
            {locale === 'vi' ? 'Một Saigon Purrs tốt đẹp hơn.' : 'A better Saigon Purrs.'}
            <Heart size={13} fill="currentColor" aria-hidden="true" className="footer-heart-icon" />
          </span>
        </div>
      </div>
    </footer>
  );
}
