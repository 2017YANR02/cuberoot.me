import * as THREE from 'three';
import { box, ring, rod, type ShipKit, type XYZ } from './kit';
import { hullX, type Section } from './hull-lines';
import { plate } from './hull-plate';
import { levels, rail, slab, starMaterials, type StarMaterials } from './star-decks';

const [main, gallery] = levels;
const width = (z: number) => hullX('star', z);
const sides = [-1, 1];
const crown = (z: number) => gallery + .118 + .37 * THREE.MathUtils.smoothstep(-z, 16.05, 24.95);

// Adapt the rising sheer and three raked openings from the ship already
// alongside the Pearl Tower in ../space-shanghai-star.ts. The underside of
// this raised deck meets the first deckhouse, its top the gallery doors.
function cheeks(
  kit: ShipKit, p: THREE.Group, m: StarMaterials, lines: Section[], side: number,
) {
  const centers = [-20.116, -18.085, -16.054];
  const widthZ = .81, low = 2.897, high = 3.383;
  const edges = centers.flatMap(z => [z - widthZ, z + widthZ]);
  const cuts = [...new Set([...lines.map(row => row[0]), ...edges])].sort((a, b) => a - b);
  const point = (u: number, y: number, inset = 0): XYZ => {
    const weight = Math.min(1, (u + 24.95) / 2, (-15 - u) / .445);
    const skew = y === low ? .158 : y === high ? -.158 : 0;
    const z = u + skew * weight;
    return [side * (width(z) - inset), y, z];
  };
  const lo = cuts.map(z => [point(z, main), point(z, low)]);
  const hi = cuts.map(z => [point(z, high), point(z, crown(z))]);
  plate(p, m.enamel, lo, side < 0);
  plate(p, m.enamel, hi, side < 0);
  if (kit.detail) {
    plate(p, m.enamel, lo, side > 0);
    plate(p, m.enamel, hi, side > 0);
    const cap = cuts.map(z => [point(z, crown(z)), point(z, crown(z), .104)]);
    plate(p, m.steel, cap, side < 0);
    plate(p, m.blue, cuts.map(z => [
      point(z, crown(z) - .103, -.01), point(z, crown(z) - .065, -.01),
    ]), side < 0);
  }
  const stops = [-24.95, ...edges, -15];
  for (let i = 1; i < stops.length; i++) {
    const window = i % 2 === 0;
    const part = cuts.filter(z => z >= stops[i - 1] && z <= stops[i]);
    const panel = part.map(z => [point(z, low), point(z, high)]);
    plate(p, window ? m.frame : m.enamel, panel, side < 0);
    if (!kit.detail) continue;
    plate(p, window ? m.frame : m.enamel, panel, side > 0);
    if (!window) continue;
    for (const y of [low, high]) {
      for (let j = 1; j < part.length; j++) {
        rod(p, m.steel, point(part[j - 1], y, -.016), point(part[j], y, -.016), .032, 6);
      }
    }
    for (const z of [stops[i - 1], stops[i]]) {
      rod(p, m.steel, point(z, low, -.016), point(z, high, -.016), .035, 6);
    }
  }
}

function bitts(p: THREE.Group, m: StarMaterials, x: number, y: number, z: number) {
  box(p, m.frame, [x, y + .036, z], [.512, .072, 1.114]);
  for (const s of sides) {
    const a = z + s * .305;
    rod(p, m.steel, [x, y + .067, a], [x, y + .451, a], .143, 12, .126);
    rod(p, m.steel, [x, y + .43, a], [x, y + .493, a], .197, 12);
    rod(p, m.frame, [x, y + .3, a - .184], [x, y + .3, a + .184], .032, 6);
  }
}

// The actual line-handling equipment is below photographic resolution.
// Paired bitts follow the berth model. The drums and lockers are estimated.
function mooringDrum(p: THREE.Group, m: StarMaterials, side: number) {
  const x = side * 4.517, z = -17.896, y = gallery + .42;
  box(p, m.frame, [x, gallery + .05, z], [1.208, .1, .845]);
  const drum = (mat: THREE.Material, a: number, b: number, r: number) =>
    rod(p, mat, [x + a, y, z], [x + b, y, z], r, 12);
  drum(m.steel, -.633, .633, .074);
  drum(m.teak, -.34, .34, .25);
  for (let i = 0; i < 11; i++) drum(m.walnut, -.321 + i * .061, -.31 + i * .061, .253);
  for (const s of sides) {
    drum(m.steel, s * .34, s * .4, .315);
    box(p, m.enamel, [x + s * .469, y - .122, z], [.081, .497, .395]);
  }
  const a = x + side * .641;
  ring(p, m.frame, [a, y, z], .172, .019, [0, Math.PI / 2, 0], 14);
  rod(p, m.steel, [a, y - .172, z], [a, y + .172, z], .017);
  rod(p, m.steel, [a, y, z - .172], [a, y, z + .172], .017);
}

