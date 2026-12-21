import { isAssessmentSolve, type AssessmentSolve } from '@cuberoot/shared/timer/stage-assessment';
import type { Solve } from '@cuberoot/shared/timer/types';
import type { AssessmentEvent } from './platform-stage-assessment';
import { persistItem } from './safe-storage';

const legacyDraftKey = 'cuberoot-stage-assessment-draft';
export const assessmentDraftPrefix = (owner: string) => `${legacyDraftKey}:${owner}:`;
const draftKey = (owner: string, event: string) => assessmentDraftPrefix(owner) + event;
type DraftSolve = AssessmentSolve & Pick<Solve, 'id' | 'ts'>;
export type Draft = { solves: DraftSolve[]; scramble?: string; measuredAt?: string };

export function readDraft(owner: string, { event, count }: AssessmentEvent): Draft {
  const key = draftKey(owner, event);
  let local: string | null = null;
  try { local = localStorage.getItem(key); } catch { /* Try this tab. */ }
  try {
    const stored = local ?? sessionStorage.getItem(key)
      ?? (event === '333' ? sessionStorage.getItem(legacyDraftKey) : null);
    const value = JSON.parse(stored ?? 'null');
    if (value?.owner === owner && Array.isArray(value.solves) && value.solves.length <= count && value.solves.every(isAssessmentSolve)) {
      // Older drafts only have ms and penalty. Give each result a stable timer identity.
      const measuredAt = typeof value.measuredAt === 'string' && Number.isFinite(Date.parse(value.measuredAt))
        ? value.measuredAt : undefined;
      if (value.solves.length === count && !measuredAt) return { solves: [] };
      const end = measuredAt ? Date.parse(measuredAt) : Date.now();
      const solves = value.solves.map(({ ms, penalty, id, ts }: DraftSolve, index: number) => ({
        ms, penalty,
        id: typeof id === 'string' && id ? id : `stage-${index}`,
        ts: Number.isSafeInteger(ts) ? ts : end - (value.solves.length - 1 - index),
      }));
      return { solves, scramble: typeof value.scramble === 'string' ? value.scramble : undefined, measuredAt };
    }
  } catch { /* The draft can also live for the lifetime of the page. */ }
  return { solves: [] };
}

export function assessmentDraftCount(owner: string, test: AssessmentEvent) {
  const count = readDraft(owner, test).solves.length;
  return count < test.count ? count : 0;
}

// Keep unfinished rounds across browser restarts. A completed results sheet
// or a scramble with no attempts yet belongs only to the current tab.
export function persistDraft(owner: string, event: string, draft?: Draft) {
  const key = draftKey(owner, event);
  const data = draft && JSON.stringify({ ...draft, owner });
  const saved = !!draft?.solves.length && !draft.measuredAt && !!data && persistItem(key, data);
  if (!saved) {
    try { localStorage.removeItem(key); } catch { /* This tab can still retain progress. */ }
  }
  try {
    if (data && !saved) sessionStorage.setItem(key, data);
    else sessionStorage.removeItem(key);
  } catch { return saved ? 'device' : 'none'; }
  if (event === '333') {
    try {
      if (JSON.parse(sessionStorage.getItem(legacyDraftKey) ?? 'null')?.owner === owner) sessionStorage.removeItem(legacyDraftKey);
    } catch { /* Ignore malformed legacy data. */ }
  }
  return saved ? 'device' : 'tab';
}
