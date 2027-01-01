import { arc } from './space-shanghai-banks31-dongjiadu-hall';
import { both, wharf, type Wharf } from './space-shanghai-banks31-dongjiadu-wharf';
import { front, length, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { outlineLight } from './space-shanghai-outline-light';
import { box, panel, turn } from './space-shanghai-raffles-one-kit';
import { Members } from './space-shanghai-tower-members';

// Fine stone incisions and hardware from the restoration study, plate 26.
// Leave the glass doors on the west side clear and fit knockers only to wood.
function engraving(m: Wharf['m'], f: Face, timber: boolean) {
  box(m.iron, 0, 3.35, .162, 1.858, .17, .236, f);
  panel(m.bronze, 0, 3.403, .293, 1.707, .033, f);
  for (const side of both) {
    const x = side * 1.294;
    for (const y of [1.333, 2.82]) panel(m.pale, x, y, .304, .499, .061, f);
    for (const u of both) {
      panel(m.pale, x + u * .232, 2.065, .307, .043, 1.491, f);
      panel(m.pale, x + u * .284, 4.31, .462, .063, .898, f);
    }
    const u = .53 * side;
    arc(m.ochre, f, u, 5.284, .287, .095, .062, .048, 9, 2 * Math.PI);
    const leaf = (a: number, r: number) => f(.321 * side + r * Math.cos(a), 5.44 + r * Math.sin(a), .311);
    for (let j = 0; j < 10; j++) {
      const a = Math.PI * j / 5;
      m.pale.triangle(leaf(a, .044), leaf(a + .291, .146), leaf(a + .531, .052));
    }
    for (const y of [3.68, 4.915]) panel(m.ochre, side * 1.035, y, .482, 1.214, .047, f);
    if (timber) {
      const u = side * .178;
      box(m.bronze, u, 1.817, .218, .098, .111, .141, f);
      const ring = Array.from({ length: 10 }, (_, j) => {
        const a = Math.PI * j / 5;
        return f(u + .09 * Math.cos(a), 1.699 + .11 * Math.sin(a), .28 - .022 * Math.sin(a));
      });
      m.bronze.chain(ring, .025, 3, true);
      for (const u of [.134, .692]) panel(m.bronze, side * u, 1.718, .244, .019, 2.408, f);
    }
  }
  for (let i = -1; i <= 1; i++) {
    const u = i * .476;
    panel(m.ochre, u, 4.306, .493, .171, .115, f);
    for (const side of both) {
      panel(m.pale, u, 4.306 + side * .244, .495, .417, .039, f);
      panel(m.pale, u + side * .205, 4.306, .498, .035, .512, f);
    }
  }
}

// Small separated panes avoid washing the stone and steel in the luminous
// curtain. In daylight this material contributes neither opacity nor shadow.
function lanterns(m: Wharf['m'], glow: Members, f: Face, east: boolean) {
  for (const side of both) {
    for (const u of [2.74, 7.99]) {
      const w = u < 4 ? .973 : .733;
      for (const [a, b] of [[.335, 1.801], [1.931, 3.381], [3.51, 4.846]])
        panel(glow, u * side, (a + b) / 2, .023, 2 * w, b - a, f);
      for (const s of both) panel(m.iron, u * side + s * w * .48, 2.681, .078, .043, 4.848, f);
    }
    if (east) {
      const x = 10.353 * side;
      for (const s of both) {
        panel(glow, x + .557 * s, 1.844, .103, 1.023, 3.033, f);
        panel(m.iron, x + .557 * s, 2.296, .186, .047, 3.861, f);
        panel(m.pale, x + 1.518 * s, 5.203, .118, .234, .53, f);
      }
      for (let j = 0; j < 10; j++) {
        const p = (i: number) => f(x + 1.075 * Math.cos(i * Math.PI / 10),
          3.446 + 1.08 * Math.sin(i * Math.PI / 10), .107);
        glow.triangle(f(x, 3.446, .107), p(j), p(j + 1));
      }
    }
  }
  for (let j = -7; j < 7; j++) {
    const x = 1.11 * (j + .5);
    for (const [a, b] of [[5.113, 6.251], [6.369, 7.315], [7.433, 8.031]])
      panel(glow, x, (a + b) / 2, .023, 1.028, b - a, f);
  }
  for (let j = -19; j <= 19; j++) {
    const x = j * .611;
    box(m.wood, x, 8.019, .208, .157, .17, .475, f);
    panel(m.bronze, x, 8.011, .458, .115, .067, f);
  }
  for (const side of both) {
    const x = 11.846 * side;
    const tip = f(12.478 * side, 8.621, .457);
    m.slate.chain([f(x, 8.32, .358), f(12.18 * side, 8.37, .402), tip], .155, 4);
    m.light.strut(f(x, 8.272, .439), tip, .037);
  }
  panel(m.light, 0, 7.935, .141, 16.491, .048, f);
}

function reflectingCourt(k: Wharf, p: Plan) {
  const { m } = k;
  const span = length(p[0], p[1]);
  // The existing water surface is at Y=-0.50, 0.15 m above the lot datum.
  // The lights sit on the flanking copings and the jets return to that pool.
  const streams = new Members(k.g, k.finish('Fountain jets', 0xb4d8e4, .224, .174, .481));
  for (const f of [front(p[1], p[0]), front(p[3], p[2])]) {
    const w = span - .621;
    box(m.slate, 0, .109, .123, w, .259, .318, f);
    box(m.pale, 0, .246, .153, w, .027, .314, f);
    for (let i = -13; i <= 13; i++) {
      const x = i * w / 28;
      box(m.light, x, .268, .067, .123, .034, .113, f);
      if (i % 4 !== 0) continue;
      const path = Array.from({ length: 10 }, (_, j) => {
        const t = j / 9;
        return f(x, .259 + 3.113 * t * (1 - t) - .126 * t, .105 - 2.573 * t);
      });
      streams.chain(path, .031, 3);
    }
  }
  streams.flush();
}

export const poolTrim: ShanghaiSite & { maxDistance: number; baseSite: string } = {
  key: 'dongjiaduPoolTrim', ways: [], requires: [404033607],
  baseSite: 'dongjiaduShikumen', maxDistance: 139,
  build(lots, material, font, _roads, map) {
    const k = wharf('Cool Docks pool trim', [200, 3537], lots, material, font);
    const p = k.outline(404033607);
    // A mild warm wash keeps the steel divisions and the glass behind the
    // portals visible in both the direct view and the pool reflection.
    const glow = new Members(k.g, outlineLight(k.finish('Window lanterns', 0xffd19a, .07, .296, .867)));
    glow.material.opacity = .413;
    const east = front(p[0], p[3]);
    for (const f of [east, front(p[2], p[1])]) {
      for (const x of [-5.48, 0, 5.48]) engraving(k.m, turn(f, x, 0, 0), f === east);
      lanterns(k.m, glow, f, f === east);
    }
    glow.flush();
    const water = map?.find(q => q.id === 'way/404033604' && q.kind === 'water');
    if (water && water.points.length >= 4)
      reflectingCourt(k, water.points.slice(0, 4).map(([x, z]) => [x - 200, z - 3537]));
    return k.complete();
  },
};
