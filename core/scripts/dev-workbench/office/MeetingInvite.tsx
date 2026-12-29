import { UsersRound } from 'lucide-react';
import { called, isLead, tr } from './local.ts';
import type { Member, Office } from './contract.ts';

export interface Agenda {
  members: string[];
  text: string;
  rounds: 2 | 3;
}
export const capacity = 8;
export const keyOf = (m: Member) => m.employeeId ?? m.id;
// An employee gets a different thread ID after the first assignment. Use their
// persistent profile throughout. The dispatcher only relays via desktop leads.
export function invitees(data: Office) {
  const people = new Map<string, Member>();
  const employees = new Map(data.employees.map((e) => [e.id, e]));
  const owned = new Map(data.employees.flatMap((e) => (e.threadId ? [[e.threadId, e] as const] : [])));
  const leads = new Map(data.members.filter(isLead).map((m) => [m.id, m]));
  for (const m of data.members) {
    const lead = leads.get(m.rootId);
    if (!lead) continue;
    const employee = m.employeeId ? employees.get(m.employeeId) : owned.get(m.id);
    if (employee?.offDuty || m.offDuty || lead.offDuty) continue;
    if (employee && isLead(m)) {
      people.set(employee.id, { ...m, employeeId: employee.id, name: employee.name });
    } else if (!m.employeeId && !lead.employeeId && !owned.has(lead.id)) {
      people.set(m.id, m);
    }
  }
  return people;
}

type Group = { title: string; members: Member[] };
function groups(data: Office, people: Map<string, Member>) {
  const saved: Group[] = [];
  const add = (title: string, members: Member[]) => {
    if (members.length < 2 || members.length > capacity) return;
    if (
      saved.some(
        (g) => g.members.length === members.length && g.members.every((m, i) => keyOf(m) === keyOf(members[i]))
      )
    )
      return;
    saved.push({ title, members });
  };
  // Never silently replace a departed speaker or invite a partial previous group.
  const previous = data.jobs.findLast((j) => j.discussion?.phase === 'summary');
  if (previous?.runId) {
    const last = data.jobs
      .filter((j) => j.runId === previous.runId && j.discussion?.phase === 'idea')
      .sort((a, b) => a.discussion!.seat - b.discussion!.seat)
      .map((j) => people.get(j.employeeId ?? j.delegate ?? j.threadId!));
    if (last.length === previous.after.length && last.every((m): m is Member => !!m))
      add(tr({ zh: '上次名单', en: 'Last meeting' }), last);
  }
  const ordered = [...people.values()].sort((a, b) => (a.badge?.slot ?? Infinity) - (b.badge?.slot ?? Infinity));
  add(
    tr({ zh: '固定席', en: 'Pinned' }),
    ordered.filter((m) => m.badge?.pinned)
  );
  const banks = new Map<number, Member[]>(),
    teams = new Map<string, Member[]>();
  for (const m of ordered) {
    if (m.badge) {
      const n = Math.floor(m.badge.slot / 8);
      if (!banks.has(n)) banks.set(n, []);
      banks.get(n)!.push(m);
    }
    if (!teams.has(m.rootId)) teams.set(m.rootId, []);
    if (m.id === m.rootId) teams.get(m.rootId)!.unshift(m);
    else teams.get(m.rootId)!.push(m);
  }
  for (const [index, members] of banks)
    add(tr({ zh: '406 第 ' + (index + 1) + ' 组', en: '406 Group ' + (index + 1) }), members);
  for (const members of teams.values())
    if (members[0].id === members[0].rootId)
      add(tr({ zh: called(members[0]) + ' 团队', en: called(members[0]) + ' team' }), members);
  return saved;
}

export function InviteGroup({
  data,
  people,
  count,
  disabled,
  pick,
}: {
  data: Office;
  people: Map<string, Member>;
  count: number;
  disabled: boolean;
  pick: (members: Member[]) => void;
}) {
  if (count)
    return (
      <button type="button" className="plain clear-invites" disabled={disabled} onClick={() => pick([])}>
        {tr({ zh: '清空选择', en: 'Clear selection' })}
      </button>
    );
  const choices = groups(data, people);
  if (!choices.length) return null;
  const label = tr({ zh: '按组邀请', en: 'Choose a group' });
  return (
    <select
      aria-label={label}
      className="invite-group"
      disabled={disabled}
      value=""
      onChange={(e) => {
        const selected = choices.find((c) => c.members.map(keyOf).join('/') === e.currentTarget.value);
        if (selected) pick(selected.members);
      }}
    >
      <option value="" disabled>
        {label}
      </option>
      {choices.map(({ title, members }) => {
        const id = members.map(keyOf).join('/');
        return (
          <option key={id} value={id}>
            {title} ({members.length})
          </option>
        );
      })}
    </select>
  );
}

export function InviteResults({
  data,
  selection,
  file,
  open,
}: {
  data: Office;
  selection: Member[];
  file?: string;
  open: (agenda: Agenda) => void;
}) {
  if (selection.length < 2) return null;
  if (selection.length > capacity)
    return file ? (
      <small className="invite-limit">{tr({ zh: '筛选至 8 人内可开会', en: 'Filter to 8 people to meet' })}</small>
    ) : null;
  const roster = invitees(data);
  const members = selection.map(keyOf);
  if (members.some((id) => !roster.has(id))) return null;
  const label = tr({ zh: '邀请这 ' + members.length + ' 人开会', en: 'Meet with these ' + members.length });
  const text = file
    ? tr({
        zh:
          '请围绕 ' +
          file +
          ' 协调下一步。各自说明关注的改动，讨论有无重叠，建议清晰的分工和验证顺序。请区分已知事实和待确认事项。',
        en:
          'Coordinate the next steps for ' +
          file +
          '. Describe the changes you are considering, check for overlap, and propose ownership and a verification order. Separate facts from open questions.',
      })
    : '';
  return (
    <button type="button" className="plain invite-results" onClick={() => open({ members, text, rounds: 2 })}>
      <UsersRound size={15} />
      {label}
    </button>
  );
}
