import { isWcaIdFormat } from '@cuberoot/shared/account';
import { apiUrl } from '@/lib/api-base';
import { authHeaders } from '@/lib/admin-api';
import { getAuthUser, getRolePreview } from '@/lib/auth-store';
import { sessionFetch } from '@/lib/session-fetch';
import { resolveA6cPenalty, REVIEW_CHUNK, REVIEW_MAX_FILES, type MyTimingReview, type ShareRecipient, type GrantedMedia, type GrantedReview, type GrantedPhoto, type PhotoSharingStatus, type PublicationAction, type ReportLine, type ReviewAttempt, type ReviewFile, type TimingReview } from '@cuberoot/shared/timing-review';
import { formatWcaResult } from '@/lib/wca-format-result';

import { EVENT_ZH, EVENT_EN } from '@/lib/event-constants';
import { summarizeIssues } from './judging';
import { tr } from '@/i18n/tr';
export { states } from './context';
export function eventName(id: string) {
  return tr({ zh: EVENT_ZH[id] ?? id, en: EVENT_EN[id] ?? id });
}
export { issues } from './judging';
export type CompetitionName = (attempt: ReviewAttempt) => string;
export function newEntry(a: ReviewAttempt): TimingReview {
  return { ...a, version: 0, updatedAt: '', state: 'pending', issues: [], rules: '', recommendation: '',
    start: null, end: null, fps: null, notes: '', submitted: false, outcome: '', files: [] };
}
export function label(a: ReviewAttempt, competitionName: CompetitionName) {
  const round = a.round === 'f' ? tr({ zh: '决赛', en: 'Final' }) : 'R' + a.round.toUpperCase();
  return [competitionName(a), eventName(a.eventId), round, 'A' + a.attempt, formatWcaResult(a.value, a.eventId, 'single')].join('  ');
}
export class ReviewError extends Error {
  constructor(public status: number) { super(String(status)); }
}
async function call(path: string, signal: AbortSignal, method = 'GET', body?: BodyInit, route: 'timing-reviews' | 'timing-photos' = 'timing-reviews', priority?: RequestPriority) {
  const user = getAuthUser();
  if (!user?.uid || (route !== 'timing-photos' && !isWcaIdFormat(user.wcaId)) || getRolePreview()) throw new ReviewError(403);
  const res = await sessionFetch(apiUrl('/v1/' + route + '/' + path), {
    method, headers: authHeaders(typeof body === 'string'), signal, body, priority,
    cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer',
  });
  if (user.uid !== getAuthUser()?.uid || user.wcaId !== getAuthUser()?.wcaId || getRolePreview()) throw new ReviewError(403);
  if (!res.ok) throw new ReviewError(res.status);
  return res;
}
export async function load(person: string, signal: AbortSignal): Promise<TimingReview[]> {
  const data = await (await call(encodeURIComponent(person), signal)).json();
  if (!Array.isArray(data)) throw new ReviewError(502);
  return data.map(normalizeReview);
}

export async function loadMine(signal: AbortSignal): Promise<MyTimingReview[]> {
  const data = await (await call('mine', signal)).json();
  if (!Array.isArray(data)) throw new ReviewError(502);
  return data.map(row => ({ ...normalizeReview(row), subjectId: row.subjectId, subjectName: row.subjectName ?? null }));
}

