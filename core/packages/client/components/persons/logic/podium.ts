// 每个项目的领奖台计数.

import { medalPlace } from '@cuberoot/shared/wca-round';
import type { WcaResultRow } from '@/lib/wca-person-api';

export interface PodiumCounts { gold: number; silver: number; bronze: number; }

export function countPodiumByEvent(results: WcaResultRow[]): Map<string, PodiumCounts> {
  const out = new Map<string, PodiumCounts>();
  for (const r of results) {
    const pos = medalPlace(r);
    if (!pos) continue;
    const cur = out.get(r.event_id) ?? { gold: 0, silver: 0, bronze: 0 };
    if (pos === 1) cur.gold++;
    else if (pos === 2) cur.silver++;
    else cur.bronze++;
    out.set(r.event_id, cur);
  }
  return out;
}
