import { panel, ribbon, type Face } from './space-shanghai-block';
import type { Arcade } from './space-shanghai-ifc-arcade-kit';
import { courts, L1, L2, type Forum } from './space-shanghai-ifc-arcade-plan';
import type { Vec3 } from './space-state';

// Two level combs and 34 individual steps. Keep the highest tread flush
// with the slab at the head and continue the two tracks through the rail gap.
const ground = { rise: L2 - L1, run: 11.7, landing: 1.31, count: 34 };
export function stairAxis({ f, x, side }: Forum, track: number): Face {
  const length = ground.run + 2 * ground.landing;
  return (u, y, d = 0) => f(x - length + u, L1 + y, side + track * .87 + d);
}

export function escalator({ g, m }: Arcade, at: Face, index: number, profile = ground) {
  const { rise, run, landing, count } = profile;
  const length = run + 2 * landing;
  const pitch = run / count, h = rise / count;
  function tread(d: number): Vec3[] {
    const row = [at(0, .005, d), at(landing, .005, d)];
    for (let i = 1; i <= count; i++) {
      row.push(at(landing + (i - 1) * pitch, h * i, d), at(landing + i * pitch, h * i, d));
    }
    row.push(at(length, rise, d));
    return row;
  }
  ribbon(g, tread(-.608), tread(.608), m.black);
  for (let i = 0; i < count; i++) {
    const x = landing + i * pitch, y = (i + 1) * h + .0035;
    const edge = (d: number) => [at(x, y, d), at(x + .027, y, d)];
    ribbon(g, edge(-.604), edge(.604), m.brass);
    if (i % 3 === 0) {
      const rib = (d: number) => [at(x + .044, y, d), at(x + pitch - .011, y, d)];
      for (const sign of [-1, 1]) ribbon(g, rib(.552 * sign - .02), rib(.552 * sign + .02), m.brass);
    }
  }
  for (const [x, y] of [[.607, 0], [length - .593, rise]]) {
    panel(g, at, [1.15, .032, 1.209], [x, y - .008, 0], m.nickel);
    for (const t of [-.49, .49]) panel(g, at, [.016, .01, 1.17], [x + t, y + .009, 0], m.bronze);
  }
  const slope = (d: number, height: number) => [
    at(0, height, d), at(landing, height, d), at(landing + run, rise + height, d), at(length, rise + height, d),
  ];
  // The underside terminates in the floor at the foot of the stair.
  const toe = landing + .849 * run / rise;
  const keel = (d: number) => [at(toe, .012, d), at(landing + run, rise - .837, d), at(length, rise - .837, d)];
  ribbon(g, keel(.829), keel(-.829), m.ivory);
  const peak = (x: number) => (x - landing) * rise / run;
  for (const sign of [-1, 1]) {
    const near = .69 * sign, far = .829 * sign;
    const glass = slope(near, .221), top = slope(near, 1.057);
    ribbon(g, glass, top, m.glass);
    const cap = slope(far, .23), base = [
      at(0, .004, far), at(landing, .004, far), at(toe, .012, far), ...keel(far).slice(1),
    ];
    const edge = [cap[0], cap[1], at(toe, peak(toe) + .23, far), cap[2], cap[3]];
    if (sign === 1) ribbon(g, edge, base, m.nickel);
    else ribbon(g, base, edge, m.nickel);
    const inner = slope(.608 * sign, .232);
    if (sign === 1) ribbon(g, inner, cap, m.bronze);
    else ribbon(g, cap, inner, m.bronze);
    const skirting = slope(.608 * sign, .004);
    if (sign === 1) ribbon(g, skirting, inner, m.bronze);
    else ribbon(g, inner, skirting, m.bronze);
    const trim = (height: number) => slope(.833 * sign, height);
    if (sign === 1) ribbon(g, trim(.091), trim(.056), m.warm);
    else ribbon(g, trim(.056), trim(.091), m.warm);
    const rail = slope(near, 1.057);
    rail[0] = at(.301, 1.057, near);
    rail[3] = at(length - .301, rise + 1.057, near);
    for (let i = 1; i < rail.length; i++) g.beam(rail[i - 1], rail[i], .083, m.black, .099);
    // At both ends the handrail turns into the casing. The semicircle
    // stays on the escalator side of the floor edge at the upper level.
    for (const [end, y, facing] of [[0, 0, -1], [length, rise, 1]]) {
      const hub = end - .301 * facing;
      let last = at(hub, y + 1.057, near);
      for (let k = 1; k <= 6; k++) {
        const a = k * Math.PI / 6;
        const next = at(hub + .303 * facing * Math.sin(a), y + .752 + .305 * Math.cos(a), near);
        g.beam(last, next, .078, m.black, .098);
        last = next;
      }
      g.beam(last, at(hub, y + .173, near), .078, m.black, .097);
      panel(g, at, [.34, .301, .223], [hub, y + .205, near], m.nickel);
      panel(g, at, [.043, .074, .107], [hub + .177 * facing, y + .222, near], index === facing ? m.claret : m.jade);
    }
    // Low clearance under the incline is blocked behind a stone plinth.
    const finish = landing + 3.06 * run / rise;
    const left = [at(toe, .011, far), at(finish, .011, far)];
    const right = [at(toe, .028, far), at(finish, 2.23, far)];
    if (sign === 1) ribbon(g, right, left, m.inlay);
    else ribbon(g, left, right, m.inlay);
  }
  const capAt = landing + 3.06 * run / rise;
  panel(g, at, [.047, 2.217, 1.656], [capAt, 1.114, 0], m.inlay);
  for (let k = 0; k < Math.floor((run - (toe - landing)) / 1.329); k++) {
    const x = toe + 1.119 + k * 1.329;
    const y = peak(x) - .842;
    g.beam(at(x, y, -.829), at(x, y, .829), .026, m.nickel, .025);
  }
}

export function flights(s: Arcade) {
  for (const court of courts) for (const track of [-1, 1]) escalator(s, stairAxis(court, track), track);
}
