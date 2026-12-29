import { DoubleSide } from 'three';
import { block, localFace, type Face, type Lot, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { fill, sheet } from './space-shanghai-west-art-centre-kit';
import {
  mangoA, mangoB, mangoBearing as bearing, mangoEntry, mangoOrigin as origin, mangoWays as ways,
  type MangoPlan as Plan,
} from './space-shanghai-xuhui26-mango-plan';
import type { Finish } from './space-xuhui-finishes';

// Mangoo Hub, Benoy. Heights, floor counts, A's two terraces and B's
// external lifts follow the architects' account and Zhang Qianxi's views.
// https://www.archdaily.cn/cn/978620/shang-hai-mang-guo-yan-chang-bei-nuo
// https://www.hunantoday.cn/news/xhn/202211/17389454.html (exploded axon)
// https://www.sohu.com/a/528109867_187481 (west entrance and pool)
// Use the surveyed building labels and the river in the photographs to
// disambiguate east and west. A is the short-fronted western plot.
// The unmodified OSM masses in root/70 and root/71 are solid to +12 m.
// The floor spacing, overhangs, services and room lighting are estimates.
type Side = 'north' | 'east' | 'south' | 'west';
type Tier = { plan: Plan; bottom: number; top: number; floors: number };
type Wall = (f: Face, width: number, side: Side) => void;
const a: Tier[] = [
  { plan: mangoA, bottom: 0, top: 5.93, floors: 1 },
  { plan: [-1.28, -.183, 36.674, 48.92], bottom: 5.93, top: 19.46, floors: 3 },
  { plan: [3.18, .681, 35.926, 47.641], bottom: 19.46, top: 23.87, floors: 1 },
  { plan: [1.49, -.24, 36.254, 48.359], bottom: 23.87, top: 67.97, floors: 10 },
  { plan: [1.49, 7.633, 36.254, 48.359], bottom: 67.97, top: 94.43, floors: 6 },
];
const b: Tier[] = [
  { plan: mangoB, bottom: 0, top: 12.154, floors: 2 },
  { plan: [70.313, -1.784, 119.133, 21.83], bottom: 10.758, top: 25.36, floors: 3 },
  { plan: [70.313, -1.784, 135.406, 21.83], bottom: 25.36, top: 57.21, floors: 7 },
];
const annex: Tier = { plan: [124.12, -.904, 144.79, 41.51], bottom: 12.154, top: 22.86, floors: 2 };
const plantA: Plan = [8.31, 17.84, 26.32, 37.78];
const plantB: Plan = [75.32, 4.612, 125.34, 12.97];
const bridge: Plan = [36.55, 25.71, 71.27, 31.84];

function walls([l,n,r,s]: Plan, draw: Wall) {
  draw(localFace(r, n, Math.PI), r - l, 'north');
  draw(localFace(r, s, -Math.PI / 2), s - n, 'east');
  draw(localFace(l, s, 0), r - l, 'south');
  draw(localFace(l, n, Math.PI / 2), s - n, 'west');
}

function horizontal(m: Members, [l,n,r,s]: Plan, y: number, down = false) {
  if (r <= l || s <= n) return;
  const u = down ? r : l, v = down ? l : r;
  m.quad([u,y,n], [u,y,s], [v,y,s], [v,y,n], 0, 0, r - l, s - n);
}

// Expose only the part of a slab outside the next storey's footprint.
// This leaves the decks and cantilever soffits on opposite sides of a step.
function reveal(m: Members, y: number, [l,n,r,s]: Plan, [x,z,u,v]: Plan, down = false) {
  const left = Math.max(x, l), right = Math.min(u, r);
  horizontal(m, [l,n,left,s], y, down);
  horizontal(m, [right,n,r,s], y, down);
  horizontal(m, [left,n,right,z], y, down);
  horizontal(m, [left,v,right,s], y, down);
}

function batches(lots: Lot, material: MaterialFactory, label: string) {
  const site = block('Mangoo Hub ' + label, origin, lots, material);
  const list: Members[] = [];
  function batch(name: string, rgb: number, metal: number, rough: number, light: number, finish?: Finish) {
    const m = site.finish(name, rgb, metal, rough, light);
    if (finish) m.userData.spaceShaderKey = 'xuhui-' + finish + '-v1';
    const part = new Members(site.g, m);
    list.push(part);
    return part;
  }
  function complete() {
    for (const m of list) m.flush(g => g.rotateY(-bearing));
    return site.group();
  }
  function perimeter(id: number) {
    const c = Math.cos(bearing), s = Math.sin(bearing);
    return site.outline(id).map(([x,z]): Point => [x*c + z*s, z*c - x*s]);
  }
  return { batch, complete, perimeter };
}

function towerKit(lots: Lot, material: MaterialFactory) {
  const { batch, complete, perimeter } = batches(lots, material, 'offices');
  return {
    dark: batch('deep transoms', 0x344b5c, .33, .346, .052),
    silver: batch('copings', 0x99a7ad, .43, .361, .063, 'aluminium'),
    blue: batch('vision glass', 0x365d80, .373, .215, .016, 'glazing'),
    sky: batch('cool bays', 0x47739a, .322, .209, .12, 'glazing'),
    warm: batch('occupied bays', 0x887d6b, .334, .24, .594, 'glazing'),
    glow: batch('ceiling reflections', 0x96958e, .347, .288, .787, 'glazing'),
    complete, perimeter,
  };
}
type Kit = ReturnType<typeof towerKit>;

// Fold the base back onto each of the original four unrounded edges.
// Do not cap the existing roof, which remains inside the stepped skin.
function sill(m: Kit, id: number, [l,n,r,s]: Plan) {
  const ring = m.perimeter(id);
  if (ring.length !== 4) throw Error('Mangoo Hub plot changed ' + id);
  const outer: Point[] = [[l,s],[l,n],[r,n],[r,s]];
  const vertex = ([x,z]: Point): [number, number, number] => [x, .087, z];
  for (let i = 0; i < 4; i++) {
    const j = (i+1)%4;
    m.dark.quad(vertex(outer[i]), vertex(outer[j]), vertex(ring[j]), vertex(ring[i]));
  }
}

function panes(m: Kit, tower: Tier, seed: number) {
  const { plan, bottom, top, floors } = tower;
  const rise = (top - bottom) / floors;
  // Occupied rooms tend to share a group of panes. Break the group on
  // a frame, not in the middle of a window, and stagger adjacent floors.
  walls(plan, (face, w, side) => {
    const n = Math.round(w / 1.47), bay = w / n;
    if (bottom === 0) sheet(m.dark, face, 0, w, -.388, 0, 0);
    // At B's west entrance the office soffit is lower than the existing
    // block. Follow it around the two exposed edges only. The returns
    // stop at the original plinth instead of cutting through it.
    const east = side === 'east';
    const lower = tower === b[1] && (east || side === 'south');
    if (lower) {
      const [x,z] = b[0].plan;
      const span = east ? z - plan[1] : x - plan[0];
      sheet(m.dark, face, east ? w - span : 0, east ? w : span, bottom, b[0].top, 0);
    }
    const front = side === 'west' || side === 'south';
    const podium = tower === a[1] || tower === annex;
    let pattern = seed * 17 + n * 3 + (front ? 157 : 39);
    const next = () => (pattern = pattern * 48271 % 2147483647) / 2147483647;
    for (let k = 0; k < floors; k++) {
      const y = bottom + k * rise, hi = y + rise;
      const sill = y + (bottom === 0 && k === 0 ? .31 : podium ? .76 : 1.014);
      const clipped = lower && k === 0;
      if (!clipped) {
        const joint = Math.min(sill, y + (podium ? .521 : .229));
        sheet(m.dark, face, 0, w, y, joint, 0);
        if (sill > joint) sheet(m.blue, face, 0, w, joint, sill, 0);
      }
      const busy = next() < .34;
      for (let i = 0; i < n;) {
        const end = Math.min(n, i + 2 + Math.floor(next() * 4));
        const value = next(), occupied = value < (busy ? .689 : .221);
        const glass = occupied ? (value < .103 ? m.glow : m.warm) : value > .81 ? m.sky : m.blue;
        sheet(glass, face, i * bay, end * bay, clipped ? b[0].top : sill, hi, 0);
        i = end;
      }
    }
  });
}

function plant(m: Kit, plan: Plan, floor: number, top: number) {
  walls(plan, (face, w) => {
    sheet(m.dark, face, 0, w, floor, top - .24, 0);
    sheet(m.silver, face, 0, w, top - .24, top, 0);
  });
  horizontal(m.silver, plan, top);
}

function roof(m: Kit, tower: Tier, rim: number) {
  horizontal(m.dark, tower.plan, tower.top);
  walls(tower.plan, (face, w) => {
    sheet(m.blue, face, 0, w, tower.top, rim - .149, 0);
    sheet(m.silver, face, 0, w, rim - .149, rim, 0);
    sheet(m.dark, face, w - .18, .18, tower.top, rim, -.18);
    m.silver.quad(face(0,rim,0), face(w,rim,0), face(w-.18,rim,-.18), face(.18,rim,-.18));
  });
}

// Broad, three-sided mullions make the vertical rhythm readable from
// across the water. At a step, continue each fin past the lower office
// floors on its own line, without a second copy at the upper level.
function uprights(m: Kit, f: Face, span: number, n: number,
  bottom: (joint: number) => number, top: number, skip: (joint: number) => boolean = () => false) {
  const pitch = span / n;
  for (let i = 0; i <= n; i++) {
    if (skip(i)) continue;
    const lo = bottom(i), hi = top, u = .087 + (span - .174) * i / n;
    const turn = Math.sin(i * .335) * .5 + .5;
    const d = .144 + .176 * turn, w = .049 + .023 * (1 - turn);
    const left = u - w, right = u + w;
    sheet(m.silver, f, left, right, lo, hi, d);
    for (const s of [-1, 1]) {
      const x = u + s * w, back = s < 0 ? -.017 : d, nose = s < 0 ? d : -.017;
      m.dark.quad(f(x,lo,back), f(x,lo,nose), f(x,hi,nose), f(x,hi,back), 0, 0, hi - lo, pitch);
    }
  }
}

function blades(m: Kit) {
  const [aw,an,ae] = a[4].plan;
  walls(a[4].plan, (f, w, side) => {
    const floor = side === 'north' ? a[4].bottom : a[3].bottom;
    uprights(m, f, w, Math.round(w / 1.46), () => floor, 97.51);
  });
  const first = a[3].plan[1];
  const end: Plan = [aw, first, ae, an - .289];
  walls(end, (f, w, side) => {
    if (side !== 'south') uprights(m, f, w, Math.round(w / 1.47), () => a[3].bottom, a[3].top + 1.19);
  });
  walls(b[2].plan, (f, w, side) => {
    const n = side === 'north' || side === 'south' ? 44 : 16;
    uprights(m, f, w, n, i => {
      const east = side === 'east' || (side === 'north' && i < 11) || (side === 'south' && i > 33);
      if (east) return b[2].bottom;
      return side === 'south' && i > 0 ? b[0].top : b[1].bottom;
    }, 59.714, i => side === 'south' && i >= 20 && i <= 25);
  });
}

// The lift well is visible through the break in the south fins. Return
// the two cheeks to the host, leaving the front for the clear screen.
const lift: Plan = [99.312, b[2].plan[3], 108.369, 23.478];
function liftWell(m: Kit) {
  const low = b[0].top, high = b[2].top;
  walls(lift, (f, w, side) => {
    if (side !== 'west' && side !== 'east') return;
    sheet(m.dark, f, 0, w, low, high, 0);
  });
  horizontal(m.dark, lift, high);
  const [x,,r,s] = lift;
  const f = localFace(x, s, 0);
  for (const t of [b[1], b[2]]) {
    for (let i = 1; i <= t.floors; i++) {
      const y = t.bottom + i * (t.top - t.bottom) / t.floors;
      sheet(m.glow, f, 0, r - x, y - .415, y - .212, -.131);
      sheet(m.silver, f, 0, r - x, y - .212, y, -.131);
    }
  }
}

function link(m: Kit) {
  horizontal(m.dark, bridge, 6.29, true);
  horizontal(m.silver, bridge, 11.635);
  walls(bridge, (f, width, side) => {
    if (side === 'east' || side === 'west') return;
    sheet(m.dark, f, 0, width, 6.29, 7.093, 0);
    sheet(m.sky, f, 0, width, 7.093, 10.971, 0);
    sheet(m.dark, f, 0, width, 10.971, 11.635, 0);
  });
}

export const xuhuiMangoTowers: ShanghaiSite = {
  key: 'xuhuiMangoTowers', ways: [], requires: ways,
  build(lots, material) {
    const m = towerKit(lots, material);
    sill(m, ways[0], a[0].plan);
    sill(m, ways[1], b[0].plan);
    for (const [index, tier] of [...a, ...b, annex].entries()) panes(m, tier, 221 + index);
    for (const levels of [a, b]) {
      for (let i = 1; i < levels.length; i++) {
        const { bottom, plan } = levels[i], prev = levels[i-1].plan;
        if (levels === b && i === 1) {
          // The wing over the east shops and the west offices both sit
          // on the same surveyed low block. Keep the valley between them.
          const [l,n,r,s] = prev;
          reveal(m.silver, b[0].top, [l,n,121,s], plan);
          reveal(m.silver, b[0].top, [121,n,r,s], annex.plan);
          reveal(m.dark, annex.bottom, annex.plan, prev, true);
        } else reveal(m.silver, bottom, prev, plan);
        reveal(m.dark, bottom, plan, prev, true);
      }
    }
    horizontal(m.silver, annex.plan, annex.top);
    roof(m, a[4], 97.394);
    roof(m, b[2], 59.654);
    plant(m, plantA, a[4].top, 100);
    plant(m, plantB, b[2].top, 60);
    blades(m);
    liftWell(m);
    link(m);
    return m.complete();
  },
};

function detailKit(lots: Lot, material: MaterialFactory) {
  const { batch, complete } = batches(lots, material, 'terraces');
  const guard = batch('laminated guards', 0x88a9b8, .163, .178, .004, 'clear');
  guard.material.transparent = true;
  guard.material.opacity = .175;
  guard.material.depthWrite = false;
  guard.material.forceSinglePass = true;
  guard.material.side = DoubleSide;
  return {
    guard,
    panel: batch('warm wall panels', 0xd8bf9c, .112, .427, .586),
    water: batch('entry basin', 0x193244, .315, .149, .016, 'pool'),
    paving: batch('court granite', 0xb7b1a6, .047, .675, .056, 'pavers'),
    dark: batch('folded channels', 0x36464e, .526, .454, .022),
    edge: batch('brushed fins', 0xc8d2d5, .413, .333, .083, 'aluminium'),
    lamp: batch('diffusers', 0xffe9cb, .19, .45, 1.72),
    complete,
  };
}
type Detail = ReturnType<typeof detailKit>;

// The back edge of the extrusion is hidden in the transom. A folded
// section exposes both the top and the underside without a closed box.
function ledge(m: Members, f: Face, w: number, h: number, depth: number, t: number) {
  const l = .018, r = w - l, bottom = h - t;
  sheet(m, f, l, r, bottom, h, depth);
  m.quad(f(l,h,-.012), f(l,h,depth), f(r,h,depth), f(r,h,-.012), 0, 0, w, depth);
  m.quad(f(l,bottom,depth), f(l,bottom,-.012), f(r,bottom,-.012), f(r,bottom,depth), 0, 0, w, depth);
}

function officeEdges(m: Detail, t: Tier) {
  const pitch = (t.top - t.bottom) / t.floors;
  const upper = t === a[4] || t === b[2];
  walls(t.plan, (f, w, side) => {
    const south = side === 'south', west = side === 'west';
    const folded = west && (t === b[1] || t === b[2]);
    const lobby = t.bottom === 0;
    const inside = t === b[1] && (side === 'east' || side === 'south');
    const start = inside ? b[0].top : t.bottom;
    const horizontal = t === a[1] || t === annex || t === a[2];
    const n = Math.round(w / 1.47);
    if (lobby || horizontal || (t === b[1] && side === 'east')) {
      // Narrow silicone joints across the banded podium. Only the open
      // lobby has a low illuminated reveal under the first transom.
      for (let i = 1; i < n; i++) {
        const u = i * w / n;
        const face = lobby && i % 3 === 0 ? m.edge : m.dark;
        const h = start + .079, hi = t.top - .114;
        face.quad(f(u-.033,h,-.012), f(u,h,.049), f(u,hi,.049), f(u-.033,hi,-.012));
        face.quad(f(u,h,.049), f(u+.033,h,-.012), f(u+.033,hi,-.012), f(u,hi,.049));
      }
    }
    for (let i = 0; i < t.floors; i++) {
      const low = t.bottom + i * pitch;
      if (horizontal) {
        for (const h of [.231, .548, pitch - .204]) ledge(m.edge, f, w, low + h, .279, .078);
        ledge(m.dark, f, w, low + .113, .328, .124);
      } else if (lobby) {
        ledge(m.edge, f, w, low + pitch - .153, .112, .123);
        ledge(m.dark, f, w, low + 3.589, .105, .186);
      } else if (!folded) {
        if (low >= start) ledge(m.dark, f, w, low + .158, .193, .094);
        if (t === a[3] || t === a[4]) ledge(m.edge, f, w, low + .958, .075, .044);
        // Only a small fraction of the ceiling profiles are lit at dusk.
        if ((i + (west ? 1 : south ? 2 : 0)) % 3 !== 0) {
          const first = 1 + (i * 11 + n) % (n - 5);
          const l = first * w / n, r = (first + 4) * w / n, h = low + pitch - .421;
          m.dark.quad(f(l,h,-.008), f(l,h,.041), f(r,h,.041), f(r,h,-.008));
          for (let j = first; j < first + 4; j++) {
            const x = w * (j + .5) / n;
            sheet(m.lamp, f, x - .45, x + .45, low + pitch - .504, low + pitch - .421, .041);
          }
        }
      }
    }
    if (upper) {
      for (let i = 0; i < 6; i++) ledge(m.edge, f, w, t.top + .347 + i * .366, .096, .068);
    }
  });
}

function railing(m: Detail, f: Face, w: number, y: number, d: number, posts = false) {
  const n = Math.ceil(w / 1.64);
  fill(m.dark, .051, w - .051, y - .023, y + .124, d - .069, d + .069, f);
  fill(m.edge, .071, w - .071, y + 1.097, y + 1.155, d - .058, d + .058, f);
  for (let i = 0; i < n; i++) {
    const u = .075 + i * (w - .15) / n;
    sheet(m.guard, f, u + .01, u + (w - .15) / n - .01, y + .094, y + 1.126, d);
    if (posts && i % 4 === 1) m.edge.strut(f(u,y+.081,d), f(u,y+1.119,d), .062);
  }
}

function decks(m: Detail) {
  const [l,n,r,s] = a[1].plan;
  railing(m, localFace(l, n + 1, Math.PI / 2), s - n - 2, a[1].top, -.31);
  railing(m, localFace(r - 1, a[3].plan[1], Math.PI), r - l - 4.53, a[3].top, -.384);
  walls(annex.plan, (f,w,side) => {
    const cut = side === 'west' || side === 'east' ? .258 : .118;
    railing(m, (u,y,d) => f(u+cut,y,d), w-2*cut, annex.top, -.237);
  });
  walls(bridge, (f,w,side) => {
    if (side === 'east' || side === 'west') return;
    for (const h of [6.67, 7.13, 10.92, 11.45]) ledge(m.edge, f, w, h, .159, .094);
    for (const h of [6.611, 10.858]) {
      m.lamp.quad(f(.18,h,.154), f(.18,h,.166), f(w-.18,h,.166), f(w-.18,h,.154));
      sheet(m.lamp, f, .18, w - .18, h, h + .036, .166);
    }
    for (let i = 1; i < 24; i++) {
      const u = i * w / 24;
      m.dark.strut(f(u,7.084,.041), f(u,10.993,.041), .112);
    }
    railing(m, f, w, 11.635, -.154, true);
  });
  const [left,north,right,south] = bridge;
  fill(m.edge, left + .081, right - .081, 6.239, 6.307, north + .329, south - .329);
  for (const v of [north + .173, south - .173]) {
    fill(m.dark, left + .059, right - .059, 6.211, 6.296, v - .114, v + .114);
    fill(m.lamp, left + .125, right - .125, 6.193, 6.226, v - .059, v + .059);
  }
}

function elevator(m: Detail) {
  const [x,,r,s] = lift, f = localFace(x, s, 0), w = r - x;
  const base = b[0].top, cap = b[2].top;
  sheet(m.guard, f, 0, w, base, cap, 0);
  for (let i = 0; i <= 6; i++) {
    const u = i * w / 6;
    fill(m.edge, u - .048, u + .048, base - .031, cap - .023, -.177, .025, f);
  }
  for (const t of b.slice(1)) {
    for (let i = 0; i < t.floors; i++) {
      const pitch = (t.top - t.bottom) / t.floors;
      const y = Math.max(base, t.bottom + i * pitch), top = t.bottom + (i + 1) * pitch;
      for (let j = 0; j < 3; j++) {
        const s = (i+j)%2 ? 1 : -1, u = (j + .5) * w / 3;
        m.edge.strut(f(u - s*1.47,y-.015,-.148), f(u + s*1.47,top - .104,-.148), .072);
      }
    }
  }
}

// The entry court has no road crossing it. Fourteen samples of the
// circular light in the view from the north give a 5.59 m radius.
// The original ground plane is at about -0.35 in this local frame.
// Fold the paving down to it and keep the water below the flush light.
function forecourt(m: Detail) {
  const x = 56.17, z = 13.60, ground = -.29;
  const l = a[0].plan[2], r = b[0].plan[0], n = -.03, s = bridge[3];
  const cuts = [[l,n],[r,n],[r,s],[l,s]].map(([u,v]) => Math.atan2(v-z,u-x));
  function ray(angle: number) {
    const c = Math.cos(angle), d = Math.sin(angle);
    const limit = Math.min(((c >= 0 ? r : l) - x) / c, ((d >= 0 ? s : n) - z) / d);
    return (radius: number, h: number): [number, number, number] => [x + c * Math.min(radius,limit), h, z + d * Math.min(radius,limit)];
  }
  let first = ray(cuts[0]);
  for (let i = 0; i < 4; i++) {
    const from = cuts[i], to = i === 3 ? cuts[0] + Math.PI * 2 : cuts[i+1];
    const count = Math.ceil((to - from) * 10);
    for (let k = 1; k <= count; k++) {
      const next = ray(from + (to - from) * k / count);
      const ring = (batch: Members, inner: number, outer: number, h: number, top = h) =>
        batch.quad(first(inner,h), next(inner,h), next(outer,top), first(outer,top));
      if (i % 2 === 0) ring(m.dark, 80, 80, ground, -.384);
      ring(m.paving, 5.761, 80, ground);
      ring(m.dark, 5.637, 5.761, ground);
      ring(m.lamp, 5.568, 5.637, ground);
      ring(m.dark, 5.568, 5.568, ground - .041, ground);
      m.water.triangle([x,ground-.041,z], next(5.568,ground-.041), first(5.568,ground-.041));
      first = next;
    }
  }
}

// The west entry to B has a luminous comb, an offset glazed drum
// and an illuminated stone reveal behind the portico. The retained
// block closes the lobby, so only the outer arc of the door is shown.
function entrance(m: Detail) {
  const [x,n] = b[0].plan;
  const { start, jambs, jambHalf, jambDepth, arc, panels, panelHalf, panelDepth } = mangoEntry;
  const f = localFace(x, n + start, Math.PI / 2);
  const w = 25.27, y = 4.738, offset = 1.932;
  fill(m.dark, offset, offset + w, y, y + .193, -.072, 3.822, f);
  for (let i = 0; i < 18; i++) {
    const u = offset + (i + .5) * w / 18;
    fill(m.edge, u - .31, u + .31, y - .159, y + .025, .013, 3.931, f);
    const h = y - .178;
    m.lamp.quad(f(u-.238,h,3.835), f(u-.238,h,.166), f(u+.238,h,.166), f(u+.238,h,3.835));
    m.lamp.quad(f(u-.238,h,3.835), f(u+.238,h,3.835), f(u+.238,y-.145,3.835), f(u-.238,y-.145,3.835));
  }
  const at: Face = (i,h,d=0) => f(arc[i][0], h, arc[i][1] + d);
  for (let i = 0; i + 1 < arc.length; i++) {
    const l = i, r = i + 1;
    sheet(m.guard, at, l, r, -.24, 3.152, 0);
    m.edge.quad(at(l,-.235,.072), at(r,-.235,.072),
      f(arc[r][0],-.235,-.014), f(arc[l][0],-.235,-.014));
    for (const h of [.091,1.016,3.107]) sheet(m.edge, at, l, r, h, h + .061, .029);
    sheet(m.dark, at, l, r, 3.145, 3.481, .081);
    m.edge.quad(f(arc[l][0],3.464,-.015), f(arc[r][0],3.464,-.015),
      at(r,3.464,.081), at(l,3.464,.081));
    if (i%2 === 0) m.edge.strut(at(l,-.241,.018), at(l,3.211,.018), .062);
  }
  for (const u of jambs) fill(m.edge, u - jambHalf, u + jambHalf, -.215, y + .046, -.015, jambDepth, f);
  for (const u of [6.285, 7.041]) {
    m.edge.strut(f(u,-.069,.027), f(u + 1.193,y,.027), .143, 4, .119);
  }
  for (const u of panels) {
    const l = u - panelHalf, r = u + panelHalf;
    fill(m.panel, l, r, -.284, y - .071, -.017, panelDepth, f);
    fill(m.lamp, r - .205, r - .093, .064, y - .203, .06, panelDepth + .019, f);
  }
  // Only the highlights on the outer glass are visible here. Keep the
  // rays of ceiling light on the facade, clear of the opaque host lobby.
  for (const h of [5.479, 7.096, 8.981, 10.573]) ledge(m.edge, f, 21.28, h, .078, .043);
  const lights = [3.55, 5.46, 6.934, 8.29, 10.97, 13.403, 14.96];
  for (let row = 0; row < 3; row++) {
    const h = 8.408 - row * .801, height = .376 - row * .068;
    for (const u of lights.slice(row)) {
      const l = u - .379 + (11 - u) * row * .073, r = l + .758 - row * .086;
      const lean = (u - 11) * .031;
      m.lamp.quad(f(r,h-height,.014), f(r+lean,h,.014), f(l+lean,h,.014), f(l,h-height,.014));
      m.panel.quad(f(l+lean,h,-.01), f(l+lean,h,.014), f(r+lean,h,.014), f(r+lean,h,-.01));
    }
  }
}

// In the straight-on photograph DSF0907-Pano the 16 west bays are
// faceted. The metal peaks at the uprights and dips halfway across.
// Work only on this exposed end, where the folds read from the forecourt.
function pleats(m: Detail) {
  const [x,n,,s] = b[2].plan;
  const f = localFace(x, n, Math.PI / 2);
  const pitch = (s - n - .174) / 16;
  for (const t of b.slice(1)) {
    const rise = (t.top - t.bottom) / t.floors;
    for (let i = 0; i < t.floors; i++) {
      const y = t.bottom + i * rise;
      const lit = t === b[1] ? i === 1 : [0,2,3,4,6].includes(i);
      for (let j = 0; j < 16; j++) {
        const l = .087 + j * pitch, r = l + pitch;
        const p = f(l, y + .195, .392);
        const q = f(r, y + .195, .392);
        const dip = f((l+r)/2, y + .095, .231);
        // These faces are the underside, seen from the pool.
        const left = f(l,y+.024,-.011), right = f(r,y+.024,-.011);
        m.dark.triangle(left, dip, p);
        m.dark.triangle(dip, right, q);
        m.dark.triangle(left, right, dip);
        m.edge.triangle(p, f(l+.164,y+.042,.061), f(l,y+2.212,.164));
        m.edge.triangle(q, f(r,y+2.212,.164), f(r-.164,y+.042,.061));
        if (lit && j >= 3 && j < 13) {
          const middle = (l+r)/2, h = y + rise - 1.285;
          const u = middle + (j-8)*.067;
          m.lamp.quad(f(middle+.082,h-.524,.023), f(u+.082,h,.023),
            f(u-.082,h,.023), f(middle-.082,h-.524,.023));
          m.edge.quad(f(u-.082,h,-.006), f(u-.082,h,.023), f(u+.082,h,.023), f(u+.082,h,-.006));
        }
      }
    }
  }
}

// The elevated view shows the low banks of coolers to either side
// of A's central plant and a long louvred enclosure on B. Preserve
// the distant silhouette and stop below the top of the service rooms.
function services(m: Detail) {
  function louvres(plan: Plan, from: number, top: number) {
    walls(plan, (f, w) => {
      const n = Math.floor((top - from) / .573);
      for (let i = 0; i < n; i++) ledge(m.edge, f, w, from + (i + .59) * .573, .164, .096);
    });
  }
  louvres(plantA, a[4].top, 100);
  louvres(plantB, b[2].top, 60);
  const h = a[4].top;
  for (const x of [5.778,30.357]) {
    for (let j = 0; j < 3; j++) {
      const z = 17.456 + j * 4.883;
      fill(m.edge, x - 1.432, x + 1.432, h - .026, h + 1.387, z - 2.109, z + 2.109);
      for (const v of [z - 1.011, z + 1.011]) {
        m.dark.strut([x,h+1.369,v], [x,h+1.533,v], 1.893, 10);
        for (let i = 0; i < 10; i++) {
          const p = i * Math.PI / 5, q = p + Math.PI / 5;
          m.dark.triangle([x,h+1.533,v],
            [x+.9465*Math.cos(q),h+1.533,v+.9465*Math.sin(q)],
            [x+.9465*Math.cos(p),h+1.533,v+.9465*Math.sin(p)]);
        }
      }
    }
  }
}

export const xuhuiMangoDetail: ShanghaiSite = {
  key: 'xuhuiMangoDetail', ways: [], requires: ways,
  build(lots, material) {
    const m = detailKit(lots, material);
    for (const t of [...a, ...b, annex]) officeEdges(m, t);
    decks(m);
    elevator(m);
    entrance(m);
    forecourt(m);
    pleats(m);
    services(m);
    return m.complete();
  },
};
