import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import type {
  CoupleSpace,
  WishCategory,
  WishImageKey,
  WishItem,
  WishPriority,
} from '../types/wishlist';
import {
  canJoinCoupleSpace,
  createSeedDemoData,
  generateJoinCode,
  normalizeJoinCode,
  sanitizeWishPayload,
} from '../utils/wishlistLogic';

const COUPLES_STORAGE_KEY = 'doiminh_couples_v1';
const WISHES_STORAGE_KEY = 'doiminh_wishes_v1';
const LOCAL_SESSION_KEY = 'doiminh_local_session_v1';
const SYNC_CHANNEL_NAME = 'doiminh_wishlist_sync';

export interface LocalSession {
  userId: string;
  displayName: string;
  coupleCode: string;
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now()}-${rand}`;
}

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonStorage<T>(key: string, value: T): void {
  window.localStorage.setItem(key, JSON.stringify(value));
  try {
    const channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
    channel.postMessage({ key, ts: Date.now() });
    channel.close();
  } catch {
    // Ignore if BroadcastChannel is unavailable
  }
}

export function getLocalSession(): LocalSession | null {
  try {
    const raw = window.sessionStorage.getItem(LOCAL_SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as LocalSession;
  } catch {
    return null;
  }
}

export function saveLocalSession(session: LocalSession | null): void {
  if (!session) {
    window.sessionStorage.removeItem(LOCAL_SESSION_KEY);
    return;
  }
  window.sessionStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(session));
}

export function ensureDemoSeedInLocal(): CoupleSpace {
  const couples = readJsonStorage<Record<string, CoupleSpace>>(COUPLES_STORAGE_KEY, {});
  const wishesMap = readJsonStorage<Record<string, WishItem[]>>(WISHES_STORAGE_KEY, {});

  if (!couples.ROSE26) {
    const seed = createSeedDemoData('ROSE26', 'demo-minh', 'Minh', 'demo-linh', 'Linh', 'Minh & Linh');
    couples.ROSE26 = seed.couple;
    wishesMap.ROSE26 = seed.wishes;
    writeJsonStorage(COUPLES_STORAGE_KEY, couples);
    writeJsonStorage(WISHES_STORAGE_KEY, wishesMap);
  }
  return couples.ROSE26;
}

export function createCoupleSpaceLocal(input: {
  title: string;
  partnerName: string;
  anniversaryDate?: string;
}): { couple: CoupleSpace; session: LocalSession } {
  const couples = readJsonStorage<Record<string, CoupleSpace>>(COUPLES_STORAGE_KEY, {});
  const wishesMap = readJsonStorage<Record<string, WishItem[]>>(WISHES_STORAGE_KEY, {});

  let code = generateJoinCode();
  while (couples[code]) {
    code = generateJoinCode();
  }

  const existingSession = getLocalSession();
  const userId = existingSession?.userId || generateId('user');
  const now = new Date().toISOString();

  const couple: CoupleSpace = {
    joinCode: code,
    title: input.title.trim(),
    partner1Id: userId,
    partner1Name: input.partnerName.trim(),
    partner1Avatar: '',
    partner2Id: null,
    partner2Name: null,
    partner2Avatar: '',
    anniversaryDate: input.anniversaryDate?.trim() || '',
    createdAt: now,
    updatedAt: now,
  };

  couples[code] = couple;
  wishesMap[code] = wishesMap[code] || [];
  writeJsonStorage(COUPLES_STORAGE_KEY, couples);
  writeJsonStorage(WISHES_STORAGE_KEY, wishesMap);

  const session: LocalSession = {
    userId,
    displayName: input.partnerName.trim(),
    coupleCode: code,
  };
  saveLocalSession(session);
  return { couple, session };
}

export function joinCoupleSpaceLocal(input: {
  code: string;
  partnerName: string;
}): { couple: CoupleSpace; session: LocalSession } {
  const normalizedCode = normalizeJoinCode(input.code);
  const couples = readJsonStorage<Record<string, CoupleSpace>>(COUPLES_STORAGE_KEY, {});
  const rawCouple = couples[normalizedCode] ?? null;
  const couple = rawCouple
    ? {
        ...rawCouple,
        partner1Avatar: rawCouple.partner1Avatar ?? '',
        partner2Avatar: rawCouple.partner2Avatar ?? '',
      }
    : null;

  const existingSession = getLocalSession();
  const userId = existingSession?.userId || generateId('user');

  const check = canJoinCoupleSpace(couple, userId);
  if (!check.allowed || !couple) {
    throw new Error(check.reason || 'Không thể tham gia không gian này.');
  }

  const cleanName = input.partnerName.trim();
  const updatedCouple: CoupleSpace = {
    ...couple,
    partner1Name: check.role === 'partner1' ? cleanName : couple.partner1Name,
    partner2Id: check.role === 'partner2' ? userId : couple.partner2Id,
    partner2Name: check.role === 'partner2' ? cleanName : couple.partner2Name,
    updatedAt: new Date().toISOString(),
  };

  couples[normalizedCode] = updatedCouple;
  writeJsonStorage(COUPLES_STORAGE_KEY, couples);

  const session: LocalSession = {
    userId,
    displayName: cleanName,
    coupleCode: normalizedCode,
  };
  saveLocalSession(session);
  return { couple: updatedCouple, session };
}

export function subscribeCoupleLocal(
  code: string,
  onCouple: (couple: CoupleSpace | null) => void,
  onWishes: (wishes: WishItem[]) => void
): () => void {
  const emit = () => {
    const couples = readJsonStorage<Record<string, CoupleSpace>>(COUPLES_STORAGE_KEY, {});
    const wishesMap = readJsonStorage<Record<string, WishItem[]>>(WISHES_STORAGE_KEY, {});
    const rawCouple = couples[code] ?? null;
    onCouple(
      rawCouple
        ? {
            ...rawCouple,
            partner1Avatar: rawCouple.partner1Avatar ?? '',
            partner2Avatar: rawCouple.partner2Avatar ?? '',
          }
        : null
    );
    onWishes(wishesMap[code] ?? []);
  };

  emit();

  const onStorage = (e: StorageEvent) => {
    if (e.key === COUPLES_STORAGE_KEY || e.key === WISHES_STORAGE_KEY) {
      emit();
    }
  };
  window.addEventListener('storage', onStorage);

  let channel: BroadcastChannel | null = null;
  try {
    channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
    channel.onmessage = () => emit();
  } catch {
    channel = null;
  }

  return () => {
    window.removeEventListener('storage', onStorage);
    if (channel) channel.close();
  };
}

export function addWishLocal(
  code: string,
  userId: string,
  userName: string,
  input: {
    title: string;
    note: string;
    category: WishCategory;
    priority: WishPriority;
    priceEstimate: number;
    link: string;
    imageKey: WishImageKey;
    customImageUrl?: string;
  }
): WishItem {
  const sanitized = sanitizeWishPayload(input);
  const now = new Date().toISOString();
  const wish: WishItem = {
    id: generateId('wish'),
    coupleId: code,
    ...sanitized,
    status: 'open',
    createdBy: userId,
    createdByName: userName,
    reservedBy: null,
    reservedByName: null,
    isSecretSurprise: false,
    lovedBy: [],
    createdAt: now,
    updatedAt: now,
  };

  const wishesMap = readJsonStorage<Record<string, WishItem[]>>(WISHES_STORAGE_KEY, {});
  const list = wishesMap[code] || [];
  wishesMap[code] = [wish, ...list];
  writeJsonStorage(WISHES_STORAGE_KEY, wishesMap);
  return wish;
}

export function updateWishLocal(
  code: string,
  wishId: string,
  patch: Partial<WishItem>
): void {
  const wishesMap = readJsonStorage<Record<string, WishItem[]>>(WISHES_STORAGE_KEY, {});
  const list = wishesMap[code] || [];
  wishesMap[code] = list.map((w) => {
    if (w.id !== wishId) return w;
    if (w.status === 'fulfilled') return w;
    return {
      ...w,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
  });
  writeJsonStorage(WISHES_STORAGE_KEY, wishesMap);
}

export function deleteWishLocal(code: string, wishId: string): void {
  const wishesMap = readJsonStorage<Record<string, WishItem[]>>(WISHES_STORAGE_KEY, {});
  const list = wishesMap[code] || [];
  wishesMap[code] = list.filter((w) => w.id !== wishId);
  writeJsonStorage(WISHES_STORAGE_KEY, wishesMap);
}

export function updateCoupleDetailsLocal(
  code: string,
  patch: {
    title?: string;
    anniversaryDate?: string;
    partner1Avatar?: string;
    partner2Avatar?: string;
  }
): void {
  const couples = readJsonStorage<Record<string, CoupleSpace>>(COUPLES_STORAGE_KEY, {});
  const couple = couples[code];
  if (!couple) return;
  couples[code] = {
    ...couple,
    ...(patch.title !== undefined ? { title: patch.title.trim() } : {}),
    ...(patch.anniversaryDate !== undefined
      ? { anniversaryDate: patch.anniversaryDate.trim() }
      : {}),
    ...(patch.partner1Avatar !== undefined
      ? { partner1Avatar: patch.partner1Avatar }
      : {}),
    ...(patch.partner2Avatar !== undefined
      ? { partner2Avatar: patch.partner2Avatar }
      : {}),
    updatedAt: new Date().toISOString(),
  };
  writeJsonStorage(COUPLES_STORAGE_KEY, couples);
}

// --- Firebase Cloud Mode ---

export async function getUserCoupleCodeCloud(uid: string): Promise<string> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return '';
    const data = snap.data();
    return typeof data.coupleCode === 'string' ? data.coupleCode : '';
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function upsertUserProfileCloud(
  uid: string,
  displayName: string,
  coupleCode: string
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    const payload = {
      uid,
      displayName: displayName.trim().slice(0, 60) || 'Người thương',
      coupleCode,
      updatedAt: serverTimestamp(),
    };
    if (!snap.exists()) {
      await setDoc(ref, payload);
    } else {
      await updateDoc(ref, {
        displayName: payload.displayName,
        coupleCode: payload.coupleCode,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createCoupleSpaceCloud(input: {
  uid: string;
  partnerName: string;
  title: string;
  anniversaryDate?: string;
}): Promise<CoupleSpace> {
  let code = generateJoinCode();
  for (let i = 0; i < 4; i += 1) {
    const snap = await getDoc(doc(db, 'couples', code));
    if (!snap.exists()) break;
    code = generateJoinCode();
  }

  const path = `couples/${code}`;
  try {
    const cleanName = input.partnerName.trim().slice(0, 60);
    const cleanTitle = input.title.trim().slice(0, 80);
    const cleanDate = (input.anniversaryDate ?? '').trim().slice(0, 20);

    await setDoc(doc(db, 'couples', code), {
      joinCode: code,
      title: cleanTitle,
      partner1Id: input.uid,
      partner1Name: cleanName,
      partner1Avatar: '',
      partner2Id: null,
      partner2Name: null,
      partner2Avatar: '',
      anniversaryDate: cleanDate,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await upsertUserProfileCloud(input.uid, cleanName, code);

    const now = new Date().toISOString();
    return {
      joinCode: code,
      title: cleanTitle,
      partner1Id: input.uid,
      partner1Name: cleanName,
      partner1Avatar: '',
      partner2Id: null,
      partner2Name: null,
      partner2Avatar: '',
      anniversaryDate: cleanDate,
      createdAt: now,
      updatedAt: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function joinCoupleSpaceCloud(input: {
  uid: string;
  partnerName: string;
  code: string;
}): Promise<CoupleSpace> {
  const normalizedCode = normalizeJoinCode(input.code);
  const path = `couples/${normalizedCode}`;

  let snap;
  try {
    snap = await getDoc(doc(db, 'couples', normalizedCode));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.toLowerCase().includes('permission')) {
      throw new Error('Không gian này đã đủ 2 người tham gia hoặc bạn không có quyền truy cập.');
    }
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!snap.exists()) {
    throw new Error('Không tìm thấy không gian với mã ghép đôi này. Hãy kiểm tra lại mã nhé.');
  }

  const data = snap.data();
  const couple: CoupleSpace = {
    joinCode: data.joinCode,
    title: data.title,
    partner1Id: data.partner1Id,
    partner1Name: data.partner1Name,
    partner1Avatar: typeof data.partner1Avatar === 'string' ? data.partner1Avatar : '',
    partner2Id: data.partner2Id ?? null,
    partner2Name: data.partner2Name ?? null,
    partner2Avatar: typeof data.partner2Avatar === 'string' ? data.partner2Avatar : '',
    anniversaryDate: data.anniversaryDate ?? '',
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };

  const check = canJoinCoupleSpace(couple, input.uid);
  if (!check.allowed) {
    throw new Error(check.reason || 'Không thể tham gia không gian này.');
  }

  const cleanName = input.partnerName.trim().slice(0, 60);
  try {
    if (check.role === 'partner2' && couple.partner2Id === null) {
      await updateDoc(doc(db, 'couples', normalizedCode), {
        partner2Id: input.uid,
        partner2Name: cleanName,
        updatedAt: serverTimestamp(),
      });
      couple.partner2Id = input.uid;
      couple.partner2Name = cleanName;
    } else if (check.role === 'partner1' && cleanName !== couple.partner1Name) {
      await updateDoc(doc(db, 'couples', normalizedCode), {
        partner1Name: cleanName,
        updatedAt: serverTimestamp(),
      });
      couple.partner1Name = cleanName;
    }

    await upsertUserProfileCloud(input.uid, cleanName, normalizedCode);
    return couple;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeCoupleCloud(
  code: string,
  onCouple: (couple: CoupleSpace | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `couples/${code}`;
  return onSnapshot(
    doc(db, 'couples', code),
    (snap) => {
      if (!snap.exists()) {
        onCouple(null);
        return;
      }
      const d = snap.data();
      onCouple({
        joinCode: d.joinCode,
        title: d.title,
        partner1Id: d.partner1Id,
        partner1Name: d.partner1Name,
        partner1Avatar: typeof d.partner1Avatar === 'string' ? d.partner1Avatar : '',
        partner2Id: d.partner2Id ?? null,
        partner2Name: d.partner2Name ?? null,
        partner2Avatar: typeof d.partner2Avatar === 'string' ? d.partner2Avatar : '',
        anniversaryDate: d.anniversaryDate ?? '',
        createdAt: toIsoString(d.createdAt),
        updatedAt: toIsoString(d.updatedAt),
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeWishesCloud(
  code: string,
  onWishes: (wishes: WishItem[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `couples/${code}/wishes`;
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: WishItem[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          coupleId: d.coupleId,
          title: d.title,
          note: d.note ?? '',
          category: d.category,
          priority: d.priority,
          priceEstimate: typeof d.priceEstimate === 'number' ? d.priceEstimate : 0,
          link: d.link ?? '',
          imageKey: d.imageKey ?? 'none',
          customImageUrl: typeof d.customImageUrl === 'string' ? d.customImageUrl : '',
          status: d.status,
          createdBy: d.createdBy,
          createdByName: d.createdByName,
          reservedBy: d.reservedBy ?? null,
          reservedByName: d.reservedByName ?? null,
          isSecretSurprise: Boolean(d.isSecretSurprise),
          lovedBy: Array.isArray(d.lovedBy) ? d.lovedBy : [],
          createdAt: toIsoString(d.createdAt),
          updatedAt: toIsoString(d.updatedAt),
        };
      });
      onWishes(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function addWishCloud(
  code: string,
  userId: string,
  userName: string,
  input: {
    title: string;
    note: string;
    category: WishCategory;
    priority: WishPriority;
    priceEstimate: number;
    link: string;
    imageKey: WishImageKey;
    customImageUrl?: string;
  }
): Promise<void> {
  const wishId = generateId('wish');
  const path = `couples/${code}/wishes/${wishId}`;
  const sanitized = sanitizeWishPayload(input);
  try {
    await setDoc(doc(db, 'couples', code, 'wishes', wishId), {
      coupleId: code,
      ...sanitized,
      status: 'open',
      createdBy: userId,
      createdByName: userName.trim().slice(0, 60),
      reservedBy: null,
      reservedByName: null,
      isSecretSurprise: false,
      lovedBy: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function editWishDetailsCloud(
  code: string,
  wishId: string,
  input: {
    title: string;
    note: string;
    category: WishCategory;
    priority: WishPriority;
    priceEstimate: number;
    link: string;
    imageKey: WishImageKey;
    customImageUrl?: string;
  }
): Promise<void> {
  const path = `couples/${code}/wishes/${wishId}`;
  const sanitized = sanitizeWishPayload(input);
  try {
    await updateDoc(doc(db, 'couples', code, 'wishes', wishId), {
      ...sanitized,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function reserveWishCloud(
  code: string,
  wishId: string,
  userId: string,
  userName: string,
  isSecretSurprise: boolean
): Promise<void> {
  const path = `couples/${code}/wishes/${wishId}`;
  try {
    await updateDoc(doc(db, 'couples', code, 'wishes', wishId), {
      status: 'reserved',
      reservedBy: userId,
      reservedByName: userName.trim().slice(0, 60),
      isSecretSurprise,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function releaseWishCloud(code: string, wishId: string): Promise<void> {
  const path = `couples/${code}/wishes/${wishId}`;
  try {
    await updateDoc(doc(db, 'couples', code, 'wishes', wishId), {
      status: 'open',
      reservedBy: null,
      reservedByName: null,
      isSecretSurprise: false,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fulfillWishCloud(
  code: string,
  wish: WishItem,
  userId: string,
  userName: string
): Promise<void> {
  const path = `couples/${code}/wishes/${wish.id}`;
  try {
    await updateDoc(doc(db, 'couples', code, 'wishes', wish.id), {
      status: 'fulfilled',
      reservedBy: wish.reservedBy ?? userId,
      reservedByName: wish.reservedByName ?? userName.trim().slice(0, 60),
      isSecretSurprise: false,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleLoveWishCloud(
  code: string,
  wish: WishItem,
  userId: string
): Promise<void> {
  const path = `couples/${code}/wishes/${wish.id}`;
  const alreadyLoved = wish.lovedBy.includes(userId);
  const nextLovedBy = alreadyLoved
    ? wish.lovedBy.filter((id) => id !== userId)
    : [...wish.lovedBy, userId].slice(0, 2);

  try {
    await updateDoc(doc(db, 'couples', code, 'wishes', wish.id), {
      lovedBy: nextLovedBy,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteWishCloud(code: string, wishId: string): Promise<void> {
  const path = `couples/${code}/wishes/${wishId}`;
  try {
    await deleteDoc(doc(db, 'couples', code, 'wishes', wishId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateCoupleDetailsCloud(
  code: string,
  patch: {
    title?: string;
    anniversaryDate?: string;
    partner1Avatar?: string;
    partner2Avatar?: string;
  }
): Promise<void> {
  const path = `couples/${code}`;
  try {
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (patch.title !== undefined) {
      payload.title = patch.title.trim().slice(0, 80);
    }
    if (patch.anniversaryDate !== undefined) {
      payload.anniversaryDate = patch.anniversaryDate.trim().slice(0, 20);
    }
    if (patch.partner1Avatar !== undefined) {
      payload.partner1Avatar = patch.partner1Avatar;
    }
    if (patch.partner2Avatar !== undefined) {
      payload.partner2Avatar = patch.partner2Avatar;
    }
    await updateDoc(doc(db, 'couples', code), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function getActiveCloudUid(): string | null {
  return auth.currentUser?.uid ?? null;
}
