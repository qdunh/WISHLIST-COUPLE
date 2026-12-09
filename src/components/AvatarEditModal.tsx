import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Camera, Loader2, Trash2, X } from 'lucide-react';
import {
  getPartnerInitial,
  isValidAvatarSrc,
  resizeImageFileToAvatarDataUrl,
} from '../utils/avatarImage';

interface AvatarEditModalProps {
  partnerName: string;
  currentAvatar: string;
  isBusy: boolean;
  onClose: () => void;
  onSave: (avatarUrl: string) => Promise<void>;
}

export function AvatarEditModal({
  partnerName,
  currentAvatar,
  isBusy,
  onClose,
  onSave,
}: AvatarEditModalProps) {
  const [avatarUrl, setAvatarUrl] = useState(currentAvatar);
  const [isProcessing, setIsProcessing] = useState(false);
  const [previewError, setPreviewError] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setPreviewError(false);
    setIsProcessing(true);
    try {
      const dataUrl = await resizeImageFileToAvatarDataUrl(file);
      setAvatarUrl(dataUrl);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Không thể xử lý tệp ảnh này.'
      );
    } finally {
      setIsProcessing(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = avatarUrl.trim();
    if (!isValidAvatarSrc(trimmed)) {
      setError(
        'Đường dẫn ảnh không hợp lệ (hỗ trợ ảnh tải lên hoặc URL http://, https://).'
      );
      return;
    }
    await onSave(trimmed);
  };

  const showImage = Boolean(avatarUrl.trim()) && isValidAvatarSrc(avatarUrl) && !previewError;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2B1E23]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="avatar-modal-title"
    >
      <div className="bg-white border border-[#F2DCE2] rounded-2xl w-full max-w-md p-6 sm:p-7 shadow-[0_24px_60px_-20px_rgba(43,30,35,0.28)]">
        <div className="flex items-center justify-between gap-4 mb-5">
          <h2
            id="avatar-modal-title"
            className="font-display text-2xl font-medium text-[#2B1E23]"
          >
            Ảnh đại diện của {partnerName}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại ảnh đại diện"
            className="p-2 text-[#6B545C] hover:text-[#2B1E23] rounded-lg hover:bg-[#FDF5F7] transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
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

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="flex flex-col items-center gap-4 py-2">
            <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-[#EBD1D9] bg-[#FDF5F7] flex items-center justify-center">
              {showImage ? (
                <img
                  src={avatarUrl.trim()}
                  alt={`Xem trước ảnh đại diện của ${partnerName}`}
                  referrerPolicy="no-referrer"
                  onError={() => setPreviewError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="font-display text-3xl font-medium text-[#B04462]">
                  {getPartnerInitial(partnerName)}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2.5 flex-wrap justify-center">
              <label className="px-4 py-2 text-xs font-medium text-white bg-[#B04462] hover:bg-[#993652] rounded-xl transition-colors cursor-pointer inline-flex items-center gap-1.5">
                {isProcessing ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    <span>Đang xử lý ảnh...</span>
                  </>
                ) : (
                  <>
                    <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Chọn ảnh từ máy</span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>

              {avatarUrl.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    setAvatarUrl('');
                    setPreviewError(false);
                    setError(null);
                  }}
                  className="px-3.5 py-2 text-xs font-medium text-[#6B545C] hover:text-[#992C48] bg-[#FDF5F7] border border-[#EBD1D9] rounded-xl transition-colors inline-flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Gỡ ảnh</span>
                </button>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="avatar-url-input"
              className="block text-xs font-medium text-[#6B545C] mb-1.5"
            >
              Hoặc dán đường dẫn ảnh cá nhân (https://...)
            </label>
            <input
              id="avatar-url-input"
              type="url"
              value={avatarUrl.startsWith('data:') ? '' : avatarUrl}
              onChange={(e) => {
                setAvatarUrl(e.target.value);
                setPreviewError(false);
                setError(null);
              }}
              placeholder={
                avatarUrl.startsWith('data:')
                  ? 'Đã chọn ảnh tải lên từ thiết bị'
                  : 'https://...'
              }
              maxLength={500}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FFFCFC] border border-[#EBD1D9] rounded-xl text-[#2B1E23] placeholder:text-[#A38A92] focus:outline-none focus:border-[#B04462] focus:ring-2 focus:ring-[#FADCE4]"
            />
          </div>

          <div className="pt-1 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium text-[#6B545C] hover:text-[#2B1E23] bg-white border border-[#EBD1D9] rounded-xl transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isBusy || isProcessing}
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#B04462] hover:bg-[#993652] disabled:opacity-60 rounded-xl transition-colors"
            >
              {isBusy ? 'Đang lưu...' : 'Lưu ảnh đại diện'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
