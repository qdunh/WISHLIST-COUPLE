import type {
  CoupleSpace,
  WishCategory,
  WishFilterState,
  WishImageKey,
  WishItem,
  WishPriority,
  WishlistStats,
} from '../types/wishlist';
import {
  isValidWishImageSrc,
  normalizeWishImageInput,
  WISH_CUSTOM_IMAGE_MAX_LENGTH,
} from './wishImage';

export const JOIN_CODE_LENGTH = 6;
export const JOIN_CODE_REGEX = /^[A-Z0-9]{6}$/;
export const JOIN_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const TITLE_MAX_LENGTH = 80;
export const PARTNER_NAME_MAX_LENGTH = 60;
export const WISH_TITLE_MAX_LENGTH = 120;
export const WISH_NOTE_MAX_LENGTH = 500;
export const WISH_LINK_MAX_LENGTH = 300;
export const WISH_CUSTOM_IMAGE_URL_MAX_LENGTH = WISH_CUSTOM_IMAGE_MAX_LENGTH;
export const WISH_PRICE_MAX = 1_000_000_000;

export const CATEGORY_LABELS: Record<WishCategory, string> = {
  gift: 'Quà tặng',
  date: 'Hẹn hò',
  travel: 'Du lịch',
  home: 'Tổ ấm',
  dream: 'Ước mơ lớn',
};

export const PRIORITY_LABELS: Record<WishPriority, string> = {
  gentle: 'Nhẹ nhàng',
  soon: 'Mong sớm',
  dream: 'Ấp ủ lâu dài',
};

export const WISH_IMAGE_OPTIONS: Array<{
  key: WishImageKey;
  label: string;
  src: string | null;
}> = [
  { key: 'none', label: 'Tối giản không ảnh', src: null },
  { key: 'custom', label: 'Ảnh từ link sản phẩm', src: null },
  {
    key: 'morning',
    label: 'Cà phê & Hoa hồng',
    src: '/src/assets/images/hero_couple_morning_1796784734068.jpg',
  },
  {
    key: 'picnic',
    label: 'Dã ngoại chiều nắng',
    src: '/src/assets/images/wish_picnic_blush_1796784734198.jpg',
  },
  {
    key: 'coastal',
    label: 'Ban công biển sớm',
    src: '/src/assets/images/wish_coastal_escape_1796784735367.jpg',
  },
  {
    key: 'ceramic',
    label: 'Gốm hồng & Sổ tay',
    src: '/src/assets/images/wish_ceramic_keepsake_1796784736969.jpg',
  },
];

export function getWishImageSrc(key: WishImageKey): string | null {
  const match = WISH_IMAGE_OPTIONS.find((opt) => opt.key === key);
  return match?.src ?? null;
}

export function getWishDisplayImage(
  key: WishImageKey,
  customImageUrl?: string
): string | null {
  if (key === 'custom') {
    const normalized = normalizeWishImageInput(customImageUrl ?? '').url;
    return normalized && isValidWishImageSrc(normalized) ? normalized : null;
  }
  return getWishImageSrc(key);
}

export function normalizeJoinCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, JOIN_CODE_LENGTH);
}

export function isValidJoinCode(raw: string): boolean {
  return JOIN_CODE_REGEX.test(raw);
}

export function generateJoinCode(rng: () => number = Math.random): string {
  let code = '';
  for (let i = 0; i < JOIN_CODE_LENGTH; i += 1) {
    const idx = Math.floor(rng() * JOIN_CODE_ALPHABET.length);
    const safeIdx = Math.max(0, Math.min(JOIN_CODE_ALPHABET.length - 1, idx));
    code += JOIN_CODE_ALPHABET[safeIdx];
  }
  return code;
}

export function validateCreateCoupleInput(input: {
  title: string;
  partnerName: string;
}): { valid: boolean; error?: string } {
  const title = input.title.trim();
  const partnerName = input.partnerName.trim();

  if (!title) {
    return { valid: false, error: 'Vui lòng nhập tên không gian của hai bạn.' };
  }
  if (title.length > TITLE_MAX_LENGTH) {
    return {
      valid: false,
      error: `Tên không gian tối đa ${TITLE_MAX_LENGTH} ký tự.`,
    };
  }
  if (!partnerName) {
    return { valid: false, error: 'Vui lòng nhập tên hoặc biệt danh của bạn.' };
  }
  if (partnerName.length > PARTNER_NAME_MAX_LENGTH) {
    return {
      valid: false,
      error: `Tên hiển thị tối đa ${PARTNER_NAME_MAX_LENGTH} ký tự.`,
    };
  }
  return { valid: true };
}

