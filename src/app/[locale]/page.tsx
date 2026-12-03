import Image from 'next/image';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowRight, Heart, PawPrint } from 'lucide-react';
import { notFound } from 'next/navigation';
import { isLocale, routeFor, type Locale } from '@/lib/i18n';
import { getDictionary } from '@/lib/dictionaries';
import { pageMetadata } from '@/lib/site';
import { fetchPublicHomeContent, resolveSafeNextImageSrc } from '@/lib/api/server';
import { cats } from '@/data/cats';
import { CatCard } from '@/components/CatCard';
import { ButtonLink, SectionIntro } from '@/components/Ui';
import { FindHomeIcon, CommunityIcon } from '@/components/PillarIcons';
import { HomeCommunityWheel } from '@/components/sections/HomeCommunityWheel/HomeCommunityWheel';
import { EditorialReveal, FloatingBadge } from '@/components/motion/EditorialMotion';
import { CountUpStat } from '@/components/motion/ShapeMotion';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(valueOrEmpty(locale))) notFound();
  const validLocale = locale as Locale;
  const t = getDictionary(validLocale);
  return pageMetadata(validLocale, '', t.meta.home[0], t.meta.home[1]);
}

function valueOrEmpty(val: string) {
  return val;
}

function SolidPawIcon() {
  return (
    <svg width="36" height="36" viewBox="0 0 36 36" fill="currentColor" aria-hidden="true">
      <ellipse cx="10" cy="13.5" rx="3.1" ry="4.1" transform="rotate(-18 10 13.5)" />
      <ellipse cx="15.3" cy="9.5" rx="3" ry="4.2" transform="rotate(-6 15.3 9.5)" />
      <ellipse cx="21.2" cy="9.5" rx="3" ry="4.2" transform="rotate(6 21.2 9.5)" />
      <ellipse cx="26.4" cy="13.5" rx="3.1" ry="4.1" transform="rotate(18 26.4 13.5)" />
      <path d="M18.2 16.2 C13.5 16.2 9.8 20.4 9.8 24.4 C9.8 27.3 12.1 29 14.8 28.4 C16.2 28.1 17.2 27.6 18.2 27.6 C19.2 27.6 20.2 28.1 21.6 28.4 C24.3 29 26.6 27.3 26.6 24.4 C26.6 20.4 22.9 16.2 18.2 16.2 Z" />
    </svg>
  );
}

function SolidHomeIcon() {
  return (
    <svg width="36" height="36" viewBox="0 0 36 36" fill="currentColor" aria-hidden="true">
      <path d="M18 6.5 L5.5 17.2 C4.9 17.7 5.2 18.7 6 18.7 H9.2 V29.2 C9.2 30 9.8 30.6 10.6 30.6 H15.5 V23.2 C15.5 22.4 16.1 21.8 16.9 21.8 H19.1 C19.9 21.8 20.5 22.4 20.5 23.2 V30.6 H25.4 C26.2 30.6 26.8 30 26.8 29.2 V18.7 H30 C30.8 18.7 31.1 17.7 30.5 17.2 L26.5 13.8 V8.8 C26.5 8.2 26 7.8 25.5 7.8 H23.5 C23 7.8 22.5 8.2 22.5 8.8 V10.4 L18 6.5 Z" />
    </svg>
  );
}

function SolidUsersIcon() {
  return (
    <svg width="38" height="36" viewBox="0 0 40 36" fill="currentColor" aria-hidden="true">
      <circle cx="20" cy="12" r="4.8" />
      <path d="M11.8 28.5 C11.8 23.2 15.3 19.8 20 19.8 C24.7 19.8 28.2 23.2 28.2 28.5 Z" />
      <circle cx="9.8" cy="14.8" r="3.7" opacity="0.82" />
      <path d="M3.5 28.5 C3.5 24.4 6.1 21.8 9.8 21.8 C11.3 21.8 12.6 22.3 13.6 23.1 C11.9 24.6 10.9 26.5 10.7 28.5 Z" opacity="0.82" />
      <circle cx="30.2" cy="14.8" r="3.7" opacity="0.82" />
      <path d="M36.5 28.5 C36.5 24.4 33.9 21.8 30.2 21.8 C28.7 21.8 27.4 22.3 26.4 23.1 C28.1 24.6 29.1 26.5 29.3 28.5 Z" opacity="0.82" />
    </svg>
  );
}

