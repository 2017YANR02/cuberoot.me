import type { StudioCourse, StudioDocument } from './studio-model';

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type Entry = { id: string; [key: string]: Json };
type Path = readonly (string | number | { id: string })[];
type Change =
  | { op: 'add'; path: Path; value: Json }
  | { op: 'remove'; path: Path; before?: Json }
  | { op: 'replace'; path: Path; before: Json; value: Json }
  | { op: 'reorder'; path: Path; before: string[]; order: string[] };

function record(value: Json | undefined): value is Record<string, Json> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function identified(items: Json[]): items is Entry[] {
  return items.every(item => record(item) && typeof item.id === 'string');
}

export function exportStudioChanges(course: StudioCourse, source: StudioDocument, draft: StudioDocument) {
  const changes: Change[] = [];

  function compare(before: Json | undefined, after: Json | undefined, path: Path) {
    if (Object.is(before, after)) return;
    if (Array.isArray(before) && Array.isArray(after)) {
      if (identified(before) && identified(after)) {
        const oldItems = new Map(before.map(item => [item.id, item]));
        const newItems = new Map(after.map(item => [item.id, item]));
        for (const id of new Set([...oldItems.keys(), ...newItems.keys()])) {
          const previous = oldItems.get(id);
          const current = newItems.get(id);
          const itemPath = [...path, { id }];
          if (!current) changes.push({ op: 'remove', path: itemPath });
          else compare(previous, current, itemPath);
        }
        const oldOrder = [...oldItems.keys()];
        const order = [...newItems.keys()];
        if (oldOrder.length !== order.length || oldOrder.some((id, i) => id !== order[i])) {
          changes.push({ op: 'reorder', path, before: oldOrder, order });
        }
        return;
      }
      if (before.length === after.length) {
        before.forEach((value, index) => compare(value, after[index], [...path, index]));
        return;
      }
    }
    if (record(before) && record(after)) {
      for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
        compare(before[key], after[key], [...path, key]);
      }
      return;
    }
    if (after === undefined) changes.push({ op: 'remove', path, before });
    else if (before === undefined) changes.push({ op: 'add', path, value: after });
    else changes.push({ op: 'replace', path, before, value: after });
  }

  compare(JSON.parse(JSON.stringify(source)), JSON.parse(JSON.stringify(draft)), []);
  return { kind: 'tutorial-changes', version: 1, course, changes } as const;
}
