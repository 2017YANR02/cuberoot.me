import { useEffect, useMemo, useState } from 'react';
import { useT } from '@/hooks/useT';
import { getTeachingSessionRoster } from '@/lib/teaching-saas-api';
import { teachingErrorMessage } from '../../_components/OrgUi';

export const MAX_SESSION_ATTENDEES = 1_000;
type Snapshot = Awaited<ReturnType<typeof getTeachingSessionRoster>>;
export type RosterStudent = Snapshot['students'][number];
export type Billing = { mode: 'pending' | 'free' }
  | { mode: 'package'; pack: RosterStudent['packages'][number]; cost: number };
export type Participant = { id: string; name: string } & Billing;

export function invalidBilling(person: Participant) {
  return person.mode === 'pending' || (person.mode === 'package' &&
    (!Number.isInteger(person.cost) || person.cost < 1 || person.cost > Math.min(1_000_000, person.pack.remainingCredits)));
}

function emptyDraft() {
  return { all: undefined as boolean | undefined, selection: new Map<string, boolean>(), billing: new Map<string, Billing>() };
}

export function useLessonRoster(orgSlug: string, groupId: string | null, startsAt?: string, initialStudent = '') {
  const t = useT();
  const [revision, setRevision] = useState(0);
  const [draft, setDraft] = useState(() => {
    const initial = emptyDraft();
    if (initialStudent && !groupId) initial.selection.set(initialStudent, true);
    return initial;
  });
  const key = useMemo(() => ({ orgSlug, groupId, startsAt, revision }), [orgSlug, groupId, startsAt, revision]);
  const [result, setResult] = useState<{ key: typeof key; roster?: Snapshot; error?: string }>();
  useEffect(() => {
    if (!startsAt) return;
    const controller = new AbortController();
    void getTeachingSessionRoster(orgSlug, groupId, startsAt, controller.signal).then(roster => {
      if (!controller.signal.aborted) setResult({ key, roster });
    }).catch(reason => {
      if (!controller.signal.aborted) setResult({ key, error: teachingErrorMessage(reason, t) });
    });
    return () => controller.abort();
  }, [orgSlug, groupId, startsAt, key, t]);

  const current = result?.key === key ? result : undefined;
  const members = useMemo(() => {
    if (!current?.roster) return;
    const { students } = current.roster;
    const pinned = !groupId && initialStudent && students.find(item => item.id === initialStudent);
    const result = new Map<string, RosterStudent>();
    if (pinned) result.set(pinned.id, pinned);
    for (const item of students) result.set(item.id, item);
    return result;
  }, [current, groupId, initialStudent]);
  // Keep manual choices across time changes. Re-resolve every chosen package
  // against the new snapshot; an invalid package never silently becomes free.
  const roster = useMemo(() => {
    const chosen: Participant[] = [];
    if (!members) return chosen;
    for (const [id, item] of members) {
      if (!(draft.selection.get(id) ?? draft.all ?? (groupId !== null && members.size <= MAX_SESSION_ATTENDEES))) continue;
      const choice = draft.billing.get(id);
      const name = item.displayName;
      if (choice?.mode === 'package') {
        const pack = item.packages.find(pack => pack.id === choice.pack.id);
        chosen.push(pack ? { id, name, mode: 'package', pack, cost: choice.cost } : { id, name, mode: 'pending' });
      } else {
        chosen.push({ id, name, mode: choice?.mode ?? (item.hasPackages ? 'pending' : 'free') });
      }
    }
    return chosen;
  }, [draft, members, groupId]);

  function select(ids: string[] | 'all', active: boolean) {
    setDraft(previous => {
      // Direct selection applies only to the students shown at selection time.
      if (ids === 'all' && groupId === null) {
        return { ...previous, selection: new Map(active && members ? [...members.keys()].map(id => [id, true] as const) : []) };
      }
      if (ids === 'all') return { ...previous, all: active, selection: new Map() };
      const selection = new Map(previous.selection);
      for (const id of ids) selection.set(id, active);
      return { ...previous, selection };
    });
  }
  function bill(ids: string[], choice: Billing) {
    setDraft(previous => {
      const billing = new Map(previous.billing);
      for (const id of ids) billing.set(id, choice);
      return { ...previous, billing };
    });
  }
  function reset() {
    setDraft(emptyDraft());
    setResult(undefined);
  }
  return { roster, select, bill, members, reset, memberships: {
    loading: !!startsAt && !current,
    error: current?.error,
    reload: () => setRevision(n => n + 1),
  } };
}
