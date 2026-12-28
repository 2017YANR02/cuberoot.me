import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, counterclockwise, onFace, type Face, type Plan, type Point } from './space-shanghai-block';
import { heritageFinish } from './space-bund-heritage-finish';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass, regentGlass } from './space-shanghai-glass';
import { galleryLight } from './space-shanghai-jinmao-light';
import { outlineLight } from './space-shanghai-outline-light';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Local +Z looks across the main entrance drive towards Lujiazui Central Green.
// The transverse axis joins [477.9,1413.3] and [463.2,1476.2], the two shared
// vertices of the tower and fan on OSM relation 12981303 (not the SWFC).
export const heading = Math.atan2(62.9, -14.7);
export const signs = [-1, 1] as const;
export const ground = .21;
export const pitch = 3.6;
export const level = (floor: number) => ground + 27.6 + (floor - 5) * pitch;
export const officeFloor = 37;
export const office = level(officeFloor);
export const cleft = 1.8;
export const apex = 14.18;
export const deck = level(44);
export const radius = 48.75;
export const centre = 17.66 - radius;
export const step = .649 / 24;

// The two elevations bulge outwards. Each has 48 panes on nine structural
// spans, a re-entrant shoulder at each end and a third, flat, end window.
export function bow(i: number, offset = 0, side = 1): Point {
  const r = radius + offset;
  return [side * r * Math.sin(i * step), side * (centre + r * Math.cos(i * step))];
}
export function arc(a: number, b: number, segments: number, offset = 0, side = 1): Plan {
  return Array.from({ length: segments + 1 }, (_, j) => bow(a + j * (b - a) / segments, offset, side));
}
export const raised = ([x, z]: Point, y: number): Vec3 => [x, y, z];
export const cheek: Plan = [bow(24), [28.12, 5.91], [28.87, 6.25], [32.05, 2.69], [32.05, -2.69],
  [28.87, -6.25], [28.12, -5.91], bow(-24, 0, -1)];

export const tip = (side: number, flare = 0): Plan =>
  cheek.map(([x, z], i) => [side * (x + (i === 3 || i === 4 ? flare : 0)), side * z]);
export function lens(flare = 0): Plan {
  return signs.flatMap(s => [...arc(-24, 24, 24, 0, s), ...tip(s, flare).slice(1, -1)]);
}

// The boardroom is on an upper floor. Cut the same notch through floor,
// soffit, window and sill that the folded facade makes in the high zone.
export function upperLine(side: number, offset = 0): Plan {
  return [...arc(-24, -2, 11, offset, side), bow(-cleft, offset, side),
    [0, side * (apex + 1.783 * offset)], bow(cleft, offset, side), ...arc(2, 24, 11, offset, side)];
}
export const upperPlan = () => signs.flatMap(s => [...upperLine(s), ...tip(s).slice(1, -1)]);

