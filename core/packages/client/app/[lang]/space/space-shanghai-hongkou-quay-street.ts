import type { Face, Plan } from './space-shanghai-block';
import { box, deck, elevation, panel, second, twins, type Twins } from './space-shanghai-bund-marina-twins-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// 18 Gongping Road, No. 7, China P&I Club. The B13 drawings and lobby
// photographs document the outside framing and glazing under the overhang.
// https://www.chinapandi.com/cn/8.html
// https://www.sohu.com/a/418773242_717958
// Keep the five exposed faces of seven(). The other side joins the
// shared atrium. Sections and joints below are estimates in metres.
const base: Plan = [
  [12.7, -56.5], [29.32, -56.5], [29.32, -39], [27.82, -39], [27.82, -19.88], [14, -19.88],
];
const cantilever: Plan = [
  [12.7, -59], [32.44, -59], [32.44, -39.2], [31.45, -39.2], [31.45, -16.99], [13.5, -16.99],
];
const head = second - .284;
const courses = [deck + .19, deck + 3.58, head - .19];
const doors = [-24.1, -28.9, -33.7];

// The glass, zinc stems and terracotta blades belong to colonnade().
// Complete each stem with a projecting T, gaskets and a bright cover.
// Preserve the clear panes at both ends of the east reception room.
function frame({ m }: Twins, f: Face, x: number, clay: boolean, door: boolean) {
  const front = clay ? .2155 : .089;
  const levels = [
    [door ? deck + 3.333 : courses[0] + .051, courses[1] - .051],
    [courses[1] + .051, courses[2] - .051],
  ];
  for (const [lo, hi] of levels) {
    const h = hi - lo, y = (lo + hi) / 2;
    panel(m.dark, f, [x, y, front + .001], [.103, h, .016]);
    panel(m.silver, f, [x, y, front + .035], [.031, h, .061]);
    panel(clay ? m.trim : m.zinc, f, [x, y, front + .071], [.074, h, .021]);
    panel(m.chrome, f, [x, y, front + .083], [.046, h - .012, .008]);
    panel(m.silver, f, [x, hi - .036, front + .039], [.061, .038, .062]);
  }
}

function frontage(k: Twins, i: number) {
  const { m } = k;
  const { face: f, span } = elevation(base[i + 1], base[i]);
  const clay = i === 2 || i === 4;
  const bays = Math.max(1, Math.round(span / 1.63));
  const pitch = span / bays;
  const doorway = (x: number) => i === 3 && doors.some(z => Math.abs(base[i + 1][1] - x - z) < 1.28);
  for (let j = 0; j < bays; j++) {
    const x = pitch * (j + .5);
    frame(k, f, x, clay, doorway(x));
  }

  // The three existing transoms finish at 179 mm. Seat each joint in
  // the transom itself and leave a small break between the cover plates.
  for (const y of courses) {
    const reach = clay ? .224 : .192;
    panel(m.dark, f, [span / 2, y, .176], [span - .024, .086, .022]);
    for (let j = 0; j < bays; j++) {
      const x = pitch * (j + .5);
      if (y === courses[0] && doorway(x)) continue;
      panel(m.jacket, f, [x, y, (reach + .182) / 2], [pitch - .017, .066, reach - .182]);
      panel(m.chrome, f, [x, y + .024, reach + .004], [pitch - .019, .012, .016]);
    }
  }
  // Turn the horizontal clay courses into their end channels. The
  // exposed ends use the same 144 mm pitch as the original cladding.
  if (clay) {
    for (const x of [.053, span - .053]) {
      panel(m.trim, f, [x, (deck + head) / 2, .184], [.097, head - deck, .037]);
      for (let y = deck + .072; y + .044 < head; y += .144) {
        if (courses.some(c => Math.abs(c - y) < .099)) continue;
        panel(m.fired, f, [x, y, .21], [.089, .087, .026]);
      }
    }
  } else {
    for (const x of [.042, span - .042]) {
      panel(m.zinc, f, [x, (deck + head) / 2, .036], [.08, head - deck, .107]);
      frame(k, f, x, false, false);
    }
  }
}

// Three paired leaves along the recessed east frontage. Keep both the
// original handles and the central meeting stiles clear of the outer jamb.
function portals({ m }: Twins) {
  for (const z of doors) {
    const { face: f } = elevation([27.82, z], [27.82, z - 1]);
    for (const side of [-1, 1]) {
      const x = side * 1.164;
      panel(m.dark, f, [x, deck + 1.641, .228], [.092, 3.282, .063]);
      panel(m.silver, f, [x, deck + 1.643, .266], [.063, 3.278, .035]);
      panel(m.chrome, f, [side * 1.115, deck + 1.612, .258], [.024, 3.144, .028]);
      for (const y of [.268, 1.593, 2.912]) {
        panel(m.zinc, f, [side * 1.076, deck + y, .261], [.091, .104, .028]);
        panel(m.chrome, f, [side * 1.094, deck + y, .279], [.025, .119, .023]);
      }
      panel(m.zinc, f, [side * .566, deck + 3.056, .259], [.952, .064, .042]);
      panel(m.silver, f, [side * .906, deck + 3.071, .283], [.21, .082, .032]);
    }
    panel(m.dark, f, [0, deck + 3.252, .224], [2.422, .126, .086]);
    panel(m.jacket, f, [0, deck + 3.264, .274], [2.445, .089, .04]);
    panel(m.chrome, f, [0, deck + 3.226, .296], [2.434, .019, .012]);
  }
}

