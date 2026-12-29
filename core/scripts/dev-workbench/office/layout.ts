import type { Member, Office } from './contract.ts';
import type { Rect, Point } from './navigation.ts';

export const width = 1440,
  height = 836;
export const entry: Point = { x: 720, y: 506 };
export const bounds: Rect = { x: 42, y: 42, w: 1356, h: 752 };
export const studios = [262, 720, 1178];
export const desks = studios.flatMap((cx, room) =>
  [-112, 112, -112, 112].map((dx, index) => ({
    room,
    index,
    x: cx + dx,
    y: index < 2 ? 174 : 337,
  }))
);
export type Desk = (typeof desks)[number];
export const visit = ({ x, y }: Desk) => ({ x, y: y + 64 });
export const board = { x: 225, y: 682, w: 290, h: 136 };
export const boardStand = { x: 225, y: 592 };

// The visible swing, wall opening and navigation clearance share one width.
const studioDoor = 80;
const commonDoor = 76;
export const doors = [
  ...studios.map((cx) => ({ x: cx - 54, y: 442, length: studioDoor, dx: 1, dy: -1 })),
  { x: 412, y: 564, length: commonDoor, dx: -1, dy: 1 },
  { x: 1046, y: 564, length: commonDoor, dx: 1, dy: 1 },
];
export type Door = (typeof doors)[number];

// Coordinates below are shared by the drawing, pointer targets and navigation mesh.
export const partitions: Rect[] = [
  { x: 485, y: 34, w: 12, h: 408 },
  { x: 943, y: 34, w: 12, h: 408 },
  ...studios.flatMap((x) => [
    { x: x - 229, y: 436, w: 175, h: 12 },
    { x: x - 54 + studioDoor, y: 436, w: 283 - studioDoor, h: 12 },
  ]),
  { x: 34, y: 558, w: 378 - commonDoor, h: 12 },
  { x: 412, y: 558, w: 62, h: 12 },
  { x: 462, y: 564, w: 12, h: 238 },
  { x: 966, y: 558, w: 80, h: 12 },
  { x: 1046 + commonDoor, y: 558, w: 360 - commonDoor, h: 12 },
  { x: 966, y: 564, w: 12, h: 238 },
];

export const planted: [number, number, number, number][] = [
  [70, 76, 29, 1],
  [449, 404, 26, 0],
  [529, 403, 25, 2],
  [911, 76, 30, 4],
  [987, 72, 26, 3],
  [1371, 407, 24, 5],
  [65, 503, 29, 6],
  [1377, 501, 30, 1],
  [70, 767, 28, 4],
  [431, 767, 24, 2],
  [637, 763, 26, 0],
  [1009, 760, 24, 3],
  [1370, 593, 26, 7],
];

export const planters: Rect[] = [
  { x: 350, y: 47, w: 120, h: 27 },
  { x: 515, y: 48, w: 123, h: 26 },
  { x: 1268, y: 47, w: 116, h: 27 },
  { x: 483, y: 559, w: 151, h: 27 },
  { x: 807, y: 559, w: 147, h: 27 },
];

export const booths = [
  { x: 1075, y: 665 },
  { x: 1274, y: 655 },
];
export const armchairs = [
  { x: 847, y: 627, a: 0.42 },
  { x: 902, y: 740, a: 2.62 },
];
export const couch = { x: 508, y: 605, w: 164, h: 62 };
export const tea = { x: 544, y: 700, w: 92, h: 48 };
export const coffeeBar = { x: 1098, y: 734, w: 268, h: 56 };

export const coffeeStand = { x: coffeeBar.x + 74, y: coffeeBar.y - 27 };
// Use the same edges for the rendered floor coverings and footfalls.
export const tileFloor = [975, 567, 423, 226] as const;
export const runners = studios.map((cx) => [-112, 112].map((offset) => [cx + offset - 81, 94, 162, 299] as const));
export const rugs = [
  [72, 587, 305, 187],
  [502, 592, 178, 170],
  [673, 744, 94, 46],
] as const;
export const circularRug = [859, 687, 94] as const;
const mats = [...runners.flat(), ...rugs];
export function surfaceAt({ x, y }: Point) {
  const on = ([left, top, w, h]: readonly number[]) => x >= left && x <= left + w && y >= top && y <= top + h;
  if (on(tileFloor)) return 'tile';
  const [cx, cy, r] = circularRug;
  return mats.some(on) || Math.hypot(x - cx, y - cy) <= r ? 'rug' : 'wood';
}

