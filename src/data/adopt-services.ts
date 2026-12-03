export interface AdoptServiceItem {
  id: string;
  category: 'medical' | 'support';
  tag: string;
  title: string;
  iconName: 'Stethoscope' | 'ShieldCheck' | 'FileCheck';
  image: string;
  shortDesc: string;
  badgeText: string;
  fullDetails: {
    overview: string;
    highlights: string[];
    commitment: string;
    tips: string;
  };
}

export interface AdoptStep {
  step: string;
  title: string;
  desc: string;
  iconName: 'FileText' | 'MessageCircleHeart' | 'HomeCheck' | 'HeartHandshake';
}

export interface AdoptFaq {
  q: string;
  a: string;
}

export interface AdoptContent {
  meta: {
    title: string;
    description: string;
  };
  hero: {
    breadcrumbHome: string;
    breadcrumbCurrent: string;
    badge: string;
    title: string;
    subtitle: string;
    stats: {
      value: string;
      label: string;
    }[];
  };
  filterTabs: {
    id: string;
    label: string;
  }[];
  services: AdoptServiceItem[];
  processSection: {
    eyebrow: string;
    title: string;
    subtitle: string;
    steps: AdoptStep[];
  };
  requirements: {
    eyebrow: string;
    title: string;
    desc: string;
    items: {
      title: string;
      desc: string;
    }[];
  };
  subscribe: {
    badge: string;
    title: string;
    description: string;
    namePlaceholder: string;
    contactPlaceholder: string;
    preferencePlaceholder: string;
    preferences: string[];
    submitButton: string;
    successMessage: string;
    copyButton: string;
    copiedLabel: string;
    editButton: string;
    note: string;
  };
  faqSection: {
    eyebrow: string;
    title: string;
    faqs: AdoptFaq[];
  };
  ctaBottom: {
    title: string;
    desc: string;
    browseCatsBtn: string;
    contactBtn: string;
  };
}

