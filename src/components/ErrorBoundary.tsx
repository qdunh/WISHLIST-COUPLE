import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Đã có sự cố xảy ra.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Uncaught error:', error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (this.state.hasError) {
      let friendly = 'Ứng dụng gặp trục trặc nhỏ khi kết nối dữ liệu.';
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string };
        if (parsed?.error) {
          friendly = `Không thể hoàn tất thao tác: ${parsed.error}`;
        }
      } catch {
        if (this.state.message) {
          friendly = this.state.message;
        }
      }

      return (
        <div className="min-h-screen bg-[#FFFCFC] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#F2DCE2] rounded-2xl p-8 text-center">
            <h1 className="font-display text-2xl font-medium text-[#2B1E23] mb-3">
              Rất tiếc, đã có lỗi xảy ra
            </h1>
            <p className="text-sm text-[#6B545C] leading-relaxed mb-6">{friendly}</p>
            <button
              type="button"
              onClick={this.handleReset}
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#B04462] hover:bg-[#993652] rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B04462]"
            >
              Thử tải lại
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
