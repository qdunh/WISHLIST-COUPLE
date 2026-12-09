import { useState, type FormEvent } from 'react';
import { ArrowRight, KeyRound, Plus } from 'lucide-react';
import {
  normalizeJoinCode,
  validateCreateCoupleInput,
  validateJoinCoupleInput,
} from '../utils/wishlistLogic';

interface WelcomePairingProps {
  isCloudSignedIn: boolean;
  cloudUserEmail: string | null;
  cloudUserName: string | null;
  initialTab?: 'create' | 'join';
  initialJoinCode?: string;
  isBusy: boolean;
  serverError: string | null;
  onCreateCouple: (input: {
    title: string;
    partnerName: string;
    anniversaryDate: string;
  }) => Promise<void>;
  onJoinCouple: (input: { code: string; partnerName: string }) => Promise<void>;
  onOpenSampleSpace: () => void;
  onSignInGoogle: () => void;
  onSignOutGoogle: () => void;
}

export function WelcomePairing({
  isCloudSignedIn,
  cloudUserEmail,
  cloudUserName,
  initialTab = 'create',
  initialJoinCode = '',
  isBusy,
  serverError,
  onCreateCouple,
  onJoinCouple,
  onOpenSampleSpace,
  onSignInGoogle,
  onSignOutGoogle,
}: WelcomePairingProps) {
  const [activeTab, setActiveTab] = useState<'create' | 'join'>(initialTab);
  const [coupleTitle, setCoupleTitle] = useState('');
  const [createName, setCreateName] = useState(cloudUserName ?? '');
  const [anniversaryDate, setAnniversaryDate] = useState('');

  const [joinCode, setJoinCode] = useState(normalizeJoinCode(initialJoinCode));
  const [joinName, setJoinName] = useState(cloudUserName ?? '');
  const [formError, setFormError] = useState<string | null>(null);

  const visibleError = formError || serverError;

  const handleCreateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const check = validateCreateCoupleInput({
      title: coupleTitle,
      partnerName: createName,
    });
    if (!check.valid) {
      setFormError(check.error || 'Thông tin chưa hợp lệ.');
      return;
    }
    await onCreateCouple({
      title: coupleTitle.trim(),
      partnerName: createName.trim(),
      anniversaryDate,
    });
  };

  const handleJoinSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const check = validateJoinCoupleInput({
      code: joinCode,
      partnerName: joinName,
    });
    if (!check.valid) {
      setFormError(check.error || 'Mã tham gia chưa hợp lệ.');
      return;
    }
    await onJoinCouple({
      code: check.normalizedCode,
      partnerName: joinName.trim(),
    });
  };

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-8 py-10 sm:py-16">
      <section
        id="pairing-panel"
        className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch"
      >
        <div className="lg:col-span-6 flex flex-col justify-center">
          <p className="text-xs font-medium tracking-wide text-[#B04462] mb-3">
            Wishlist dành riêng cho hai người
          </p>
          <h1
            className="font-display text-4xl sm:text-5xl font-medium text-[#2B1E23] leading-[1.14] mb-4"
            style={{ textWrap: 'balance' }}
          >
            Những điều nhỏ bé, ấp ủ cùng nhau.
          </h1>
          <p className="text-base text-[#6B545C] leading-relaxed mb-8 max-w-xl">
            Ghi lại những món quà thầm mong, buổi hẹn hò cuối tuần hay chuyến đi
            đang dự định. Chỉ cần một mã ghép đôi 6 ký tự để hai bạn kết nối và
            cùng nhau biến từng điều ước thành hiện thực.
          </p>

          <div className="bg-white border border-[#F2DCE2] rounded-2xl p-6 sm:p-7 shadow-[0_12px_36px_-18px_rgba(176,68,98,0.14)]">
            <div
              role="tablist"
              aria-label="Chọn cách bắt đầu"
              className="grid grid-cols-2 gap-1.5 p-1 bg-[#FDF5F7] rounded-xl mb-6 border border-[#F4E3E8]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'create'}
                onClick={() => {
                  setActiveTab('create');
                  setFormError(null);
                }}
                className={`py-2.5 px-3 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center justify-center gap-2 ${
                  activeTab === 'create'
                    ? 'bg-white text-[#2B1E23] shadow-xs border border-[#F2DCE2]'
                    : 'text-[#6B545C] hover:text-[#2B1E23]'
                }`}
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Tạo không gian</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'join'}
                onClick={() => {
                  setActiveTab('join');
                  setFormError(null);
                }}
                className={`py-2.5 px-3 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center justify-center gap-2 ${
                  activeTab === 'join'
                    ? 'bg-white text-[#2B1E23] shadow-xs border border-[#F2DCE2]'
                    : 'text-[#6B545C] hover:text-[#2B1E23]'
                }`}
              >
                <KeyRound className="w-4 h-4" aria-hidden="true" />
                <span>Nhập mã tham gia</span>
              </button>
            </div>

            {visibleError && (
              <div
                role="alert"
                className="mb-5 px-4 py-3 rounded-xl bg-[#FFF2F4] border border-[#F3C6D0] text-sm text-[#992C48]"
              >
                {visibleError}
              </div>
            )}

            {activeTab === 'create' ? (
              <form onSubmit={handleCreateSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="couple-title-input"
                    className="block text-sm font-medium text-[#2B1E23] mb-1.5"
                  >
                    Tên không gian của hai bạn
                  </label>
                  <input
                    id="couple-title-input"
                    type="text"
                    value={coupleTitle}
                    onChange={(e) => setCoupleTitle(e.target.value)}
                    placeholder="Ví dụ: Minh & Linh"
                    maxLength={80}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FFFCFC] border border-[#EBD1D9] rounded-xl text-[#2B1E23] placeholder:text-[#A38A92] focus:outline-none focus:border-[#B04462] focus:ring-2 focus:ring-[#FADCE4]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="create-partner-name"
                      className="block text-sm font-medium text-[#2B1E23] mb-1.5"
                    >
                      Tên của bạn
                    </label>
                    <input
                      id="create-partner-name"
                      type="text"
                      value={createName}
                      onChange={(e) => setCreateName(e.target.value)}
                      placeholder="Ví dụ: Minh"
                      maxLength={60}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FFFCFC] border border-[#EBD1D9] rounded-xl text-[#2B1E23] placeholder:text-[#A38A92] focus:outline-none focus:border-[#B04462] focus:ring-2 focus:ring-[#FADCE4]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="create-anniversary"
                      className="block text-sm font-medium text-[#2B1E23] mb-1.5"
                    >
                      Ngày kỷ niệm (tuỳ chọn)
                    </label>
                    <input
                      id="create-anniversary"
                      type="date"
                      value={anniversaryDate}
                      onChange={(e) => setAnniversaryDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FFFCFC] border border-[#EBD1D9] rounded-xl text-[#2B1E23] focus:outline-none focus:border-[#B04462] focus:ring-2 focus:ring-[#FADCE4]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isBusy}
                  className="w-full py-3 px-5 text-sm font-medium text-white bg-[#B04462] hover:bg-[#993652] disabled:opacity-60 rounded-xl transition-colors flex items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B04462]"
                >
                  <span>{isBusy ? 'Đang khởi tạo...' : 'Tạo mã ghép đôi'}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleJoinSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="join-code-input"
                    className="block text-sm font-medium text-[#2B1E23] mb-1.5"
                  >
                    Mã ghép đôi (6 ký tự)
                  </label>
                  <input
                    id="join-code-input"
                    type="text"
                    value={joinCode}
                    onChange={(e) => setJoinCode(normalizeJoinCode(e.target.value))}
                    placeholder="ROSE26"
                    maxLength={6}
                    autoCapitalize="characters"
                    spellCheck={false}
                    className="w-full px-4 py-3 text-lg font-mono-code tracking-[0.28em] uppercase bg-[#FFFCFC] border border-[#EBD1D9] rounded-xl text-[#2B1E23] placeholder:text-[#C5ABB3] focus:outline-none focus:border-[#B04462] focus:ring-2 focus:ring-[#FADCE4]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="join-partner-name"
                    className="block text-sm font-medium text-[#2B1E23] mb-1.5"
                  >
                    Tên của bạn
                  </label>
                  <input
                    id="join-partner-name"
                    type="text"
                    value={joinName}
                    onChange={(e) => setJoinName(e.target.value)}
                    placeholder="Ví dụ: Linh"
                    maxLength={60}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FFFCFC] border border-[#EBD1D9] rounded-xl text-[#2B1E23] placeholder:text-[#A38A92] focus:outline-none focus:border-[#B04462] focus:ring-2 focus:ring-[#FADCE4]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isBusy}
                  className="w-full py-3 px-5 text-sm font-medium text-white bg-[#B04462] hover:bg-[#993652] disabled:opacity-60 rounded-xl transition-colors flex items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B04462]"
                >
                  <span>{isBusy ? 'Đang kết nối...' : 'Tham gia không gian'}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </form>
            )}

            <div className="mt-5 pt-4 border-t border-[#F4E3E8] flex flex-wrap items-center justify-between gap-3 text-xs text-[#6B545C]">
              {isCloudSignedIn ? (
                <>
                  <span>
                    Đồng bộ đám mây · {cloudUserEmail || cloudUserName || 'Tài khoản Google'}
                  </span>
                  <button
                    type="button"
                    onClick={onSignOutGoogle}
                    className="text-[#B04462] hover:underline font-medium whitespace-nowrap shrink-0"
                  >
                    Đăng xuất
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onOpenSampleSpace}
                    className="text-[#B04462] hover:underline font-medium whitespace-nowrap shrink-0"
                  >
                    Xem không gian mẫu (ROSE26)
                  </button>
                  <button
                    type="button"
                    onClick={onSignInGoogle}
                    className="text-[#6B545C] hover:text-[#2B1E23] hover:underline whitespace-nowrap shrink-0"
                  >
                    Đồng bộ đám mây qua Google
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 flex">
          <div className="w-full rounded-2xl overflow-hidden border border-[#F2DCE2] bg-[#FDF5F7] min-h-[300px] lg:min-h-[540px] relative">
            <img
              src="/src/assets/images/hero_couple_morning_1796784734068.jpg"
              alt="Bàn trà buổi sáng với hai tách cà phê và bình hoa hồng phấn"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      <section
        id="how-it-works"
        className="mt-16 pt-12 border-t border-[#F2DCE2] grid grid-cols-1 md:grid-cols-3 gap-8"
      >
        <div>
          <p className="text-xs font-medium text-[#B04462] mb-2">01. Khởi tạo nhẹ nhàng</p>
          <h2 className="font-display text-xl font-medium text-[#2B1E23] mb-2">
            Tạo góc riêng chỉ trong vài giây
          </h2>
          <p className="text-sm text-[#6B545C] leading-relaxed">
            Đặt tên không gian chung và nhận ngay một mã ghép đôi 6 ký tự duy
            nhất dành riêng cho hai bạn.
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-[#B04462] mb-2">02. Kết nối hai người</p>
          <h2 className="font-display text-xl font-medium text-[#2B1E23] mb-2">
            Gửi mã để người thương tham gia
          </h2>
          <p className="text-sm text-[#6B545C] leading-relaxed">
            Người ấy chỉ cần nhập đúng mã 6 ký tự là cả hai cùng nhìn thấy và
            cập nhật danh sách điều ước theo thời gian thực.
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-[#B04462] mb-2">03. Trao gửi bất ngờ</p>
          <h2 className="font-display text-xl font-medium text-[#2B1E23] mb-2">
            Nhận lời & lưu giữ kỷ niệm
          </h2>
          <p className="text-sm text-[#6B545C] leading-relaxed">
            Đánh dấu những điều bạn muốn thực hiện cho nửa kia, kể cả giữ bí mật
            nhỏ cho đến ngày hoàn thành.
          </p>
        </div>
      </section>
    </main>
  );
}
