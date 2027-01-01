import { uniqueRecons } from '@cuberoot/shared/recon-identity';
import type { ReconSolve } from '@cuberoot/shared/types';
import { roundChronologicalOrder } from '@cuberoot/shared/wca-round';
import { toWcaEventId } from '@cuberoot/shared/wca-events';
import { isReconVideoUrl } from '@cuberoot/shared/recon-completion';
import { apiUrl } from './api-base';
import { reconPathSeg } from './recon-seo';
import { matchRoundType } from './wca-results-api';
import { mergeVideoSlots, parseHumanResult, type AttemptEditTarget } from './result-watch-api';
import type { WcaResultRow } from './wca-person-api';

export interface Score {
  wcaId?: string | null;
  compId?: string | null;
  round?: string | null;
  eventId: string;
  kind?: 'single' | 'average';
  value: number;
  attempt?: number; // one-based
  attempts?: readonly number[] | null;
}

type Recon = Pick<ReconSolve, 'id' | 'event' | 'person' | 'personId' | 'comp' | 'compWcaId' |
  'round' | 'solveNum' | 'value' | 'average' | 'recordType' | 'videoUrl'>;
interface Video {
  wcaId: string; compId: string; eventId: string; round: string;
  attempts: number[] | null; average: number | null;
  field: string; links: string[] | string;
}
export interface Media {
  compId: string; round?: string; attempt?: number; value?: number; average?: number;
  recon?: string; urls: string[];
}
export type MediaIndex = Map<string, Media[]>;

export function videoLinks(text?: string | null) {
  return [...new Set((text || '').split(/[\r\n]/).map(s => s.trim()).filter(s => {
    if (!isReconVideoUrl(s)) return false;
    const url = new URL(s);
    return !url.username && !url.password;
  }))];
}

export function buildMediaIndex(recons: Recon[], videos: Video[]): MediaIndex {
  const index: MediaIndex = new Map();
  function add(person: string, event: string, item: Media) {
    if (!item.recon && !item.urls.length) return;
    const key = person + '|' + event;
    const list = index.get(key) ?? [];
    list.push(item);
    index.set(key, list);
  }
  for (const r of uniqueRecons(recons)) {
    if (!r.personId || !r.compWcaId) continue;
    const event = toWcaEventId(r.event);
    add(r.personId, event, {
      compId: r.compWcaId, round: r.round || undefined, attempt: r.solveNum || undefined,
      value: parseHumanResult(String(r.value ?? ''), event) ?? undefined,
      average: r.average ? Math.round(Number(r.average) * 100) : undefined,
      recon: r.recordType === 'timing' ? undefined : '/recon/' + reconPathSeg(r),
      urls: videoLinks(r.videoUrl),
    });
  }
  const groups = new Map<string, { row: Video; snapshot: string[]; additions: string[] }>();
  for (const row of videos) {
    const key = [row.wcaId, row.compId, row.eventId, row.round].join('|');
    if (row.field === 'average_video' && typeof row.links === 'string') {
      add(row.wcaId, row.eventId, { compId: row.compId, round: row.round, average: row.average ?? undefined, urls: videoLinks(row.links) });
      continue;
    }
    const group = groups.get(key) ?? { row, snapshot: [], additions: [] };
    if (row.field === 'attempt_videos') group.snapshot = Array.isArray(row.links) ? row.links : [];
    else mergeVideoSlots(group.additions, row.links);
    groups.set(key, group);
  }
  for (const { row, snapshot, additions } of groups.values()) {
    mergeVideoSlots(snapshot, additions);
    snapshot.forEach((s, i) => add(row.wcaId, row.eventId, {
      compId: row.compId, round: row.round, attempt: i + 1, value: row.attempts?.[i],
      average: row.average ?? undefined, urls: videoLinks(s),
    }));
  }
  // Recon IDs reflect submission order. Keep a round together and show the actual solve order.
  for (const rows of index.values()) {
    rows.sort((a, b) => a.compId.localeCompare(b.compId)
      || roundChronologicalOrder(a.round ?? '') - roundChronologicalOrder(b.round ?? '')
      || (a.attempt ?? Number.MAX_SAFE_INTEGER) - (b.attempt ?? Number.MAX_SAFE_INTEGER));
  }
  return index;
}

export function findMedia(index: MediaIndex, score: Score) {
  const rows = index.get(score.wcaId + '|' + score.eventId) ?? [];
  return rows.filter(item => {
    if (score.compId && item.compId !== score.compId) return false;
    const exact = !!(score.compId && score.round && item.round && matchRoundType(item.round, score.round));
    if (score.round && item.round && !exact) return false;
    const slot = item.attempt && score.attempts?.length ? score.attempts[item.attempt - 1] : undefined;
    if (slot != null && item.value != null && slot !== item.value) return false;
    if (score.kind === 'average') {
      if (item.average) return item.average === score.value;
      return exact || (!!score.compId && slot != null && slot === item.value);
    }
    if (!item.attempt && !item.value) return false;
    if (score.attempt && item.attempt && item.attempt !== score.attempt) return false;
    if (item.value != null) return item.value === score.value;
    return exact && !!item.attempt && (score.attempt === item.attempt || slot === score.value);
  });
}

// Only resolve the official row when contributing. Published rankings can omit round IDs.
// Keep every tied attempt as an explicit choice instead of picking the first equal time.
export function videoTargets(score: Score, rows: WcaResultRow[]) {
  const wcaId = score.wcaId;
  if (!wcaId) return [];
  return rows.flatMap<{ target: AttemptEditTarget; index?: number }>(row => {
    if (row.event_id !== score.eventId || (score.compId && row.competition_id !== score.compId)
      || (score.round && row.round_type_id !== score.round)) return [];
    if (score.attempts?.some((v, i) => v !== (row.attempts[i] ?? 0))) return [];
    const target = { wcaId, competitionId: row.competition_id, eventId: row.event_id, roundTypeId: row.round_type_id };
    if (score.kind === 'average') return row.average === score.value ? [{ target }] : [];
    return row.attempts.flatMap((v, index) => v === score.value && (!score.attempt || score.attempt === index + 1)
      ? [{ target, index }] : []);
  });
}

export async function loadMediaIndex(refresh = false): Promise<MediaIndex> {
  const response = await fetch(apiUrl('/v1/wca/result-watch/media?v=1'), { credentials: 'omit', cache: refresh ? 'reload' : 'default' });
  if (response.ok) {
    const data = await response.json();
    return buildMediaIndex(data.recons, data.videos);
  }
  // Local preview can be served ahead of the API rollout.
  if (response.status === 404) {
    const list = await fetch(apiUrl('/v1/recon/list?v=2'), { credentials: 'omit' });
    if (list.ok) return buildMediaIndex((await list.json() as ReconSolve[]).filter(r =>
      r.official === 'wca' && (!r.visibility || r.visibility === 'public')), []);
  }
  throw new Error('Result media unavailable');
}