function normalizeReview(row: TimingReview): TimingReview {
  const selection = { ...row, a6cPenalty: resolveA6cPenalty(row) };
  const summary = summarizeIssues(selection);
  // Keep manual notes for records without a mapped rule.
  return summary.rules ? { ...selection, ...summary } : selection;
}
export async function searchRecipients(query: string, signal: AbortSignal): Promise<ShareRecipient[]> {
  return (await call('shares/search', signal, 'POST', JSON.stringify({ query }))).json();
}
export async function photoSharing(signal: AbortSignal): Promise<PhotoSharingStatus> {
  return (await call('shares/photos', signal)).json();
}
export async function changePhotoSharing(uid: number, signal: AbortSignal, action: 'ongoing' | 'revoke') {
  const grant = action === 'ongoing';
  await call('shares/photos', signal, grant ? 'PUT' : 'DELETE', JSON.stringify(grant ? { uid, scope: action } : { uid }));
}
export async function receivedContent(signal: AbortSignal, filter?: { person: string; attempt: string }): Promise<{ photos: GrantedPhoto[]; reviews: GrantedReview[] }> {
  const params = new URLSearchParams({ ongoing: '1', ...filter });
  const data = await (await call('inbox?' + params, signal, 'GET', undefined, 'timing-photos')).json();
  return Array.isArray(data) ? { photos: data, reviews: [] } : data;
}
export async function readFile(f: ReviewFile | GrantedPhoto | GrantedMedia, signal: AbortSignal,
  progress?: (percent: number) => void, priority?: RequestPriority) {
  const chunks: ArrayBuffer[] = [];
  let received = 0, percent = 0;
  function advance(bytes: number) {
    received += bytes;
    const current = Math.floor(received * 100 / f.size);
    if (current !== percent && !signal.aborted) progress?.(current);
    percent = current;
  }
  const count = Math.ceil(f.size / REVIEW_CHUNK);
  let next = 0;
  async function worker() {
    while (next < count) {
      signal.throwIfAborted();
      const i = next++;
      let response: Response;
      if ('grantId' in f) response = await call('media/' + f.grantId + '/' + f.fileId + '/' + i, signal, 'GET', undefined, 'timing-photos');
      else if ('shareId' in f) response = await call('files/' + f.shareId + '/' + i, signal, 'GET', undefined, 'timing-photos');
      else response = await call('files/' + f.id + '/' + i, signal, 'GET', undefined, 'timing-reviews', priority);
      const expected = Math.min(REVIEW_CHUNK, f.size - i * REVIEW_CHUNK);
      if (!response.body || !progress) {
        const buffer = await response.arrayBuffer();
        if (buffer.byteLength !== expected) throw new ReviewError(422);
        chunks[i] = buffer;
        advance(expected);
        continue;
      }
      const reader = response.body.getReader();
      const buffer = new Uint8Array(expected);
      let offset = 0;
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        if (offset + value.length > expected) {
          await reader.cancel();
          throw new ReviewError(422);
        }
        buffer.set(value, offset);
        offset += value.length;
        advance(value.length);
      }
      if (offset !== expected) throw new ReviewError(422);
      chunks[i] = buffer.buffer;
    }
  }
  // Only the editor schedules parallel reads. Stop assigning parts on the first failure.
  try {
    await Promise.all(priority && count > 1 ? [worker(), worker()] : [worker()]);
  } finally {
    next = count;
  }
  return new Blob(chunks, { type: f.mime });
}

// One instance per account and person in PersonReviews. Never persist private blobs
// or reuse a public attachment after its owner may have withdrawn publication.
export class ReviewImages {
  private recent = new Map<string, Blob>();
  private bytes = 0;
  private slots = 4;
  private waiting: (() => void)[] = [];

  forget(id: string) {
    this.bytes -= this.recent.get(id)?.size ?? 0;
    this.recent.delete(id);
  }

  remember(id: string, blob: Blob) {
    const limit = 64 * REVIEW_CHUNK;
    if (!blob.type.startsWith('image/') || blob.size > limit) return;
    this.forget(id);
    this.recent.set(id, blob);
    this.bytes += blob.size;
    while (this.bytes > limit) this.forget(this.recent.keys().next().value!);
  }

  async read(file: ReviewFile, signal: AbortSignal, clean: boolean, progress: (percent: number) => void) {
    const hit = this.recent.get(file.id);
    if (hit && hit.size === file.size && hit.type === file.mime) {
      this.remember(file.id, hit);
      return hit;
    }
    // Allow four images at once, even for records with many older captures.
    if (this.slots) this.slots--;
    else await new Promise<void>(resolve => this.waiting.push(resolve));
    try {
      signal.throwIfAborted();
      const blob = await readFile(file, signal, progress, clean ? 'high' : 'low');
      signal.throwIfAborted();
      this.remember(file.id, blob);
      return blob;
    } finally {
      const resume = this.waiting.shift();
      if (resume) resume();
      else this.slots++;
    }
  }
}