export const adoptServicesVi: AdoptContent = {
  meta: {
    title: 'Dịch Vụ & Kết Nối Nhận Nuôi Mèo Saigon Purrs',
    description: 'Quy trình kết nối nhận nuôi mèo hoang tại Saigon Purrs: phi lợi nhuận, minh bạch, kiểm tra y tế và đồng hành trọn đời cùng người nhận nuôi.',
  },
  hero: {
    breadcrumbHome: 'Trang chủ',
    breadcrumbCurrent: 'Nhận nuôi',
    badge: 'Dự án Cứu Hộ Phi Lợi Nhuận — Cộng Đồng Saigon Purrs',
    title: 'Dịch Vụ & Kết Nối Nhận Nuôi Mèo',
    subtitle: 'Mỗi bé mèo được giải cứu bởi cộng đồng Saigon Purrs đều xứng đáng có một cơ hội thứ hai để sống khỏe mạnh, an toàn và được yêu thương trong một mái ấm trọn đời.',
    stats: [
      { value: '50+', label: 'Bé mèo đã có mái ấm' },
      { value: '100%', label: 'Được tiêm phòng & triệt sản' },
      { value: '0 VNĐ', label: 'Chi phí nhận nuôi' },
      { value: '24/7', label: 'Cộng đồng đồng hành trọn đời' },
    ],
  },
  filterTabs: [
    { id: 'all', label: 'Tất cả chương trình' },
    { id: 'medical', label: 'Y tế & Triệt sản' },
    { id: 'support', label: 'Hỗ trợ & Hậu nhận nuôi' },
  ],
  services: [
    {
      id: 'medical-clearance',
      category: 'medical',
      tag: 'Sức khỏe ban đầu',
      title: 'Kiểm Tra Y Tế\n& Tiệt Trùng Toàn Diện',
      iconName: 'Stethoscope',
      image: '/images/cat-sunny.webp',
      badgeText: '100% Khỏe mạnh',
      shortDesc: '100% các bé mèo được bác sĩ thú y thăm khám kỹ lưỡng, xét nghiệm bệnh truyền nhiễm, tẩy giun sán và tiêm ngừa trước khi về nhà mới.',
      fullDetails: {
        overview: 'Mỗi bé mèo khi được cứu hộ từ bụi cây hay hầm xe Saigon Purrs đều được đưa thẳng tới phòng khám thú y đối tác để cách ly kiểm dịch, chữa trị triệt để các bệnh ngoài da và hô hấp.',
        highlights: [
          'Xét nghiệm nhanh FPV (giảm bạch cầu), FeLV (ung thư bạch cầu) và FIV (suy giảm miễn dịch).',
          'Tẩy sạch ve rận, bọ chét bằng thuốc nhỏ gáy định kỳ và xổ giun sán đường ruột.',
          'Cấp sổ theo dõi sức khỏe có chữ ký và mộc xác nhận từ bác sĩ thú y phụ trách.',
        ],
        commitment: 'Bàn giao đầy đủ hồ sơ bệnh án và lịch sử điều trị rõ ràng, minh bạch cho người nhận nuôi.',
        tips: 'Người nhận nuôi được hướng dẫn tiếp tục theo dõi các mốc tái tiêm phòng định kỳ hàng năm.',
      },
    },
    {
      id: 'humane-tnr',
      category: 'medical',
      tag: 'Bảo vệ nhân đạo',
      title: 'Triệt Sản Nhân Đạo\n& Tiêm Phòng Dại',
      iconName: 'ShieldCheck',
      image: '/images/cat-luna.webp',
      badgeText: 'Kiểm soát nhân đạo',
      shortDesc: 'Cam kết triệt sản tất cả mèo đến tuổi trước khi về nhà mới, giúp bé sống thọ hơn, loại bỏ hành vi kêu gào và nguy cơ bỏ nhà đi.',
      fullDetails: {
        overview: 'Triệt sản là cốt lõi của chương trình cứu hộ nhân đạo tại Saigon Purrs nhằm chấm dứt vòng lặp sinh sản vô gia cư và bảo vệ sức khỏe cho chính bé mèo.',
        highlights: [
          'Thực hiện bởi bác sĩ ngoại khoa nhiều kinh nghiệm với đường mổ thẩm mỹ, hạn chế đau đớn.',
          'Hỗ trợ chăm sóc hậu phẫu 5-7 ngày đến khi vết thương lành hẳn mới bàn giao.',
          'Tiêm vắc xin phòng dại và gắn chip/vòng cổ nhận diện nếu gia đình có nhu cầu.',
        ],
        commitment: 'Nếu bé mèo nhận nuôi còn quá nhỏ (dưới 5 tháng), chúng tôi sẽ bảo trợ chi phí triệt sản khi bé đủ tuổi.',
        tips: 'Mèo sau triệt sản sẽ ngoan hơn, không đánh dấu lãnh thổ bằng nước tiểu và sống hòa thuận hơn.',
      },
    },
    {
      id: 'transparent-agreement',
      category: 'support',
      tag: 'Trách nhiệm cam kết',
      title: 'Hợp Đồng Nhận Nuôi\n& Cam Kết Minh Bạch',
      iconName: 'FileCheck',
      image: '/images/story.webp',
      badgeText: 'Minh bạch 100%',
      shortDesc: 'Quy trình giấy tờ rõ ràng, bảo vệ tối đa quyền được an toàn của bé mèo và xác lập trách nhiệm bền vững giữa hai bên.',
      fullDetails: {
        overview: 'Hợp đồng nhận nuôi phi thương mại nhằm khẳng định trách nhiệm nhân đạo: cam kết làm lưới an toàn ban công, không thả rông, không bán lại và cho phép cứu hộ nhận lại nếu hoàn cảnh gia đình thay đổi bất khả kháng.',
        highlights: [
          'Không phát sinh bất kỳ khoản phí thương mại nào đối với việc nhận nuôi.',
          'Quy định rõ ràng về an toàn ban công / cửa sổ căn hộ cao tầng tại TP.HCM.',
          'Quyền được hỗ trợ trọn đời: nếu người nhận nuôi gặp biến cố không thể tiếp tục chăm sóc, nhóm sẽ nhận lại bé mà không phán xét.',
        ],
        commitment: 'Mọi hoạt động đều vì lợi ích cao nhất của bé mèo, minh bạch trước cộng đồng.',
        tips: 'Chuẩn bị trước ảnh chụp ban công đã có lưới bảo vệ để hồ sơ nhận nuôi được duyệt nhanh chóng.',
      },
    },
  ],
  processSection: {
    eyebrow: 'Các bước thực hiện',
    title: 'Quy Trình Nhận Nuôi 4 Bước Đơn Giản',
    subtitle: 'Chúng tôi tinh gọn các bước đăng ký để việc đón một thành viên mới về nhà trở nên ấm áp, an toàn và thuận tiện nhất cho bạn.',
    steps: [
      {
        step: '01',
        title: 'Tìm hiểu & Đăng ký',
        desc: 'Xem danh sách các bé mèo đang tìm mái ấm, đọc kỹ thông tin tính cách và điền biểu mẫu đăng ký nhận nuôi online.',
        iconName: 'FileText',
      },
      {
        step: '02',
        title: 'Trò chuyện & Ghé thăm',
        desc: 'Tình nguyện viên liên hệ trò chuyện thân mật, sắp xếp buổi ghé thăm trực tiếp để bạn và bé mèo làm quen với nhau.',
        iconName: 'MessageCircleHeart',
      },
      {
        step: '03',
        title: 'Chuẩn bị nhà & Đón bé',
        desc: 'Kiểm tra lưới an toàn ban công, sắm chậu cát, bát ăn và nhóm cứu hộ sẽ bàn giao bé tận nhà cùng gói quà khởi đầu.',
        iconName: 'HomeCheck',
      },
      {
        step: '04',
        title: 'Đồng hành & Cập nhật',
        desc: 'Gia nhập cộng đồng Zalo cư dân, nhận tư vấn chăm sóc trọn đời và cùng chia sẻ những thước ảnh đáng yêu của bé.',
        iconName: 'HeartHandshake',
      },
    ],
  },
  requirements: {
    eyebrow: 'Tiêu chuẩn an toàn',
    title: 'Cam Kết Vàng Vì Sự An Toàn Của Bé',
    desc: 'Để đảm bảo bé mèo có được một cuộc đời bình yên và không lặp lại bi kịch bị bỏ rơi, chúng tôi có 4 tiêu chuẩn bắt buộc:',
    items: [
      {
        title: '1. An toàn ban công & cửa sổ',
        desc: 'Các căn hộ cao tầng bắt buộc phải có lưới an toàn hoặc khung chắn cửa sổ kiên cố để ngăn ngừa tuyệt đối nguy cơ mèo ngã từ trên cao.',
      },
      {
        title: '2. Nuôi hoàn toàn trong nhà (Indoor only)',
        desc: 'Không thả rông bé ra hành lang chung hoặc đường phố để tránh tai nạn giao thông, thất lạc hoặc nhiễm bệnh truyền nhiễm từ mèo hoang.',
      },
      {
        title: '3. Cam kết triệt sản & tiêm phòng',
        desc: 'Đưa bé đi tiêm phòng định kỳ hàng năm và cam kết triệt sản khi đến tuổi (được dự án hỗ trợ chi phí nếu cần).',
      },
      {
        title: '4. Yêu thương và không bỏ rơi',
        desc: 'Xem bé như một thành viên trong gia đình. Nếu có biến cố bắt buộc không thể nuôi tiếp, cam kết liên hệ để nhóm đón bé trở lại.',
      },
    ],
  },
  subscribe: {
    badge: 'Đăng Ký Tư Vấn',
    title: 'Soạn Thông Tin Đăng Ký Nhận Nuôi / Foster',
    description: 'Nhập thông tin bên dưới để chuẩn bị nội dung đăng ký ngay trên trình duyệt của bạn trước khi gửi qua kênh liên hệ chính thức của nhóm.',
    namePlaceholder: 'Họ và tên của bạn',
    contactPlaceholder: 'Số điện thoại / Zalo hoặc Email',
    preferencePlaceholder: 'Nhu cầu của bạn (nhận nuôi)',
    preferences: [
      'Muốn nhận nuôi mèo con (dưới 6 tháng)',
      'Muốn nhận nuôi mèo trưởng thành (ngoan, điềm tĩnh)',
    ],
    submitButton: 'Soạn Nội Dung Đăng Ký',
    successMessage: 'Bạn đã hoàn tất biểu mẫu trên trình duyệt; thông tin CHƯA được tự động gửi hoặc lưu lên máy chủ. Vui lòng sao chép nội dung bên dưới hoặc gửi qua ứng dụng email khi kênh tiếp nhận chính thức được công bố.',
    copyButton: 'Sao chép nội dung đã tạo',
    copiedLabel: 'Đã sao chép vào bộ nhớ tạm',
    editButton: 'Chỉnh sửa lại thông tin',
    note: 'Dự án phi lợi nhuận 100%. Thông tin bạn nhập chỉ dùng để soạn nội dung ngay trên trình duyệt của bạn; website hiện không tự động thu thập hay lưu trữ dữ liệu cá nhân trên máy chủ.',
  },
  faqSection: {
    eyebrow: 'Hỏi đáp nhanh',
    title: 'Những Câu Hỏi Thường Gặp Về Nhận Nuôi',
    faqs: [
      {
        q: 'Nhận nuôi mèo tại Saigon Purrs có mất phí không?',
        a: 'Hoàn toàn KHÔNG mất phí mua bán mèo. Dự án hoạt động 100% phi lợi nhuận vì phúc lợi động vật. Chi phí cứu hộ, khám bệnh và triệt sản ban đầu đều do quỹ cư dân và mạnh thường quân tài trợ.',
      },
      {
        q: 'Tôi ở các quận khác trong TP.HCM thì có được nhận nuôi không?',
        a: 'ĐƯỢC. Chúng tôi chào đón tất cả các gia đình và bạn trẻ có tình yêu thương tại TP.HCM và các khu vực lân cận, miễn là bạn đáp ứng được tiêu chí an toàn (lưới ban công, nuôi trong nhà, cam kết yêu thương).',
      },
      {
        q: 'Nếu mèo mới về nhà không hòa thuận với thú cưng cũ thì làm sao?',
        a: 'Đội ngũ cứu hộ sẽ hướng dẫn bạn phương pháp cách ly 2 tuần đầu và kỹ thuật tráo mùi hương để làm quen từng bước. Nếu sau 1 tháng thử thách bé thực sự không thể hòa nhập, nhóm sẽ nhận lại bé và tìm phương án phù hợp hơn.',
      },
      {
        q: 'Tôi chưa từng nuôi mèo bao giờ, có được nhận nuôi không?',
        a: 'Hoàn toàn được! Nhóm sẽ ưu tiên ghép đôi cho bạn một bé mèo tính cách thân thiện, quấn người, dễ gần, đồng thời hướng dẫn bạn toàn bộ kiến thức từ cách chọn cát, thức ăn đến cách chơi đùa với bé.',
      },
    ],
  },
  ctaBottom: {
    title: 'Bạn Đã Sẵn Sàng Mở Lòng Đón Một Bé Mèo?',
    desc: 'Hãy ghé xem danh sách các bé mèo đáng yêu đang nóng lòng chờ đợi mái ấm gia đình đầu tiên của cuộc đời mình.',
    browseCatsBtn: 'Xem Danh Sách Các Bé Mèo',
    contactBtn: 'Liên Hệ Đội Cứu Hộ Zalo',
  },
};

