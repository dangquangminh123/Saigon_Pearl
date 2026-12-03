import type { Locale } from '@/lib/i18n';

export type RescueHeartPosition = 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight';
export type RescueHeartIcon = 'heart' | 'hand-heart' | 'paw' | 'house';

export type RescueHeartStep = {
  id: string;
  order: string;
  position: RescueHeartPosition;
  icon: RescueHeartIcon;
  title: Record<Locale, string>;
  description: Record<Locale, string>;
};

/**
 * Four heartfelt expressions of love, empathy, patience, and sincere devotion
 * toward cats — displayed in the 4-part SVG Heart diagram on Our Story (/about).
 */
export const rescueHeartSteps: readonly RescueHeartStep[] = [
  {
    id: 'gentle-empathy',
    order: '01',
    position: 'topLeft',
    icon: 'heart',
    title: { vi: 'Thấu cảm dịu dàng', en: 'Gentle empathy' },
    description: {
      vi: 'Lắng nghe nỗi sợ và nhu cầu riêng của từng bé bằng sự dịu dàng, ấm áp.',
      en: 'Listen to each cat’s quiet fears and needs with warmth and tenderness.',
    },
  },
  {
    id: 'patient-kindness',
    order: '02',
    position: 'topRight',
    icon: 'hand-heart',
    title: { vi: 'Kiên nhẫn vỗ về', en: 'Patient kindness' },
    description: {
      vi: 'Trao cho mèo khoảng lặng an toàn, chậm rãi chờ bé tự mở lòng tin.',
      en: 'Give shy cats safe space and gentle time to trust at their own pace.',
    },
  },
  {
    id: 'sincere-care',
    order: '03',
    position: 'bottomLeft',
    icon: 'paw',
    title: { vi: 'Chân thành sẻ chia', en: 'Sincere care' },
    description: {
      vi: 'Từ bát nước sạch đến sự chăm nom tử tế, mọi cử chỉ đều xuất phát từ tâm.',
      en: 'From fresh water to attentive care, every gesture comes from the heart.',
    },
  },
  {
    id: 'lasting-warmth',
    order: '04',
    position: 'bottomRight',
    icon: 'house',
    title: { vi: 'Gắn bó trọn lòng', en: 'Lasting warmth' },
    description: {
      vi: 'Trân quý mỗi bé như người bạn nhỏ, đồng hành bền lâu bằng chân tình.',
      en: 'Cherish each cat as a dear companion with steady, heartfelt love.',
    },
  },
] as const;

export const rescueHeartCopy: Record<
  Locale,
  {
    eyebrow: string;
    heading: string;
    diagramLabel: string;
    center: string;
    centerSmall: string;
    mobileMore: string;
  }
> = {
  vi: {
    eyebrow: 'TẤM LÒNG DÀNH CHO LOÀI MÈO',
    heading: 'Bốn điều chân tình nuôi dưỡng tình thương dành cho mỗi bé mèo',
    diagramLabel:
      'Mỗi mảnh ghép của trái tim là một cách bày tỏ sự thấu cảm, dịu dàng và tấm lòng chân thành với những sinh linh bé nhỏ.',
    center: 'Bằng cả trái tim',
    centerSmall: 'Saigon Purrs',
    mobileMore: 'Bốn cách bày tỏ tình thương chân thành dành cho mèo',
  },
  en: {
    eyebrow: 'A HEART FOR EVERY CAT',
    heading: 'Four heartfelt ways we express genuine love and care for cats',
    diagramLabel:
      'Each piece of the heart reflects sincerity, gentle patience, and heartfelt devotion toward every little life.',
    center: 'With all our heart',
    centerSmall: 'Saigon Purrs',
    mobileMore: 'Four heartfelt ways to show love for cats',
  },
};