function aftKit(p: THREE.Group, m: StarMaterials, side: number) {
  const x = side * 5.28;
  bitts(p, m, x, main, 22.964);
  // A recessed cabinet and a rescue ring on each side of the exit.
  const a = side * 4.76;
  box(p, m.enamel, [a, main + .638, 18.34], [1.143, 1.282, .545]);
  box(p, m.frame, [a, main + .67, 18.619], [.953, 1.082, .025]);
  box(p, m.enamel, [a, main + .67, 18.64], [.926, 1.057, .028]);
  box(p, m.steel, [a + side * .366, main + .676, 18.686], [.068, .126, .068]);
  const h = main + .684;
  ring(p, m.orange, [a, h, 18.733], .31, .071, [0, 0, 0], 24);
  for (const dir of sides) {
    box(p, m.enamel, [a + .31 * dir, h, 18.735], [.148, .125, .146]);
    box(p, m.enamel, [a, h + .31 * dir, 18.735], [.125, .148, .146]);
  }
  for (let i = 0; i < 5; i++) {
    const z = 21.7 + i * .185;
    box(p, m.frame, [side * 4.681, main + .013, z], [.497, .022, .134]);
    for (let j = 0; j < 4; j++) {
      box(p, m.steel, [side * (4.51 + j * .115), main + .025, z], [.045, .011, .137]);
    }
  }
}

export function starOpenDecks(kit: ShipKit, lines: Section[], mainDeck: THREE.Group) {
  const m = starMaterials(kit);
  const raised = kit.part('star-forecastle', 'decks', '艏楼与前甲板', 'Forecastle and foredeck', [0, 2.8, -6.5]);
  const bow = lines.filter(row => row[0] <= -15);
  // Keep the teak inside the painted cheek. Their outer faces would
  // otherwise coincide at every station and flicker at grazing angles.
  const face = bow.map(([z, x], i): [number, number] => [x - .063, z + (i === 0 ? .049 : 0)]);
  const outline = [...face, ...face.slice().reverse().map(([x, z]): [number, number] => [-x, z])];
  slab(raised, m.teak, outline, gallery, .166);
  for (const side of sides) {
    cheeks(kit, raised, m, bow, side);
    plate(raised, m.enamel, bow.map(([z, x]): XYZ[] => [
      [side * (x - .093), gallery - .003, z], [side * x, gallery - .003, z],
    ]), side > 0);
  }
  const [stem, half] = bow[0];
  const nose = [-half, half].map((x): XYZ[] => [[x, main, stem], [x, crown(stem), stem]]);
  plate(raised, m.enamel, nose);
  plate(raised, m.enamel, nose, true);
  if (!kit.detail) return;
  const windlass = kit.part('star-windlass', 'equipment', '艏部系泊设备', 'Forward mooring gear', [0, 5, -9]);
  const aft = kit.part('star-stern-equipment', 'equipment', '艉部系泊与救生设备', 'Aft mooring and rescue gear', [0, 1.4, 5.4]);
  // Keep the centreline access from the salon and both sliding gates free.
  for (const side of sides) {
    bitts(windlass, m, side * 2.791, gallery, -20.017);
    mooringDrum(windlass, m, side);
    aftKit(aft, m, side);
    const forward = [-17.35, -18.8, -20.1, -21.4, -22.55, -23.43, -24.12, -24.51];
    rail(raised, m, [
      ...forward.map((z): [number, number] => [side * (width(z) - .265), z]),
      [side * .77, -24.667], [0, -24.684],
    ], gallery);
    const after = [18.37, 20, 21.5, 22.63, 23.589, 24.19, 24.55];
    rail(mainDeck, m, [
      ...after.map((z): [number, number] => [side * (width(z) - .345), z]),
      [side * 4.83, 24.684], [0, 24.684],
    ], main);
  }
  // Low contrast, upward-facing strips. Thin vertical box faces otherwise
  // alias into dark speckles across the teak at cruising distance.
  const seam = kit.paint(0xab7b4f, .67, .03);
  function caulk(p: THREE.Group, x: number, level: number, a: number, b: number) {
    const y = level + .007;
    plate(p, seam, [a, b].map((z): XYZ[] => [[x - .008, y, z], [x + .008, y, z]]), true);
  }
  for (let i = -25; i <= 25; i++) {
    const x = i * .232;
    const tip = bow.find(([, w]) => w > Math.abs(x) + .322);
    if (tip && tip[0] < -15.1) {
      caulk(raised, x, gallery, tip[0], -15);
    }
    const z = 24.607 - Math.max(0, Math.abs(x) - 4.378) ** 2 * .419;
    caulk(mainDeck, x, main, 18.05, z);
  }
}
