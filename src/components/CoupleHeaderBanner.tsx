import { useEffect, useState } from 'react';
import { Camera, Check, Copy, Settings, Share2 } from 'lucide-react';
import type { CoupleSpace, StorageMode } from '../types/wishlist';
import { getPartnerInitial, isValidAvatarSrc } from '../utils/avatarImage';

interface CoupleHeaderBannerProps {
  couple: CoupleSpace;
  storageMode: StorageMode;
  onOpenSettings: () => void;
  onOpenShareModal: () => void;
  onEditAvatar: (role: 'partner1' | 'partner2') => void;
}

function PartnerAvatarPill({
  name,
  avatarUrl,
  onClick,
}: {
  name: string;
  avatarUrl: string;
  onClick: () => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [avatarUrl]);

  const showImg = Boolean(avatarUrl.trim()) && isValidAvatarSrc(avatarUrl) && !imgFailed;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Đổi ảnh đại diện cho ${name}`}
      title={`Đổi ảnh đại diện cho ${name}`}
      className="group inline-flex items-center gap-2 py-1 pr-2 rounded-full hover:bg-[#FDF5F7] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B04462]"
    >
      <span className="relative w-8 h-8 rounded-full overflow-hidden border border-[#EBD1D9] group-hover:border-[#B04462] bg-[#FDF5F7] flex items-center justify-center shrink-0 transition-colors">
        {showImg ? (
          <img
            src={avatarUrl}
            alt={`Ảnh đại diện của ${name}`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <span className="font-display text-sm font-medium text-[#B04462]">
            {getPartnerInitial(name)}
          </span>
        )}
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-[#2B1E23]/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
        >
          <Camera className="w-3.5 h-3.5 text-white" />
        </span>
      </span>
      <span className="font-medium text-sm text-[#2B1E23]">{name}</span>
    </button>
  );
}

export function CoupleHeaderBanner({
  couple,
  storageMode,
  onOpenSettings,
  onOpenShareModal,
  onEditAvatar,
}: CoupleHeaderBannerProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(couple.joinCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <section className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 pb-2">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B545C] mb-2">
          <span>
            {storageMode === 'cloud' ? 'Đồng bộ đám mây' : 'Lưu trên trình duyệt'}
          </span>
          {couple.anniversaryDate && (
            <>
              <span aria-hidden="true">·</span>
              <span>Kỷ niệm từ {couple.anniversaryDate}</span>
            </>
          )}
        </div>

        <h1
          className="font-display text-3xl sm:text-4xl font-medium text-[#2B1E23] tracking-tight mb-2.5"
          style={{ textWrap: 'balance' }}
        >
          {couple.title}
        </h1>

        <div className="flex flex-wrap items-center gap-2">
          <PartnerAvatarPill
            name={couple.partner1Name}
            avatarUrl={couple.partner1Avatar}
            onClick={() => onEditAvatar('partner1')}
          />

          <span aria-hidden="true" className="text-sm text-[#C8889A]">
            &amp;
          </span>

          {couple.partner2Name ? (
            <PartnerAvatarPill
              name={couple.partner2Name}
              avatarUrl={couple.partner2Avatar}
              onClick={() => onEditAvatar('partner2')}
            />
          ) : (
            <span className="inline-flex items-center gap-2 text-sm text-[#8C6D77] italic">
              <span
                aria-hidden="true"
                className="w-8 h-8 rounded-full border border-dashed border-[#DFB9C5] bg-[#FFFCFC] flex items-center justify-center text-xs text-[#A38A92] not-italic"
              >
                ?
              </span>
              <span>Đang chờ người thương nhập mã tham gia</span>
            </span>
          )}
        </div>
      </div>

      <div className="bg-white border border-[#F2DCE2] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4 shrink-0 shadow-[0_8px_28px_-18px_rgba(176,68,98,0.14)]">
        <div>
          <p className="text-xs font-medium text-[#6B545C] mb-1">
            Mã ghép đôi 2 người
          </p>
          <p
            data-testid="active-join-code"
            className="font-mono-code text-2xl font-semibold tracking-[0.24em] text-[#B04462]"
          >
            {couple.joinCode}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleCopyCode}
            aria-label={`Sao chép mã ghép đôi ${couple.joinCode}`}
            className="px-3.5 py-2 text-xs font-medium text-[#2B1E23] bg-[#FDF5F7] hover:bg-[#FCECF1] border border-[#EBD1D9] rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B04462]"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#B04462]" aria-hidden="true" />
                <span>Đã chép</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-[#6B545C]" aria-hidden="true" />
                <span>Sao chép</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenShareModal}
            aria-label="Mở hướng dẫn ghép đôi"
            className="px-3.5 py-2 text-xs font-medium text-white bg-[#B04462] hover:bg-[#993652] rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B04462]"
          >
            <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Mời người thương</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Cài đặt không gian đôi"
            className="p-2 text-[#6B545C] hover:text-[#2B1E23] bg-[#FDF5F7] hover:bg-[#FCECF1] border border-[#EBD1D9] rounded-lg transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B04462]"
          >
            <Settings className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