// The API stages parts independently by (file ID, part number). Slice lazily so
// even a large video needs at most four in-flight chunks across the entire save.
async function uploadFiles(uploads: { id: string; file: File }[], signal: AbortSignal, progress?: (percent: number) => void) {
  signal.throwIfAborted();
  const total = uploads.reduce((sum, { file }) => sum + file.size, 0);
  function* parts() {
    for (const { id, file } of uploads) {
      for (let offset = 0; offset < file.size; offset += REVIEW_CHUNK) {
        yield { path: 'files/' + id + '/' + offset / REVIEW_CHUNK, chunk: file.slice(offset, offset + REVIEW_CHUNK) };
      }
    }
  }
  const queue = parts();
  const controller = new AbortController();
  const cancel = () => controller.abort();
  signal.addEventListener('abort', cancel, { once: true });
  let bytes = 0;
  async function worker() {
    while (!controller.signal.aborted) {
      const part = queue.next();
      if (part.done) return;
      const { path, chunk } = part.value;
      await call(path, controller.signal, 'PUT', chunk);
      controller.signal.throwIfAborted();
      bytes += chunk.size;
      progress?.(Math.floor(bytes / total * 100));
    }
  }
  try {
    await Promise.all(Array.from({ length: 4 }, worker));
    signal.throwIfAborted();
  } catch (error) {
    cancel();
    throw error;
  } finally {
    signal.removeEventListener('abort', cancel);
  }
}

export async function save(person: string, row: TimingReview, additions: File[], signal: AbortSignal,
  options: { images?: ReviewImages; progress?: (percent: number) => void; publicationAction?: PublicationAction; captureId?: string } = {}): Promise<TimingReview> {
  const { progress, captureId, publicationAction } = options;
  const files = [...row.files];
  if (files.length + additions.length > REVIEW_MAX_FILES) throw new ReviewError(413);
  const uploads = additions.map(file => ({ file, id: crypto.randomUUID() }));
  for (const { file: f, id } of uploads) {
    files.push({ id, captureId, size: f.size, mime: f.type as ReviewFile['mime'], name: f.name });
  }
  if (uploads.length) await uploadFiles(uploads, signal, progress);
  const result: TimingReview = await (await call(encodeURIComponent(person), signal, 'PUT',
    JSON.stringify({ ...row, files, publicationAction }))).json();
  if (publicationAction && !!result.publication !== (publicationAction.action !== 'withdraw')) throw new ReviewError(502);
  // These exact bytes are already here when FrameSession opens the saved review.
  if (!signal.aborted) uploads.forEach(({ id, file }) => options.images?.remember(id, file));
  return normalizeReview(result);
}
export async function remove(person: string, row: TimingReview, signal: AbortSignal) {
  const { compId, eventId, round, attempt, version } = row;
  await call(encodeURIComponent(person), signal, 'DELETE', JSON.stringify({ compId, eventId, round, attempt, version }));
}

export async function loadReport(person: string, signal: AbortSignal, scope: 'public' | 'personal' | 'markers'): Promise<ReportLine[]> {
  const id = encodeURIComponent(person);
  const response = scope === 'public' ? await readShared(id, signal)
    : await call('report/' + id + (scope === 'markers' ? '?includeClear=1' : ''), signal);
  const lines = await response.json();
  if (!Array.isArray(lines)) throw new ReviewError(502);
  return lines;
}

export async function readShared(path: string, signal: AbortSignal) {
  const url = apiUrl('/v1/timing-reports/' + path);
  const user = getAuthUser();
  // Send the session only for real signed-in viewers so the API can reveal
  // frame details to the owner, shared recipients, and super admins.
  const response = user?.uid && !getRolePreview()
    ? await sessionFetch(url, {
      signal, headers: authHeaders(false), cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer',
    })
    : await fetch(url, {
      signal, credentials: 'omit', cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer',
    });
  if (!response.ok) throw new ReviewError(response.status);
  return response;
}