export function financeKit(site: ReturnType<typeof block>, font: Font) {
  const { g, finish } = site;
  const m = {
    jade: curtain(finish('Jade office ribbons', 0x448c8d, .343, .182, .002), 'laminate'),
    edge: curtain(finish('Fluted end glass', 0x38646d, .379, .21, .004), 'crease'),
    clear: regentGlass(finish('Clear vision panes', 0x8fafae, .14, .128, .002)),
    skylight: architecturalGlass(finish('Portico laminate', 0x87adad, .24, .19, .006)),
    rose: exteriorFinish(finish('Rose granite', 0xc49277, .098, .45, .094), 'cladding'),
    sandstone: finish('Peach spandrels', 0xc79f87, .131, .385, .094),
    bronze: finish('Bronze shadow lines', 0x704634, .39, .36, .092),
    silver: finish('Champagne frame', 0xd1c4ae, .56, .31, .127),
    black: finish('Anodised frames', 0x233237, .32, .32, .098),
    jadeMetal: exteriorFinish(finish('Patinated crown', 0x497f85, .295, .345, .088), 'aluminium'),
    vent: exteriorFinish(finish('Screened plant', 0x314247, .3, .5, .064), 'louvre'),
    roof: exteriorFinish(finish('Pale terrace', 0xa7a5a0, .045, .77, .057), 'terrace'),
    paving: exteriorFinish(finish('Dressed forecourt', 0xa09c95, .025, .69, .078), 'promenade'),
    red: heritageFinish(finish('Polished stone floor', 0x9e5c49, .089, .271, .288), 'granite'),
    claret: heritageFinish(finish('Burgundy columns', 0x814437, .119, .328, .193), 'granite'),
    cream: galleryLight(finish('Ivory limestone', 0xe0cfb6, .07, .302, .207)),
    brass: galleryLight(finish('Satin brass', 0xc99a57, .615, .29, .188)),
    wood: heritageFinish(finish('Quartered oak', 0x916142, .049, .415, .202), 'wood'),
    white: galleryLight(finish('Plaster vault', 0xf2ebe2, .033, .68, .252)),
    wool: exteriorFinish(finish('Acoustic carpet', 0x64757b, .01, .84, .18), 'terrace'),
    leather: galleryLight(finish('Petrol leather', 0x1f434b, .041, .53, .236)),
    blue: finish('Blue enamel', 0x1869c1, .173, .22, .912),
    leaf: finish('Evergreen', 0x476541, .019, .67, .151),
    lamp: galleryLight(finish('Warm baffles', 0xffdfaa, .08, .312, 1.72)),
    panel: galleryLight(finish('Office opal', 0xf7f6ef, .069, .32, 1.36)),
    screen: galleryLight(finish('Turquoise displays', 0x508b97, .29, .24, .61)),
    line: outlineLight(finish('Crown tracing', 0xffefda, .18, .28, 1.48)),
    redLight: finish('Obstruction lamps', 0xfa452f, .072, .38, 3.21),
  };
  // The inside of the sloping rose-stone returns is visible from the lift hall.
  for (const mat of [m.rose, m.leaf, m.jadeMetal, m.vent, m.cream, m.line, m.leather]) mat.side = THREE.DoubleSide;

  const strips = new Map<THREE.Material, Members>();
  function batch(mat: THREE.Material) {
    const found = strips.get(mat);
    if (found) return found;
    const part = new Members(g, mat);
    strips.set(mat, part);
    return part;
  }
  // Walk each elevation from left to right as viewed from outside. The same
  // pair of edges also describes a sill, a soffit or a sloped glazing unit.
  function face(a: Point, b: Point, lo: number, hi: number, mat: THREE.Material,
    c = a, d = b, u = 0, v = 0, s = 1, t = 1) {
    batch(mat).quad(raised(b, lo), raised(d, hi), raised(c, hi), raised(a, lo), s, v, u, t);
  }
  function strip(p: Plan, lo: number, hi: number, mat: THREE.Material, q = p) {
    for (let i = 1; i < p.length; i++) face(p[i - 1], p[i], lo, hi, mat, q[i - 1], q[i]);
  }
  function plate(points: Plan, bottom: number, h: number, mat: THREE.Material) {
    g.extrude({ points: counterclockwise(points) }, bottom, h, mat);
  }
  function rod(x: number, z: number, lo: number, hi: number, r: number, mat: THREE.Material, n = 12, top = r, open = false) {
    g.add(new THREE.CylinderGeometry(top, r, hi - lo, n, 1, open), mat, [x, (lo + hi) / 2, z]);
  }
  function cove(path: Plan, y: number, width: number, depth: number, mat: THREE.Material) {
    batch(mat).chain(path.map(p => raised(p, y)), width, 4, false, depth);
  }

  // CCB's old blue channel mark on the split crown. A real cut through the
  // circular field reveals the diamond and the opening to the right.
  function emblem(f: Face, size: number) {
    const cut = new THREE.Shape();
    cut.absarc(0, 0, 1, .53, Math.PI * 2 - .09, false);
    cut.lineTo(.485, -.09);
    cut.lineTo(0, -.497);
    cut.lineTo(-.586, 0);
    cut.lineTo(0, .497);
    cut.lineTo(.532, .08);
    cut.closePath();
    for (const [scale, depth, z, mat] of [
      [1.047, .18, 0, m.silver], [1, .055, .175, m.blue],
    ] as const) {
      const r = size * scale / 2;
      const geo = new THREE.ExtrudeGeometry(cut, { depth, bevelEnabled: false, curveSegments: size < 2 ? 10 : 20 });
      onFace(g, f, geo.scale(r, r, size * .42).translate(0, 0, z * size * .42), mat);
    }
  }
  function complete() {
    for (const part of strips.values()) part.flush();
    const group = site.group();
    for (const child of group.children as THREE.Mesh[]) child.geometry.rotateY(-heading);
    return group;
  }
  return { g, font, m, face, strip, plate, rod, cove, batch, emblem, complete };
}
export type FinanceKit = ReturnType<typeof financeKit>;
