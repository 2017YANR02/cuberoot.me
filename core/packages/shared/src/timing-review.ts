// This contract must never be part of a public result or reconstruction DTO.
export const REVIEW_STATES = ['pending', 'clear', 'suspected', 'inconclusive', 'confirmed'] as const;
export const REVIEW_ISSUES = ['slide', 'touch', 'earlyStop', 'stopForm', 'move', 'other'] as const;
export const A6C_PENALTIES = ['+2', 'DNF'] as const;
export type A6cPenalty = typeof A6C_PENALTIES[number];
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
  // One mutually exclusive outcome per attempt.
  a6cPenalty?: A6cPenalty;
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
// Legacy entries stored only the total. Infer a choice only when unambiguous.
export function resolveA6cPenalty(row: Pick<ReviewData, 'issues' | 'a6cPenalty'> & { recommendation?: string }): A6cPenalty | undefined {
  if (!row.issues.includes('earlyStop')) return undefined;
  if (row.a6cPenalty || row.issues.includes('move')) return row.a6cPenalty;
  if (row.recommendation === 'DNF') return 'DNF';
  const seconds = row.issues.filter(issue => issue !== 'other').length * 2;
  return row.recommendation === '+' + seconds ? '+2' : undefined;
}

// This explicit allowlist is shared by the per-attempt view and the admin report.
export type ReportFacts = ReviewAttempt & Pick<ReviewData, 'start' | 'end' | 'issues' | 'a6cPenalty'>;
export type SharedAttachment = Pick<ReviewFile, 'mime' | 'size'> & { reportId: string; index: number };
export type PublicReport = ReportFacts & {
  reporter: string | null; images: string | null; notes?: string; attachments?: SharedAttachment[];
};
export type ReportLine = ReportFacts & { state: ReviewData['state'] | 'published' };
export type PublicationAction = {
  action: 'publish'; named: boolean; images: boolean; notes?: boolean; fileIds?: string[];
} | { action: 'withdraw' };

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
  publication?: { reporter: string | null; images: boolean; notes?: boolean; fileIds?: string[] };
  version: number;
  updatedAt: string;
}

export interface PhotoSharingStatus {
  count: number;
  revision: string;
  viewers: { uid: number; count: number }[];
}
// Recipient projection excludes account IDs, original file names, notes and review IDs.
export type GrantedPhoto = ReviewAttempt & {
  subject: string;
  shareId: string;
  size: number;
  mime: Extract<ReviewFile['mime'], `image/${string}`>;
};
