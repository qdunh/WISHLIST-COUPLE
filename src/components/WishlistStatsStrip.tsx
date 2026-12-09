import type { WishlistStats } from '../types/wishlist';
import { formatVnd } from '../utils/wishlistLogic';

interface WishlistStatsStripProps {
  stats: WishlistStats;
}

export function WishlistStatsStrip({ stats }: WishlistStatsStripProps) {
  return (
    <section
      aria-label="Tổng quan điều ước"
      className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#F2DCE2] border border-[#F2DCE2] rounded-2xl overflow-hidden"
    >
      <div className="bg-white p-5 sm:px-6">
        <p className="text-xs font-medium text-[#6B545C] mb-1">Tổng điều ước</p>
        <p className="text-2xl font-display font-medium text-[#2B1E23] tabular-nums">
          {stats.total}
        </p>
      </div>
      <div className="bg-white p-5 sm:px-6">
        <p className="text-xs font-medium text-[#6B545C] mb-1">Đang ấp ủ</p>
        <p className="text-2xl font-display font-medium text-[#B04462] tabular-nums">
          {stats.openCount}
        </p>
      </div>
      <div className="bg-white p-5 sm:px-6">
        <p className="text-xs font-medium text-[#6B545C] mb-1">Đã nhận lời</p>
        <p className="text-2xl font-display font-medium text-[#2B1E23] tabular-nums">
          {stats.reservedCount}
        </p>
      </div>
      <div className="bg-white p-5 sm:px-6">
        <p className="text-xs font-medium text-[#6B545C] mb-1">
          Đã thành hiện thực
        </p>
        <div className="flex items-baseline gap-2.5 flex-wrap">
          <p className="text-2xl font-display font-medium text-[#2B1E23] tabular-nums">
            {stats.fulfilledCount}
          </p>
          {stats.totalEstimate > 0 && (
            <span className="text-xs text-[#7C636B] tabular-nums">
              / Dự kiến {formatVnd(stats.totalEstimate)}
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
