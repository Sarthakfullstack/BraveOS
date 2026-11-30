import { Component, type ErrorInfo, type ReactNode } from 'react';
import { logger } from '@/src/shared/logger';
import { Button } from './Button';

interface ErrorBoundaryProps {
  children: ReactNode;
  scope?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      message: '',
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected rendering error occurred.',
    };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    logger.error(this.props.scope ?? 'ui', 'Uncaught React boundary error', {
      message: error.message,
      stack: info.componentStack,
    });
  }

  override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          style={{
            padding: '24px',
            margin: '24px auto',
            maxWidth: '480px',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--text-primary)',
          }}
        >
          <h2 style={{ fontSize: '15px', fontWeight: 600 }}>BraveOS encountered an error</h2>
          <p style={{ marginTop: '8px', fontSize: '13px', color: 'var(--text-secondary)' }}>
            {this.state.message}
          </p>
          <div style={{ marginTop: '16px' }}>
            <Button
              variant="primary"
              onClick={() => this.setState({ hasError: false, message: '' })}
            >
              Retry view
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