export const adoptServicesEn: AdoptContent = {
  meta: {
    title: 'Cat Adoption & Foster Services | Saigon Purrs',
    description: 'Saigon Purrs stray cat adoption process: non-profit, transparent, vet-checked, and lifelong community support for adopters.',
  },
  hero: {
    breadcrumbHome: 'Home',
    breadcrumbCurrent: 'Adopt',
    badge: 'Non-Profit Community Initiative — Saigon Purrs Community',
    title: 'Cat Adoption & Foster Services',
    subtitle: 'Every cat rescued with Saigon Purrs deserves a second chance to live safely, healthily, and happily in a permanent, loving home.',
    stats: [
      { value: '50+', label: 'Cats found forever homes' },
      { value: '100%', label: 'Vaccinated & Neutered' },
      { value: '0 VND', label: 'Adoption fee' },
      { value: '24/7', label: 'Lifelong community support' },
    ],
  },
  filterTabs: [
    { id: 'all', label: 'All Programs' },
    { id: 'medical', label: 'Medical & TNR' },
    { id: 'support', label: 'Aftercare & Community' },
  ],
  services: [
    {
      id: 'medical-clearance',
      category: 'medical',
      tag: 'Initial Wellness',
      title: 'Health Clearance\n& Veterinary Protocol',
      iconName: 'Stethoscope',
      image: '/images/cat-sunny.webp',
      badgeText: '100% Vet Cleared',
      shortDesc: 'Every rescued cat undergoes thorough veterinary checks, viral screenings, deworming, and core vaccination before placement.',
      fullDetails: {
        overview: 'Cats rescued from basements or landscaping are immediately admitted to our partner clinic for medical quarantine and treatment of any health concerns.',
        highlights: [
          'Rapid testing for FPV (Panleukopenia), FeLV, and FIV.',
          'Comprehensive external flea/tick treatment and internal parasite deworming.',
          'Official health booklet signed by the licensed attending veterinarian.',
        ],
        commitment: 'Complete medical history and treatment records are transparently transferred to you.',
        tips: 'Adopters receive clear guidance on annual booster shots and preventive care.',
      },
    },
    {
      id: 'humane-tnr',
      category: 'medical',
      tag: 'Humane Welfare',
      title: 'Humane Spay & Neuter\nplus Rabies Defense',
      iconName: 'ShieldCheck',
      image: '/images/cat-luna.webp',
      badgeText: 'Ethical Control',
      shortDesc: 'We ensure all age-eligible cats are neutered or spayed before adoption to promote lifelong health and end homeless kitten cycles.',
      fullDetails: {
        overview: 'Spay/neuter is at the heart of ethical rescue at Saigon Purrs, safeguarding feline well-being and preventing reproductive distress.',
        highlights: [
          'Performed by skilled veterinary surgeons with minimal-stress cosmetic incisions.',
          'Post-operative care for 5-7 days until full wound closure before rehoming.',
          'Rabies vaccination and identification microchip/collar assistance.',
        ],
        commitment: 'If a kitten is younger than 5 months at adoption, we sponsor the sterilization surgery when ready.',
        tips: 'Sterilized cats are calmer, do not mark territory, and live significantly longer lives.',
      },
    },
    {
      id: 'transparent-agreement',
      category: 'support',
      tag: 'Responsible Oath',
      title: 'Transparent Agreement\n& Safety Standards',
      iconName: 'FileCheck',
      image: '/images/story.webp',
      badgeText: '100% Transparent',
      shortDesc: 'A straightforward, non-commercial agreement protecting the cat’s lifelong safety and defining mutual responsibilities.',
      fullDetails: {
        overview: 'Our non-commercial agreement secures ethical promises: high-rise balcony netting, indoor-only living, and our safety-net take-back policy if life events ever require it.',
        highlights: [
          'Zero commercial purchase or adoption fees.',
          'Mandatory window and balcony safety net requirements in high-rise condos.',
          'Lifelong safety net: if circumstances ever prevent care, we take the cat back unconditionally.',
        ],
        commitment: 'Everything is governed solely by animal welfare and transparency.',
        tips: 'Prepare photos of your secured balcony or window mesh for prompt application review.',
      },
    },
  ],
  processSection: {
    eyebrow: 'Simple Process',
    title: '4-Step Adoption Journey',
    subtitle: 'We streamlined our adoption steps so welcoming a new family member is warm, secure, and delightful for everyone.',
    steps: [
      {
        step: '01',
        title: 'Explore & Apply',
        desc: 'Browse our available rescue cats, read their personality traits, and fill out our simple online interest form.',
        iconName: 'FileText',
      },
      {
        step: '02',
        title: 'Chat & Meet',
        desc: 'A friendly volunteer contacts you for a casual consultation and arranges a warm meet-and-greet with the cat.',
        iconName: 'MessageCircleHeart',
      },
      {
        step: '03',
        title: 'Home Prep & Welcome',
        desc: 'Ensure balcony safety netting is ready; our team safely delivers the cat along with your free Starter Kit.',
        iconName: 'HomeCheck',
      },
      {
        step: '04',
        title: 'Thrive Together',
        desc: 'Join our community group, receive ongoing behavioral support, and share joyful milestones with fellow cat lovers.',
        iconName: 'HeartHandshake',
      },
    ],
  },
  requirements: {
    eyebrow: 'Safety Criteria',
    title: 'Our Golden Safety Standards',
    desc: 'To ensure our rescued cats never face the trauma of abandonment again, we uphold 4 mandatory criteria:',
    items: [
      {
        title: '1. Secured Balconies & Windows',
        desc: 'High-rise apartments must have safety netting or sturdy window grilles to eliminate fatal high-fall risks.',
      },
      {
        title: '2. 100% Indoor-Only Living',
        desc: 'Cats must live strictly indoors, avoiding road hazards, getting lost, or contracting outdoor infections.',
      },
      {
        title: '3. Vaccination & Sterilization Pledge',
        desc: 'Committed to annual vet checks, booster vaccines, and sterilization upon reaching the appropriate age.',
      },
      {
        title: '4. Lifelong Love & No Re-abandonment',
        desc: 'Treat the cat as family. If unexpected hardship occurs, pledge to return the cat to our rescue team safely.',
      },
    ],
  },
  subscribe: {
    badge: 'Adoption Inquiry',
    title: 'Prepare Your Adoption / Foster Inquiry',
    description: 'Fill in your details below to compose your adoption or foster inquiry locally in your browser before sending it through our official contact channel.',
    namePlaceholder: 'Your full name',
    contactPlaceholder: 'Phone number / WhatsApp or Email',
    preferencePlaceholder: 'Your interest (adoption)',
    preferences: [
      'Adopt a playful kitten (under 6 months)',
      'Adopt a calm adult cat',
    ],
    submitButton: 'Prepare Inquiry Text',
    successMessage: 'You have completed the form in your browser; your information has NOT been automatically sent or stored on a server. Please copy the prepared text below or send it via your email app once an official contact channel is published.',
    copyButton: 'Copy prepared inquiry',
    copiedLabel: 'Copied to clipboard',
    editButton: 'Edit information',
    note: '100% non-profit. Information you enter is used solely to compose text in your browser; this website does not automatically collect or store personal data on any server.',
  },
  faqSection: {
    eyebrow: 'FAQ',
    title: 'Frequently Asked Questions About Adoption',
    faqs: [
      {
        q: 'Is there an adoption fee for Saigon Purrs cats?',
        a: 'Absolutely ZERO commercial adoption fee. We operate 100% non-profit. All rescue, vet care, and sterilization costs are covered by community donations.',
      },
      {
        q: 'Can I adopt from other districts in Ho Chi Minh City?',
        a: 'YES! We warmly welcome adopters across Ho Chi Minh City and nearby areas, as long as you meet our indoor safety standards (balcony netting, loving commitment).',
      },
      {
        q: 'What if the new cat does not get along with my existing pets?',
        a: 'We provide a 2-week safe isolation and scent-swapping protocol. If after a patient trial the match proves unsuitable, we welcome the cat back with open arms.',
      },
      {
        q: 'I am a first-time cat parent. Can I still adopt?',
        a: 'Certainly! We will match you with an easygoing, affectionate cat and guide you through every step of supplies, nutrition, and care.',
      },
    ],
  },
  ctaBottom: {
    title: 'Ready to Open Your Heart and Home?',
    desc: 'Explore the lovely rescue cats eager to find their first loving, permanent family.',
    browseCatsBtn: 'Browse Available Cats',
    contactBtn: 'Chat With Rescue Team',
  },
};

export function getAdoptContent(locale: string): AdoptContent {
  return locale === 'vi' ? adoptServicesVi : adoptServicesEn;
}