export function validateJoinCoupleInput(input: {
  code: string;
  partnerName: string;
}): { valid: boolean; normalizedCode: string; error?: string } {
  const normalizedCode = normalizeJoinCode(input.code);
  const partnerName = input.partnerName.trim();

  if (!isValidJoinCode(normalizedCode)) {
    return {
      valid: false,
      normalizedCode,
      error: 'Mã ghép đôi cần gồm đúng 6 ký tự chữ cái và số (ví dụ: ROSE26).',
    };
  }
  if (!partnerName) {
    return {
      valid: false,
      normalizedCode,
      error: 'Vui lòng nhập tên của bạn trước khi tham gia.',
    };
  }
  if (partnerName.length > PARTNER_NAME_MAX_LENGTH) {
    return {
      valid: false,
      normalizedCode,
      error: `Tên hiển thị tối đa ${PARTNER_NAME_MAX_LENGTH} ký tự.`,
    };
  }
  return { valid: true, normalizedCode };
}

export function canJoinCoupleSpace(
  couple: CoupleSpace | null,
  userId: string
): { allowed: boolean; role?: 'partner1' | 'partner2'; reason?: string } {
  if (!couple) {
    return {
      allowed: false,
      reason: 'Không tìm thấy không gian với mã ghép đôi này. Hãy kiểm tra lại mã nhé.',
    };
  }
  if (couple.partner1Id === userId) {
    return { allowed: true, role: 'partner1' };
  }
  if (couple.partner2Id === userId) {
    return { allowed: true, role: 'partner2' };
  }
  if (couple.partner2Id !== null) {
    return {
      allowed: false,
      reason: 'Không gian này đã đủ 2 người tham gia rồi.',
    };
  }
  return { allowed: true, role: 'partner2' };
}

export function validateWishInput(input: {
  title: string;
  note: string;
  priceEstimate: number;
  link: string;
  imageKey?: WishImageKey;
  customImageUrl?: string;
}): { valid: boolean; error?: string } {
  const title = input.title.trim();
  const note = input.note.trim();
  const link = input.link.trim();
  const customImageUrl = (input.customImageUrl ?? '').trim();

  if (!title) {
    return { valid: false, error: 'Vui lòng nhập tên điều ước.' };
  }
  if (title.length > WISH_TITLE_MAX_LENGTH) {
    return {
      valid: false,
      error: `Tên điều ước tối đa ${WISH_TITLE_MAX_LENGTH} ký tự.`,
    };
  }
  if (note.length > WISH_NOTE_MAX_LENGTH) {
    return {
      valid: false,
      error: `Lời nhắn tối đa ${WISH_NOTE_MAX_LENGTH} ký tự.`,
    };
  }
  if (!Number.isFinite(input.priceEstimate) || input.priceEstimate < 0 || input.priceEstimate > WISH_PRICE_MAX) {
    return {
      valid: false,
      error: 'Ngân sách ước lượng không hợp lệ.',
    };
  }
  if (link.length > WISH_LINK_MAX_LENGTH) {
    return {
      valid: false,
      error: `Đường dẫn tối đa ${WISH_LINK_MAX_LENGTH} ký tự.`,
    };
  }
  if (link && !/^https?:\/\//i.test(link)) {
    return {
      valid: false,
      error: 'Đường dẫn tham khảo cần bắt đầu bằng http:// hoặc https://.',
    };
  }
  if (customImageUrl.length > WISH_CUSTOM_IMAGE_URL_MAX_LENGTH) {
    return {
      valid: false,
      error: 'Ảnh minh họa vượt quá kích thước cho phép.',
    };
  }
  if (customImageUrl && !isValidWishImageSrc(customImageUrl)) {
    return {
      valid: false,
      error: 'Đường dẫn ảnh hoặc tệp ảnh minh họa chưa hợp lệ (hỗ trợ link https://, Google Drive hoặc tải ảnh JPG/PNG/WebP).',
    };
  }
  if (input.imageKey === 'custom' && !customImageUrl) {
    return {
      valid: false,
      error: 'Vui lòng tải ảnh lên hoặc dán đường dẫn Google Drive / ảnh minh họa.',
    };
  }
  return { valid: true };
}

