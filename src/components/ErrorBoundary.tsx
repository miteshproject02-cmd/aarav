import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8F6F1] text-[#171717] flex items-center justify-center px-6">
          <div className="max-w-lg w-full border border-[#E9E7E2] bg-white p-10">
            <p className="text-xs tracking-[0.14em] text-[#A6864C] mb-3">AURELIA ESTATES</p>
            <h1 className="font-serif text-3xl font-medium mb-4">
              Something interrupted this view
            </h1>
            <p className="text-sm text-[#525252] leading-relaxed mb-6">
              We encountered an unexpected error while loading your session. You can reload the
              application to continue browsing properties.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-3 bg-[#171717] text-[#F8F6F1] text-sm font-medium hover:bg-[#2b2b2b] transition-colors"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
