// This contract must never be part of a public result or reconstruction DTO.
export const REVIEW_STATES = ['pending', 'clear', 'suspected', 'inconclusive', 'confirmed'] as const;
export const REVIEW_ISSUES = ['slide', 'touch', 'earlyStop', 'stopForm', 'move', 'other'] as const;
export const REVIEW_MIMES = ['image/png', 'image/jpeg', 'image/webp', 'video/mp4', 'video/quicktime', 'video/webm'] as const;
export const REVIEW_CHUNK = 1024 * 1024;
export const REVIEW_MAX_FILE = 256 * REVIEW_CHUNK;
export const REVIEW_MAX_FILES = 12;

export interface ReviewAttempt {
  compId: string;
  eventId: string;
  round: string;
  attempt: number;
  value: number;
  date: string;
}

export function reviewKey(a: Pick<ReviewAttempt, 'compId' | 'eventId' | 'round' | 'attempt'>) {
  return [a.compId, a.eventId, a.round, a.attempt].join('|');
}

export interface ReviewFile {
  id: string;
  name: string;
  size: number;
  mime: typeof REVIEW_MIMES[number];
}

export interface ReviewData extends ReviewAttempt {
  state: typeof REVIEW_STATES[number];
  issues: (typeof REVIEW_ISSUES[number])[];
  rules: string;
  recommendation: string;
  start: number | null;
  end: number | null;
  fps: number | null;
  seconds?: number | null;
  method?: 'fps' | 'timestamp';
  notes: string;
  submitted: boolean;
  outcome: string;
  files: ReviewFile[];
}
export interface TimingReview extends ReviewData {
  version: number;
  updatedAt: string;
}
