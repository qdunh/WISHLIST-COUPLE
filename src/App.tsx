import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { Plus, Search } from 'lucide-react';
import { AvatarEditModal } from './components/AvatarEditModal';
import { CoupleHeaderBanner } from './components/CoupleHeaderBanner';
import { CoupleSettingsModal } from './components/CoupleSettingsModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { JoinShareModal } from './components/JoinShareModal';
import { TopBar } from './components/TopBar';
import { WelcomePairing } from './components/WelcomePairing';
import { WishCard } from './components/WishCard';
import { WishFormModal } from './components/WishFormModal';
import { auth, googleProvider } from './firebase';
import {
  addWishCloud,
  addWishLocal,
  createCoupleSpaceCloud,
  createCoupleSpaceLocal,
  deleteWishCloud,
  deleteWishLocal,
  editWishDetailsCloud,
  ensureDemoSeedInLocal,
  fulfillWishCloud,
  getLocalSession,
  getUserCoupleCodeCloud,
  joinCoupleSpaceCloud,
  joinCoupleSpaceLocal,
  releaseWishCloud,
  reserveWishCloud,
  saveLocalSession,
  subscribeCoupleCloud,
  subscribeCoupleLocal,
  subscribeWishesCloud,
  toggleLoveWishCloud,
  updateCoupleDetailsCloud,
  updateCoupleDetailsLocal,
  updateWishLocal,
  upsertUserProfileCloud,
  type LocalSession,
} from './services/coupleService';
import type {
  CoupleSpace,
  StorageMode,
  WishCategory,
  WishFilterState,
  WishImageKey,
  WishItem,
  WishPriority,
} from './types/wishlist';
import {
  CATEGORY_LABELS,
  computeWishlistStats,
  filterAndSortWishes,
  isValidJoinCode,
  normalizeJoinCode,
  sanitizeWishPayload,
} from './utils/wishlistLogic';

