import { ribbon, type Face, type Point } from './space-shanghai-block';
import { arch, arc, centre, inset, pitch, rect } from './space-bund-asia-masonry';
import { both, type Gallery } from './space-shanghai-bund01-studio';

type Aperture = { u: number; w: number; lo: number; top: number; glass: number; spring?: number };

// A cut through the interior plaster spans a real opening left by the shell.
// Return only from the back of its jamb to the finished interior face. The
// curved voussoirs, outer mullions and ashlar remain part of asiaBuilding.
function reveal(k: Gallery, f: Face, wall: number, { u, w, lo, top, glass, spring }: Aperture) {
  const { g, m, box, cut } = k;
  const opening = spring ? arch(u, lo, spring, w / 2) : rect(u, lo, top, w);
  const path = [...opening, opening[0]];
  const line = (z: number) => path.map(([x, y]) => f(x, y, z));
  ribbon(g, line(wall), line(glass - .002), m.white);
  cut(m.clear, f, opening, [], glass);
  // Each frame closes the rim of the detailed exterior glazing bars.
  const end = spring ?? top;
  for (const s of both) {
    box(m.iron, u + s * (w / 2 - .022), (end + lo) / 2, glass - .025,
      .047, end - lo + .003, .045, f);
  }
  box(m.iron, u, lo + .017, glass - .023, w - .088, .034, .042, f);
  box(m.trim, u, lo - .029, (glass + wall) / 2 - .033, w + .147, .061, glass - wall + .048, f);
  box(m.shadow, u, lo - .069, wall - .022, w + .083, .017, .057, f);
  if (spring) {
    // The rehung ceiling stops back from the ribbed intrados. The concentric
    // bands step towards the gallery as in the renovated 2026 entrance.
    const curve = (r: number, d: number) => arc(u, spring, r).map(([x, y]) => f(x, y, d));
    let r = w / 2;
    for (const [size, d, mat] of [
      [.049, -.033, m.trim], [.024, -.071, m.trim], [.053, -.039, m.white],
      [.027, -.066, m.trim], [.044, -.031, m.trim],
    ] as const) {
      ribbon(g, curve(r, wall + d), curve(r + size, wall + d), mat);
      ribbon(g, curve(r + size, wall + d), curve(r + size, wall - .001), m.shadow);
      for (const side of both) {
        box(mat, u + side * (r + size * .5), (lo + spring) / 2, wall + d * .5,
          size + .001, spring - lo + .002, .002 - d, f);
      }
      r += size;
    }
    ribbon(g, curve(w / 2 - .043, glass - .043), curve(w / 2, glass - .043), m.iron);
    ribbon(g, curve(w / 2 - .043, glass - .043), curve(w / 2 - .043, glass), m.iron);
    box(m.shadow, u, spring - .025, glass - .037, w - .083, .141, .072, f);
    // Thin inner glazing beads and casement furniture follow the stone
    // transom and the actual steel divisions. Keep the river view open.
    for (const s of both) {
      box(m.iron, u + s * .548, (lo + spring) / 2, glass - .031, .114, spring - lo, .052, f);
      const x = u + s * .692;
      box(m.iron, x, lo + .555, glass - .054, .038, .174, .047, f);
      box(m.brass, x, lo + .57, glass - .089, .026, .022, .048, f);
      box(m.brass, x + s * .052, lo + .57, glass - .119, .129, .026, .023, f);
      box(m.iron, u + s * .546, .5 * (top + spring) - .065, glass - .024,
        .059, top - spring - .149, .036, f);
    }
    box(m.iron, u, (lo + spring) / 2, glass - .019, .036, spring - lo, .032, f);
  } else {
    box(m.iron, u, top - .021, glass - .022, w - .084, .043, .04, f);
    box(m.trim, u, top + .041, wall - .023, w + .188, .085, .053, f);
    box(m.trim, u, top + .097, wall - .04, w + .244, .029, .089, f);
    for (const s of both) {
      box(m.trim, u + s * (w / 2 + .037), (lo + top) / 2, wall - .014, .076, top - lo, .034, f);
    }
  }
  return opening;
}

