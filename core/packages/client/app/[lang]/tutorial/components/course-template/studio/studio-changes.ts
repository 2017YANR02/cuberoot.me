import { readStudioDocument, type StudioCourse, type StudioDocument } from './studio-model';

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

export type StudioSnapshot = { document: StudioDocument; base: StudioDocument };

// Keep the v1 document at the top level so older readers can still open a draft.
export function savedDraft(course: StudioCourse, snapshot: StudioSnapshot) {
  return { ...snapshot.document, changeBase: { course, document: snapshot.base } };
}

export function restoreDraft(course: StudioCourse, input: unknown) {
  if (!input || typeof input !== 'object') return null;
  const { changeBase, ...value } = input as Record<string, unknown>;
  const document = readStudioDocument(value, course);
  if (!document) return null;
  // A legacy file has no reliable evidence of which fields the user edited.
  if (changeBase === undefined) return { document, base: document, legacy: true };
  if (!changeBase || typeof changeBase !== 'object' || !('course' in changeBase)
    || changeBase.course !== course || !('document' in changeBase)) return null;
  const base = readStudioDocument(changeBase.document, course);
  return base && { document, base, legacy: false };
}

function overlaps(left: Change, right: Change) {
  const common = Math.min(left.path.length, right.path.length);
  for (let i = 0; i < common; i++) {
    const a = left.path[i], b = right.path[i];
    if (a !== b && !(typeof a === 'object' && typeof b === 'object' && a.id === b.id)) return false;
  }
  // Reordering stable IDs and editing an item by ID are independent.
  if (left.path.length < right.path.length) return left.op !== 'reorder';
  if (right.path.length < left.path.length) return right.op !== 'reorder';
  return true;
}

export function prepareStudioChanges(course: StudioCourse, source: StudioDocument, snapshot: StudioSnapshot) {
  const { base, document } = snapshot;
  const output = exportStudioChanges(course, base, document);
  const conflicts: Path[] = [];
  if (base === source || !output.changes.length) return { output, conflicts };

  const upstream = exportStudioChanges(course, base, source).changes;
  if (!upstream.length) return { output, conflicts };
  const pending = exportStudioChanges(course, source, document).changes;
  // Never copy a source-to-draft difference directly: it can be a stale translation
  // or an entire case the author never touched. Only check the author's own edits.
  const changes = output.changes.filter(edit => {
    if (!pending.some(change => overlaps(edit, change))) return false;
    if (upstream.some(change => overlaps(edit, change))) conflicts.push(edit.path);
    return true;
  });
  return { output: { ...output, changes }, conflicts };
}
