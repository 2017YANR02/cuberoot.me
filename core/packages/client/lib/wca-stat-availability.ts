'use client';

import { useEffect, useState } from 'react';
import { statsUrl } from './stats-base';

interface StatsIndex {
  categories?: { stats?: { id?: string }[] }[];
}

let cachedIds: ReadonlySet<string> | null = null;
let inflight: Promise<ReadonlySet<string>> | null = null;

function loadAvailableStatIds(): Promise<ReadonlySet<string>> {
  if (cachedIds) return Promise.resolve(cachedIds);
  if (!inflight) {
    inflight = fetch(statsUrl('/stats/index.json'))
      .then(res => (res.ok ? (res.json() as Promise<StatsIndex>) : null))
      .then(data => {
        const ids = new Set<string>();
        for (const category of data?.categories ?? []) {
          for (const stat of category.stats ?? []) {
            if (stat.id) ids.add(stat.id);
          }
        }
        cachedIds = ids;
        return ids;
      })
      .catch(() => {
        inflight = null;
        return new Set<string>();
      });
  }
  return inflight;
}

/**
 * Set of stat IDs currently present in /stats/index.json (null while loading).
 * Prevents rendering live links to newly registered stats whose JSON has not been published yet.
 */
export function useAvailableStatIds(): ReadonlySet<string> | null {
  const [ids, setIds] = useState<ReadonlySet<string> | null>(cachedIds);
  useEffect(() => {
    if (cachedIds) {
      setIds(cachedIds);
      return;
    }
    let active = true;
    void loadAvailableStatIds().then(set => {
      if (active) setIds(set);
    });
    return () => { active = false; };
  }, []);
  return ids;
}
