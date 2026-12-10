import { useEffect, useState } from 'react';
import {
  Camera,
  Check,
  Copy,
  Heart,
  KeyRound,
  SlidersHorizontal,
  UserPlus,
} from 'lucide-react';
import type { CoupleSpace, WishlistStats } from '../types/wishlist';
import { getPartnerInitial, isValidAvatarSrc } from '../utils/avatarImage';
import { computeDaysTogether } from '../utils/wishlistLogic';
import { WishlistStatsStrip } from './WishlistStatsStrip';

interface CoupleHeaderBannerProps {
  couple: CoupleSpace;
  stats: WishlistStats;
  onOpenSettings: () => void;
  onOpenShareModal: () => void;
  onEditAvatar: (role: 'partner1' | 'partner2') => void;
}

function PartnerAvatarCircle({
  name,
  avatarUrl,
  zClass,
  onClick,
}: {
  name: string;
  avatarUrl: string;
  zClass: string;
  onClick: () => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [avatarUrl]);

  const showImg =
    Boolean(avatarUrl.trim()) && isValidAvatarSrc(avatarUrl) && !imgFailed;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Đổi ảnh đại diện cho ${name}`}
      title={`Đổi ảnh đại diện cho ${name}`}
      className={`group relative ${zClass} hover:z-30 focus-visible:z-30 w-14 h-14 sm:w-16 sm:h-16 rounded-full overflow-hidden ring-[3px] ring-white shadow-md bg-[#FDF5F7] flex items-center justify-center shrink-0 transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white`}
    >
      {showImg ? (
        <img
          src={avatarUrl}
          alt={`Ảnh đại diện của ${name}`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span className="font-display text-lg sm:text-xl font-semibold text-[#B04462]">
          {getPartnerInitial(name)}
        </span>
      )}
      <span
        aria-hidden="true"
        className="absolute inset-0 bg-[#2B1E23]/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
      >
        <Camera className="w-4 h-4 text-white" />
      </span>
    </button>
  );
}

export function CoupleHeaderBanner({
  couple,
  stats,
  onOpenSettings,
  onOpenShareModal,
  onEditAvatar,
}: CoupleHeaderBannerProps) {
  const [copied, setCopied] = useState(false);
  const daysTogether = computeDaysTogether(couple.anniversaryDate);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(couple.joinCode);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const titleIncludesNames =
    couple.title.toLowerCase().includes(couple.partner1Name.toLowerCase()) &&
    (!couple.partner2Name ||
      couple.title.toLowerCase().includes(couple.partner2Name.toLowerCase()));

  return (
    <section
      aria-label="Không gian cặp đôi và tổng quan"
      className="bg-white border border-[#F2DCE2] rounded-3xl overflow-hidden shadow-[0_14px_40px_-20px_rgba(176,68,98,0.18)]"
    >
      <div className="relative min-h-[215px] sm:min-h-[245px] flex flex-col justify-between p-5 sm:p-7">
        <img
          src="/src/assets/images/hero_couple_morning_1796784734068.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#241218]/80 via-[#241218]/35 to-[#241218]/15"
        />

        <div className="relative z-10 flex items-center justify-end gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={handleCopyCode}
            aria-label={`Sao chép mã ghép đôi ${couple.joinCode}`}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/95 hover:bg-white text-[#2B1E23] text-xs font-semibold shadow-sm border border-white/75 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <KeyRound
              className="w-3.5 h-3.5 text-[#D95C7E] shrink-0"
              aria-hidden="true"
            />
            <span
              data-testid="active-join-code"
              className="font-mono-code tracking-wider"
            >
              #{couple.joinCode}
            </span>
            {copied ? (
              <Check
                className="w-3.5 h-3.5 text-[#B04462] shrink-0"
                aria-hidden="true"
              />
            ) : (
              <Copy
                className="w-3.5 h-3.5 text-[#8C6D77] shrink-0"
                aria-hidden="true"
              />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Phòng và cài đặt cặp đôi"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/95 hover:bg-white text-[#2B1E23] text-xs font-semibold shadow-sm border border-white/75 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <SlidersHorizontal
              className="w-3.5 h-3.5 text-[#D95C7E] shrink-0"
              aria-hidden="true"
            />
            <span>Phòng &amp; Cặp đôi</span>
          </button>
        </div>

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end gap-3.5 sm:gap-4 pt-10 sm:pt-14">
          <div className="flex items-center -space-x-3 shrink-0">
            <PartnerAvatarCircle
              name={couple.partner1Name}
              avatarUrl={couple.partner1Avatar}
              zClass="z-10"
              onClick={() => onEditAvatar('partner1')}
            />

            {couple.partner2Name ? (
              <PartnerAvatarCircle
                name={couple.partner2Name}
                avatarUrl={couple.partner2Avatar}
                zClass="z-20"
                onClick={() => onEditAvatar('partner2')}
              />
            ) : (
              <button
                type="button"
                onClick={onOpenShareModal}
                aria-label="Mời người thương tham gia mã ghép đôi"
                title="Mời người thương tham gia"
                className="relative z-20 hover:z-30 w-14 h-14 sm:w-16 sm:h-16 rounded-full ring-[3px] ring-white shadow-md bg-[#FDF5F7]/95 hover:bg-white text-[#B04462] flex items-center justify-center shrink-0 transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <UserPlus className="w-5 h-5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <h1
                className="font-display text-2xl sm:text-4xl font-semibold text-white tracking-tight drop-shadow-sm"
                style={{ textWrap: 'balance' }}
              >
                {couple.title}
              </h1>
              {daysTogether !== null && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D95C7E] text-white text-xs font-semibold shadow-sm tabular-nums whitespace-nowrap">
                  <Heart className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  <span>{daysTogether} ngày</span>
                </span>
              )}
            </div>

            <p className="mt-1 text-xs sm:text-sm text-white/90 italic drop-shadow-xs">
              {!titleIncludesNames && (
                <span className="not-italic font-medium text-white/95 mr-2">
                  {couple.partner1Name}
                  {couple.partner2Name ? ` & ${couple.partner2Name}` : ''} ·
                </span>
              )}
              “Từng điều nhỏ bé đều trở nên đặc biệt khi mình làm cùng nhau.”
              {!couple.partner2Name && (
                <span className="not-italic text-white/85 ml-2">
                  · Chờ người thương nhập mã {couple.joinCode}
                </span>
              )}
            </p>
          </div>
        </div>
      </div>

      <WishlistStatsStrip stats={stats} />
    </section>
  );
}