export const obstacles: Rect[] = [
  ...partitions,
  ...desks.flatMap(({ x, y }) => [
    { x: x - 72, y: y - 70, w: 144, h: 60 },
    { x: x - 22, y: y - 12, w: 44, h: 35 },
  ]),
  ...doors.map(({ x, y, dy, length }) => ({ x: x - 3, y: dy < 0 ? y - length : y, w: 6, h: length })),
  ...planters,
  ...planted.map(([x, y, r]) => ({ x: x - r * 0.56, y: y - r * 0.56, w: r * 1.12, h: r * 1.12 })),
  { x: board.x - board.w / 2, y: board.y - board.h / 2, w: board.w, h: board.h },
  { x: 46, y: 583, w: 24, h: 139 },
  couch,
  tea,
  ...armchairs.map(({ x, y }) => ({ x: x - 28, y: y - 28, w: 56, h: 56 })),
  { x: 790, y: 687, w: 59, h: 59 },
  coffeeBar,
  ...booths.map(({ x, y }) => ({ x: x - 64, y: y - 30, w: 128, h: 60 })),
];

export function hash(key: string) {
  let n = 5381;
  for (const ch of key) n = (Math.imul(n, 33) ^ ch.charCodeAt(0)) >>> 0;
  return n;
}

export const lookOf = (m: Member) => m.badge?.look ?? hash(m.employeeId ?? m.id);

export interface OfficeRoom {
  shared?: boolean;
  lead: Member;
  members: Member[];
  total: number;
  working: number;
  part: number;
}
export type Floor = (OfficeRoom | undefined)[];

/** Reserve a studio for each lead first. Overflow wings follow in team order. */
export function floorPlan(data: Office, order: string[]): Floor[] {
  const leads = data.members.filter((m) => m.id === m.rootId);
  const byCreation = (a: Member, b: Member) => a.createdAt - b.createdAt || a.id.localeCompare(b.id);
  const rank = (m: Member) => {
    const i = order.indexOf(m.id);
    return i < 0 ? Number.MAX_SAFE_INTEGER : i;
  };
  leads.sort((a, b) => rank(a) - rank(b) || byCreation(b, a));
  const rooms: OfficeRoom[] = [],
    overflow: OfficeRoom[] = [];
  const grouped: Member[] = [];
  for (const lead of leads) {
    const teammates = data.members.filter((m) => m.rootId === lead.id && m.id !== lead.id).sort(byCreation);
    if (lead.employeeId && !teammates.length && !data.pins.some((p) => p.id === lead.id)) {
      grouped.push(lead);
      continue;
    }
    const team = [lead, ...teammates];
    const working = team.filter((m) => m.state === 'active').length;
    for (let i = 0; i < team.length; i += 4) {
      (i === 0 ? rooms : overflow).push({
        lead,
        members: team.slice(i, i + 4),
        total: team.length,
        working,
        part: i / 4,
      });
    }
  }
  grouped.sort(byCreation);
  for (let i = 0; i < grouped.length; i += 4) {
    rooms.push({
      lead: grouped[i],
      shared: true,
      members: grouped.slice(i, i + 4),
      part: i / 4,
      total: grouped.length,
      working: grouped.filter((m) => m.state === 'active').length,
    });
  }
  rooms.push(...overflow);
  const floors: Floor[] = [];
  for (let i = 0; i < Math.max(1, rooms.length); i += 3) floors.push(rooms.slice(i, i + 3));
  return floors;
}
export function occupant(floor: Floor, desk: Desk) {
  return floor[desk.room]?.members[desk.index];
}
export function locate(floors: Floor[], id: string) {
  for (const [floor, rooms] of floors.entries()) {
    const desk = desks.find((d) => occupant(rooms, d)?.id === id);
    if (desk) return { floor, desk };
  }
}

export interface TeamSeats {
  people: Member[];
  root: string;
  at: number;
}
/** Use physical desk order, including overflow floors and shared employees. */
export function teamSeats(floors: Floor[], current: Member): TeamSeats {
  const rooms = floors.flat().filter((r): r is OfficeRoom => !!r);
  const shared = rooms.some((r) => r.shared && r.members.some((m) => m.id === current.id));
  const people = rooms
    .flatMap((r) => ((shared ? r.shared : r.lead.id === current.rootId && !r.shared) ? r.members : []))
    .filter((m) => m.state !== 'idle');
  return { people, root: shared ? 'employees' : current.rootId, at: people.findIndex((m) => m.id === current.id) };
}
