import { useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, Gift, Heart, Lock, Pencil, Trash2 } from 'lucide-react';
import type { WishItem } from '../types/wishlist';
import {
  CATEGORY_LABELS,
  formatVnd,
  getWishDisplayImage,
  PRIORITY_LABELS,
} from '../utils/wishlistLogic';

interface WishCardProps {
  wish: WishItem;
  currentUserId: string;
  onToggleLove: (wish: WishItem) => void;
  onReserve: (wish: WishItem, isSecret: boolean) => void;
  onRelease: (wish: WishItem) => void;
  onFulfill: (wish: WishItem) => void;
  onEdit: (wish: WishItem) => void;
  onDelete: (wish: WishItem) => void;
}

export function WishCard({
  wish,
  currentUserId,
  onToggleLove,
  onReserve,
  onRelease,
  onFulfill,
  onEdit,
  onDelete,
}: WishCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [reserveSecret, setReserveSecret] = useState(false);

  const imageSrc = getWishDisplayImage(wish.imageKey, wish.customImageUrl);

  useEffect(() => {
    setImgFailed(false);
  }, [imageSrc]);
  const isLovedByMe = wish.lovedBy.includes(currentUserId);
  const isReservedByMe = wish.reservedBy === currentUserId;
  const isFulfilled = wish.status === 'fulfilled';
  const hideReserverIdentity =
    wish.status === 'reserved' && wish.isSecretSurprise && !isReservedByMe;

  return (
    <article
      data-testid={`wish-card-${wish.id}`}
      className={`bg-white border rounded-2xl overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 ${
        isFulfilled
          ? 'border-[#EAD8DD] bg-[#FFFDFE]'
          : 'border-[#F2DCE2] shadow-[0_8px_28px_-18px_rgba(176,68,98,0.16)]'
      }`}
    >
      <div>
        {imageSrc && (
          <div className="aspect-[4/3] w-full bg-[#FDF5F7] border-b border-[#F4E3E8] overflow-hidden">
            {!imgFailed ? (
              <img
                src={imageSrc}
                alt={wish.title}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#FDF2F5] to-[#FFF9FA]">
                <Gift className="w-6 h-6 text-[#C77D91] mb-2" aria-hidden="true" />
                <span className="text-xs text-[#7C636B] font-medium">
                  {CATEGORY_LABELS[wish.category]}
                </span>
              </div>
            )}
          </div>
        )}

        <div className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3 mb-2.5">
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#6B545C]">
              <span>{CATEGORY_LABELS[wish.category]}</span>
              <span aria-hidden="true">·</span>
              <span>{PRIORITY_LABELS[wish.priority]}</span>
              <span aria-hidden="true">·</span>
              <span>Bởi {wish.createdByName}</span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {!isFulfilled && (
                <button
                  type="button"
                  onClick={() => onEdit(wish)}
                  aria-label={`Chỉnh sửa '${wish.title}'`}
                  className="p-1.5 text-[#7C636B] hover:text-[#2B1E23] rounded-lg hover:bg-[#FDF5F7] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B04462]"
                >
                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onDelete(wish)}
                aria-label={`Xóa '${wish.title}'`}
                className="p-1.5 text-[#7C636B] hover:text-[#992C48] rounded-lg hover:bg-[#FFF2F4] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B04462]"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <h3 className="font-display text-xl font-medium text-[#2B1E23] leading-snug mb-2">
            {wish.title}
          </h3>

          {wish.note && (
            <p className="text-sm text-[#5E4A51] leading-relaxed mb-4">
              {wish.note}
            </p>
          )}

          {(wish.priceEstimate > 0 || wish.link) && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B545C] pt-1">
              {wish.priceEstimate > 0 && (
                <span className="font-medium text-[#2B1E23] tabular-nums">
                  {formatVnd(wish.priceEstimate)}
                </span>
              )}
              {wish.link && (
                <a
                  href={wish.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#B04462] hover:underline font-medium"
                >
                  <span>Xem gợi ý</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="px-5 sm:px-6 py-4 border-t border-[#F4E3E8] bg-[#FFFCFC] flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onToggleLove(wish)}
          aria-label={`Yêu thích '${wish.title}'`}
          aria-pressed={isLovedByMe}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B04462] ${
            isLovedByMe
              ? 'text-[#B04462] bg-[#FDF2F5]'
              : 'text-[#6B545C] hover:text-[#2B1E23] hover:bg-[#FDF5F7]'
          }`}
        >
          <Heart
            className={`w-3.5 h-3.5 ${isLovedByMe ? 'fill-[#B04462]' : ''}`}
            aria-hidden="true"
          />
          <span className="tabular-nums">{wish.lovedBy.length}</span>
        </button>

        {wish.status === 'open' && (
          <div className="flex items-center gap-2.5 flex-wrap">
            <label className="inline-flex items-center gap-1.5 text-xs text-[#6B545C] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={reserveSecret}
                onChange={(e) => setReserveSecret(e.target.checked)}
                className="rounded border-[#DFB9C5] text-[#B04462] focus:ring-[#B04462]"
              />
              <span>Bí mật</span>
            </label>
            <button
              type="button"
              onClick={() => onReserve(wish, reserveSecret)}
              className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#B04462] hover:bg-[#993652] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B04462]"
            >
              Nhận lời
            </button>
          </div>
        )}

        {wish.status === 'reserved' && (
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#8C3650]">
              {hideReserverIdentity ? (
                <>
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Đã có người bí mật nhận</span>
                </>
              ) : (
                <span>Đã nhận lời · {wish.reservedByName}</span>
              )}
            </span>
            {isReservedByMe && (
              <button
                type="button"
                onClick={() => onRelease(wish)}
                className="px-2.5 py-1.5 text-xs font-medium text-[#6B545C] hover:text-[#2B1E23] bg-white border border-[#EBD1D9] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Hủy nhận
              </button>
            )}
            <button
              type="button"
              onClick={() => onFulfill(wish)}
              className="px-3 py-1.5 text-xs font-medium text-white bg-[#B04462] hover:bg-[#993652] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Hoàn thành
            </button>
          </div>
        )}

        {wish.status === 'fulfilled' && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5A7260]">
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              Đã thành hiện thực
              {wish.reservedByName ? ` · ${wish.reservedByName}` : ''}
            </span>
          </span>
        )}
      </div>
    </article>
  );
}
