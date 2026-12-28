import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { consulateFinish } from './space-bund-consulate-finish';
import { heritageFinish } from './space-bund-heritage-finish';
import { between, block, front, length, onFace, panel, ribbon, type Face, type Lot, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass } from './space-shanghai-glass';
import type { Vec3 } from './space-state';

export type Council = ReturnType<typeof councilKit>;
export type Mat = THREE.Material;
export const sides = [-1, 1] as const;
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);

export function councilKit(lots: Lot, material: MaterialFactory, font: Font) {
  const lot = lots.get('way/11636796')!;
  const [a, b] = lot.points;
  const { g, outline, finish, group: assemble } = block('Associate Mission', between(a, b, .5), lots, material);
  g.group.position.y = -.44;
  const plan = outline(11636796);
  const east = front(plan[0], plan[1]);
  const west = front(plan[2], plan[3]);
  const half = length(a, b) / 2;
  const pitch = 4.41;
  const joint = pitch * 3.5;
  const wing = half - joint;
  const apron = -.178;

  const stone = heritageFinish(finish('Shanghai plaster', 0xbeb3a1, .021, .89, .052), 'granite');
  const lintel = heritageFinish(finish('lime mouldings', 0xd1c4ad, .025, .81, .065), 'trim');
  const reveals = heritageFinish(finish('deep reveals', 0x796f61, .027, .91, .035), 'trim');
  const shaft = heritageFinish(finish('paired portico shafts', 0xbfb09a, .031, .78, .071), 'column');
  const plinth = heritageFinish(finish('granite steps', 0x9d9588, .023, .89, .049), 'granite');
  const coursed = heritageFinish(finish('rustication', 0xb1a99c, .021, .88, .056), 'ashlar');
  const brick = heritageFinish(finish('grey stock brick', 0x706e6c, .019, .92, .039), 'brick');
  const ink = heritageFinish(finish('black steel', 0x302e2b, .28, .48, .025), 'bronze');
  const pewter = heritageFinish(finish('weathered zinc', 0x6c6b65, .38, .52, .029), 'bronze');
  const bronze = heritageFinish(finish('cast inscription', 0x624930, .47, .46, .059), 'bronze');
  const brass = heritageFinish(finish('polished brass', 0xb88d4f, .49, .36, .16), 'bronze');
  const clear = architecturalGlass(finish('shop glazing', 0x789199, .064, .153, .005));
  const glass = [
    heritageFinish(finish('office glass', 0x47525b, .132, .29, .037), 'window'),
    heritageFinish(finish('drawn blinds', 0x808585, .126, .33, .053), 'window'),
    heritageFinish(finish('west sky', 0x29353b, .156, .31, .022), 'window'),
    heritageFinish(finish('evening windows', 0x5b5144, .138, .37, .49), 'window'),
  ];
  const storefront = heritageFinish(finish('shopfront reflections', 0x4a433a, .11, .34, .36), 'display');
  const opal = heritageFinish(finish('ribbed transoms', 0x93866a, .07, .46, .57), 'display');
  const joinery = heritageFinish(finish('oak joinery', 0x89583e, .11, .65, .15), 'wood');
  const light = finish('warm fittings', 0xffdfa5, .04, .39, 1.68);
  const chalk = finish('ivory canvas', 0xefe4ce, .04, .78, .22);
  const canvas = finish('navy awning', 0x252830, .026, .91, .04);
  const orange = finish('tangerine silk', 0xc76521, .015, .83, .15);
  const leaf = consulateFinish(finish('balcony planting', 0x43582d, .013, .91, .083), 'hedge');
  const paleLeaf = consulateFinish(finish('trailing shoots', 0x7c9044, .014, .82, .09), 'hedge');
  leaf.side = paleLeaf.side = THREE.DoubleSide;

  const box = (f: Face, x: number, y: number, z: number, w: number, h: number, d: number, m: Mat) =>
    panel(g, f, [w, h, d], [x, y, z], m);
  const slab = (x: number, y: number, z: number, w: number, h: number, d: number, m: Mat) =>
    box(east, x, y, z, w, h, d, m);
  const strip = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, m: Mat) => ribbon(g, [a, d], [b, c], m);
  const plane = (f: Face, x0: number, x1: number, y0: number, y1: number, z: number, m: Mat) =>
    strip(f(x0, y0, z), f(x1, y0, z), f(x1, y1, z), f(x0, y1, z), m);
  const rod = (a: Vec3, b: Vec3, w: number, m: Mat) => g.beam(east(...a), east(...b), w, m, w, true);
  const turned = (x: number, y: number, z: number, profile: Point[], m: Mat, n = 16) =>
    g.add(new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), n), m, east(x, y, z));
  const section = (f: Face, pts: Point[], z: number, d: number, m: Mat) => {
    const shape = new THREE.Shape(pts.map(p => new THREE.Vector2(...p)));
    onFace(g, f, new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false }).translate(0, 0, z), m);
  };
  // Printed shop marks sit flush and use the original advances in
  // the Shanghai sign font. The cast letters use wordmark in the portico.
  function print(f: Face, text: string, at: Vec3, width: number, height: number, m: Mat, skew = 0) {
    const geo = new THREE.ShapeGeometry(font.generateShapes(text, 1), height < .07 ? 1 : 2);
    geo.computeBoundingBox();
    const sz = geo.boundingBox!.getSize(new THREE.Vector3());
    geo.center().scale(width / sz.x, height / sz.y, 1);
    // At plaque scale the last sample of a rounded stroke can fall
    // exactly on a tangent. Exclude its sliver before welding for export.
    const points = geo.getAttribute('position'), ids = geo.getIndex()!;
    const tris: number[] = [];
    for (let i = 0; i < ids.count; i += 3) {
      const a = ids.getX(i), b = ids.getX(i + 1), c = ids.getX(i + 2);
      const twiceArea = (points.getX(b) - points.getX(a)) * (points.getY(c) - points.getY(a))
        - (points.getX(c) - points.getX(a)) * (points.getY(b) - points.getY(a));
      if (Math.abs(twiceArea) > 1e-8) tris.push(a, b, c);
    }
    geo.setIndex(tris);
    if (skew) geo.applyMatrix4(new THREE.Matrix4().makeShear(0, 0, skew, 0, 0, 0));
    onFace(g, f, geo.translate(...at), m);
  }

  // A cut opening has four returns. Keeping brick and plaster off the glass
  // plane gives the upper jambs real depth when seen from directly below.
  function reveal(f: Face, x0: number, x1: number, y0: number, y1: number, z: number, back: number, m: Mat) {
    const rim = (d: number) => [
      f(x0, y0, d), f(x1, y0, d), f(x1, y1, d), f(x0, y1, d), f(x0, y0, d),
    ];
    ribbon(g, rim(back), rim(z), m);
  }

  function sash(f: Face, x: number, sill: number, head: number, w: number, z: number,
    pane: Mat, style: 'steel' | 'upper' | 'yard' | 'dining') {
    const y = (sill + head) * .5;
    const h = head - sill;
    const d = style === 'yard' ? .138 : .203;
    const x0 = x - w / 2, x1 = x + w / 2;
    const bar = style === 'upper' ? head - .51 : head - .57;
    reveal(f, x0, x1, sill, head, z, z - d - .048, reveals);
    box(f, x, y, z - d - .041, w + .022, h + .016, .046, pane);
    const frameZ = z - d;
    for (const t of sides) {
      box(f, x + t * (w / 2 - .026), y, frameZ, .058, h + .018, .091, ink);
      box(f, x, y + t * (h / 2 - .032), frameZ + .014, w - .09, .068, .079, ink);
    }
    box(f, x, bar, frameZ + .009, w - .094, .065, .081, ink);
    box(f, x, (sill + bar) * .5, frameZ + .018, .061, bar - sill - .06, .068, ink);
    if (style === 'steel') {
      // Short catches and the half-lowered upper blinds seen in the
      // photographs are inside the transom, clear of the steel frame.
      const variation = Math.sin(x * 43 + sill * 7);
      if (variation > -.31) {
        const shade = .211 + .34 * variation;
        box(f, x, head - shade / 2, frameZ - .004, w - .093, shade, .016, glass[1]);
      }
      if (sill < 11) {
        for (const t of sides) box(f, x + t * .075, sill + .63, frameZ + .061, .087, .031, .043, pewter);
      }
    }
    if (style === 'upper') {
      box(f, x, head - .264, frameZ + .019, w - .095, .033, .055, ink);
      for (const t of sides) box(f, x + t * w * .194, head - .255, frameZ + .027, .027, .43, .052, ink);
    }
    if (style !== 'dining') {
      box(f, x, sill - .054, z - .022, w + .167, .112, .335, style === 'yard' ? plinth : stone);
      if (style !== 'yard') box(f, x, sill - .119, z + .042, w + .09, .038, .113, reveals);
    }
  }

  const lights = [1, 0, 0, 2, 3, 0, 1, 0, 2, 1, 3, 0, 2, 0, 3, 1, 0, 0, 2, 1, 0, 3, 0];
  function storeys(f: Face, left: number, right: number, z: number, xs: number[],
    kind: 'centre' | 'wing' | 'rear' | 'south' | 'north', top: number) {
    const frontWall = kind === 'centre' || kind === 'wing';
    const dressed = kind === 'wing';
    const panelMat = dressed ? stone : brick;
    const count = dressed || kind === 'south' || kind === 'north' ? 5 : 4;
    const width = dressed ? 1.302 : frontWall ? 1.225 : 1.123;
    let low = 5.91;
    for (const floor of range(count)) {
      const sill = 6.62 + floor * 3.85 + (floor === 4 ? .28 : 0);
      const head = sill + (floor === 4 ? 2.07 : 2.54);
      plane(f, left, right, low, sill, z, panelMat);
      let last = left;
      xs.forEach((x, i) => {
        plane(f, last, x - width / 2, sill, head, z, panelMat);
        const index = (floor * 7 + i * 3 + (dressed ? 2 : 0) + (left > 0 ? 8 : 1)) % lights.length;
        const pane = glass[lights[index]];
        sash(f, x, sill, head, width, z, pane, !frontWall ? 'yard' : floor === 4 ? 'upper' : 'steel');
        if (kind === 'centre') {
          const count = 14, dx = (width + .072) / count;
          // Soldier course over each opening. The shader's running bond
          // continues over the remaining area of the brick spandrel.
          box(f, x, head + .074, z + .004, width + .077, .159, .042, stone);
          for (const j of range(count)) {
            const u = x + (j - count * .5) * dx;
            plane(f, u + .004, u + dx - .005, head + .004, head + .143, z + .035,
              (i * 3 + j + floor) % 5 === 0 ? plinth : reveals);
          }
        }
        last = x + width / 2;
      });
      plane(f, last, right, sill, head, z, panelMat);
      low = head;
    }
    plane(f, left, right, low, top, z, panelMat);
  }

  // Chamfered courses continue around the opening, exposing narrow
  // unpainted grooves at the returns of the stone piers on both streets.
  function pier(f: Face, x: number, width: number, z: number) {
    box(f, x, 2.835, z - .25, width - .033, 4.589, .327, reveals);
    const rise = .455;
    for (const j of range(10)) {
      const y = .588 + (j + .5) * rise;
      box(f, x, y, z - .115, width, rise - .021, .23, stone);
      strip(f(x - width / 2, y - .2275, z - .026), f(x + width / 2, y - .2275, z - .026),
        f(x + width / 2, y - .217, z), f(x - width / 2, y - .217, z), plinth);
    }
  }

  // Share one batch per leaf colour between the window boxes and the
  // courtyard beds. Each blade folds along its centre vein.
  const foliage = [leaf, paleLeaf].map(material => ({
    material, xyz: [] as number[], uv: [] as number[], index: [] as number[],
  }));
  function frond(f: Face, u: number, y: number, z: number, angle: number,
    reach: number, lift: number, width: number, pale: boolean) {
    const { xyz, uv, index } = foliage[pale ? 1 : 0];
    const i = xyz.length / 3;
    const s = Math.sin(angle), c = Math.cos(angle);
    const p = (d: number, h: number, w = 0) => xyz.push(...f(u + s * d + c * w, y + h, z + c * d - s * w));
    p(0, 0);
    p(reach * .45, lift * .58 + width * .7, -width);
    p(reach * .47, lift * .58 + width * 1.45);
    p(reach * .48, lift * .58 + width * .73, width * .86);
    p(reach, lift);
    uv.push(.5, 0, 0, .47, .5, .47, 1, .47, .5, 1);
    index.push(i, i + 1, i + 2, i + 2, i + 1, i + 4, i, i + 2, i + 3, i + 3, i + 2, i + 4);
  }

  function planting(x: number, y: number, z: number, width: number, seed: number) {
    let state = seed;
    const unit = () => ((state = Math.imul(state, 1664525) + 1013904223 | 0) >>> 0) / 4294967296;
    slab(x, y - .142, z - .14, width, .284, .273, bronze);
    for (let u = -.46 * width; u < .478 * width; u += .071 + unit() * .067) {
      const h = .205 + .238 * unit(), v = .096 * unit();
      const px = x + u;
      const twig = [px + .11 * unit(), y + h, z + v] as Vec3;
      g.beam(east(px, y - .071, z - .105), east(...twig), .018, leaf);
      const length = .144 + unit() * .132;
      for (const j of range(5)) {
        const angle = j * 2.39 + u * .63;
        const t = Math.max(0, 1 - .053 * j / (h + .071));
        const dx = px + (twig[0] - px) * t;
        const dz = z - .105 + (v + .105) * t;
        frond(east, dx, twig[1] - .053 * j, dz, angle, length * (.66 + .29 * unit()),
          .076 - .197 * unit(), .053, unit() < .34);
      }
      if (unit() < .27) {
        const bud = new THREE.IcosahedronGeometry(.042 + .024 * unit());
        g.add(bud, unit() < .42 ? chalk : orange, east(twig[0], twig[1] + .02, twig[2]));
      }
    }
  }

  function group() {
    for (const { material, xyz, uv, index } of foliage) {
      const blades = new THREE.BufferGeometry();
      blades.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
      blades.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      blades.setIndex(index);
      blades.computeVertexNormals();
      g.add(blades, material);
    }
    return assemble();
  }

  return {
    g, group, finish, font, plan, east, west, half, pitch, joint, wing, apron,
    box, slab, strip, plane, rod, turned, section, reveal, sash, storeys, print, pier, planting, frond,
    stone, lintel, reveals, shaft, plinth, coursed, brick, ink, pewter, bronze, brass, clear, glass,
    storefront, opal, joinery, light, chalk, canvas, orange, leaf,
  };
}
