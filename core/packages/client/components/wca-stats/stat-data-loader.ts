import { WCA_STAT_DATA_ONLY_IDS } from '@cuberoot/shared/wca-stat-catalog';
import { ALL_EVENT_IDS } from '@/lib/event-constants';
import { statsUrl } from '@/lib/stats-base';
import type { StatData } from './WcaStatView.types';

const windows = new Set<string>(WCA_STAT_DATA_ONLY_IDS
  .filter(id => id.startsWith('average_of_'))
  .map(id => id.replace('average_of_', 'ao')));

export function rollingAveragePath(metric: string | null | undefined, event: string | null | undefined) {
  const windowId = metric && windows.has(metric) ? metric : 'ao3';
  const eventId = event && ALL_EVENT_IDS.includes(event) ? event : '333';
  return `/stats/average_of/${windowId}/${eventId}.json`;
}

/** One mounted view shares effect replays. Older published snapshots provide only the full file. */
export function createStatDataLoader(statId: string) {
  let last: { path: string; data: Promise<StatData>; controller: AbortController } | undefined;
  let legacy: Promise<StatData> | undefined;

  async function read(path: string, signal?: AbortSignal): Promise<StatData> {
    const response = await fetch(statsUrl(path), { signal });
    const fullPath = '/stats/average_of.json';
    if (statId === 'average_of' && path !== fullPath && (response.status === 404 || response.status === 410)) {
      if (signal?.aborted) throw signal.reason;
      legacy ??= read(fullPath).catch(error => { legacy = undefined; throw error; });
      return legacy;
    }
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json() as StatData;
    // Published snapshots predating the third heading already contain the competition cells.
    if (statId === 'most_podiums_at_single_competition' && data.header.length === 2 && data.rows?.[0]?.length === 3) {
      data.header.push({ key: 'competition', label: 'Competition', labelZh: '比赛', align: 'left' });
    }
    return data;
  }

  return (path: string) => {
    if (legacy) return legacy;
    if (last?.path === path) return last.data;
    last?.controller.abort();
    const controller = new AbortController();
    const data = read(path, controller.signal).catch(error => {
      if (last?.data === data) last = undefined;
      throw error;
    });
    last = { path, data, controller };
    return data;
  };
}
