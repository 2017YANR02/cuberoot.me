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

// Only structured results are public. Never spread an entry or its files into a response.
export type ReportFacts = ReviewAttempt & Pick<ReviewData, 'start' | 'end' | 'issues' | 'a6cPenalty'>;
export type ReportLine = ReportFacts & { state: ReviewData['state'] | 'published'; reporter?: string | null };
export type CountedAttempt = ReportLine & Partial<Pick<ReviewData, 'fps' | 'seconds' | 'method'>>;
export type PublicReport = CountedAttempt & { screenshots?: { id: string; slots: ScreenshotSlot[] } };
export type PublicationAction = {
  action: 'publish' | 'visibility'; named: boolean; screenshots: boolean;
} | { action: 'withdraw' };

export const SCREENSHOT_SLOTS = ['start', 'stop', 'page-start', 'page-stop'] as const;
export type ScreenshotSlot = typeof SCREENSHOT_SLOTS[number];

export const captureName = /^(video-)?(start|stop)-(\d+)\.(png|jpg|webp)$/;
export function isReviewCapture(file: ReviewFile) {
  const ext = captureName.exec(file.name)?.[4];
  // Only PNG names were reserved before captureId. Never publish an older upload by name.
  if (ext === 'png') return file.mime === 'image/png';
  return !!file.captureId && ((ext === 'jpg' && file.mime === 'image/jpeg') || (ext === 'webp' && file.mime === 'image/webp'));
}

// Only generated screenshots from the same capture and current frame numbers.
export function reviewScreenshots(row: Pick<ReviewData, 'files' | 'start' | 'end'>) {
  const shots: Partial<Record<ScreenshotSlot, string>> = {};
  if (row.start == null || row.end == null) return shots;
  const files = row.files.filter(isReviewCapture);
  const capture = files.at(-1)?.captureId;
  for (const slot of SCREENSHOT_SLOTS) {
    const start = slot.endsWith('start');
    const name = (slot.startsWith('page-') ? '' : 'video-') + (start ? 'start-' + row.start : 'stop-' + row.end);
    const file = files.filter(f => f.captureId === capture && f.name.slice(0, f.name.lastIndexOf('.')) === name).at(-1);
    if (file) shots[slot] = file.id;
  }
  return shots;
}

export interface TimingReview extends ReviewData {
  publication?: { reporter: string | null; screenshots: boolean };
  version: number;
  updatedAt: string;
}

export interface MyTimingReview extends TimingReview {
  subjectId: string;
  subjectName?: string | null;
}

export interface ShareRecipient {
  uid: number;
  name: string;
  wcaId: string | null;
  wcaName: string | null;
}

export interface PhotoSharingViewer {
  uid: number;
  count: number;
  ongoing?: true;
  name?: string;
  wcaId?: string | null;
  wcaName?: string | null;
}

export interface PhotoSharingStatus {
  count: number;
  revision: string;
  viewers: PhotoSharingViewer[];
}
// Recipient projection excludes account IDs, original file names, notes and review IDs.
export type CaptureGroup = 'frames' | 'pages';
export type GrantedPhoto = ReviewAttempt & {
  subject: string;
  shareId: string;
  size: number;
  mime: Extract<ReviewFile['mime'], `image/${string}`>;
  captureKind?: CaptureGroup;
};

export type GrantedMedia = Pick<ReviewFile, 'mime' | 'size'> & { grantId: string; fileId: string; captureKind?: CaptureGroup };
export type GrantedReview = ReviewAttempt & { subject: string; notes: string; files: GrantedMedia[] };
