export interface SectionSlotSchema {
  slotKey: string;
  labelVi: string;
  labelEn: string;
  hintVi: string;
  defaultUrl: string;
}

export interface PageSectionSchema {
  sectionKey: string;
  titleVi: string;
  descriptionVi: string;
  slots: readonly SectionSlotSchema[];
}

export const HOME_SECTIONS_SCHEMA: readonly PageSectionSchema[] = [
  {
    sectionKey: 'hero',
    titleVi: '1. Ảnh Banner đầu trang chủ',
    descriptionVi: 'Hình nền ngang lớn đầu trang chủ (Mỗi Chiếc Chân Nhỏ Đều Xứng Đáng Có Một Mái Ấm).',
    slots: [
      {
        slotKey: 'banner',
        labelVi: 'Ảnh Banner chính',
        labelEn: 'Hero Banner',
        hintVi: 'Khuyến nghị ảnh ngang tỷ lệ 16:9 hoặc 21:9 rõ nét.',
        defaultUrl: '/images/hero-banner.jpg',
      },
    ],
  },
  {
    sectionKey: 'featured_cats',
    titleVi: '2. Những bé mèo đang tìm mái ấm (4 thẻ mèo)',
    descriptionVi: 'Tùy chỉnh hình ảnh đại diện cho 4 bé mèo nổi bật trên trang chủ.',
    slots: [
      {
        slotKey: 'cat_mochi',
        labelVi: 'Thẻ bé mèo 1 — Mochi',
        labelEn: 'Cat 1 — Mochi',
        hintVi: 'Ảnh chân dung mèo tỉ lệ 4:3 hoặc vuông.',
        defaultUrl: '/images/cat-mochi.webp',
      },
      {
        slotKey: 'cat_sunny',
        labelVi: 'Thẻ bé mèo 2 — Sunny',
        labelEn: 'Cat 2 — Sunny',
        hintVi: 'Ảnh chân dung mèo tỉ lệ 4:3 hoặc vuông.',
        defaultUrl: '/images/cat-sunny.webp',
      },
      {
        slotKey: 'cat_luna',
        labelVi: 'Thẻ bé mèo 3 — Luna',
        labelEn: 'Cat 3 — Luna',
        hintVi: 'Ảnh chân dung mèo tỉ lệ 4:3 hoặc vuông.',
        defaultUrl: '/images/cat-luna.webp',
      },
      {
        slotKey: 'cat_oreo',
        labelVi: 'Thẻ bé mèo 4 — Oreo',
        labelEn: 'Cat 4 — Oreo',
        hintVi: 'Ảnh chân dung mèo tỉ lệ 4:3 hoặc vuông.',
        defaultUrl: '/images/cat-oreo.webp',
      },
    ],
  },
  {
    sectionKey: 'story',
    titleVi: '3. Một cộng đồng nhân ái vì những ngày mai tươi sáng hơn',
    descriptionVi: 'Hình ảnh điểm nhấn trong phần Câu chuyện của chúng tôi ngay trên trang chủ.',
    slots: [
      {
        slotKey: 'story_photo',
        labelVi: 'Ảnh Câu chuyện trang chủ',
        labelEn: 'Homepage Story Photo',
        hintVi: 'Hiển thị trong khung bo cong mềm mại bên trái nội dung Câu chuyện.',
        defaultUrl: '/images/story.webp',
      },
    ],
  },
  {
    sectionKey: 'actions',
    titleVi: '4. Ba thẻ điều hướng cuối trang chủ',
    descriptionVi: 'Hình minh họa cho 3 thẻ dẫn tới Nhận nuôi, Tham gia cùng chúng tôi và Tin tức mới nhất.',
    slots: [
      {
        slotKey: 'action_adopt',
        labelVi: 'Thẻ 1 — Nhận nuôi một bé mèo',
        labelEn: 'Action 1 — Adopt a Cat',
        hintVi: 'Ảnh minh họa bên trái thẻ Nhận nuôi.',
        defaultUrl: '/images/cta-adopt.webp',
      },
      {
        slotKey: 'action_join',
        labelVi: 'Thẻ 2 — Tham gia cùng chúng tôi',
        labelEn: 'Action 2 — Join Our Community',
        hintVi: 'Ảnh minh họa bên trái thẻ Tham gia.',
        defaultUrl: '/images/cta-community.webp',
      },
      {
        slotKey: 'action_news',
        labelVi: 'Thẻ 3 — Tin tức mới nhất',
        labelEn: 'Action 3 — Latest Stories',
        hintVi: 'Ảnh minh họa bên trái thẻ Tin tức.',
        defaultUrl: '/images/cta-news.webp',
      },
    ],
  },
] as const;

export const PAGE_SCHEMAS: Record<string, readonly PageSectionSchema[]> = {
  home: HOME_SECTIONS_SCHEMA,
};
