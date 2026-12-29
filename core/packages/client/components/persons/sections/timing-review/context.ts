import { createContext } from 'react';
import type { CountedAttempt, ReviewAttempt, TimingReview } from '@cuberoot/shared/timing-review';
import type { WcaCompetition } from '@/lib/wca-person-api';
import type { ReviewImages } from './review';

export type ReviewMarker = { clear?: string; unknown?: string; issue?: string; counted?: CountedAttempt };
export type ResolvedAttempt =
  | { kind: 'editor'; row: TimingReview }
  | { kind: 'details'; row: CountedAttempt }
  | { kind: 'new' };

export const ReviewContext = createContext<{
  person: string;
  markers: ReadonlyMap<string, ReviewMarker>;
  canEdit: boolean;
  images: ReviewImages;
  competitionFor: (compId: string) => Pick<WcaCompetition, 'name' | 'country_iso2' | 'start_date'> | undefined;
  resolveAttempt: (attempt: ReviewAttempt, signal: AbortSignal) => Promise<ResolvedAttempt>;
  update: (row: TimingReview, deleted?: boolean) => void;
  startFrameCount: (row: TimingReview, closePopover: () => void) => void;
} | null>(null);

export const states = {
  pending: { zh: '待数帧', en: 'Pending' }, clear: { zh: '正常', en: 'Normal' },
  suspected: { zh: '有疑点', en: 'Flagged' }, inconclusive: { zh: '未知', en: 'Unknown' },
  confirmed: { zh: '官方已确认', en: 'Officially confirmed' },
};
