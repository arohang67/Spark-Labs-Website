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
    return { hasError: true, message: error.message || 'Unexpected rendering error.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#faf7f0] p-6">
          <div className="spark-card max-w-md bg-white p-6">
            <h1 className="font-display text-xl font-extrabold text-[#111524]">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-[#3c4359]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="lego-btn lego-btn-blue mt-4 px-4 py-2 text-sm"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
