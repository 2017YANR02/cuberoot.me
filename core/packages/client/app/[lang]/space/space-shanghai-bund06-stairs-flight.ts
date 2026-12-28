import { floors, inner, outer, opening, point, riseCount, turn, type Stair } from './space-shanghai-bund06-stairs-kit';

function rail(k: Stair, radius: number, a: number, b: number, low: number, high: number, innerSide: boolean) {
  const { m, rod, strip, disc } = k;
  const span = b - a;
  const y = (t: number) => low + t * (high - low);
  const loc = (u: number, r: number, offset: number) => point(r, a + span * u, y(u) + offset);
  // Sweep a single cross-section around each helix. Sharing the brass cap
  // with its black steel web avoids two overlapping cylindrical handrails.
  const sweep = (section: [number, number][], from: number, through: number) => {
    section.forEach(([r0, h0], i) => {
      const [r1, h1] = section[(i + 1) % section.length];
      strip(i >= from && i <= through ? m.gold : m.smoke, span * 2,
        (t, far) => loc(t, radius + (far ? r1 : r0), far ? h1 : h0));
    });
  };
  const post = (u: number, w: number, start: number, end: number) =>
    rod(m.smoke, loc(u, radius, start), loc(u, radius, end), w, w, false);
  // Burnished steel, with a brass cap uninterrupted by individual steps.
  sweep([[-.027, .889], [-.027, .939], [-.038, .968], [-.028, .999],
    [.028, .999], [.038, .968], [.027, .939], [.027, .889]], 1, 5);
  sweep([[-.019, .228], [-.019, .262], [-.013, .273], [.013, .273],
    [.019, .262], [.019, .228]], 1, 3);
  const up = high > low, spacing = innerSide ? 1 : 2;
  for (let j = 0; j < span; ++j) {
    const middle = (j + .5) / span;
    post(middle, .029, up ? .042 : -.012, .947);
    const [x, h, z] = loc(middle, radius, up ? (high - low) / span * .5 : 0);
    k.place(x, h, z, turn * (a + j + .5), () => {
      k.solid(m.gold, 0, .024, 0, .063, .059, .063);
      if (j % 2 === 0) k.solid(m.gold, 0, .827 + y(middle) - h, 0, .046, .073, .046);
    });
    for (let i = 0; i < spacing; ++i) {
      const u = (j + (spacing === 1 ? 0 : i === 0 ? .167 : .833)) / span;
      post(u, .014, .247, .919);
    }
  }
  for (const t of [0, 1]) {
    const endPost = !innerSide || t === 0 && a === 3 && low === floors[0] ||
      t === 1 && b === 3 && high === floors[3];
    if (!endPost) continue;
    const [x, h, z] = loc(t, radius, 0);
    disc(m.smoke, x, h + .47, z, .047, .94, .047, 1, 10);
    disc(m.gold, x, h + .924, z, .056, .045, .056, 1.052, 10);
    k.ball(m.gold, x, h + .99, z, .069, .069, .069, 8);
  }
}

function flight(k: Stair, low: number, high: number) {
  const { m, wedge, rod, strip } = k;
  const rise = (high - low) / riseCount;
  const a = 3, b = a + riseCount;
  for (let i = 0; i < riseCount; ++i) {
    const u = a + i, level = low + (i + 1) * rise;
    // Each nosing follows its own radial riser. The two narrow strips lie
    // on the tread and stop short of the stringer on both sides.
    wedge(m.shale, inner, outer, u, u + 1, level, rise + .022);
    rod(m.gold, point(inner + .017, u + .053, level + .001),
      point(outer - .018, u + .053, level + .001), .014, .006, false);
    rod(m.bronze, point(inner + .037, u + .123, level + .001),
      point(outer - .038, u + .123, level + .001), .009, .005, false);
  }
  // The continuous soffit meets each landing below the final tread.
  const y = (t: number) => low + t * (high - low);
  strip(m.plaster, 2 * riseCount, (t, inside) =>
    point(inside ? inner : outer, a + t * riseCount, y(t) - .144));
  for (const inward of [true, false]) {
    const r = inward ? inner - .003 : outer + .003;
    const fascia = (bottom: number, top: number, mat: typeof m.gold, offset: number) =>
      strip(mat, 2 * riseCount, (t, v) => point(r + (inward ? -offset : offset), a + riseCount * t,
        y(t) + (v === inward ? top : bottom)));
    fascia(-.152, rise + .018, m.smoke, 0);
    fascia(-.129, -.107, m.gold, .002);
    fascia(-.086, -.078, m.gold, .002);
    fascia(.009, .021, m.bronze, .002);
  }
  rail(k, inner + .066, a, b, low, high, true);
  rail(k, outer - .069, a, b, low, high, false);
}

export function flights(k: Stair) {
  const { m, wedge, band } = k;
  for (const [i, y] of floors.entries()) {
    if (i) {
      wedge(m.shale, inner, opening, -3, 3, y, .207);
      band(m.gold, inner - .002, inner - .002, y - .151, y - .134, -3, 3);
      band(m.gold, inner + .108, inner + .132, y + .002, y + .002, -3, 3);
      rail(k, inner + .066, -3, 3, y, y, true);
      rail(k, opening + .083, 3, 29, y, y, false);
    }
    if (i + 1 < floors.length) flight(k, y, floors[i + 1]);
  }
}
