import React from 'react';
import { FalxLogo } from './FalxLogo';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('FALEX ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.errorMessage;
      try {
        const parsed = JSON.parse(this.state.errorMessage);
        if (parsed?.error) {
          friendly = parsed.error;
        }
      } catch {
        // Non-JSON error message
      }

      return (
        <div className="min-h-dvh bg-theme-bg text-theme-text flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-3xl bg-theme-elevated/85 border border-white/10 p-6 text-center shadow-2xl">
            <div className="flex justify-center mb-4">
              <FalxLogo size="lg" showWordmark={false} />
            </div>
            <h1 className="font-display text-xl font-semibold text-theme-text">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-theme-muted leading-relaxed break-words">
              {friendly}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-sm font-semibold text-white hover:opacity-95 transition-opacity"
            >
              Reload FALEX
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
