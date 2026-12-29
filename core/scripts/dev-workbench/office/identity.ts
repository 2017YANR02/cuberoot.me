import { LOOK_COUNT as lookCount } from './appearance.ts';
import { deskStyleCount as deskCount } from './workstation.ts';
import type { Badge, Member, OfficeAction, Pin } from './contract.ts';

/** Local records outlive a turn. Only a desktop lead may extend the recent list. */
export interface Identity {
  id: string;
  badge: Badge;
  lead: boolean;
  seated: boolean;
  customLook?: boolean;
}

export type BadgeEdit = Extract<OfficeAction, { action: 'badge' }>;
const key = (m: Member) => m.employeeId ?? m.id;
const desktopLead = (m: Member) => !m.employeeId && m.id === m.rootId;
const group = 8;
// Two memorable silhouettes per group without renumbering any stored designs.
const firstGroups = [
  24, 25, 0, 1, 5, 2, 7, 10, 3, 26, 4, 6, 8, 27, 9, 11, 12, 13, 28, 14, 15, 16, 29, 17, 18, 30, 19, 20, 21, 31, 22, 23,
];
const sequence = Array.from({ length: lookCount }, (_, i) => firstGroups[i] ?? i);

/** Work exclusively from the current roster. Return a single atomic journal update. */
export function arrange(
  members: Member[],
  pins: Pin[],
  saved: ReadonlyMap<string, Identity>,
  edit?: BadgeEdit
): Identity[] {
  // Leave one spare group for moves. Reclaim distant seats after a large team leaves.
  const limit = (Math.ceil(members.length / group) + 1) * group;
  const present = new Set(members.map(key));
  const seats = new Map<number, Member>();
  const changes = new Map<string, Identity>();
  const looks = new Set<number>();
  function availableLook(slot: number, preferred = sequence[slot % sequence.length]) {
    // When the whole catalogue is in use, keep the eight visible neighbours distinct.
    const used = looks.size < lookCount ? looks : new Set<number>();
    if (used !== looks) {
      const first = slot - (slot % group);
      for (let i = first; i < first + group; i++) {
        const neighbour = seats.get(i)?.badge;
        if (neighbour) used.add(neighbour.look);
      }
    }
    while (used.has(preferred)) preferred = (preferred + 1) % lookCount;
    return preferred;
  }
  for (const record of saved.values()) {
    if (record.seated && !present.has(record.id)) changes.set(record.id, { ...record, seated: false });
  }
  function place(m: Member, badge: Omit<Badge, 'revision'>, customLook = saved.get(key(m))?.customLook) {
    const id = key(m);
    m.badge = { ...badge, revision: (saved.get(id)?.badge.revision ?? 0) + 1 };
    changes.set(id, { id, badge: m.badge, lead: desktopLead(m), seated: true, customLook });
    seats.set(badge.slot, m);
    looks.add(badge.look);
  }

  // Reserve incumbents first. A returning colleague's old seat may have been reused.
  const waiting: Member[] = [];
  for (const m of members) {
    const old = saved.get(key(m));
    if (!old?.seated || old.badge.slot >= limit || seats.has(old.badge.slot)) {
      waiting.push(m);
      continue;
    }
    m.badge = { ...old.badge };
    seats.set(m.badge.slot, m);
    looks.add(m.badge.look);
  }
  // A catalogue expansion can separate previously identical auto-assigned
  // portraits. Never change a manual choice, a pinned seat or a unique face.
  if (looks.size < seats.size && looks.size < lookCount) {
    const kept = new Set<number>();
    const fixed = (m: Member) => !!(saved.get(key(m))?.customLook || m.badge!.pinned);
    const occupants = [...seats.values()].sort(
      (a, b) => Number(fixed(b)) - Number(fixed(a)) || a.badge!.slot - b.badge!.slot
    );
    for (const m of occupants) {
      if (looks.size >= lookCount) break;
      const badge = m.badge!;
      if (!fixed(m) && kept.has(badge.look)) place(m, { ...badge, look: availableLook(badge.slot) });
      kept.add(m.badge!.look);
    }
  }
  const order = new Map(pins.map((p, i) => [p.id, i]));
  function priority(m: Member) {
    if (saved.get(key(m))?.seated) return -1;
    return order.get(m.id) ?? pins.length + Number(!desktopLead(m));
  }
  // A batch shares one timestamp. Stable sorting keeps its insertion order.
  waiting.sort((a, b) => priority(a) - priority(b) || a.createdAt - b.createdAt);
  let free = 0;
  for (const m of waiting) {
    const record = saved.get(key(m));
    const old = record?.badge;
    while (seats.has(free)) free++;
    const slot = old && old.slot < limit && !seats.has(old.slot) ? old.slot : free;
    const look = record?.customLook && old ? old.look : availableLook(slot, old?.look);
    let desk = old?.desk ?? slot % deskCount;
    if (!old) {
      while (seats.get(slot - 1)?.badge?.desk === desk || seats.get(slot + 1)?.badge?.desk === desk)
        desk = (desk + 1) % deskCount;
    }
    place(m, { alias: old?.alias ?? '', look, desk, slot, pinned: !!old?.pinned && slot < group });
  }

  if (edit) {
    const { member, badge, replace } = edit;
    const m = members.find((person) => person.id === member);
    if (!m?.badge) throw Error('missing');
    const { alias, look, desk, slot, pinned, revision } = badge;
    if (
      !Number.isInteger(look) ||
      look < 0 ||
      look >= lookCount ||
      !Number.isInteger(desk) ||
      desk < 0 ||
      desk >= deskCount ||
      !Number.isInteger(slot) ||
      slot < 0 ||
      slot >= limit ||
      typeof pinned !== 'boolean' ||
      (pinned && slot >= group) ||
      !Number.isSafeInteger(revision) ||
      (replace !== undefined && typeof replace !== 'string')
    )
      throw Error('invalid');
    if (revision !== m.badge.revision) throw Error('revision');
    const other = slot === m.badge.slot ? undefined : seats.get(slot);
    // The other person may have pinned their seat since the editor opened.
    if (replace !== other?.id || other?.badge?.pinned) throw Error('badge_conflict');
    if (other?.badge) place(other, { ...other.badge, slot: m.badge.slot });
    place(m, { alias, look, desk, slot, pinned }, look !== m.badge.look || saved.get(key(m))?.customLook);
  }
  return [...changes.values()];
}
