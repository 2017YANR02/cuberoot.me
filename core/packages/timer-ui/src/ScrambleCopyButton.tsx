import { TIMER_HISTORY_QUICK_ACTION_COPY, type TimerHistoryLocalizedText } from '@cuberoot/shared/timer';
import { Copy, X } from 'lucide-react';
import { useClipboardFeedback } from './browser-clipboard';
import { CopySuccessIcon } from './CopySuccessIcon';
import './scramble-copy.css';

export interface ScrambleClipboard {
  localize(copy: TimerHistoryLocalizedText): string;
  writeText(text: string): Promise<void>;
}

export function ScrambleCopyButton({ text, localize, writeText }: ScrambleClipboard & { text: string }) {
  const { copy, feedback } = useClipboardFeedback(text, writeText, { successDurationMs: 1500 });
  const label = localize(TIMER_HISTORY_QUICK_ACTION_COPY['history.quick.copy-scramble']);
  const message = feedback && localize(feedback.copied
    ? { en: 'Scramble copied', zh: '已复制打乱' }
    : { en: 'Copy failed. Try again.', zh: '复制失败，请重试' });
  return <button type="button" className="timer-scramble-copy touch-target" data-no-timer
    aria-label={label} title={message ?? label} data-feedback={feedback ? String(feedback.copied) : undefined}
    onKeyDown={event => { if (event.key === ' ' || event.key === 'Enter') event.stopPropagation(); }}
    onKeyUp={event => { if (event.key === ' ' || event.key === 'Enter') event.stopPropagation(); }}
    onClick={event => { event.stopPropagation(); void copy(text); }}>
    {feedback?.copied ? <CopySuccessIcon size={16} /> : feedback ? <X size={16} /> : <Copy size={16} aria-hidden />}
    <span role="status" className="sr-only">{message}</span>
  </button>;
}