// The projecting first slab changes depth twice on the east elevation.
// Fold the lower edge back beneath the existing 284 mm aluminium fascia.
function overhang({ m }: Twins, i: number) {
  const { face: f, span } = elevation(cantilever[i + 1], cantilever[i]);
  const bays = Math.max(1, Math.round(span / 1.63));
  const pitch = span / bays;
  panel(m.dark, f, [span / 2, head + .085, .009], [span, .163, .029]);
  for (let j = 0; j < bays; j++) {
    const x = (j + .5) * pitch;
    panel(m.jacket, f, [x, head + .08, .026], [pitch - .018, .137, .023]);
    panel(m.silver, f, [x, head + .005, .015], [pitch - .019, .038, .055]);
    panel(m.zinc, f, [x, head - .009, -.071], [pitch - .021, .024, .135]);
    panel(m.chrome, f, [x, head + .138, .041], [pitch - .02, .014, .014]);
  }
}

// The river-facing edge at the south end of B13 is a working pier rather
// than a second building. Keep it outside the cantilevered shell so the
// original curtain wall, doors and path remain unchanged.
function riverPier({ m }: Twins) {
  const left = 13.18, right = 31.96;
  const shore = -59.16, toe = -64.74;
  const width = right - left;
  box(m.paving, [(left + right) / 2, deck - .035, (shore + toe) / 2], [width, .09, shore - toe]);
  box(m.kerb, [(left + right) / 2, deck + .018, toe + .08], [width + .16, .19, .18]);

  // Replace the single flat edge with timber-like expansion strips. They
  // stay shallow enough for carts and break up the long reflection line.
  for (let i = 0; i < 18; i++) {
    const x = left + (i + .5) * width / 18;
    box(m.chestnut, [x, deck + .018, (shore + toe) / 2], [.054, .026, shore - toe - .26]);
  }

  // A continuous guard at the toe, with a short break for the floating
  // ladder. The lower return is visible from the bridge-under angle.
  const ladderLeft = (left + right) / 2 - .68;
  const ladderRight = (left + right) / 2 + .68;
  const rail = (a: number, b: number) => {
    const count = Math.max(1, Math.ceil((b - a) / 2.15));
    for (let i = 0; i <= count; i++) {
      const x = a + (b - a) * i / count;
      m.jacket.strut([x, deck + .08, toe + .06], [x, deck + 1.17, toe + .06], .056, 8);
    }
    for (const y of [deck + .34, deck + .72, deck + 1.17]) {
      m.chrome.strut([a, y, toe + .06], [b, y, toe + .06], y === deck + 1.17 ? .069 : .031, 8);
    }
  };
  rail(left, ladderLeft);
  rail(ladderRight, right);
  for (const x of [ladderLeft, ladderRight]) {
    m.dark.chain([[x, deck + .2, toe + .06], [x + (x < (left + right) / 2 ? -.35 : .35), deck + .44, toe + .06],
      [x + (x < (left + right) / 2 ? -.68 : .68), deck + .2, toe + .06]], .034, 6);
  }

  // Four low bollards and their cross cleats carry the mooring read. Keep
  // the caps below the top rail so the pier remains walkable.
  for (const x of [left + 1.08, left + 7.12, right - 7.12, right - 1.08]) {
    m.jacket.strut([x, deck + .04, toe + .01], [x, deck + .39, toe + .01], .17, 10);
    m.chrome.strut([x, deck + .39, toe + .01], [x, deck + .47, toe + .01], .235, 10, .145);
    for (const side of [-1, 1]) {
      const u = x + side * .17;
      m.jacket.strut([u, deck + .055, toe - .18], [u, deck + .055, toe + .18], .041, 6);
    }
  }

  // A short fixed ladder descends through the opening. Its lower stiles and
  // two submerged rungs remain readable without adding a collision surface.
  for (const x of [ladderLeft + .17, ladderRight - .17]) {
    m.jacket.strut([x, deck + .04, toe + .08], [x, deck - 1.14, toe + .08], .046, 6);
  }
  for (let i = 0; i < 6; i++) {
    const y = deck - .12 - i * .19;
    m.chrome.strut([ladderLeft + .17, y, toe + .08], [ladderRight - .17, y, toe + .08], .038, 6);
  }

  // Transverse girders and two diagonal braces provide a convincing
  // under-pier silhouette from the river. They stop at the water line.
  for (const x of [left + 1.12, (left + right) / 2, right - 1.12]) {
    m.zinc.strut([x, -.06, shore + .12], [x, -.06, toe - .12], .13, 6);
    m.zinc.strut([x, -.06, shore + .12], [x, deck - .07, shore + .12], .1, 6);
  }
  m.zinc.strut([left + .78, .04, shore + .16], [left + 4.72, deck - .08, toe - .1], .083, 6);
  m.zinc.strut([right - .78, .04, shore + .16], [right - 4.72, deck - .08, toe - .1], .083, 6);
}

export const streetQuay: ShanghaiSite = {
  key: 'huishanSevenPlinth',
  ways: [],
  build(lots, material, font) {
    const k = twins(lots, material, font);
    for (let i = 0; i < base.length - 1; i++) {
      frontage(k, i);
      overhang(k, i);
    }
    portals(k);
    riverPier(k);
    const group = k.finishBlock();
    group.name = 'Huishan No. 7 street level curtain wall';
    return group;
  },
};
