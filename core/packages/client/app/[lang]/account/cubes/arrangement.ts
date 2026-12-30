import { useEffect, useState } from 'react';
import { persistItem, readPersistedItem } from '@/lib/safe-storage';
import { collection, type Entry } from './collection';

const key = 'cuberoot.cube-archive.demo.v1';
const angles: Record<string, number> = {
  '333-gan16-ui': -33, 'minx-dayan-pro-plus': 13, '444-aosu-v7': 27, 'pyram-gan': -35,
  'clock-qiyi': 7, '333-weilong-v11': -120, 'sq1-mgc-v2': -149, 'fto-dayan': -59,
  '222-gan251-m': 124, '777-spark-v2': -32, 'skewb-wingy-v2': -28, '555-mgc5': 30,
};

export type Placement = { item: Entry; angle: number; top: number };
export type EditActions = { pick: (item: Entry) => void; swap: (a: Entry, b: Entry) => void };
export const canTip = (item: Entry) => ['222', '333', '444', '555', '666', '777', 'skewb'].includes(item.product.event);
const defaults = collection.map(item => ({ item, angle: angles[item.hardware] ?? -32, top: 0 }));

// Save by accession, not model: a collection can have several of the same cube.
// Older arrangements retain their order when new specimens join the collection.
function load(): Placement[] {
  const remaining = new Map(defaults.map(p => [p.item.serial, p]));
  const ordered: Placement[] = [];
  try {
    const data = JSON.parse(readPersistedItem(key) ?? 'null');
    if (!Array.isArray(data)) return defaults;
    for (const row of data) {
      const fallback = remaining.get(row?.serial);
      if (!fallback) continue;
      const { item } = fallback;
      remaining.delete(item.serial);
      ordered.push({
        item,
        angle: Number.isInteger(row.angle) && Math.abs(row.angle) <= 180 ? row.angle : fallback.angle,
        top: canTip(item) && Number.isInteger(row.top) && row.top >= 0 && row.top < 6 ? row.top : 0,
      });
    }
    return ordered.concat([...remaining.values()]);
  } catch { return defaults; }
}

type Draft = {
  positions: Placement[];
  selected: Entry;
  swapping: boolean;
  undo: Placement[][];
  error?: boolean;
};

export function useArrangement() {
  const [saved, setSaved] = useState(defaults);
  const [draft, setDraft] = useState<Draft>();
  const editing = !!draft;
  useEffect(() => setSaved(load()), []);
  useEffect(() => {
    if (!editing) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        setDraft(current => current?.swapping ? { ...current, swapping: false } : undefined);
      }
    };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [editing]);

  function change(positions: Placement[], selected: Entry, record = true) {
    setDraft(current => current && ({
      positions, selected, swapping: false,
      undo: record ? [...current.undo.slice(-39), current.positions] : current.undo,
    }));
  }
  function swap(a: Entry, b: Entry) {
    if (!draft || a === b) return;
    const next = draft.positions.slice();
    const i = next.findIndex(p => p.item === a), j = next.findIndex(p => p.item === b);
    if (i < 0 || j < 0) return;
    [next[i], next[j]] = [next[j], next[i]];
    change(next, a);
  }
  function pick(item: Entry) {
    if (!draft) return;
    if (draft.swapping && draft.selected !== item) swap(draft.selected, item);
    else setDraft({ ...draft, selected: item, swapping: false });
  }
  function turn(pose: Partial<Pick<Placement, 'angle' | 'top'>>, record = true) {
    if (!draft) return;
    change(draft.positions.map(p => p.item === draft.selected ? { ...p, ...pose } : p), draft.selected, record);
  }
  function save() {
    if (!draft) return false;
    const data = draft.positions.map(({ item, angle, top }) => ({ serial: item.serial, angle, top }));
    if (!persistItem(key, JSON.stringify(data))) {
      setDraft({ ...draft, error: true });
      return false;
    }
    setSaved(draft.positions);
    setDraft(undefined);
    return true;
  }
  return {
    saved, draft, pick, swap, turn, save,
    begin: (selected: Entry, swapping = false) => setDraft({ positions: saved, selected, swapping, undo: [] }),
    cancel: () => setDraft(undefined),
    chooseTarget: () => setDraft(current => current && { ...current, swapping: !current.swapping }),
    reset: () => draft && change(defaults, draft.selected),
    undo: () => setDraft(current => current?.undo.length ? {
      ...current, positions: current.undo.at(-1)!, undo: current.undo.slice(0, -1), swapping: false,
    } : current),
  };
}
export type Arrangement = ReturnType<typeof useArrangement>;
