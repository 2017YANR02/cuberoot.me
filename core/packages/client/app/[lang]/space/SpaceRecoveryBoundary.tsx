'use client';

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AppFailure } from '@/components/StartupStatus';
import { classifySpaceFailure, type SpaceFailureKind } from './space-recovery';

interface Props {
  children: ReactNode;
  /** Keep logging/reporting at the route owner. The boundary never sends data by itself. */
  onError?: (error: Error, kind: SpaceFailureKind, info: ErrorInfo) => void;
  onReset?: () => void;
}

interface State { error: Error | null; kind: SpaceFailureKind | null }

/** Route-local boundary for late Three.js or streamed-asset failures. */
export class SpaceRecoveryBoundary extends Component<Props, State> {
  state: State = { error: null, kind: null };

  static getDerivedStateFromError(error: Error): State {
    return { error, kind: classifySpaceFailure(error, 'asset') };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    this.props.onError?.(error, classifySpaceFailure(error, 'asset'), info);
  }

  private reset = () => {
    this.props.onReset?.();
    this.setState({ error: null, kind: null });
  };

  render() {
    if (!this.state.error) return this.props.children;
    const digest = (this.state.error as Error & { digest?: string }).digest;
    return <AppFailure diagnosticCode={digest} onRetry={this.reset} />;
  }
}

export default SpaceRecoveryBoundary;
