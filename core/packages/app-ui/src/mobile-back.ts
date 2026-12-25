import type { TimerPhase } from '@cuberoot/shared/timer';

export type MobileBackView = 'timer' | 'tools' | 'chat' | 'account' | 'competition' | 'history' | 'settings';

export type MobileBackAction =
  | 'close-overlay'
  | 'close-history-compare'
  | 'close-manual-entry'
  | 'exit-fullscreen'
  | 'cancel-arm'
  | 'block-busy'
  | 'close-subview'
  | 'embedded-back'
  | 'stay'
  | 'exit-app';

export interface MobileBackContext {
  historyCompareMode: boolean;
  fullscreen: boolean;
  manualEntryOpen: boolean;
  mutationBusy: boolean;
  overlayOpen: boolean;
  phase: TimerPhase;
  view: MobileBackView;
  webDepth: number;
  source?: 'edge';
}

/** Shared priority for system Back and the iOS screen-edge gesture. */
export function mobileBackAction(context: MobileBackContext): MobileBackAction {
  if (context.overlayOpen) return 'close-overlay';
  if (context.view === 'history' && context.historyCompareMode) return 'close-history-compare';
  if (context.manualEntryOpen) return 'close-manual-entry';
  // Settings is now a modal over the mounted timer, so dismiss it first.
  if (context.view === 'settings') return 'close-subview';
  if (context.fullscreen) return 'exit-fullscreen';
  if (context.phase === 'holding'
    || context.phase === 'ready'
    || context.phase === 'inspecting') return 'cancel-arm';
  if (context.phase === 'running' || context.mutationBusy) return 'block-busy';
  if (context.view === 'history') return 'close-subview';
  if (context.view === 'tools' || context.view === 'chat' || context.view === 'competition' || context.view === 'account') {
    if (context.webDepth > 0) return 'embedded-back';
    return context.source === 'edge' ? 'stay' : 'close-subview';
  }
  return context.source === 'edge' ? 'stay' : 'exit-app';
}
