import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Terjadi kesalahan pada aplikasi.' };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Publika ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'Maaf, terjadi gangguan sementara saat memuat data.';
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error) {
          friendly = `Kendala akses data: ${parsed.error}`;
        }
      } catch {
        if (this.state.message) friendly = this.state.message;
      }

      return (
        <div className="min-h-screen bg-[#FCFFE0] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-3xl p-6 shadow-xl border-2 border-[#B5175E] text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-[#FCE7F3] flex items-center justify-center text-3xl">
              🌷
            </div>
            <h2 className="font-hellprint text-2xl text-[#B5175E] mb-2">Ups, Ada Kendala!</h2>
            <p className="font-silverstone text-sm text-[#4A2538] mb-5 break-words">{friendly}</p>
            <button
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="font-bwp px-6 py-2.5 rounded-full bg-[#B5175E] text-[#FCFFE0] text-lg shadow-md hover:scale-105 active:scale-95 transition-transform cursor-pointer"
            >
              Muat Ulang Publika
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
