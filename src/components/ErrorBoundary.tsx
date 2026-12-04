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
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Application ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'Something went wrong while communicating with Firebase.';
      if (this.state.message.includes('Missing or insufficient permissions')) {
        friendly = 'Access denied by Firebase Security Rules. Owner UID verification is required.';
      }
      return (
        <div className="min-h-screen flex items-center justify-center p-4 bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background">
          <div className="max-w-md w-full rounded-[24px] bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-error/40 dark:border-dark-error/40 p-6 shadow-lg flex flex-col items-center text-center gap-3">
            <span
              className="material-symbols-outlined text-[32px] text-light-error dark:text-dark-error"
              aria-hidden="true"
            >
              gpp_bad
            </span>
            <h1 className="text-headline-sm">Access or Connection Error</h1>
            <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {friendly}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md cursor-pointer"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
