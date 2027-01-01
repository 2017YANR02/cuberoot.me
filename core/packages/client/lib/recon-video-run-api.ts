import type { VideoRun, VideoRunDraft, VideoRunSummary } from '@cuberoot/shared/recon-video-run';
import { apiUrl } from './api-base';
import { authHeaders, handleApi } from './admin-api';
import { sessionFetch } from './session-fetch';

const endpoint = process.env.NODE_ENV === 'development'
  ? '/api/admin/recon-video-runs' : apiUrl('/v1/recon-video-runs');

async function request<T>(suffix: string, signal: AbortSignal, draft?: VideoRunDraft) {
  const response = await sessionFetch(endpoint + suffix, {
    method: draft ? 'POST' : 'GET', headers: authHeaders(!!draft), cache: 'no-store', signal,
    body: draft ? JSON.stringify(draft) : undefined,
  });
  return handleApi<T>(response);
}

export async function videoRunIndex(signal: AbortSignal) {
  const { rows } = await request<{ rows: VideoRunSummary[] }>('', signal);
  return new Map(rows.map(row => [row.reconId, row]));
}

export async function videoRunHistory(id: number, signal: AbortSignal) {
  const { runs } = await request<{ runs: VideoRun[] }>('?id=' + id, signal);
  if (!Array.isArray(runs) || runs.some(row => row.reconId !== id)) throw Error('Unexpected history');
  return runs;
}

export function saveVideoRun(draft: VideoRunDraft, signal: AbortSignal) {
  return request<{ ok: true }>('', signal, draft);
}

