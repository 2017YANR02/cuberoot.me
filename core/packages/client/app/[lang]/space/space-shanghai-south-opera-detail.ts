import { between, front, length, planPoint, scaled, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { axis, deck, fanStart, leaves, sweep } from './space-shanghai-shanghai-grand-opera-fan';
import { angle, operaSite, ray, type Opera } from './space-shanghai-shanghai-grand-opera-kit';

// ECADI's section, pp. 5–8, gives the 22–32 m radius of the short flight.
// https://www.concrete.org/portals/0/files/pdf/webinars/ws_F25_LianjinBao.pdf
// Retain the threshold tread and follow the actual chords of doubleHelix.
// The trim sections and the extent and brightness of each light are estimates.
function cantilever({ bar, m }: Opera) {
  const first = deck / (3 * leaves + 1);
  const rim = (t: number) => ray(fanStart + Math.PI + sweep * t, 22 + 10 * t);
  for (let i = 0; i < leaves; i++) {
    const t = i / leaves, next = (i + 1) / leaves;
    const h = first + (deck - first) * next;
    const a = rim(t), b = rim(next);
    // Keep the low end buried in the apron free of fittings. The shallow
    // metal drip runs beneath all three risers on the same folded leaf.
    if (h < 2) continue;
    bar(between(a, b, .012), between(a, b, .988), h - .588, .104, .057, m.silver, .022);
    bar(between(a, b, .06), between(a, b, .94), h - .603, .033, .019, m.glow, .055);

    // On the underside the fold deepens from .765 m at the free edge
    // to 1.21 m at the haunch. Mount the light on the vertical return,
    // clear of the stair above and the lower flight's handrails.
    if (h < 4.5) continue;
    const inner = ray(fanStart + Math.PI + sweep * t, 12.5 + 4.5 * t);
    const at = (s: number) => between(inner, a, s);
    const level = (s: number) => h - 1.21 + (1.21 - .765) * s - .13;
    bar(at(.04), at(.985), level(.04), .099, .058, m.seam, -.022, level(.985));
    bar(at(.43), at(.95), level(.43), .041, .023, m.lamp, -.054, level(.95));
  }
}

// Snøhetta's completed courtyard and radial landscape:
// https://www.snohetta.com/projects/shanghai-grand-opera-house
// The joint pattern and slotted drain spacing are estimated on the existing
// granite, inside the river edge of way/1316877742. No new walking surface.
function riverCourt({ bar, m, plot }: Opera) {
  const corner = (p: Point) => plot.reduce((best, q) => length(p, q) < length(p, best) ? q : best);
  const [p, q] = scaled([corner(ray(fanStart, 54)), corner(ray(axis, 98))], .986);
  const a = between(p, q, .033), b = between(p, q, .965);
  const frame = front(a, b), span = length(a, b);
  bar(a, b, -.012, .034, .19, m.black);
  for (const side of [-1, 1]) bar(a, b, -.006, .032, .019, m.silver, side * .092);
  const slots = Math.ceil(span / .56);
  for (let i = 0; i < slots; i++) {
    const u = span * ((i + .5) / slots - .5);
    bar(planPoint(frame, u, -.086), planPoint(frame, u, .086), .002, .014, .027, m.silver, 0, .002, false);
  }

  // Run the granite joints out from the same pivot as the stairs. The
  // short chords stop either side of each radial inlay to avoid overlap.
  const divisions = 16;
  let previous = angle(a);
  for (let i = 0; i <= divisions; i++) {
    const end = between(a, b, i / divisions);
    const theta = angle(end);
    bar(ray(theta, 6.8), between(end, [0, 0], .003), -.007, .027, .032, m.seam);
    if (i) {
      for (const radius of [13, 22, 32, 43]) {
        const start = ray(previous, radius), stop = ray(theta, radius);
        const gap = .019 / length(start, stop);
        bar(between(start, stop, gap), between(stop, start, gap), -.006, .024, .024, m.seam);
      }
    }
    previous = theta;
  }
}

export const southOperaDetail: ShanghaiSite = {
  key: 'shanghaiGrandOperaFanDetail',
  ways: [],
  requires: [1316877742],
  build(lots, material) {
    const k = operaSite(lots, material);
    k.g.group.name = 'Shanghai Grand Opera spiral edge and river court';
    k.m.silver.name = 'Opera stair drips and drain grilles';
    k.m.glow.name = 'Opera spiral edge lights';
    k.m.seam.name = 'Opera fold channels and granite joints';
    k.m.lamp.name = 'Opera cantilever underlights';
    k.m.black.name = 'Opera river court drainage channel';
    cantilever(k);
    riverCourt(k);
    return k.group();
  },
};
