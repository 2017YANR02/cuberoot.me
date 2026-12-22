import { apiUrl } from '@/lib/api-base';
import { authHeaders } from '@/lib/admin-api';
import { getAuthUser, getRolePreview } from '@/lib/auth-store';
import { sessionFetch } from '@/lib/session-fetch';
import { isAdminWcaId } from '@cuberoot/shared/admin';
import { REVIEW_CHUNK, REVIEW_MAX_FILES, type ReviewAttempt, type ReviewFile, type TimingReview } from '@cuberoot/shared/timing-review';
import { formatWcaResult } from '@/lib/wca-format-result';

import { EVENT_ZH, EVENT_EN } from '@/lib/event-constants';
import { tr } from '@/i18n/tr';
export { states } from './context';
export function eventName(id: string) {
  return tr({ zh: EVENT_ZH[id] ?? id, en: EVENT_EN[id] ?? id });
}
export const issues = {
  slide: { zh: '滑表', en: 'Sliding start' }, touch: { zh: '提前触碰', en: 'Early touch' },
  earlyStop: { zh: '提前停表', en: 'Early stop' }, stopForm: { zh: '拍表动作', en: 'Stop technique' },
  move: { zh: '转动', en: 'Move' }, other: { zh: '其他', en: 'Other' },
};
export function newEntry(a: ReviewAttempt): TimingReview {
  return { ...a, version: 0, updatedAt: '', state: 'pending', issues: [], rules: '', recommendation: '',
    start: null, end: null, fps: null, notes: '', submitted: false, outcome: '', files: [] };
}
export function label(a: ReviewAttempt) {
  const round = a.round === 'f' ? tr({ zh: '决赛', en: 'Final' }) : 'R' + a.round.toUpperCase();
  return [a.compId, eventName(a.eventId), round, 'A' + a.attempt, formatWcaResult(a.value, a.eventId, 'single')].join('  ');
}
export class ReviewError extends Error {
  constructor(public status: number) { super(String(status)); }
}
async function call(path: string, signal: AbortSignal, method = 'GET', body?: BodyInit) {
  const user = getAuthUser();
  if (!user?.uid || !isAdminWcaId(user.wcaId) || getRolePreview()) throw new ReviewError(403);
  const res = await sessionFetch(apiUrl('/v1/timing-reviews/' + path), {
    method, headers: authHeaders(typeof body === 'string'), signal, body,
    cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer',
  });
  if (user.uid !== getAuthUser()?.uid || getRolePreview()) throw new ReviewError(403);
  if (!res.ok) throw new ReviewError(res.status);
  return res;
}
export async function load(person: string, signal: AbortSignal): Promise<TimingReview[]> {
  const data = await (await call(encodeURIComponent(person), signal)).json();
  if (!Array.isArray(data)) throw new ReviewError(502);
  return data;
}
export async function readFile(f: ReviewFile, signal: AbortSignal) {
  const chunks: ArrayBuffer[] = [];
  for (let i = 0; i * REVIEW_CHUNK < f.size; i++) {
    const buffer = await (await call('files/' + f.id + '/' + i, signal)).arrayBuffer();
    if (buffer.byteLength !== Math.min(REVIEW_CHUNK, f.size - i * REVIEW_CHUNK)) throw new ReviewError(422);
    chunks.push(buffer);
  }
  return new Blob(chunks, { type: f.mime });
}
export async function save(person: string, row: TimingReview, additions: File[], signal: AbortSignal,
  progress?: (percent: number) => void): Promise<TimingReview> {
  const files = [...row.files];
  if (files.length + additions.length > REVIEW_MAX_FILES) throw new ReviewError(413);
  const total = additions.reduce((n, f) => n + f.size, 0);
  let bytes = 0;
  for (const f of additions) {
    const id = crypto.randomUUID();
    for (let offset = 0; offset < f.size; offset += REVIEW_CHUNK) {
      const chunk = f.slice(offset, offset + REVIEW_CHUNK);
      await call('files/' + id + '/' + offset / REVIEW_CHUNK, signal, 'PUT', chunk);
      bytes += chunk.size;
      progress?.(Math.floor(bytes / total * 100));
    }
    files.push({ id, size: f.size, mime: f.type as ReviewFile['mime'], name: f.name });
  }
  return (await call(encodeURIComponent(person), signal, 'PUT', JSON.stringify({ ...row, files }))).json();
}
export async function remove(person: string, row: TimingReview, signal: AbortSignal) {
  const { compId, eventId, round, attempt, version } = row;
  await call(encodeURIComponent(person), signal, 'DELETE', JSON.stringify({ compId, eventId, round, attempt, version }));
}
