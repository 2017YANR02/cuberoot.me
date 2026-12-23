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
  captureId?: string;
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
// This explicit allowlist is shared by the per-attempt view and the admin report.
export type ReportFacts = ReviewAttempt & Pick<ReviewData, 'start' | 'end' | 'issues'>;
export type PublicReport = ReportFacts & { reporter: string | null; images: string | null };
export type ReportLine = ReportFacts & { state: ReviewData['state'] | 'published' };
export type PublicationAction = { action: 'publish'; named: boolean; images: boolean } | { action: 'withdraw' };

export function cleanPair(row: Pick<ReviewData, 'files' | 'start' | 'end'>) {
  // Never combine frames from different captures, even when their numbers coincide.
  const captureId = row.files.slice().reverse().find(f => f.captureId)?.captureId;
  if (!captureId) return null;
  const find = (name: string) => row.files.find(f => f.captureId === captureId && f.mime === 'image/png' && f.name === name);
  const start = find('video-start-' + row.start + '.png');
  const stop = find('video-stop-' + row.end + '.png');
  return start && stop ? { start, stop } : null;
}

export interface TimingReview extends ReviewData {
  publication?: { reporter: string | null; images: boolean };
  version: number;
  updatedAt: string;
}
