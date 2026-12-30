'use client';
// 拉取「成绩变更」并按行键索引成变更链,供成绩表逐行内联展示旧成绩。
// 选手页按人(rowChangeKey),comp 直播页按人+轮(personRoundChangeKey)。
// 无变更 / 端点未上线时返回空表,表格照常渲染。refresh() 供管理员编辑后即时刷新(no-store)。

import { useCallback, useEffect, useState } from 'react';
import {
  fetchResultChanges,
  fetchResultChangesByComp,
  buildRowChangeListMap,
  buildPersonRoundChangeListMap,
  type ResultChange,
} from '@/lib/result-watch-api';

const EMPTY: Map<string, ResultChange[]> = new Map();

export interface RowChangeMap {
  map: Map<string, ResultChange[]>;
  refresh: () => void;
  loading: boolean;
}

function useChangeMap(id: string | null | undefined, scope: 'person' | 'competition'): RowChangeMap {
  const [result, setResult] = useState<{ id: string; map: RowChangeMap['map'] } | null>(null);
  const [loading, setLoading] = useState(false);
  const [tick, setTick] = useState(0);
  const refresh = useCallback(() => setTick(t => t + 1), []);

  useEffect(() => {
    setResult(previous => previous?.id === id ? previous : null);
    if (!id) { setLoading(false); return; }
    const ac = new AbortController();
    setLoading(true);
    const request = scope === 'person'
      ? fetchResultChanges(id, 300, ac.signal, tick > 0).then(buildRowChangeListMap)
      : fetchResultChangesByComp(id, 500, ac.signal, tick > 0).then(buildPersonRoundChangeListMap);
    request.then(map => {
      if (!ac.signal.aborted) setResult({ id, map });
    }).catch(() => {
      if (!ac.signal.aborted) setResult(null);
    }).finally(() => {
      if (!ac.signal.aborted) setLoading(false);
    });
    return () => ac.abort();
  }, [id, scope, tick]);

  // Also guard the render before effects run when navigating between two entities.
  return { map: result && result.id === id ? result.map : EMPTY, refresh, loading: !!id && loading };
}

export function useRowChangeMap(wcaId: string | null | undefined): RowChangeMap {
  return useChangeMap(wcaId, 'person');
}

export function useCompRowChangeMap(compId: string | null | undefined): RowChangeMap {
  return useChangeMap(compId, 'competition');
}
