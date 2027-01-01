import {
  between, front, offsetPoint, scaled, sides, type Face, type Plan, type Point,
} from './space-shanghai-block';
import { box, cap } from './space-shanghai-bund-bfc-kit';
import { curtain } from './space-shanghai-curtain';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { grade, office, type Office } from './space-shanghai-banks31-shiliupu-kit';

const tower = 505655121, annex = 858839000;
const base = 6.14, pitch = 3.12, top = base + 18 * pitch;
const n = 14;

// The road and river arcs both pass through the surveyed middle vertex,
// but have different curvature. Keep both short end walls straight.
function bow(a: Point, b: Point, c: Point): Plan {
  const control: Point = [2 * b[0] - (a[0] + c[0]) / 2, 2 * b[1] - (a[1] + c[1]) / 2];
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    return between(between(a, control, t), between(control, c, t), t);
  });
}

function canopy(k: Office, face: Face) {
  const { frame, pier } = k;
  const pane = k.clear();
  k.entrance(face, 0, .21, 6.24);
  const y = 4.292, w = 10.272;
  const rib = (i: number, j: number) => face(w * (i / 8 - .5), y + (j / 4) ** 2 * .7, j * 1.237);
  for (let i = 0; i <= 8; i++) {
    if (i % 2 === 0) pier.strut(face(w * (i / 8 - .5), 6.449), rib(i, 3), .074, 6);
    for (let j = 0; j < 4; j++) {
      frame.strut(rib(i, j), rib(i, j + 1), i % 2 ? .099 : .135, 4, .191);
      if (i < 8) {
        pane.quad(rib(i, j), rib(i, j + 1), rib(i + 1, j + 1), rib(i + 1, j));
        frame.strut(rib(i, j + 1), rib(i + 1, j + 1), j === 3 ? .171 : .076);
      }
    }
  }
}

function belt(k: Office, a: Point, b: Point, c: Point, d: Point, y: number, h: number) {
  const { frame, dark } = k;
  frame.quad([c[0], y, c[1]], [c[0], y + h, c[1]], [d[0], y + h, d[1]], [d[0], y, d[1]]);
  dark.quad([a[0], y, a[1]], [c[0], y, c[1]], [d[0], y, d[1]], [b[0], y, b[1]]);
  frame.quad([c[0], y + h, c[1]], [a[0], y + h, a[1]], [b[0], y + h, b[1]], [d[0], y + h, d[1]]);
}

function elevations(k: Office, street: Plan, river: Plan) {
  const { lobby, glass, dark, frame, pier } = k;
  const blue = k.add(curtain(k.finish('Blue end screens', 0x426e82, .32, .213, .001), 'bluecap'));
  const perimeter = [...street, ...river];
  const wrap = [perimeter[perimeter.length - 1], ...perimeter, perimeter[0]];
  const cover = perimeter.map((_, i) => offsetPoint(wrap, i + 1, -.252));
  k.foundation(perimeter, .231, k.roof);
  k.slab(scaled(perimeter, .978), 0, top - .131, dark);
  k.slab(cover, top - .277, .361, k.roof);
  const threshold = front(street[n / 2 - 1], street[n / 2 + 1]);
  canopy(k, threshold);
  sides(perimeter, (a, b, i, w) => {
    const next = (i + 1) % perimeter.length, c = cover[i], d = cover[next];
    const f = front(a, b);
    const short = i === n || i === perimeter.length - 1;
    const count = short ? 14 : 3;
    sheet(lobby, f, grade, base, -w / 2, w / 2, .008, 0, 0, count, 1);
    sheet(short ? blue : glass, f, base, top, -w / 2, w / 2, .007, 0, 0, count, 18);
    for (let j = 0; j < 18; j++) {
      const y = base + j * pitch;
      belt(k, a, b, c, d, y - .193, j % 6 === 0 ? .359 : .216);
      sheet(dark, f, y + .2, y + .292, -w / 2, w / 2, .021);
    }
    const entry = i === n / 2 || i === n / 2 - 1;
    if (!entry) {
      cap(f, pier, w / 2 - .187, base / 2, .131, .375, base - .079, .495);
      cap(f, frame, 0, base / 2, .048, .103, base - .118, .139);
    }
    if (short) {
      // Recessed slots and the projecting vertical return are visible on
      // both ends of the curved skin from the Baidu and Fuxing junctions.
      for (const s of [-1, 1]) {
        const x = s * .43 * w;
        box(f, blue, x, (top + base) / 2, .398, 2.136, top - base + .25, 1.228);
        for (const u of [-1.038, 0, 1.038]) cap(f, frame, x + u, (top + base) / 2, 1.033, .102, top - base, .137);
        for (let j = 0; j <= 18; j++) box(f, frame, x, base + j * pitch, .527, 2.331, .176, 1.316);
      }
      for (let j = 0; j < 7; j++) {
        const x = w * (j - 3) / 11;
        cap(f, frame, x, (top + base) / 2, .113, .099, top - base, .254);
      }
    } else {
      const cols = i < n ? 3 : 2;
      for (let j = 0; j < cols; j++) {
        const u = w * (j / cols - .5);
        cap(f, frame, u, (base + top) / 2, .053, j ? .076 : .124, top - base, j ? .115 : .208);
      }
    }
  });
}

