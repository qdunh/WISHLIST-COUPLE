import { useState, type FormEvent } from 'react';
import { Share2, X } from 'lucide-react';
import type { CoupleSpace, StorageMode } from '../types/wishlist';

interface CoupleSettingsModalProps {
  couple: CoupleSpace;
  storageMode: StorageMode;
  isBusy: boolean;
  onClose: () => void;
  onSave: (patch: { title: string; anniversaryDate: string }) => Promise<void>;
  onOpenShareModal: () => void;
  onSwitchOrLeave: () => void;
}

export function CoupleSettingsModal({
  couple,
  storageMode,
  isBusy,
  onClose,
  onSave,
  onOpenShareModal,
  onSwitchOrLeave,
}: CoupleSettingsModalProps) {
  const [title, setTitle] = useState(couple.title);
  const [anniversaryDate, setAnniversaryDate] = useState(couple.anniversaryDate);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Vui lòng nhập tên không gian của hai bạn.');
      return;
    }
    await onSave({ title: title.trim(), anniversaryDate });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2B1E23]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="bg-white border border-[#F2DCE2] rounded-2xl w-full max-w-md p-6 sm:p-7 shadow-[0_24px_60px_-20px_rgba(43,30,35,0.28)]">
        <div className="flex items-center justify-between gap-4 mb-5">
          <div>
            <h2
              id="settings-modal-title"
              className="font-display text-2xl font-medium text-[#2B1E23]"
            >
              Phòng &amp; Cặp đôi
            </h2>
            <p className="text-xs text-[#7C636B] mt-0.5">
              {storageMode === 'cloud'
                ? 'Đồng bộ đám mây'
                : 'Lưu trên trình duyệt'}
              {' · '}Mã phòng: {couple.joinCode}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cài đặt"
            className="p-2 text-[#6B545C] hover:text-[#2B1E23] rounded-lg hover:bg-[#FDF5F7] transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mb-5 p-3.5 rounded-xl bg-[#FDF5F7] border border-[#F2DCE2] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#2B1E23]">
              Mời người thương hoặc đổi mã ghép đôi
            </p>
            <p className="text-xs text-[#7C636B] truncate">
              Gửi liên kết mời cho mã {couple.joinCode}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenShareModal}
            className="px-3 py-1.5 text-xs font-medium text-white bg-[#B04462] hover:bg-[#993652] rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Mời / Nhập mã</span>
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 px-4 py-3 rounded-xl bg-[#FFF2F4] border border-[#F3C6D0] text-sm text-[#992C48]"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="settings-title-input"
              className="block text-sm font-medium text-[#2B1E23] mb-1.5"
            >
              Tên không gian
            </label>
            <input
              id="settings-title-input"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={80}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FFFCFC] border border-[#EBD1D9] rounded-xl text-[#2B1E23] focus:outline-none focus:border-[#B04462] focus:ring-2 focus:ring-[#FADCE4]"
            />
          </div>

          <div>
            <label
              htmlFor="settings-anniversary-input"
              className="block text-sm font-medium text-[#2B1E23] mb-1.5"
            >
              Ngày kỷ niệm
            </label>
            <input
              id="settings-anniversary-input"
              type="date"
              value={anniversaryDate}
              onChange={(e) => setAnniversaryDate(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FFFCFC] border border-[#EBD1D9] rounded-xl text-[#2B1E23] focus:outline-none focus:border-[#B04462] focus:ring-2 focus:ring-[#FADCE4]"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium text-[#6B545C] hover:text-[#2B1E23] bg-white border border-[#EBD1D9] rounded-xl transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isBusy}
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#B04462] hover:bg-[#993652] disabled:opacity-60 rounded-xl transition-colors"
            >
              {isBusy ? 'Đang lưu...' : 'Lưu cài đặt'}
            </button>
          </div>
        </form>

        <div className="mt-6 pt-5 border-t border-[#F4E3E8] flex items-center justify-between gap-3">
          <p className="text-xs text-[#6B545C]">
            Muốn chuyển sang mã ghép đôi khác?
          </p>
          <button
            type="button"
            onClick={onSwitchOrLeave}
            className="text-xs font-medium text-[#B04462] hover:underline whitespace-nowrap shrink-0"
          >
            Đổi không gian
          </button>
        </div>
      </div>
    </div>
  );
}
