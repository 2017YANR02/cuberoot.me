import type { MoveSearchResult } from './move-search-types';
import type { FrameIssue, reviewProfile } from './review-diagnostic';
import type { MeasuredCubeFrame } from './projected-cube';

export interface ReviewWireframe {
  timestamp: number;
  width: number;
  height: number;
  polygons: [number, number][][];
}
export interface TimerFileReview {
  result: MoveSearchResult;
  measured: MeasuredCubeFrame[];
  wireframes: ReviewWireframe[];
  frameIssues: FrameIssue[];
  analysisProfile: ReturnType<typeof reviewProfile>;
}

// The installed timer replaces its review iframe on close. Keep only the last
// successful review in this tab. Never retain the movie or raw detections.
const storageKey = 'cuberoot.timer-file-review.v1';
export async function reviewFileDigest(file: File) {
  if (file.size > 64 * 1024 * 1024 || !crypto.subtle) return;
  // Cache identity must include the entire movie, including edits in its
  // middle. Digest slices sequentially and retain only their fixed-size hashes.
  const block = 1024 * 1024;
  const hashes = new Uint8Array(Math.ceil(file.size / block) * 32);
  for (let offset = 0; offset < file.size; offset += block) {
    const data = await file.slice(offset, offset + block).arrayBuffer();
    const hash = await crypto.subtle.digest('SHA-256', data);
    hashes.set(new Uint8Array(hash), offset / block * 32);
  }
  const hash = await crypto.subtle.digest('SHA-256', hashes);
  return 'blocks:' + Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
}

export function readTimerFileReview(key: string): TimerFileReview | undefined {
  try {
    const stored = sessionStorage.getItem(storageKey);
    const prefix = key + '\n';
    if (!stored?.startsWith(prefix)) return;
    const review: TimerFileReview = JSON.parse(stored.slice(prefix.length));
    if (review.result?.status === 'solved' && review.measured?.length && review.wireframes?.length &&
      Array.isArray(review.frameIssues) && review.analysisProfile) return review;
  } catch { /* Damaged or inaccessible storage is a cache miss. */ }
}

export function saveTimerFileReview(key: string, review: TimerFileReview) {
  try {
    sessionStorage.setItem(storageKey, key + '\n' + JSON.stringify(review));
  } catch { /* Private mode and storage limits must leave the review usable. */ }
}