export default async function HomePage({ params }: Props) {
  const { locale: value } = await params;
  if (!isLocale(value)) notFound();
  const locale: Locale = value;
  const t = getDictionary(locale);
  const dynamicHome = await fetchPublicHomeContent();

  const heroBannerSrc = resolveSafeNextImageSrc(
    dynamicHome?.hero?.slots?.banner,
    '/images/hero-banner.jpg',
  );
  const storyPhotoSrc = resolveSafeNextImageSrc(
    dynamicHome?.story?.slots?.story_photo,
    '/images/story.webp',
  );
  const catSlotMap: Record<string, string | undefined> = {
    mochi: dynamicHome?.featured_cats?.slots?.cat_mochi,
    sunny: dynamicHome?.featured_cats?.slots?.cat_sunny,
    luna: dynamicHome?.featured_cats?.slots?.cat_luna,
    oreo: dynamicHome?.featured_cats?.slots?.cat_oreo,
  };

  const pillarIcons = [FindHomeIcon, CommunityIcon];

  const actions = [
    {
      path: '/adopt',
      image: resolveSafeNextImageSrc(
        dynamicHome?.actions?.slots?.action_adopt,
        '/images/cta-adopt.webp',
      ),
    },
    {
      path: '/get-involved',
      image: resolveSafeNextImageSrc(
        dynamicHome?.actions?.slots?.action_join,
        '/images/cta-community.webp',
      ),
    },
    {
      path: '/news',
      image: resolveSafeNextImageSrc(
        dynamicHome?.actions?.slots?.action_news,
        '/images/cta-news.webp',
      ),
    },
  ];

  return (
    <>
      {/* 1. Hero Section */}
      <section className="hero">
        <div className="hero-photo">
          <Image
            src={heroBannerSrc}
            alt={locale === 'vi' ? 'Ảnh minh họa một bé mèo mướp đang nằm nghỉ trên thành gỗ ngoài trời' : 'Illustrative photo of a relaxed tabby cat resting on a wooden rail outdoors'}
            fill
            priority
            sizes="100vw"
            unoptimized={heroBannerSrc.startsWith('/backend/')}
            className="cover-image hero-banner-img"
          />
        </div>

        <div className="container hero-inner">
          <div className="hero-copy">
            <EditorialReveal delay={0.02} y={18}>
              <p className="eyebrow hero-eyebrow">{t.home.eyebrow}</p>
            </EditorialReveal>
            <EditorialReveal delay={0.08} y={24}>
              <h1 className="display-heading">
                <span>{t.home.heroTitleA}</span>
                <span>{t.home.heroTitleB}</span>
                <span className="hero-title-highlight">
                  {t.home.heroTitleC}
                  <Heart size={30} fill="currentColor" className="hero-heart-inline" aria-hidden="true" />
                </span>
              </h1>
            </EditorialReveal>
            <EditorialReveal delay={0.14} y={20}>
              <p className="hero-description">{t.home.heroDesc}</p>
            </EditorialReveal>
            <EditorialReveal delay={0.2} y={18}>
              <div className="hero-buttons">
                <ButtonLink
                  href={routeFor(locale, '/cats')}
                  variant="primary"
                  icon={<Heart size={15} fill="currentColor" />}
                >
                  {t.home.heroPrimary}
                </ButtonLink>
                <ButtonLink href={routeFor(locale, '/get-involved')} variant="outline">
                  {t.home.heroSecondary}
                </ButtonLink>
              </div>
            </EditorialReveal>
          </div>
        </div>

        {/* Handwritten Callout Script anchored in the far-right dark foliage zone (matching mockup) */}
        <FloatingBadge className="hero-script-note">
          <div className="hero-script-inner">
            {locale === 'vi' ? (
              <p className="hero-script-lines">
                <span>Cùng nhau</span>
                <span>vì một cộng đồng</span>
                <span>hạnh phúc hơn</span>
                <span>cho những</span>
                <span>chú mèo</span>
                <span>Saigon Purrs!</span>
              </p>
            ) : (
              <p className="hero-script-lines">
                <span>Together</span>
                <span>for a happier</span>
                <span>community</span>
                <span>for the cats of</span>
                <span>Saigon Purrs!</span>
              </p>
            )}
            <Heart size={28} fill="currentColor" className="hero-script-heart" aria-hidden="true" />
          </div>
        </FloatingBadge>
      </section>

      {/* 2. Two Core Pillars (Find a Home & Community) */}
      <section className="pillars-section" aria-label={locale === 'vi' ? 'Giá trị cộng đồng' : 'Community pillars'}>
        <div className="container pillars-grid">
          {t.home.pillars.map((item, index) => {
            const Icon = pillarIcons[index];
            const pillarLinks = ['/adopt', '/about'];
            return (
              <EditorialReveal key={item.title} delay={index * 0.07} y={22} className="pillar-cell">
                <Link
                  href={routeFor(locale, pillarLinks[index])}
                  className="pillar"
                  aria-label={`${item.title}: ${item.description}`}
                >
                  <div className="pillar-illustration" aria-hidden="true">
                    <Icon className="pillar-svg" width={62} height={62} />
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </Link>
              </EditorialReveal>
            );
          })}
        </div>
      </section>

      {/* 3. Meet the Cats */}
      <section className="cats-home-section">
        <div className="container">
          <EditorialReveal y={20}>
            <SectionIntro
              title={t.home.catsTitle}
              eyebrow={t.home.catsEyebrow}
              eyebrowPosition="below"
              action={{
                href: routeFor(locale, '/cats'),
                label: locale === 'vi' ? 'Xem tất cả các bé mèo' : 'View all cats',
              }}
            />
          </EditorialReveal>
          <div className="cat-grid">
            {cats.map((cat, idx) => {
              const resolvedCatImage = resolveSafeNextImageSrc(
                catSlotMap[cat.slug],
                cat.image,
              );
              return (
                <EditorialReveal key={cat.slug} delay={idx * 0.07} y={24}>
                  <CatCard cat={{ ...cat, image: resolvedCatImage }} locale={locale} />
                </EditorialReveal>
              );
            })}
          </div>
        </div>
        {/* Subtle organic wave transition into Our Story matching mockup */}
        <div className="cats-wave-bottom" aria-hidden="true">
          <svg viewBox="0 0 1440 48" preserveAspectRatio="none">
            <path d="M0,28 C280,54 560,0 920,22 C1160,36 1320,24 1440,12 L1440,48 L0,48 Z" fill="#FAF6F0" />
          </svg>
        </div>
      </section>

      {/* 4. Our Story */}
      <section className="story-section">
        <div className="container story-grid">
          <EditorialReveal className="story-photo-wrapper" y={24}>
            {/* Soft botanical peach leaves at top-left matching mockup */}
            <div className="story-leaf-deco" aria-hidden="true">
              <svg width="86" height="86" viewBox="0 0 86 86" fill="none">
                <path d="M18 72 C24 50, 38 30, 62 14" stroke="#E59A6F" strokeWidth="2.2" strokeLinecap="round" />
                <path d="M25 56 C10 48, 8 32, 20 22 C31 32, 33 48, 25 56 Z" fill="#F2B48E" />
                <path d="M36 44 C50 38, 62 44, 66 56 C52 59, 40 53, 36 44 Z" fill="#E89D72" opacity="0.88" />
                <path d="M44 30 C32 20, 34 8, 46 4 C54 14, 52 24, 44 30 Z" fill="#F2B48E" opacity="0.92" />
              </svg>
            </div>
            <div className="story-photo">
              <Image
                src={storyPhotoSrc}
                alt={locale === 'vi' ? 'Ảnh minh họa hai chú mèo bên cây xanh' : 'Illustrative photo of two cats in greenery'}
                fill
                sizes="(max-width: 768px) 94vw, 44vw"
                unoptimized={storyPhotoSrc.startsWith('/backend/')}
                className="story-blob-image"
              />
            </div>
          </EditorialReveal>

          <EditorialReveal className="story-copy" delay={0.08} y={24}>
            <p className="eyebrow story-eyebrow">{t.home.storyEyebrow}</p>
            <h2 className="story-heading">{t.home.storyTitle}</h2>
            <p className="story-paragraph">{t.home.storyP1}</p>
            {t.home.storyP2 && <p className="story-paragraph">{t.home.storyP2}</p>}
            <div className="story-action-row">
              <ButtonLink href={routeFor(locale, '/about')} variant="outline" arrow={true}>
                {t.home.storyButton}
              </ButtonLink>
            </div>
          </EditorialReveal>

          {/* Handwritten Blush Cloud Badge + Paw Prints on Right (matching mockup) */}
          <FloatingBadge className="story-callout-wrap">
            <div className="story-callout-blob">
              {locale === 'vi' ? (
                <p className="story-callout-script">
                  <span>Những</span>
                  <span>hành động nhỏ</span>
                  <span>tạo nên</span>
                  <span>thay đổi lớn</span>
                </p>
              ) : (
                <p className="story-callout-script">
                  <span>Small</span>
                  <span>actions</span>
                  <span>create big</span>
                  <span>change</span>
                </p>
              )}
              <Heart size={16} fill="currentColor" className="story-callout-heart" aria-hidden="true" />
            </div>
            <div className="story-callout-paws" aria-hidden="true">
              <PawPrint size={24} fill="currentColor" className="paw-top" />
              <PawPrint size={22} fill="currentColor" className="paw-bottom" />
            </div>
          </FloatingBadge>
        </div>
      </section>

      {/* 5. Impact Counter Bar */}
      <section className="impact-section">
        <div className="container impact-grid">
          <EditorialReveal className="impact-head" y={18}>
            {locale === 'vi' ? (
              <span>
                Cùng nhau
                <br />
                tạo nên sự thay đổi{' '}
                <Heart size={18} fill="currentColor" aria-hidden="true" className="impact-heart" />
              </span>
            ) : (
              <span>
                Making a
                <br />
                difference together{' '}
                <Heart size={18} fill="currentColor" aria-hidden="true" className="impact-heart" />
              </span>
            )}
          </EditorialReveal>

          {/* 1. PawPrint */}
          <EditorialReveal className="impact-item" delay={0.05} y={18}>
            <div className="impact-solid-icon icon-olive">
              <SolidPawIcon />
            </div>
            <div className="impact-info">
              <h3><CountUpStat value={t.home.impact[0].title} /></h3>
              <p>{t.home.impact[0].description}</p>
            </div>
          </EditorialReveal>

          {/* 2. House */}
          <EditorialReveal className="impact-item" delay={0.1} y={18}>
            <div className="impact-solid-icon icon-olive">
              <SolidHomeIcon />
            </div>
            <div className="impact-info">
              <h3><CountUpStat value={t.home.impact[1].title} /></h3>
              <p>{t.home.impact[1].description}</p>
            </div>
          </EditorialReveal>

          {/* 3. Heart */}
          <EditorialReveal className="impact-item" delay={0.15} y={18}>
            <div className="impact-solid-icon icon-coral">
              <Heart size={34} fill="currentColor" strokeWidth={0} aria-hidden="true" />
            </div>
            <div className="impact-info">
              <h3><CountUpStat value={t.home.impact[2].title} /></h3>
              <p>{t.home.impact[2].description}</p>
            </div>
          </EditorialReveal>

          {/* 4. UsersRound */}
          <EditorialReveal className="impact-item" delay={0.2} y={18}>
            <div className="impact-solid-icon icon-forest">
              <SolidUsersIcon />
            </div>
            <div className="impact-info">
              <h3 className="impact-community-title">{t.home.impact[3].title}</h3>
              <p>{t.home.impact[3].description}</p>
            </div>
          </EditorialReveal>
        </div>
      </section>

      {/* 6. Four Horizontal Action Cards */}
      <section className="action-section">
        <div className="container">
          <div className="action-grid">
            {t.home.actions.map((item, index) => (
              <EditorialReveal key={item.title} delay={index * 0.05} y={14}>
                <Link
                  className="action-card sp-sheen-surface"
                  href={routeFor(locale, actions[index].path)}
                  aria-label={`${item.title}: ${item.cta}`}
                >
                  <div className="action-image">
                    <Image
                      src={actions[index].image}
                      alt={locale === 'vi' ? 'Hình ảnh mèo minh họa' : 'Illustrative cat photo'}
                      fill
                      sizes="(max-width: 600px) 42vw, (max-width: 1040px) 24vw, 14vw"
                      unoptimized={actions[index].image.startsWith('/backend/')}
                      className="cover-image"
                    />
                  </div>
                  <div className="action-copy">
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                    <span className="action-circle" aria-hidden="true">
                      <ArrowRight size={16} strokeWidth={2.5} />
                    </span>
                  </div>
                </Link>
              </EditorialReveal>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Preserved 8-petal community wheel — shape-layer-mask section centered right before footer */}
      <HomeCommunityWheel locale={locale} />
    </>
  );
}