// The brighter river-side slats wrap around a dark, stepped plant deck.
// Keep the separate low riverside building clear of the canopy.
function roofPlant(k: Office, street: Plan, river: Plan) {
  const { frame, dark, plant } = k;
  const at = (i: number, t: number, dh: number) => {
    const [x, z] = between(river[i], street[n - i], t);
    return [x, top + dh, z] as [number, number, number];
  };
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < 8; j++) {
      const t = .023 + .052 * j;
      const h = 3.745 - .289 * j;
      frame.strut(at(i, t, h), at(i + 1, t, h), .151, 4, .332);
    }
    const a = at(i, .011, .086), b = at(i + 1, .011, .086);
    const c = at(i, .011, 3.857), d = at(i + 1, .011, 3.857);
    plant.quad(a, c, d, b, 0, 0, 2, 1);
    const u = at(i, .018, 3.857), v = at(i + 1, .018, 3.857);
    dark.quad(at(i + 1, .018, .086), v, u, at(i, .018, .086));
    frame.quad(c, u, v, d);
    frame.strut(a, c, .132);
    frame.strut(c, at(i, .421, 1.581), .153, 4, .192);
    frame.strut(at(i, .421, .075), at(i, .421, 1.587), .149);
  }
  frame.strut(at(n, .011, .086), at(n, .011, 3.857), .132);
  frame.strut(at(n, .421, .075), at(n, .421, 1.587), .149);
  frame.strut(at(n, .011, 3.857), at(n, .421, 1.581), .153, 4, .192);
  const f = front(street[0], street[n]);
  box(f, dark, 0, top + .524, -5.89, 37.16, .906, 11.841);
  box(f, plant, 1.104, top + 1.744, -5.604, 13.397, 2.271, 8.746);
  box(f, frame, 1.104, top + 2.868, -5.604, 13.795, .138, 9.031);
  for (const s of [-1, 1]) k.cooling(f, s * 12.883, -5.634, top + .948, 3, 2.943);
}

function waimaBuilding(k: Office) {
  const { pier, frame, dark, glass, plant, roof } = k;
  const plan = k.outline(annex);
  const centre = between(plan[0], plan[2], .5);
  k.foundation(plan, .246, roof);
  k.slab(scaled(plan, .971, centre), 0, 11.633, dark);
  k.slab(plan, 11.535, .313, roof);
  k.slab(scaled(plan, .976, centre), 11.815, .063, dark);
  sides(plan, (a, b, i, span) => {
    const f = front(a, b), n = span > 28 ? 8 : 4;
    const quay = i === 3;
    sheet(glass, f, grade, 11.718, -span / 2, span / 2, .021, 0, 0, n * 2, 3);
    for (const y of [.347, 4.064, 7.851, 11.786]) box(f, pier, 0, y, .053, span + .191, .447, .309);
    for (let j = 0; j <= n; j++) {
      const x = (j / n - .5) * span;
      box(f, pier, x, 5.965, .073, .364, 11.731, .317);
      if (j < n) cap(f, frame, x + span / (2 * n), 7.863, .074, .088, 7.114, .163);
    }
    if (quay) {
      const x = span / (2 * n);
      sheet(dark, f, grade, 3.76, x - 1.752, x + 1.752, .084);
      for (const dx of [-1.72, 0, 1.72]) box(f, frame, x + dx, 1.951, .123, .105, 3.578, .173);
      box(f, frame, x, 3.721, 1.137, 5.711, .242, 2.408);
      box(f, k.warm, x, 3.567, 1.98, 4.256, .086, .086);
    }
    if (i === 1) {
      for (const x of [-13.746, 11.857]) {
        box(f, plant, x, 12.419, -5.842, 5.164, 1.105, 3.523);
        box(f, frame, x, 12.993, -5.842, 5.347, .156, 3.756);
      }
    }
  });
}

export const lens: ShanghaiSite = {
  key: 'shiliupuLens', ways: [tower, annex],
  build(lots, material, font) {
    const k = office('Baidu Road north offices', [69.55, 3298.55], lots, material, font, 0xa9b2b8, 0x45636c);
    const [a, b, c, d, e, f] = k.outline(tower);
    const street = bow(e, f, a), river = bow(b, c, d);
    elevations(k, street, river);
    roofPlant(k, street, river);
    waimaBuilding(k);
    return k.complete();
  },
};
