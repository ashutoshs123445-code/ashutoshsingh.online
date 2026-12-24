import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Messenger ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <section className="relative z-[2] mx-auto max-w-[1160px] px-7 py-24 max-[640px]:px-5">
          <div className="glass-panel p-8 md:p-10">
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-700">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-mono-code text-[11px] uppercase tracking-[0.14em] text-[#0b8ea6]">
                  Encrypted Messenger · Recovery
                </p>
                <h3 className="font-display mt-1 text-xl font-bold text-[#101522]">
                  Something interrupted the secure messenger
                </h3>
                <p className="mt-2 break-words text-sm text-[#5f6878]">
                  {this.state.message}
                </p>
                <button
                  type="button"
                  onClick={() => this.setState({ hasError: false, message: '' })}
                  className="btn-glass-primary mt-5 inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reload Messenger
                </button>
              </div>
            </div>
          </div>
        </section>
      );
    }

    return this.props.children;
  }
}
