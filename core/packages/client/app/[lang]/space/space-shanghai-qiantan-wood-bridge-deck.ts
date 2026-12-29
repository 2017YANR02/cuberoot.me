import { woodBend } from './space-shanghai-bank-e02';
import { roof } from './space-shanghai-qiantan-taikoo-kit';
import { woodArch } from './space-shanghai-qiantan-wood-bridge-arch';
import type { WoodBatches, WoodGate, WoodRoute } from './space-shanghai-qiantan-wood-bridge-gates';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

const { half, start, end, drop } = woodBend;
const clamp = (t: number) => Math.min(1, Math.max(0, t));

// 5+design, Q25_Track and TaikooLi_DJI_0002. The north loop has three lanes.
// Only the missing spans are fitted here. Both ends of the old rubber bend
// fall 81 mm onto the terrace. Keep its paint and both Stone Zone bearings.
function spans(route: WoodRoute) {
  const stations = (a: number, b: number) => [a, ...route.d.filter(d => d > a && d < b), b];
  function point(d: number, u: number, h = 0): Vec3 {
    const dip = drop * clamp(1 - Math.min(Math.abs(d-start), Math.abs(d-end)) / 1.77);
    // The original plan puts two inner stations just 5 mm apart. Ease
    // the centre of this hairpin outward without narrowing the footway.
    const turn = Math.max(0, 1 - Math.abs(d - 110.8) / 7.6);
    return route.section(d, u + .39 * turn*turn * (3 - 2*turn), h - dip);
  }
  return { stations, point };
}

type Section = ReturnType<typeof spans>['point'];
function extension(d: number) {
  // The folded beam grows only after it has cleared the slab, and lands
  // above the projecting threshold. The third floor slab stays untouched.
  return d < start ? Math.min(clamp((d-10.2)/3), clamp((50-d)/3))
    : Math.min(clamp((d-101.55)/3), .495 + .505 * clamp((193.1-d)/3));
}

function deck(m: WoodBatches, point: Section, ds: number[]) {
  const edge = (d: number, sign: number) => {
    const p = point(d, sign * half);
    const reach = extension(d);
    // An existing 59 mm Stone Zone upstand crosses the first span on
    // the skew. Carry the rubber over its full width before dropping.
    const seat = d >= 6.6 && d <= 10.2 ? .059 : .005;
    const h = Math.max(.001, p[1] - roof - seat) + .62*reach;
    return [p, point(d, sign*half, -.24*h), point(d, sign*(half-.137*reach), -.73*h),
      point(d, sign*(half-.41*reach), -h)];
  };
  const row = (d: number) => ({ left: edge(d, -1), right: edge(d, 1) });
  let prev = row(ds[0]);
  for (let i = 1; i < ds.length; i++) {
    const a = ds[i-1], b = ds[i], next = row(b);
    m.track.quad(prev.left[0], prev.right[0], next.right[0], next.left[0], a, 0, b, 2*half);
    m.metal.quad(prev.right[3], prev.left[3], next.left[3], next.right[3]);
    for (const u of [-2.457, -.815, .815, 2.457]) {
      m.metal.quad(point(a,u-.038,.006), point(a,u+.038,.006), point(b,u+.038,.006), point(b,u-.038,.006));
    }
    for (const [j, batch] of [m.dark, m.wood, m.metal].entries()) {
      batch.quad(prev.left[j], next.left[j], next.left[j+1], prev.left[j+1]);
      batch.quad(next.right[j], prev.right[j], prev.right[j+1], next.right[j+1]);
    }
    prev = next;
  }
}

function trackRail(point: Section, d: number, sign: number) {
  const at = (u: number, h: number) => point(d, sign*(half+u), h);
  return [
    at(-.095,0), at(-.095,.07), at(-.095,.126), at(.059,.126), at(.059,0),
    at(.016,.126), at(.016,1.238), at(-.023,1.26), at(.059,1.26),
  ];
}
function gateRail(at: WoodGate['ends'][number]['at']) {
  return [
    at(.082,-.069), at(.179,-.069), at(.28,-.113), at(.28,.307), at(.082,.273),
    at(.28), at(1.159), at(1.244,-.051), at(1.244,.051),
  ];
}

function rails(m: WoodBatches, point: Section, stations: ReturnType<typeof spans>['stations'],
  gate: WoodGate, east: boolean, length: number) {
  for (const { sign, at, d } of gate.ends) {
    const ds = east ? stations(0, d) : stations(d, length);
    let prev = east ? trackRail(point, 0, sign) : gateRail(at);
    const extend = (next: Vec3[], jamb: boolean) => {
      const panel = (i: number, j: number, batch: Members) => {
        if (sign > 0) batch.quad(prev[i], prev[j], next[j], next[i]);
        else batch.quad(next[i], next[j], prev[j], prev[i]);
      };
      panel(0,1,m.dark);
      panel(1,2,jamb ? m.teak : m.lamp);
      if (jamb) {
        panel(2,5,m.dark);
        panel(5,3,m.dark);
      } else panel(2,3,m.dark);
      panel(3,4,m.dark);
      panel(5,6,m.glass);
      panel(6,7,m.dark);
      panel(7,8,m.dark);
      panel(8,6,m.dark);
      prev = next;
    };
    for (let j = east ? 1 : 0; j < ds.length; j++) extend(trackRail(point, ds[j], sign), j === 0);
    if (east) extend(gateRail(at), true);
  }
}

export function woodDeck(route: WoodRoute, gates: WoodGate[], m: WoodBatches) {
  const { stations, point } = spans(route);
  deck(m, point, [...stations(0, start), 6.6, 10.2].sort((a,b) => a-b));
  deck(m, point, stations(end, route.total));
  rails(m, point, stations, gates[0], true, route.total);
  rails(m, point, stations, gates[1], false, route.total);
  woodArch(m, route, point, d => {
    // Match the actual linear faces between stations at the lifted bearing.
    const i = route.d.findIndex(s => s >= d);
    const a = route.d[i-1], b = route.d[i], t = (d-a)/(b-a);
    return roof+.005 - .62*(extension(a)*(1-t)+extension(b)*t);
  });
  for (let d = 13; d < route.total - 4; d += 20) {
    if (d > start-4 && d < end+2 || Math.abs(d - 111) < 6) continue;
    for (const u of [-1.63, 0, 1.63]) {
      const p = (s: number, v: number) => route.section(d+s, u+v, .012);
      m.metal.quad(p(-.84,-.078), p(-.84,.078), p(.11,.078), p(.11,-.078));
      m.metal.triangle(p(.11,-.348), p(.11,.348), p(.691,0));
    }
  }
}
