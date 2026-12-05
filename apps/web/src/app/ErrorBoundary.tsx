import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button } from '@/shared/ui/Button';
import { StateBox } from '@/shared/ui/StateBox';

interface State {
  error: Error | null;
}

/**
 * Catches a crash while rendering one page so the rest of the app (sidebar, other pages)
 * keeps working. The shell remounts it on every navigation, so moving away clears the error.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Swap for an error-reporting service when the app is deployed.
    console.error('Page crashed', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <StateBox role="alert" style={{ margin: '28px' }}>
        <p>Something went wrong on this page.</p>
        <Button onClick={() => this.setState({ error: null })}>Try again</Button>
      </StateBox>
    );
  }
}
