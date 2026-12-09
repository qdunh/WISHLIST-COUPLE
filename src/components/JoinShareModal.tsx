import { useState, type FormEvent } from 'react';
import { Check, Copy, X } from 'lucide-react';
import {
  normalizeJoinCode,
  validateJoinCoupleInput,
} from '../utils/wishlistLogic';

interface JoinShareModalProps {
  currentCode: string | null;
  defaultName: string;
  isBusy: boolean;
  onClose: () => void;
  onJoinAnotherCode: (input: { code: string; partnerName: string }) => Promise<void>;
}

export function JoinShareModal({
  currentCode,
  defaultName,
  isBusy,
  onClose,
  onJoinAnotherCode,
}: JoinShareModalProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [code, setCode] = useState('');
  const [partnerName, setPartnerName] = useState(defaultName);
  const [error, setError] = useState<string | null>(null);

  const shareUrl = currentCode
    ? `${window.location.origin}${window.location.pathname}?code=${currentCode}`
    : '';

  const handleCopyCode = async () => {
    if (!currentCode) return;
    try {
      await navigator.clipboard.writeText(currentCode);
    } catch {
      // Ignore clipboard rejection
    }
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // Ignore clipboard rejection
    }
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleJoinSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const check = validateJoinCoupleInput({ code, partnerName });
    if (!check.valid) {
      setError(check.error || 'Mã ghép đôi chưa hợp lệ.');
      return;
    }
    try {
      await onJoinAnotherCode({
        code: check.normalizedCode,
        partnerName: partnerName.trim(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tham gia không gian.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2B1E23]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="join-share-modal-title"
    >
      <div className="bg-white border border-[#F2DCE2] rounded-2xl w-full max-w-md p-6 sm:p-7 shadow-[0_24px_60px_-20px_rgba(43,30,35,0.28)]">
        <div className="flex items-center justify-between gap-4 mb-5">
          <h2
            id="join-share-modal-title"
            className="font-display text-2xl font-medium text-[#2B1E23]"
          >
            Mã ghép đôi cho 2 người
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại mã ghép đôi"
            className="p-2 text-[#6B545C] hover:text-[#2B1E23] rounded-lg hover:bg-[#FDF5F7] transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {currentCode && (
          <div className="bg-[#FDF5F7] border border-[#F2DCE2] rounded-xl p-5 mb-6 text-center">
            <p className="text-xs font-medium text-[#6B545C] mb-1.5">
              Gửi mã này để người thương cùng tham gia
            </p>
            <p className="font-mono-code text-3xl font-semibold tracking-[0.26em] text-[#B04462] mb-4">
              {currentCode}
            </p>
            <div className="flex items-center justify-center gap-2.5 flex-wrap">
              <button
                type="button"
                onClick={handleCopyCode}
                className="px-3.5 py-2 text-xs font-medium text-[#2B1E23] bg-white border border-[#EBD1D9] rounded-lg hover:bg-[#FFF9FA] transition-colors inline-flex items-center gap-1.5"
              >
                {copiedCode ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#B04462]" aria-hidden="true" />
                    <span>Đã chép mã</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Chép mã</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleCopyLink}
                className="px-3.5 py-2 text-xs font-medium text-white bg-[#B04462] hover:bg-[#993652] rounded-lg transition-colors"
              >
                {copiedLink ? 'Đã chép liên kết mời' : 'Chép liên kết mời'}
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleJoinSubmit} className="space-y-3.5 pt-2 border-t border-[#F4E3E8]">
          <p className="text-sm font-medium text-[#2B1E23] pt-2">
            Hoặc nhập mã của người thương để tham gia
          </p>

          {error && (
            <div
              role="alert"
              className="px-4 py-3 rounded-xl bg-[#FFF2F4] border border-[#F3C6D0] text-sm text-[#992C48]"
            >
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="modal-join-code"
              className="block text-xs font-medium text-[#6B545C] mb-1"
            >
              Mã ghép đôi (6 ký tự)
            </label>
            <input
              id="modal-join-code"
              type="text"
              value={code}
              onChange={(e) => setCode(normalizeJoinCode(e.target.value))}
              placeholder="ROSE26"
              maxLength={6}
              autoCapitalize="characters"
              className="w-full px-3.5 py-2.5 text-base font-mono-code tracking-[0.22em] uppercase bg-[#FFFCFC] border border-[#EBD1D9] rounded-xl text-[#2B1E23] focus:outline-none focus:border-[#B04462] focus:ring-2 focus:ring-[#FADCE4]"
            />
          </div>

          <div>
            <label
              htmlFor="modal-join-name"
              className="block text-xs font-medium text-[#6B545C] mb-1"
            >
              Tên của bạn
            </label>
            <input
              id="modal-join-name"
              type="text"
              value={partnerName}
              onChange={(e) => setPartnerName(e.target.value)}
              placeholder="Ví dụ: Linh"
              maxLength={60}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FFFCFC] border border-[#EBD1D9] rounded-xl text-[#2B1E23] focus:outline-none focus:border-[#B04462] focus:ring-2 focus:ring-[#FADCE4]"
            />
          </div>

          <button
            type="submit"
            disabled={isBusy}
            className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#B04462] hover:bg-[#993652] disabled:opacity-60 rounded-xl transition-colors"
          >
            {isBusy ? 'Đang tham gia...' : 'Tham gia không gian này'}
          </button>
        </form>
      </div>
    </div>
  );
}
