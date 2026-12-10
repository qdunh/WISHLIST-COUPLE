export type WishCategory = 'gift' | 'date' | 'travel' | 'home' | 'dream';
export type WishPriority = 'gentle' | 'soon' | 'dream';
export type WishStatus = 'open' | 'reserved' | 'fulfilled';
export type WishImageKey = 'none' | 'custom' | 'morning' | 'picnic' | 'coastal' | 'ceramic';
export type StorageMode = 'cloud' | 'local';

export interface CoupleSpace {
  joinCode: string;
  title: string;
  partner1Id: string;
  partner1Name: string;
  partner1Avatar: string;
  partner2Id: string | null;
  partner2Name: string | null;
  partner2Avatar: string;
  anniversaryDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface WishItem {
  id: string;
  coupleId: string;
  title: string;
  note: string;
  category: WishCategory;
  priority: WishPriority;
  priceEstimate: number;
  link: string;
  imageKey: WishImageKey;
  customImageUrl: string;
  status: WishStatus;
  createdBy: string;
  createdByName: string;
  reservedBy: string | null;
  reservedByName: string | null;
  isSecretSurprise: boolean;
  lovedBy: string[];
  createdAt: string;
  updatedAt: string;
}

export interface WishFilterState {
  category: 'all' | WishCategory;
  status: 'all' | WishStatus;
  search: string;
  authorFilter: 'all' | 'mine' | 'partner';
}

export interface WishlistStats {
  total: number;
  openCount: number;
  reservedCount: number;
  fulfilledCount: number;
  highPriorityPendingCount: number;
  fulfilledPercent: number;
  totalEstimate: number;
  fulfilledEstimate: number;
}
