import { createContext } from 'react';
import type { ReviewAttempt } from '@cuberoot/shared/timing-review';

export type ReviewMarker = { clear?: string; unknown?: string; issue?: string };

export const ReviewContext = createContext<{
  person: string;
  markers: ReadonlyMap<string, ReviewMarker>;
  open?: (attempt: ReviewAttempt, signal: AbortSignal) => Promise<void>;
} | null>(null);

export const states = {
  pending: { zh: '待数帧', en: 'Pending' }, clear: { zh: '未见异常', en: 'Clear' },
  suspected: { zh: '有疑点', en: 'Flagged' }, inconclusive: { zh: '未知', en: 'Unknown' },
  confirmed: { zh: '官方已确认', en: 'Officially confirmed' },
};
