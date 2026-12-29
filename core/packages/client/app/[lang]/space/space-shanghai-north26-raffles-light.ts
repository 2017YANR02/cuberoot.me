import { between, length, localFace, offsetPoint, scaled, type block, type Plan, type Point } from './space-shanghai-block';
import { rafflesEastCentre, rafflesEastRing, rafflesSlab, rafflesTiers } from './space-shanghai-north26-raffles';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Only for a missing authored/hongkou Raffles tower. The full GLB already
// owns these fixtures. Match hongkou_towers.twin and hongkou_facade.LIGHTS.
// The shared corner lenses and the metal hoods over the central recesses
// remain in bundRafflesBands26, with its independent distance cutoff.
type Light = { edge: Members; inset: Members; crown: Members };
const height = ([x, z]: Point, y: number): Vec3 => [x, y, z];

function lens(m: Members, a: Point, b: Point, y: number, h: number) {
  const lo = y - h / 2, hi = y + h / 2;
  m.quad(height(a, lo), height(b, lo), height(b, hi), height(a, hi));
}

function lantern(plan: Plan, { inset, crown, edge }: Light, steel?: Members) {
  const cut = 247.05, roof = 263;
  for (let i = 0; i < plan.length; i++) {
    const a = plan[i], b = plan[(i + 1) % plan.length];
    const f = localFace(...a, Math.atan2(b[1] - a[1], b[0] - a[0]));
    const width = length(a, b), bays = Math.round(width / 1.5), pitch = width / bays;
    // Preserve the apparent width of the 237 mm bronze posts and their
    // 123 mm returns without extruding 299 bars. A narrower aperture on
    // the original amber bays approximates the five-panel lighting cycle.
    for (let j = 0; j < bays; j++) {
      const x = j * pitch, l = x + .237 + ((j + i) % 5 === 0 ? .156 : 0), r = x + pitch - .123;
      inset.quad(f(l, cut + .74, .262), f(r, cut + .74, .262),
        f(r, roof - .649, .262), f(l, roof - .649, .262));
      crown.quad(f(x + .042, cut + .352, .668), f(x + .198, cut + .352, .668),
        f(x + .198, roof - .321, .668), f(x + .042, roof - .321, .668));
    }
    // The original lantern has square ends with a dark joint at each
    // corner. Keep the four louvres below it on the shell's metal batch.
    const panel = (m: Members, y: number, h: number, d: number) => {
      lens(m, offsetPoint([a, b], 0, d), offsetPoint([a, b], 1, d), y, h);
    };
    for (const [y, h] of [[cut + .42, .81], [cut + 5.7, .249], [cut + 10.8, .24], [roof - .646, 1.15]]) {
      panel(crown, y + .058, h * .74, .575);
      // Keep only the exposed margins of the metal rail on broad faces.
      // A second full plate 14 mm behind the lens would shimmer upriver.
      if (steel && width > 30) {
        const lower = h * .13 + .058, upper = h * .13 - .058;
        panel(steel, y - (h - lower) / 2, lower, .575);
        if (upper > 0) panel(steel, y + (h - upper) / 2, upper, .575);
      }
    }
    panel(edge, cut - .986, .431, .214);
    if (steel) for (let j = 0; j < 4; j++) panel(steel, 240.7 + j * 1.46, .191, .162);
  }
}

function strips(plan: Plan, south: 1 | 2, { edge, inset }: Light) {
  const width = length(plan[0], plan[1]) + (south === 2 ? length(plan[1], plan[2]) : 0);
  if (width < 70 || width > 75) throw Error('Review Raffles south window');
  for (const [lo, hi, scale] of rafflesTiers) {
    const ring = scaled(plan, scale), loop = [ring[ring.length - 1], ...ring, ring[0]];
    let along = 0;
    for (let i = 0; i < ring.length; i++) {
      const a = loop[i + 1], b = loop[i + 2], w = length(a, b);
      // Both south chords of the east tower belong to one wide window.
      // Do not introduce two more illuminated ends at the intermediate point.
      const start = i < south ? Math.max(0, .265 * width * scale - along) : w > 30 ? .427 * w : w;
      const end = i < south ? Math.min(w, .735 * width * scale - along) : w > 30 ? .609 * w : w;
      along += w;
      // Stop square where the existing corner lenses turn. Mitre only
      // corners without those separate fittings, including re-entrant bays.
      const separate = (k: number) => k === south || (south === 2 && k % ring.length === 0);
      const pair = (d: number): [Point, Point] => [
        separate(i) ? offsetPoint([a, b], 0, d) : offsetPoint(loop, i + 1, d),
        separate(i + 1) ? offsetPoint([a, b], 1, d) : offsetPoint(loop, i + 2, d),
      ];
      const point = (x: number, d: number) => between(offsetPoint([a, b], 0, d), offsetPoint([a, b], 1, d), x / w);
      const outer = pair(.853), inner = pair(.538);
      const wing = (l: number, r: number) => {
        const u = l === 0 ? outer[0] : point(l, .853), v = r === w ? outer[1] : point(r, .853);
        const p = l === 0 ? inner[0] : point(l, .538), q = r === w ? inner[1] : point(r, .538);
        const bright = i < south || w > 16;
        for (let j = lo; j < hi; j++) {
          const last = j === hi - 1;
          if (j % 2 && !last) continue;
          const y = rafflesSlab(j) + .594, h = last ? .916 : .785;
          lens(bright ? edge : inset, u, v, y, h);
          if (i > south) continue;
          // Only the river-facing projecting lenses need the returns
          // visible from the promenade. The separate metal hoods stop
          // below the pair of continuous bands at the end of each tier.
          const bottom = y - h / 2, top = y + h / 2;
          edge.quad(height(u, top), height(v, top), height(q, top), height(p, top));
          edge.quad(height(p, bottom), height(q, bottom), height(v, bottom), height(u, bottom));
          if (last && l > 0) lens(edge, p, u, y, h);
          if (last && r < w) lens(edge, v, q, y, h);
        }
      };
      if (start > 0) wing(0, start);
      if (end < w) wing(end, w);
      if (end > start) {
        const l = point(start, .541), r = point(end, .541);
        for (let j = lo; j < hi; j++) {
          if (!(j % 2) || j === hi - 1) lens(inset, l, r, rafflesSlab(j) + .594, .615);
        }
      }
      const [p, q] = pair(.815);
      lens(edge, p, q, rafflesSlab(hi) - .429, .729);
    }
  }
}

export function rafflesShellLight(site: ReturnType<typeof block>, id: string, original: Plan, steel?: Members) {
  const east = id === 'way/730914401';
  if (!east && (id !== 'relation/19215204' || original.length !== 9)) throw Error('Review Raffles west lot');
  const plan = east ? rafflesEastRing(original, rafflesEastCentre) : original;
  const batch = (name: string, colour: number, power: number) =>
    new Members(site.g, site.finish(name, colour, .09, .36, power));
  const lights = {
    edge: batch('Wing lights', 0xf3d1a4, 1.8256),
    inset: batch('Recess and diffuser', 0xf3cfa0, .73696),
    crown: batch('Lantern ribs', 0xf3d6a2, 2.9232),
  };
  strips(plan, east ? 2 : 1, lights);
  lantern(plan, lights, steel);
  for (const light of Object.values(lights)) light.flush();
}
