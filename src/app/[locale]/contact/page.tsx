import type { Metadata } from 'next';
import { Mail, ShieldCheck } from 'lucide-react';
import { notFound } from 'next/navigation';
import { isLocale } from '@/lib/i18n';
import { getDictionary } from '@/lib/dictionaries';
import { contactEmail, pageMetadata } from '@/lib/site';
import { PageIntro } from '@/components/Ui';
import { ContactForm } from '@/components/ContactForm';
import { EditorialReveal } from '@/components/motion/EditorialMotion';

function FacebookIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true">
      <path d="M14.8 4.5h2.6V1h-3.1C11 1 9.4 2.9 9.4 6.1v2.6H6.6v3.6h2.8V23h3.9V12.3h3.1l.6-3.6h-3.7V6.4c0-1.1.4-1.9 1.5-1.9z" />
    </svg>
  );
}

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params; if (!isLocale(locale)) notFound(); const t = getDictionary(locale);
  return pageMetadata(locale, '/contact', t.meta.contact[0], t.meta.contact[1]);
}
export default async function ContactPage({ params }: Props) {
  const { locale } = await params; if (!isLocale(locale)) notFound(); const t = getDictionary(locale);
  const gmailHref = contactEmail ? `mailto:${contactEmail}` : 'mailto:saigonpurrs@gmail.com';
  return (
    <>
      <PageIntro eyebrow={t.contact.eyebrow} title={t.contact.title} description={t.contact.description} />
      <section className="page-content">
        <div className="container contact-layout">
          <ContactForm locale={locale} />
          <EditorialReveal delay={0.08} y={18}>
            <aside className="contact-aside sp-sheen-surface">
              <ShieldCheck size={44} strokeWidth={1.35} aria-hidden="true" />
              <h2>{t.contact.locationTitle}</h2>
              <p>{t.contact.locationDesc}</p>
              <div className="footer-socials" style={{ marginTop: 24 }} aria-label="Online contact links">
                <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" className="social-icon-btn" aria-label="Facebook">
                  <FacebookIcon size={16} />
                </a>
                <a href={gmailHref} className="social-icon-btn" aria-label="Gmail">
                  <Mail size={16} strokeWidth={2} />
                </a>
              </div>
            </aside>
          </EditorialReveal>
        </div>
      </section>
    </>
  );
}