export function plaster(k: Gallery, f: Face, from: number, to: number, z: number, windows: Aperture[]) {
  const { m, height, box } = k;
  const x = (from + to) / 2;
  const holes = windows.map(w => reveal(k, f, z, w));
  k.cut(m.white, f, rect(x, -.031, height + .034, to - from), holes, z, true);
  box(m.trim, x, .031, z - .009, to - from, .071, .025, f);
  box(m.shadow, x, height - .011, z - .026, to - from, .027, .074, f);
}

export function galleryWindows(k: Gallery) {
  const { faces, m, box, floor, height } = k;
  for (const { f, half } of [faces.east, faces.south]) {
    const arched = (u: number, z: number): Aperture => ({
      u, w: 2.308, lo: 5.06 - floor, top: 7.654 - floor, spring: 6.5 - floor, glass: z - .307,
    });
    for (const side of both) {
      const x = side * centre, a = side * half;
      plaster(k, f, Math.min(a, x), Math.max(a, x), -.596,
        [11.523, 15.163].map(u => arched(side * u, 0)));
      box(m.white, x, height / 2, inset / 2 - .59, .068, height + .04, -inset + .037, f);
      box(m.trim, x - side * .037, .037, inset / 2 - .602, .018, .077, -inset + .025, f);
    }
    plaster(k, f, -centre, centre, inset - .596, [
      arched(-pitch, inset), arched(pitch, inset),
      { u: 0, lo: 5.247 - floor, top: 7.69 - floor, w: 1.614, glass: inset - .304 },
    ]);
  }
  const { corner, west, north } = faces;
  plaster(k, corner.f, -corner.half, corner.half, -.594,
    [{ u: 0, lo: 5.1 - floor, top: 7.394 - floor, w: 1.548, glass: -.31 }]);
  const westLights = Array.from({ length: 8 }, (_, i) => {
    const u = -west.half + 2.54 + (i + 3) * (west.half * 2 - 5.08) / 10;
    return { u, lo: 5.172 - floor, top: 7.431 - floor, w: 1.659, glass: -.219 };
  });
  plaster(k, west.f, -west.half + 8.914, west.half, -.552, westLights);
  plaster(k, north.f, -north.half, north.half - 28.94, -.548,
    [{ u: -north.half + 2.54, lo: 5.519 - floor, top: 7.431 - floor, w: 1.038, glass: -.219 }]);
}

// A slim fulcrum, set behind the guard line, carries each swinging panel.
// Eight narrow panes on the door and the upper lights echo the old windows.
export function steelLeaf(k: Gallery, f: Face, w: number, h: number, z: number, handle: number) {
  const { m, box, pane } = k;
  pane(m.clear, f, 0, h / 2 + .16, z, w - .047, h - .36);
  for (const side of both) box(m.iron, side * (w - .034) / 2, h / 2, z, .037, h, .052, f);
  box(m.iron, 0, .168, z, w - .068, .329, .039, f);
  box(m.iron, 0, h - .021, z, w - .069, .042, .057, f);
  box(m.iron, 0, (h + .328) / 2, z, .025, h - .366, .044, f);
  for (const t of [.25, .5, .75]) box(m.iron, 0, .328 + t * (h - .328), z, w - .067, .027, .048, f);
  if (handle) {
    const x = handle * (w / 2 - .078);
    for (const s of both) {
      box(m.iron, x, 1.063, z + s * .064, .038, .244, .034, f);
      for (const y of [.964, 1.158]) box(m.brass, x, y, z + s * .038, .03, .033, .052, f);
    }
  }
}

export function bench(k: Gallery, at: Point, angle: number, length: number) {
  const { m, box } = k;
  const f = k.edge(at[0], at[1], angle);
  for (const s of both) {
    box(m.lacquer, 0, .439, s * .176, length, .042, .343, f);
    box(m.iron, 0, .409, s * .176, length - .028, .023, .317, f);
    for (const x of [-length / 2 + .041, 0, length / 2 - .041]) {
      box(m.lacquer, x, .199, s * .176, .048, .402, .34, f);
      box(m.iron, x, .015, s * .176, .051, .032, .305, f);
    }
  }
}
