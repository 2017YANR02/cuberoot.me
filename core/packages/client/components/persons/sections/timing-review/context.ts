import { createContext, type ReactNode } from 'react';
import type { ReviewAttempt, TimingReview } from '@cuberoot/shared/timing-review';

export const ReviewToolsContext = createContext<ReactNode>(null);

export const ReviewContext = createContext<{
  person: string;
  rows: Map<string, TimingReview> | null;
  open: (attempt: ReviewAttempt) => void;
} | null>(null);

export const states = {
  pending: { zh: '待数帧', en: 'Pending' }, clear: { zh: '未见异常', en: 'Clear' },
  suspected: { zh: '有疑点', en: 'Flagged' }, inconclusive: { zh: '证据不足', en: 'Inconclusive' },
  confirmed: { zh: '官方已确认', en: 'Officially confirmed' },
};
