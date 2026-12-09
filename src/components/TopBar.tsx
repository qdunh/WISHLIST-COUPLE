interface TopBarProps {
  inCoupleSpace: boolean;
  isCloudUser: boolean;
  onAddWish: () => void;
  onSignInGoogle: () => void;
  onOpenJoinModal: () => void;
  onGoSection: (section: 'all' | 'open' | 'fulfilled') => void;
  onGoHome: () => void;
}

export function TopBar({
  inCoupleSpace,
  isCloudUser,
  onAddWish,
  onSignInGoogle,
  onOpenJoinModal,
  onGoSection,
  onGoHome,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#FFFCFC]/95 backdrop-blur-sm border-b border-[#F2DCE2]">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={onGoHome}
          className="font-display text-2xl font-medium tracking-tight text-[#2B1E23] hover:text-[#B04462] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B04462] rounded"
        >
          Đôi Mình
        </button>

        {inCoupleSpace ? (
          <nav
            aria-label="Điều hướng chính"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#6B545C]"
          >
            <button
              type="button"
              onClick={() => onGoSection('all')}
              className="hover:text-[#2B1E23] hover:underline underline-offset-4 decoration-[#D991A4] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B04462] rounded"
            >
              Danh sách
            </button>
            <button
              type="button"
              onClick={() => onGoSection('open')}
              className="hover:text-[#2B1E23] hover:underline underline-offset-4 decoration-[#D991A4] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B04462] rounded"
            >
              Chờ thực hiện
            </button>
            <button
              type="button"
              onClick={() => onGoSection('fulfilled')}
              className="hover:text-[#2B1E23] hover:underline underline-offset-4 decoration-[#D991A4] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B04462] rounded"
            >
              Kỷ niệm
            </button>
            <button
              type="button"
              onClick={onOpenJoinModal}
              className="hover:text-[#2B1E23] hover:underline underline-offset-4 decoration-[#D991A4] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B04462] rounded"
            >
              Mã ghép đôi
            </button>
          </nav>
        ) : (
          <nav
            aria-label="Giới thiệu"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#6B545C]"
          >
            <a
              href="#pairing-panel"
              className="hover:text-[#2B1E23] hover:underline underline-offset-4 decoration-[#D991A4] transition-colors whitespace-nowrap shrink-0"
            >
              Tạo không gian
            </a>
            <a
              href="#pairing-panel"
              className="hover:text-[#2B1E23] hover:underline underline-offset-4 decoration-[#D991A4] transition-colors whitespace-nowrap shrink-0"
            >
              Tham gia mã
            </a>
            <a
              href="#how-it-works"
              className="hover:text-[#2B1E23] hover:underline underline-offset-4 decoration-[#D991A4] transition-colors whitespace-nowrap shrink-0"
            >
              Cách hoạt động
            </a>
          </nav>
        )}

        <div className="flex items-center shrink-0">
          {inCoupleSpace ? (
            <button
              type="button"
              onClick={onAddWish}
              className="px-4 py-2 text-sm font-medium text-white bg-[#B04462] hover:bg-[#993652] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B04462]"
            >
              Thêm điều ước
            </button>
          ) : isCloudUser ? (
            <button
              type="button"
              onClick={onOpenJoinModal}
              className="px-4 py-2 text-sm font-medium text-white bg-[#B04462] hover:bg-[#993652] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B04462]"
            >
              Không gian của tôi
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignInGoogle}
              className="px-4 py-2 text-sm font-medium text-white bg-[#B04462] hover:bg-[#993652] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B04462]"
            >
              Đăng nhập Google
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