function WishlistWorkspace() {
  const urlParams = useMemo(() => new URLSearchParams(window.location.search), []);
  const urlJoinCode = useMemo(() => {
    const raw = urlParams.get('code') || '';
    const norm = normalizeJoinCode(raw);
    return isValidJoinCode(norm) ? norm : '';
  }, [urlParams]);
  const isAutostart = urlParams.get('autostart') === '1';

  const [authReady, setAuthReady] = useState(false);
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [localSession, setLocalSession] = useState<LocalSession | null>(() =>
    getLocalSession()
  );

  const [activeCode, setActiveCode] = useState<string>('');
  const [storageMode, setStorageMode] = useState<StorageMode>('local');

  const [couple, setCouple] = useState<CoupleSpace | null>(null);
  const [wishes, setWishes] = useState<WishItem[]>([]);
  const [isLoadingSpace, setIsLoadingSpace] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [pairingError, setPairingError] = useState<string | null>(null);
  const [runtimeError, setRuntimeError] = useState<Error | null>(null);

  const [filter, setFilter] = useState<WishFilterState>({
    category: 'all',
    status: 'all',
    search: '',
    authorFilter: 'all',
  });

  const [wishModalOpen, setWishModalOpen] = useState(false);
  const [editingWish, setEditingWish] = useState<WishItem | null>(null);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [joinShareModalOpen, setJoinShareModalOpen] = useState(false);
  const [avatarEditRole, setAvatarEditRole] = useState<'partner1' | 'partner2' | null>(null);

  if (runtimeError) {
    throw runtimeError;
  }

  // Auth readiness & initial couple space resolution
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCloudUser(user);
      if (user) {
        setStorageMode('cloud');
        setIsLoadingSpace(true);
        try {
          const savedCode = await getUserCoupleCodeCloud(user.uid);
          if (savedCode) {
            setActiveCode(savedCode);
          } else {
            setActiveCode('');
          }
        } catch (err) {
          setRuntimeError(err instanceof Error ? err : new Error(String(err)));
        } finally {
          setIsLoadingSpace(false);
          setAuthReady(true);
        }
      } else {
        setStorageMode('local');
        const existingLocal = getLocalSession();
        if (existingLocal?.coupleCode) {
          setLocalSession(existingLocal);
          setActiveCode(existingLocal.coupleCode);
        } else if (isAutostart) {
          const demo = ensureDemoSeedInLocal();
          const autostartSession: LocalSession = {
            userId: demo.partner1Id,
            displayName: demo.partner1Name,
            coupleCode: demo.joinCode,
          };
          saveLocalSession(autostartSession);
          setLocalSession(autostartSession);
          setActiveCode(demo.joinCode);
        } else {
          setActiveCode('');
        }
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, [isAutostart]);

  // Real-time subscription to CoupleSpace + Wishes
  useEffect(() => {
    if (!authReady || !activeCode) {
      setCouple(null);
      setWishes([]);
      return;
    }

    if (storageMode === 'cloud') {
      if (!cloudUser) return;
      setIsLoadingSpace(true);
      const unsubCouple = subscribeCoupleCloud(
        activeCode,
        (nextCouple) => {
          setCouple(nextCouple);
          setIsLoadingSpace(false);
        },
        (err) => {
          setIsLoadingSpace(false);
          setRuntimeError(err);
        }
      );
      const unsubWishes = subscribeWishesCloud(
        activeCode,
        (nextWishes) => setWishes(nextWishes),
        (err) => setRuntimeError(err)
      );
      return () => {
        unsubCouple();
        unsubWishes();
      };
    }

    const unsubLocal = subscribeCoupleLocal(
      activeCode,
      (nextCouple) => setCouple(nextCouple),
      (nextWishes) => setWishes(nextWishes)
    );
    return unsubLocal;
  }, [authReady, activeCode, storageMode, cloudUser]);

  const currentUserId =
    storageMode === 'cloud'
      ? cloudUser?.uid || ''
      : localSession?.userId || '';

  const currentUserName = useMemo(() => {
    if (couple && currentUserId) {
      if (couple.partner1Id === currentUserId) return couple.partner1Name;
      if (couple.partner2Id === currentUserId && couple.partner2Name) {
        return couple.partner2Name;
      }
    }
    if (storageMode === 'cloud') {
      return cloudUser?.displayName || 'Bạn';
    }
    return localSession?.displayName || 'Bạn';
  }, [couple, currentUserId, storageMode, cloudUser, localSession]);

  const stats = useMemo(() => computeWishlistStats(wishes), [wishes]);

  const filteredWishes = useMemo(
    () => filterAndSortWishes(wishes, filter, currentUserId),
    [wishes, filter, currentUserId]
  );

  const handleSignInGoogle = async () => {
    setPairingError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes('popup-closed-by-user')) {
        setPairingError('Không thể đăng nhập Google. Bạn vẫn có thể dùng chế độ lưu trên thiết bị.');
      }
    }
  };

  const handleSignOutGoogle = async () => {
    await signOut(auth);
    setCouple(null);
    setWishes([]);
    setActiveCode('');
  };

  const handleCreateCouple = async (input: {
    title: string;
    partnerName: string;
    anniversaryDate: string;
  }) => {
    setPairingError(null);
    setIsBusy(true);
    try {
      if (storageMode === 'cloud' && cloudUser) {
        const created = await createCoupleSpaceCloud({
          uid: cloudUser.uid,
          partnerName: input.partnerName,
          title: input.title,
          anniversaryDate: input.anniversaryDate,
        });
        setCouple(created);
        setActiveCode(created.joinCode);
      } else {
        const { couple: created, session } = createCoupleSpaceLocal(input);
        setLocalSession(session);
        setCouple(created);
        setActiveCode(created.joinCode);
      }
    } catch (err) {
      setPairingError(
        err instanceof Error ? err.message : 'Không thể tạo không gian đôi.'
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleJoinCouple = async (input: {
    code: string;
    partnerName: string;
  }) => {
    setPairingError(null);
    setIsBusy(true);
    try {
      if (storageMode === 'cloud' && cloudUser) {
        const joined = await joinCoupleSpaceCloud({
          uid: cloudUser.uid,
          partnerName: input.partnerName,
          code: input.code,
        });
        setCouple(joined);
        setActiveCode(joined.joinCode);
      } else {
        const { couple: joined, session } = joinCoupleSpaceLocal(input);
        setLocalSession(session);
        setCouple(joined);
        setActiveCode(joined.joinCode);
      }
      setJoinShareModalOpen(false);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Không thể tham gia không gian.';
      setPairingError(message);
      throw err;
    } finally {
      setIsBusy(false);
    }
  };

  const handleOpenSampleSpace = () => {
    setPairingError(null);
    const demo = ensureDemoSeedInLocal();
    const session: LocalSession = {
      userId: demo.partner1Id,
      displayName: demo.partner1Name,
      coupleCode: demo.joinCode,
    };
    saveLocalSession(session);
    setLocalSession(session);
    setStorageMode('local');
    setActiveCode(demo.joinCode);
  };

  const handleSwitchOrLeaveSpace = async () => {
    setSettingsModalOpen(false);
    if (storageMode === 'cloud' && cloudUser) {
      try {
        await upsertUserProfileCloud(cloudUser.uid, currentUserName, '');
      } catch (err) {
        setRuntimeError(err instanceof Error ? err : new Error(String(err)));
        return;
      }
    } else {
      saveLocalSession(null);
      setLocalSession(null);
    }
    setActiveCode('');
    setCouple(null);
    setWishes([]);
  };

  const handleSaveWish = async (payload: {
    title: string;
    note: string;
    category: WishCategory;
    priority: WishPriority;
    priceEstimate: number;
    link: string;
    imageKey: WishImageKey;
    customImageUrl: string;
  }) => {
    if (!couple) return;
    setIsBusy(true);
    try {
      if (storageMode === 'cloud' && cloudUser) {
        if (editingWish) {
          await editWishDetailsCloud(couple.joinCode, editingWish.id, payload);
        } else {
          await addWishCloud(
            couple.joinCode,
            currentUserId,
            currentUserName,
            payload
          );
        }
      } else if (editingWish) {
        updateWishLocal(
          couple.joinCode,
          editingWish.id,
          sanitizeWishPayload(payload)
        );
      } else {
        addWishLocal(couple.joinCode, currentUserId, currentUserName, payload);
      }
      setWishModalOpen(false);
      setEditingWish(null);
    } catch (err) {
      setRuntimeError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setIsBusy(false);
    }
  };

  const handleToggleLove = async (wish: WishItem) => {
    if (!couple || !currentUserId) return;
    try {
      if (storageMode === 'cloud') {
        await toggleLoveWishCloud(couple.joinCode, wish, currentUserId);
      } else {
        const loved = wish.lovedBy.includes(currentUserId);
        const nextLoved = loved
          ? wish.lovedBy.filter((id) => id !== currentUserId)
          : [...wish.lovedBy, currentUserId].slice(0, 2);
        updateWishLocal(couple.joinCode, wish.id, { lovedBy: nextLoved });
      }
    } catch (err) {
      setRuntimeError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleReserveWish = async (wish: WishItem, isSecret: boolean) => {
    if (!couple || !currentUserId) return;
    try {
      if (storageMode === 'cloud') {
        await reserveWishCloud(
          couple.joinCode,
          wish.id,
          currentUserId,
          currentUserName,
          isSecret
        );
      } else {
        updateWishLocal(couple.joinCode, wish.id, {
          status: 'reserved',
          reservedBy: currentUserId,
          reservedByName: currentUserName,
          isSecretSurprise: isSecret,
        });
      }
    } catch (err) {
      setRuntimeError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleReleaseWish = async (wish: WishItem) => {
    if (!couple) return;
    try {
      if (storageMode === 'cloud') {
        await releaseWishCloud(couple.joinCode, wish.id);
      } else {
        updateWishLocal(couple.joinCode, wish.id, {
          status: 'open',
          reservedBy: null,
          reservedByName: null,
          isSecretSurprise: false,
        });
      }
    } catch (err) {
      setRuntimeError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleFulfillWish = async (wish: WishItem) => {
    if (!couple || !currentUserId) return;
    try {
      if (storageMode === 'cloud') {
        await fulfillWishCloud(
          couple.joinCode,
          wish,
          currentUserId,
          currentUserName
        );
      } else {
        updateWishLocal(couple.joinCode, wish.id, {
          status: 'fulfilled',
          reservedBy: wish.reservedBy ?? currentUserId,
          reservedByName: wish.reservedByName ?? currentUserName,
          isSecretSurprise: false,
        });
      }
    } catch (err) {
      setRuntimeError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleDeleteWish = async (wish: WishItem) => {
    if (!couple) return;
    try {
      if (storageMode === 'cloud') {
        await deleteWishCloud(couple.joinCode, wish.id);
      } else {
        deleteWishLocal(couple.joinCode, wish.id);
      }
    } catch (err) {
      setRuntimeError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleSaveCoupleSettings = async (patch: {
    title: string;
    anniversaryDate: string;
  }) => {
    if (!couple) return;
    setIsBusy(true);
    try {
      if (storageMode === 'cloud') {
        await updateCoupleDetailsCloud(couple.joinCode, patch);
      } else {
        updateCoupleDetailsLocal(couple.joinCode, patch);
      }
      setSettingsModalOpen(false);
    } catch (err) {
      setRuntimeError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setIsBusy(false);
    }
  };

  const handleSavePartnerAvatar = async (avatarUrl: string) => {
    if (!couple || !avatarEditRole) return;
    setIsBusy(true);
    const patch =
      avatarEditRole === 'partner1'
        ? { partner1Avatar: avatarUrl }
        : { partner2Avatar: avatarUrl };
    try {
      if (storageMode === 'cloud') {
        await updateCoupleDetailsCloud(couple.joinCode, patch);
      } else {
        updateCoupleDetailsLocal(couple.joinCode, patch);
      }
      setAvatarEditRole(null);
    } catch (err) {
      setRuntimeError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setIsBusy(false);
    }
  };

  const hasActiveFilters =
    filter.category !== 'all' ||
    filter.status !== 'all' ||
    filter.authorFilter !== 'all' ||
    filter.search.trim() !== '';

  if (!authReady || (activeCode && isLoadingSpace && !couple)) {
    return (
      <div className="min-h-screen bg-[#FFFCFC] flex flex-col">
        <TopBar
          inCoupleSpace={false}
          isCloudUser={Boolean(cloudUser)}
          onAddWish={() => {}}
          onSignInGoogle={handleSignInGoogle}
          onOpenJoinModal={() => {}}
          onGoSection={() => {}}
          onGoHome={() => {}}
        />
        <div className="max-w-6xl w-full mx-auto px-4 sm:px-8 py-16 space-y-6">
          <div className="h-32 bg-[#FDF5F7] border border-[#F2DCE2] rounded-2xl animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="h-64 bg-[#FDF5F7] border border-[#F2DCE2] rounded-2xl animate-pulse" />
            <div className="h-64 bg-[#FDF5F7] border border-[#F2DCE2] rounded-2xl animate-pulse" />
            <div className="h-64 bg-[#FDF5F7] border border-[#F2DCE2] rounded-2xl animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFFCFC] flex flex-col">
      <TopBar
        inCoupleSpace={Boolean(couple)}
        isCloudUser={Boolean(cloudUser)}
        onAddWish={() => {
          setEditingWish(null);
          setWishModalOpen(true);
        }}
        onSignInGoogle={handleSignInGoogle}
        onOpenJoinModal={() => setJoinShareModalOpen(true)}
        onGoSection={(section) =>
          setFilter((prev) => ({
            ...prev,
            status: section,
          }))
        }
        onGoHome={() => {
          if (couple) {
            setFilter({
              category: 'all',
              status: 'all',
              search: '',
              authorFilter: 'all',
            });
          }
        }}
      />

      {!couple ? (
        <WelcomePairing
          isCloudSignedIn={Boolean(cloudUser)}
          cloudUserEmail={cloudUser?.email ?? null}
          cloudUserName={cloudUser?.displayName ?? null}
          initialTab={urlJoinCode ? 'join' : 'create'}
          initialJoinCode={urlJoinCode}
          isBusy={isBusy}
          serverError={pairingError}
          onCreateCouple={handleCreateCouple}
          onJoinCouple={async (input) => {
            try {
              await handleJoinCouple(input);
            } catch {
              // Error already reflected in pairingError
            }
          }}
          onOpenSampleSpace={handleOpenSampleSpace}
          onSignInGoogle={handleSignInGoogle}
          onSignOutGoogle={handleSignOutGoogle}
        />
      ) : (
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-8">
          <CoupleHeaderBanner
            couple={couple}
            stats={stats}
            onOpenSettings={() => setSettingsModalOpen(true)}
            onOpenShareModal={() => setJoinShareModalOpen(true)}
            onEditAvatar={(role) => setAvatarEditRole(role)}
          />

          <section aria-label="Bộ lọc điều ước" className="space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="relative flex-1 max-w-md">
                <Search
                  className="w-4 h-4 text-[#8C6D77] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Tìm kiếm điều ước"
                  value={filter.search}
                  onChange={(e) =>
                    setFilter((prev) => ({ ...prev, search: e.target.value }))
                  }
                  placeholder="Tìm kiếm điều ước hoặc lời nhắn..."
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-[#EBD1D9] rounded-xl text-[#2B1E23] placeholder:text-[#A38A92] focus:outline-none focus:border-[#B04462] focus:ring-2 focus:ring-[#FADCE4]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 max-w-full">
                <div
                  role="group"
                  aria-label="Lọc theo người tạo"
                  className="inline-flex items-center p-1 bg-[#FDF5F7] border border-[#F2DCE2] rounded-xl max-w-full overflow-x-auto"
                >
                  {(
                    [
                      ['all', 'Cả hai'],
                      ['mine', 'Của mình'],
                      ['partner', 'Người thương'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() =>
                        setFilter((prev) => ({ ...prev, authorFilter: val }))
                      }
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                        filter.authorFilter === val
                          ? 'bg-white text-[#2B1E23] shadow-xs border border-[#F2DCE2]'
                          : 'text-[#6B545C] hover:text-[#2B1E23]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div
                  role="group"
                  aria-label="Lọc theo trạng thái"
                  className="inline-flex items-center p-1 bg-[#FDF5F7] border border-[#F2DCE2] rounded-xl max-w-full overflow-x-auto"
                >
                  {(
                    [
                      ['all', 'Tất cả'],
                      ['open', 'Đang ấp ủ'],
                      ['reserved', 'Đã nhận lời'],
                      ['fulfilled', 'Hoàn thành'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() =>
                        setFilter((prev) => ({ ...prev, status: val }))
                      }
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                        filter.status === val
                          ? 'bg-white text-[#2B1E23] shadow-xs border border-[#F2DCE2]'
                          : 'text-[#6B545C] hover:text-[#2B1E23]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div
              role="group"
              aria-label="Lọc theo phân loại"
              className="flex items-center gap-2 overflow-x-auto pb-1"
            >
              <button
                type="button"
                onClick={() =>
                  setFilter((prev) => ({ ...prev, category: 'all' }))
                }
                className={`px-3.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  filter.category === 'all'
                    ? 'bg-[#B04462] text-white border-[#B04462]'
                    : 'bg-white text-[#6B545C] border-[#F2DCE2] hover:text-[#2B1E23]'
                }`}
              >
                Tất cả phân loại
              </button>
              {(Object.keys(CATEGORY_LABELS) as WishCategory[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() =>
                    setFilter((prev) => ({ ...prev, category: cat }))
                  }
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    filter.category === cat
                      ? 'bg-[#B04462] text-white border-[#B04462]'
                      : 'bg-white text-[#6B545C] border-[#F2DCE2] hover:text-[#2B1E23]'
                  }`}
                >
                  {CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>
          </section>

          {filteredWishes.length === 0 ? (
            <section className="bg-white border border-[#F2DCE2] rounded-2xl p-10 sm:p-14 text-center">
              <h2 className="font-display text-2xl font-medium text-[#2B1E23] mb-2">
                {hasActiveFilters
                  ? 'Chưa có điều ước nào khớp bộ lọc'
                  : 'Danh sách điều ước đang chờ được viết lên'}
              </h2>
              <p className="text-sm text-[#6B545C] max-w-md mx-auto mb-6 leading-relaxed">
                {hasActiveFilters
                  ? 'Thử xóa bớt bộ lọc để xem lại toàn bộ những mong ước của hai bạn.'
                  : 'Hãy thêm món quà, buổi hẹn hò hoặc chuyến đi đầu tiên để hai bạn cùng ấp ủ nhé.'}
              </p>
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={() =>
                    setFilter({
                      category: 'all',
                      status: 'all',
                      search: '',
                      authorFilter: 'all',
                    })
                  }
                  className="px-5 py-2.5 text-sm font-medium text-[#2B1E23] bg-[#FDF5F7] border border-[#EBD1D9] rounded-xl hover:bg-[#FCECF1] transition-colors"
                >
                  Đặt lại bộ lọc
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setEditingWish(null);
                    setWishModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#B04462] hover:bg-[#993652] rounded-xl transition-colors"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Thêm điều ước đầu tiên</span>
                </button>
              )}
            </section>
          ) : (
            <section
              aria-label="Danh sách điều ước"
              data-testid="wishlist-grid"
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {filteredWishes.map((wish) => (
                <WishCard
                  key={wish.id}
                  wish={wish}
                  currentUserId={currentUserId}
                  onToggleLove={handleToggleLove}
                  onReserve={handleReserveWish}
                  onRelease={handleReleaseWish}
                  onFulfill={handleFulfillWish}
                  onEdit={(item) => {
                    setEditingWish(item);
                    setWishModalOpen(true);
                  }}
                  onDelete={handleDeleteWish}
                />
              ))}
            </section>
          )}
        </main>
      )}

      <footer className="border-t border-[#F2DCE2] bg-white/60 py-6 mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#7C636B]">
          <span>Đôi Mình · Không gian wishlist tối giản cho hai người</span>
          <span>
            {couple
              ? `Mã ghép đôi hiện tại: ${couple.joinCode}`
              : 'Hồng pastel & Trắng ngà'}
          </span>
        </div>
      </footer>

      {wishModalOpen && (
        <WishFormModal
          editingWish={editingWish}
          isBusy={isBusy}
          onClose={() => {
            setWishModalOpen(false);
            setEditingWish(null);
          }}
          onSubmit={handleSaveWish}
        />
      )}

      {settingsModalOpen && couple && (
        <CoupleSettingsModal
          couple={couple}
          storageMode={storageMode}
          isBusy={isBusy}
          onClose={() => setSettingsModalOpen(false)}
          onSave={handleSaveCoupleSettings}
          onOpenShareModal={() => {
            setSettingsModalOpen(false);
            setJoinShareModalOpen(true);
          }}
          onSwitchOrLeave={handleSwitchOrLeaveSpace}
        />
      )}

      {joinShareModalOpen && (
        <JoinShareModal
          currentCode={couple?.joinCode ?? null}
          defaultName={currentUserName}
          isBusy={isBusy}
          onClose={() => setJoinShareModalOpen(false)}
          onJoinAnotherCode={handleJoinCouple}
        />
      )}

      {avatarEditRole && couple && (
        <AvatarEditModal
          partnerName={
            avatarEditRole === 'partner1'
              ? couple.partner1Name
              : couple.partner2Name || 'Người thương'
          }
          currentAvatar={
            avatarEditRole === 'partner1'
              ? couple.partner1Avatar
              : couple.partner2Avatar
          }
          isBusy={isBusy}
          onClose={() => setAvatarEditRole(null)}
          onSave={handleSavePartnerAvatar}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <WishlistWorkspace />
    </ErrorBoundary>
  );
}
