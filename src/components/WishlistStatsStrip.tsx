import { CheckCircle2, Compass, PiggyBank, Sparkles } from 'lucide-react';
import type { WishlistStats } from '../types/wishlist';
import { formatVnd } from '../utils/wishlistLogic';

interface WishlistStatsStripProps {
  stats: WishlistStats;
}

export function WishlistStatsStrip({ stats }: WishlistStatsStripProps) {
  const pendingCount = stats.openCount + stats.reservedCount;
  const targetFundLabel =
    stats.totalEstimate > 0 ? formatVnd(stats.totalEstimate) : '0 ₫';
  const realizedFundLabel =
    stats.fulfilledEstimate > 0 ? formatVnd(stats.fulfilledEstimate) : '0 ₫';

  return (
    <div
      role="region"
      aria-label="Tổng quan điều ước"
      className="border-t border-[#F2DCE2] grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#F2DCE2]"
    >
      <div className="bg-white p-4 sm:p-5 sm:px-6 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-[#6B545C]">Tổng điều ước</p>
          <Sparkles className="w-4 h-4 text-[#D95C7E] shrink-0" aria-hidden="true" />
        </div>
        <p className="mt-2 text-2xl font-display font-semibold text-[#2B1E23] tabular-nums">
          {stats.total}
        </p>
        <p className="mt-1 text-xs text-[#8C6D77]">Ước mơ chung &amp; riêng</p>
      </div>

      <div className="bg-white p-4 sm:p-5 sm:px-6 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-[#6B545C]">Đã thực hiện</p>
          <CheckCircle2 className="w-4 h-4 text-[#4D8B68] shrink-0" aria-hidden="true" />
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <p className="text-2xl font-display font-semibold text-[#2B1E23] tabular-nums">
            {stats.fulfilledCount}
          </p>
          <span className="text-xs font-semibold text-[#4D8B68] tabular-nums">
            {stats.fulfilledPercent}%
          </span>
        </div>
        <div
          className="mt-2.5 h-1.5 w-full rounded-full bg-[#E8F3EC] overflow-hidden"
          aria-hidden="true"
        >
          <div
            className="h-full rounded-full bg-[#4D8B68] transition-all duration-300"
            style={{ width: `${stats.fulfilledPercent}%` }}
          />
        </div>
      </div>

      <div className="bg-white p-4 sm:p-5 sm:px-6 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-[#6B545C]">Đang ấp ủ</p>
          <Compass className="w-4 h-4 text-[#D9822B] shrink-0" aria-hidden="true" />
        </div>
        <p className="mt-2 text-2xl font-display font-semibold text-[#2B1E23] tabular-nums">
          {pendingCount}
        </p>
        <p className="mt-1 text-xs font-medium text-[#B04462] tabular-nums">
          {stats.reservedCount > 0
            ? `${stats.reservedCount} đã nhận lời · ${stats.highPriorityPendingCount} mong sớm`
            : `${stats.highPriorityPendingCount} ưu tiên cao`}
        </p>
      </div>

      <div className="bg-white p-4 sm:p-5 sm:px-6 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-[#6B545C]">Quỹ thực hiện</p>
          <PiggyBank className="w-4 h-4 text-[#D95C7E] shrink-0" aria-hidden="true" />
        </div>
        <p className="mt-2 text-xl sm:text-2xl font-display font-semibold text-[#2B1E23] tabular-nums truncate">
          {realizedFundLabel}
        </p>
        <p className="mt-1 text-xs text-[#8C6D77] tabular-nums truncate">
          Mục tiêu: {targetFundLabel}
        </p>
      </div>
    </div>
  );
}