export function sanitizeWishPayload(input: {
  title: string;
  note: string;
  category: WishCategory;
  priority: WishPriority;
  priceEstimate: number;
  link: string;
  imageKey: WishImageKey;
  customImageUrl?: string;
}) {
  const safePrice = Number.isFinite(input.priceEstimate)
    ? Math.max(0, Math.min(WISH_PRICE_MAX, Math.round(input.priceEstimate)))
    : 0;
  const rawCustom =
    input.imageKey === 'custom'
      ? normalizeWishImageInput(input.customImageUrl ?? '').url
      : '';
  const cleanCustomImage = isValidWishImageSrc(rawCustom) ? rawCustom : '';

  return {
    title: input.title.trim().slice(0, WISH_TITLE_MAX_LENGTH),
    note: input.note.trim().slice(0, WISH_NOTE_MAX_LENGTH),
    category: input.category,
    priority: input.priority,
    priceEstimate: safePrice,
    link: input.link.trim().slice(0, WISH_LINK_MAX_LENGTH),
    imageKey: input.imageKey,
    customImageUrl: cleanCustomImage,
  };
}

export function filterAndSortWishes(
  wishes: WishItem[],
  filter: WishFilterState,
  currentUserId: string
): WishItem[] {
  const query = filter.search.trim().toLowerCase();

  const filtered = wishes.filter((wish) => {
    if (filter.category !== 'all' && wish.category !== filter.category) {
      return false;
    }
    if (filter.status !== 'all' && wish.status !== filter.status) {
      return false;
    }
    if (filter.authorFilter === 'mine' && wish.createdBy !== currentUserId) {
      return false;
    }
    if (filter.authorFilter === 'partner' && wish.createdBy === currentUserId) {
      return false;
    }
    if (query) {
      const hay = `${wish.title} ${wish.note} ${wish.createdByName}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  const statusOrder: Record<WishItem['status'], number> = {
    open: 0,
    reserved: 1,
    fulfilled: 2,
  };

  return [...filtered].sort((a, b) => {
    const statusDiff = statusOrder[a.status] - statusOrder[b.status];
    if (statusDiff !== 0) return statusDiff;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export function computeWishlistStats(wishes: WishItem[]): WishlistStats {
  let openCount = 0;
  let reservedCount = 0;
  let fulfilledCount = 0;
  let highPriorityPendingCount = 0;
  let totalEstimate = 0;
  let fulfilledEstimate = 0;

  for (const wish of wishes) {
    totalEstimate += wish.priceEstimate || 0;
    if (wish.status === 'open') {
      openCount += 1;
      if (wish.priority === 'soon') {
        highPriorityPendingCount += 1;
      }
    } else if (wish.status === 'reserved') {
      reservedCount += 1;
      if (wish.priority === 'soon') {
        highPriorityPendingCount += 1;
      }
    } else if (wish.status === 'fulfilled') {
      fulfilledCount += 1;
      fulfilledEstimate += wish.priceEstimate || 0;
    }
  }

  const total = wishes.length;
  const fulfilledPercent = total > 0 ? Math.round((fulfilledCount / total) * 100) : 0;

  return {
    total,
    openCount,
    reservedCount,
    fulfilledCount,
    highPriorityPendingCount,
    fulfilledPercent,
    totalEstimate,
    fulfilledEstimate,
  };
}

export function computeDaysTogether(
  anniversaryDate: string,
  now: Date = new Date()
): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(anniversaryDate.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const startUtc = Date.UTC(year, month - 1, day);
  const startCheck = new Date(startUtc);
  if (
    startCheck.getUTCFullYear() !== year ||
    startCheck.getUTCMonth() !== month - 1 ||
    startCheck.getUTCDate() !== day
  ) {
    return null;
  }

  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.floor((todayUtc - startUtc) / 86_400_000);
  if (diffDays < 0) return null;
  return diffDays + 1;
}

export function formatVnd(amount: number): string {
  if (!amount || amount <= 0) return 'Không đặt ngân sách';
  return `${new Intl.NumberFormat('vi-VN').format(amount)} ₫`;
}

export function createSeedDemoData(
  joinCode: string = 'ROSE26',
  partner1Id: string = 'local-partner-1',
  partner1Name: string = 'Minh',
  partner2Id: string | null = 'local-partner-2',
  partner2Name: string | null = 'Linh',
  coupleTitle: string = 'Minh & Linh'
): { couple: CoupleSpace; wishes: WishItem[] } {
  const now = '2026-12-08T10:00:00.000Z';
  const couple: CoupleSpace = {
    joinCode,
    title: coupleTitle,
    partner1Id,
    partner1Name,
    partner1Avatar: '',
    partner2Id,
    partner2Name,
    partner2Avatar: '',
    anniversaryDate: '2024-05-14',
    createdAt: now,
    updatedAt: now,
  };

  const p2 = partner2Id ?? partner1Id;
  const p2Name = partner2Name ?? partner1Name;

  const wishes: WishItem[] = [
    {
      id: 'wish-demo-1',
      coupleId: joinCode,
      title: 'Buổi dã ngoại chiều Chủ Nhật dưới tán cây xanh',
      note: 'Mang theo khăn linen trắng, dâu tây tươi, bánh sừng bò và một bó mẫu đơn hồng nhạt.',
      category: 'date',
      priority: 'soon',
      priceEstimate: 650000,
      link: '',
      imageKey: 'picnic',
      customImageUrl: '',
      status: 'open',
      createdBy: p2,
      createdByName: p2Name,
      reservedBy: null,
      reservedByName: null,
      isSecretSurprise: false,
      lovedBy: [partner1Id],
      createdAt: '2026-12-08T09:40:00.000Z',
      updatedAt: '2026-12-08T09:40:00.000Z',
    },
    {
      id: 'wish-demo-2',
      coupleId: joinCode,
      title: 'Cuối tuần ngắm bình minh bên ban công biển',
      note: 'Thức dậy thật sớm cùng hai tách trà ấm và nghe tiếng sóng vỗ ngoài hiên.',
      category: 'travel',
      priority: 'dream',
      priceEstimate: 4800000,
      link: '',
      imageKey: 'coastal',
      customImageUrl: '',
      status: 'reserved',
      createdBy: partner1Id,
      createdByName: partner1Name,
      reservedBy: p2,
      reservedByName: p2Name,
      isSecretSurprise: false,
      lovedBy: [partner1Id, p2],
      createdAt: '2026-12-07T15:20:00.000Z',
      updatedAt: '2026-12-08T08:15:00.000Z',
    },
    {
      id: 'wish-demo-3',
      coupleId: joinCode,
      title: 'Cặp cốc gốm thủ công men hồng phấn & sổ tay vải lanh',
      note: 'Để mỗi sáng cuối tuần hai đứa pha cà phê và viết lại những kỷ niệm nhỏ.',
      category: 'home',
      priority: 'gentle',
      priceEstimate: 890000,
      link: '',
      imageKey: 'ceramic',
      customImageUrl: '',
      status: 'fulfilled',
      createdBy: p2,
      createdByName: p2Name,
      reservedBy: partner1Id,
      reservedByName: partner1Name,
      isSecretSurprise: false,
      lovedBy: [partner1Id, p2],
      createdAt: '2026-12-01T11:00:00.000Z',
      updatedAt: '2026-12-05T19:30:00.000Z',
    },
    {
      id: 'wish-demo-4',
      coupleId: joinCode,
      title: 'Một buổi sáng chậm rãi bên hoa hồng và cà phê sữa',
      note: 'Không điện thoại, chỉ có hai đứa trò chuyện về kế hoạch năm mới.',
      category: 'date',
      priority: 'gentle',
      priceEstimate: 320000,
      link: '',
      imageKey: 'morning',
      customImageUrl: '',
      status: 'open',
      createdBy: partner1Id,
      createdByName: partner1Name,
      reservedBy: null,
      reservedByName: null,
      isSecretSurprise: false,
      lovedBy: [p2],
      createdAt: '2026-12-06T08:00:00.000Z',
      updatedAt: '2026-12-06T08:00:00.000Z',
    },
  ];

  return { couple, wishes };
}
