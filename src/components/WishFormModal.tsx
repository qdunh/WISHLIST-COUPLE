import { useState, type FormEvent } from 'react';
import { Image as ImageIcon, Loader2, X } from 'lucide-react';
import type {
  WishCategory,
  WishImageKey,
  WishItem,
  WishPriority,
} from '../types/wishlist';
import {
  CATEGORY_LABELS,
  getWishDisplayImage,
  PRIORITY_LABELS,
  validateWishInput,
  WISH_IMAGE_OPTIONS,
} from '../utils/wishlistLogic';

interface WishFormModalProps {
  editingWish: WishItem | null;
  isBusy: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    title: string;
    note: string;
    category: WishCategory;
    priority: WishPriority;
    priceEstimate: number;
    link: string;
    imageKey: WishImageKey;
    customImageUrl: string;
  }) => Promise<void>;
}

export function WishFormModal({
  editingWish,
  isBusy,
  onClose,
  onSubmit,
}: WishFormModalProps) {
  const [title, setTitle] = useState(editingWish?.title ?? '');
  const [note, setNote] = useState(editingWish?.note ?? '');
  const [category, setCategory] = useState<WishCategory>(
    editingWish?.category ?? 'gift'
  );
  const [priority, setPriority] = useState<WishPriority>(
    editingWish?.priority ?? 'soon'
  );
  const [priceStr, setPriceStr] = useState(
    editingWish && editingWish.priceEstimate > 0
      ? String(editingWish.priceEstimate)
      : ''
  );
  const [link, setLink] = useState(editingWish?.link ?? '');
  const [imageKey, setImageKey] = useState<WishImageKey>(
    editingWish?.imageKey ?? 'none'
  );
  const [customImageUrl, setCustomImageUrl] = useState(
    editingWish?.customImageUrl ?? ''
  );
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractNotice, setExtractNotice] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const previewSrc = getWishDisplayImage(imageKey, customImageUrl);

  const handleExtractFromLink = async () => {
    const cleanLink = link.trim();
    setError(null);
    setExtractNotice(null);
    setPreviewError(false);

    if (!cleanLink || !/^https?:\/\//i.test(cleanLink)) {
      setError('Vui lòng nhập đường dẫn sản phẩm bắt đầu bằng http:// hoặc https:// trước khi lấy ảnh.');
      return;
    }

    setIsExtracting(true);
    try {
      const resp = await fetch('/api/extract-product-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: cleanLink }),
      });
      const data = (await resp.json()) as {
        imageUrl?: string | null;
        title?: string | null;
        error?: string;
      };

      if (!resp.ok || !data.imageUrl) {
        setImageKey('custom');
        setExtractNotice(
          data.error ||
            'Không thể tự lấy ảnh từ trang này. Bạn có thể dán trực tiếp link ảnh (URL) bên dưới.'
        );
        if (!title.trim() && data.title) {
          setTitle(data.title);
        }
        return;
      }

      setCustomImageUrl(data.imageUrl);
      setImageKey('custom');
      setPreviewError(false);
      if (!title.trim() && data.title) {
        setTitle(data.title);
      }
      setExtractNotice('Đã lấy ảnh minh họa từ đường link sản phẩm.');
    } catch {
      setImageKey('custom');
      setExtractNotice(
        'Không thể kết nối tới đường dẫn này. Bạn có thể dán trực tiếp link ảnh (URL) bên dưới.'
      );
    } finally {
      setIsExtracting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const priceNum = priceStr.trim() === '' ? 0 : Number(priceStr);
    const check = validateWishInput({
      title,
      note,
      priceEstimate: priceNum,
      link,
      imageKey,
      customImageUrl,
    });
    if (!check.valid) {
      setError(check.error || 'Thông tin chưa hợp lệ.');
      return;
    }

    await onSubmit({
      title,
      note,
      category,
      priority,
      priceEstimate: priceNum,
      link,
      imageKey,
      customImageUrl,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2B1E23]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wish-modal-title"
    >
      <div className="bg-white border border-[#F2DCE2] rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 sm:p-7 shadow-[0_24px_60px_-20px_rgba(43,30,35,0.28)]">
        <div className="flex items-center justify-between gap-4 mb-5">
          <h2
            id="wish-modal-title"
            className="font-display text-2xl font-medium text-[#2B1E23]"
          >
            {editingWish ? 'Chỉnh sửa điều ước' : 'Thêm điều ước mới'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng biểu mẫu điều ước"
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

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="wish-title-input"
              className="block text-sm font-medium text-[#2B1E23] mb-1.5"
            >
              Tên điều ước
            </label>
            <input
              id="wish-title-input"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Chuyến đi Đà Lạt ngắm bình minh"
              maxLength={120}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FFFCFC] border border-[#EBD1D9] rounded-xl text-[#2B1E23] placeholder:text-[#A38A92] focus:outline-none focus:border-[#B04462] focus:ring-2 focus:ring-[#FADCE4]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="wish-category-select"
                className="block text-sm font-medium text-[#2B1E23] mb-1.5"
              >
                Phân loại
              </label>
              <select
                id="wish-category-select"
                value={category}
                onChange={(e) => setCategory(e.target.value as WishCategory)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FFFCFC] border border-[#EBD1D9] rounded-xl text-[#2B1E23] focus:outline-none focus:border-[#B04462] focus:ring-2 focus:ring-[#FADCE4]"
              >
                {(Object.keys(CATEGORY_LABELS) as WishCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="wish-priority-select"
                className="block text-sm font-medium text-[#2B1E23] mb-1.5"
              >
                Mức độ mong muốn
              </label>
              <select
                id="wish-priority-select"
                value={priority}
                onChange={(e) => setPriority(e.target.value as WishPriority)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FFFCFC] border border-[#EBD1D9] rounded-xl text-[#2B1E23] focus:outline-none focus:border-[#B04462] focus:ring-2 focus:ring-[#FADCE4]"
              >
                {(Object.keys(PRIORITY_LABELS) as WishPriority[]).map((pri) => (
                  <option key={pri} value={pri}>
                    {PRIORITY_LABELS[pri]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="wish-price-input"
                className="block text-sm font-medium text-[#2B1E23] mb-1.5"
              >
                Ngân sách dự kiến (VNĐ)
              </label>
              <input
                id="wish-price-input"
                type="number"
                min={0}
                step={10000}
                value={priceStr}
                onChange={(e) => setPriceStr(e.target.value)}
                placeholder="Ví dụ: 500000"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FFFCFC] border border-[#EBD1D9] rounded-xl text-[#2B1E23] placeholder:text-[#A38A92] focus:outline-none focus:border-[#B04462] focus:ring-2 focus:ring-[#FADCE4] tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="wish-image-select"
                className="block text-sm font-medium text-[#2B1E23] mb-1.5"
              >
                Ảnh minh họa
              </label>
              <select
                id="wish-image-select"
                value={imageKey}
                onChange={(e) => {
                  const nextKey = e.target.value as WishImageKey;
                  setImageKey(nextKey);
                  setPreviewError(false);
                  setExtractNotice(null);
                }}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FFFCFC] border border-[#EBD1D9] rounded-xl text-[#2B1E23] focus:outline-none focus:border-[#B04462] focus:ring-2 focus:ring-[#FADCE4]"
              >
                {WISH_IMAGE_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="wish-link-input"
              className="block text-sm font-medium text-[#2B1E23] mb-1.5"
            >
              Đường dẫn sản phẩm (tuỳ chọn)
            </label>
            <div className="flex items-center gap-2">
              <input
                id="wish-link-input"
                type="url"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="https://..."
                maxLength={300}
                className="flex-1 min-w-0 px-3.5 py-2.5 text-sm bg-[#FFFCFC] border border-[#EBD1D9] rounded-xl text-[#2B1E23] placeholder:text-[#A38A92] focus:outline-none focus:border-[#B04462] focus:ring-2 focus:ring-[#FADCE4]"
              />
              <button
                type="button"
                onClick={handleExtractFromLink}
                disabled={isExtracting || !link.trim()}
                className="px-3.5 py-2.5 text-xs font-medium text-[#B04462] bg-[#FDF5F7] hover:bg-[#FCECF1] disabled:opacity-50 border border-[#EBD1D9] rounded-xl transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
              >
                {isExtracting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    <span>Đang lấy...</span>
                  </>
                ) : (
                  <>
                    <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Lấy ảnh từ link</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {imageKey === 'custom' && (
            <div className="bg-[#FDF5F7] border border-[#F2DCE2] rounded-xl p-3.5 space-y-2.5">
              <label
                htmlFor="wish-custom-image-input"
                className="block text-xs font-medium text-[#2B1E23]"
              >
                Đường dẫn ảnh minh họa (URL)
              </label>
              <input
                id="wish-custom-image-input"
                type="url"
                value={customImageUrl}
                onChange={(e) => {
                  setCustomImageUrl(e.target.value);
                  setPreviewError(false);
                }}
                placeholder="https://... (tự động điền khi lấy từ link sản phẩm)"
                maxLength={500}
                className="w-full px-3 py-2 text-xs bg-white border border-[#EBD1D9] rounded-lg text-[#2B1E23] placeholder:text-[#A38A92] focus:outline-none focus:border-[#B04462] focus:ring-2 focus:ring-[#FADCE4]"
              />
              {extractNotice && (
                <p className="text-xs text-[#6B545C] leading-relaxed">
                  {extractNotice}
                </p>
              )}
              {previewSrc && !previewError && (
                <div className="aspect-[16/9] w-full rounded-lg overflow-hidden border border-[#F2DCE2] bg-white">
                  <img
                    src={previewSrc}
                    alt="Xem trước ảnh minh họa"
                    referrerPolicy="no-referrer"
                    onError={() => setPreviewError(true)}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              {previewSrc && previewError && (
                <p className="text-xs text-[#992C48]">
                  Không tải được ảnh xem trước từ đường dẫn này. Hãy thử đường dẫn ảnh khác.
                </p>
              )}
            </div>
          )}

          <div>
            <label
              htmlFor="wish-note-input"
              className="block text-sm font-medium text-[#2B1E23] mb-1.5"
            >
              Lời nhắn nhỏ cho người thương
            </label>
            <textarea
              id="wish-note-input"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ghi chú về màu sắc, địa điểm hoặc lý do bạn thích điều này..."
              maxLength={500}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FFFCFC] border border-[#EBD1D9] rounded-xl text-[#2B1E23] placeholder:text-[#A38A92] focus:outline-none focus:border-[#B04462] focus:ring-2 focus:ring-[#FADCE4]"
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
              {isBusy
                ? 'Đang lưu...'
                : editingWish
                  ? 'Lưu thay đổi'
                  : 'Lưu điều ước'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
