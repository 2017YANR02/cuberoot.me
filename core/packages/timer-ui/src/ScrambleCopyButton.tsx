import { TIMER_HISTORY_QUICK_ACTION_COPY, type TimerHistoryLocalizedText } from '@cuberoot/shared/timer';
import { createContext } from 'react';
import { Copy, X } from 'lucide-react';
import { useClipboardFeedback } from './browser-clipboard';
import { CopySuccessIcon } from './CopySuccessIcon';
import './scramble-copy.css';

export interface ScrambleClipboard {
  localize(copy: TimerHistoryLocalizedText): string;
  writeText(text: string): Promise<void>;
}

type ScrambleSource = ScrambleClipboard & { text: string };

/** A report can also be rendered outside solve details, with its own line actions. */
export const DetailScrambleSource = createContext<ScrambleSource | null>(null);

export function ScrambleCopyButton({ text, localize, writeText, displayText, disabled }: ScrambleSource & { displayText?: string; disabled?: boolean }) {
  const { copy, feedback } = useClipboardFeedback(text, writeText, { successDurationMs: 1500 });
  const label = localize(TIMER_HISTORY_QUICK_ACTION_COPY['history.quick.copy-scramble']);
  const message = feedback && localize(feedback.copied
    ? { en: 'Scramble copied', zh: '已复制打乱' }
    : { en: 'Copy failed. Try again.', zh: '复制失败，请重试' });
  const icon = feedback?.copied ? <CopySuccessIcon size={16} /> : feedback ? <X size={16} /> : <Copy size={16} aria-hidden />;
  // Keep the icon with the last move even on a wrapped or multi-line scramble.
  const notation = displayText?.trimEnd();
  const last = notation?.search(/\S+$/) ?? -1;
  return <button type="button" disabled={disabled} className={displayText ? 'timer-scramble-copy timer-scramble-copy--line' : 'timer-scramble-copy touch-target'} data-no-timer
    aria-label={label} aria-description={notation} title={message ?? label} data-feedback={feedback ? String(feedback.copied) : undefined}
    onKeyDown={event => { if (event.key === ' ' || event.key === 'Enter') event.stopPropagation(); }}
    onKeyUp={event => { if (event.key === ' ' || event.key === 'Enter') event.stopPropagation(); }}
    onClick={event => { event.stopPropagation(); void copy(text); }}>
    {notation ? <>{notation.slice(0, last)}<span className="timer-scramble-copy-tail">{notation.slice(last)}{icon}</span></> : icon}
    <span role="status" className="sr-only">{message}</span>
  </button>;
}
