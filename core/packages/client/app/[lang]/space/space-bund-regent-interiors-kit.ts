import * as THREE from 'three';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Vec3 } from './space-state';
import { block, type Plan, type Point } from './space-shanghai-block';
import { regentGlass } from './space-shanghai-glass';
import type { Source } from './space-bund-regent-interiors-light';
import { regentFinish } from './space-bund-regent-interiors-finish';

type Material = THREE.Material;
type Role = Parameters<typeof regentFinish>[1];
export const pi = Math.PI;
export const both = [-1, 1] as const;
export function samples<T>(n: number, at: (u: number, i: number) => T) {
  return Array.from({ length: n + 1 }, (_, i) => at(i / n, i));
}
export function oval(rx: number, rz: number, n = 32, x = 0, z = 0) {
  return samples<Point>(n, t => [x + rx * Math.cos(2 * pi * t), z + rz * Math.sin(2 * pi * t)]).slice(0, n);
}

// Metres, Y up. Author each room and each piece of furniture in its own frame.
// The export is still one rigid group containing a single mesh per finish.
export function studio({ g, finish }: ReturnType<typeof block>) {
  const surface = (role: Role, name: string, color: number, light = .29, rough = .68, metal = 0) =>
    regentFinish(finish(name, color, metal, rough, light), role);
  const m = {
    plaster: surface('solid', 'Plaster', 0xf6f0e6, .37),
    washed: surface('solid', 'Pearl panelling', 0xe1cfb5, .34, .51),
    smoke: surface('solid', 'Smoked nickel', 0x403939, .16, .45, .44),
    bronze: surface('metal', 'Aged bronze', 0x735337, .23, .34, .58),
    gold: surface('metal', 'Champagne brass', 0xd1a672, .37, .26, .67),
    silver: surface('metal', 'Polished silver', 0xc4c2b9, .31, .17, .86),
    satin: surface('solid', 'Piano ivory', 0xfffaf2, .39, .24),
    piano: surface('solid', 'Piano black', 0x201d1d, .13, .21, .2),
    ink: surface('solid', 'Ink', 0x171619, .16, .68),
    shell: surface('calacatta', 'Veined marble', 0xf4ece1, .39, .37),
    ruby: surface('rose', 'Rosso Levanto', 0x702927, .35, .25),
    jade: surface('jade', 'Green onyx', 0x7c8863, .35, .24),
    shale: surface('soot', 'Graphite', 0x433d39, .21, .45),
    terrazzo: surface('mosaic', 'Mosaic', 0xf3e2cc, .32, .4),
    lobby: surface('lobby', 'Woven marble', 0xe7dfcf, .32, .35),
    tile: surface('tile', 'Porcelain tile', 0xf1e5d7, .35, .33),
    oak: surface('oak', 'Parquet', 0x8c684e, .28, .47),
    maple: surface('walnut', 'Maple veneer', 0xd9b996, .36, .48),
    walnut: surface('walnut', 'Walnut veneer', 0x684734, .29, .42),
    wenge: surface('walnut', 'Black ash', 0x322b29, .23, .48),
    silk: surface('linen', 'Silk', 0xfaf4eb, .4),
    grey: surface('linen', 'Champagne linen', 0xa69683, .34),
    linen: surface('linen', 'Linen', 0xe6d4b9, .35),
    aqua: surface('velvet', 'Peacock velvet', 0x2b6262, .28),
    ochre: surface('velvet', 'Cinnamon velvet', 0xb05a37, .29),
    cabernet: surface('velvet', 'Port velvet', 0x75242c, .28),
    boucle: surface('cloth', 'Boucle', 0xeee0ca, .35, .9),
    olive: surface('cloth', 'Olive', 0x9c9f6b, .31),
    blossom: surface('floral', 'Jardin', 0xb3c587, .32),
    rug: surface('rug', 'Salon rug', 0x936956, .27, .9),
    river: surface('rings', 'River rug', 0x436863, .29, .94),
    pearl: surface('rings', 'Pearl rug', 0xc0a58b, .29, .95),
    duvet: surface('bed', 'Sateen', 0xf7f6ef, .4, .86),
    panorama: surface('panorama', 'River panorama', 0x171b21, .13, .18, .28),
    inkWash: surface('screen', 'Ink silk screen', 0x302f2e, .3),
    lacquer: surface('lacquer', 'Coromandel', 0x341e1b, .32, .31),
    mirror: surface('mirror', 'Silvering', 0xbcb6ac, .12, .13, .88),
    vanity: surface('vanity', 'Suspended mirrors', 0xbcb6ac, .12, .13, .88),
    spa: surface('spa', 'Round mirrors', 0xbcb6ac, .12, .13, .88),
    frost: surface('frost', 'Fluted glass', 0xd1c8b6, .39, .29, .21),
    garnet: surface('peony', 'Peonies', 0xc12035, .38),
    petal: surface('peony', 'Roses', 0xe23145, .39),
    persian: surface('persian', 'Round carpet', 0x956352, .32, .88),
    pineapple: surface('rind', 'Pineapple', 0xd6a13a, .36, .63),
    leaf: surface('solid', 'Foliage', 0x3d562a, .33),
    tea: surface('solid', 'Tea glass', 0x394c37, .27, .26, .24),
    glow: surface('shade', 'Alabaster', 0xffdda1, .88, .55),
    wick: surface('wick', 'Warm diode', 0xffdfaa, 1.45, .33),
    crystal: surface('crystal', 'Cut crystal', 0xcbd2cd, .41, .133, .55),
    glass: regentGlass(finish('Glazing', 0xc0d2d2, .18, .13, .001)),
  };
  const sources: Source[] = [];
  let frame = new THREE.Matrix4();
  let exposure = 1;
  const up = new THREE.Vector3(0, 1, 0);
  function place(x: number, y: number, z: number, heading: number, build: () => void) {
    const old = frame;
    frame = old.clone().multiply(new THREE.Matrix4().makeRotationY(-heading).setPosition(x, y, z));
    build();
    frame = old;
  }
  function tone(scale: number, build: () => void) {
    const old = exposure;
    exposure *= scale;
    build();
    exposure = old;
  }
  function add(mat: Material, geometry: THREE.BufferGeometry, x = 0, y = 0, z = 0) {
    const uv = geometry.getAttribute('uv');
    if (mat !== m.glass) for (let i = 0; i < uv.count; ++i) uv.setXY(i, exposure, 0);
    geometry.translate(x, y, z).applyMatrix4(frame);
    if (mat === m.wick || mat === m.glow) {
      geometry.computeBoundingBox();
      const bounds = geometry.boundingBox!;
      const size = bounds.getSize(new THREE.Vector3());
      const centre = bounds.getCenter(new THREE.Vector3());
      const axis = size.x > size.z ? 'x' : 'z';
      const count = Math.ceil(Math.max(.1, size[axis]) / .46);
      const power = .027 + .245 * Math.min(.66, Math.max(size.y, size[axis] / count));
      for (let i = 0; i < count; ++i) {
        const { x, y, z } = centre;
        const source = { x, y, z, power };
        source[axis] += size[axis] * ((i+.5)/count - .5);
        sources.push(source);
      }
    }
    g.add(geometry, mat);
  }
  function box(mat: Material, x: number, y: number, z: number,
    width: number, height: number, depth: number, edge = 0, tilt = 0, roll = 0) {
    const step = width * depth > 60 || width + depth + height > 13 ? .38 : .196;
    const grid = (a: number, b: number, c: number) =>
      Math.max(b,c) > .171 && a > .33 ? Math.ceil(a / step) : 1;
    const geo = edge ? new RoundedBoxGeometry(width, height, depth, 1, Math.min(edge, .46 * width, .46 * height, .46 * depth))
      : new THREE.BoxGeometry(width, height, depth, grid(width,height,depth), grid(height,width,depth), grid(depth,width,height));
    if (tilt) geo.rotateX(tilt);
    if (roll) geo.rotateZ(roll);
    add(mat, geo, x, y, z);
  }
  function pane(x: number, y: number, z: number, w: number, h: number, horizontal = false) {
    const geo = new THREE.PlaneGeometry(w, h);
    if (horizontal) geo.rotateX(-pi / 2);
    add(m.glass, geo, x, y, z);
  }
  function rod(mat: Material, a: Vec3, b: Vec3, width: number, depth = width, round = true) {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
    const direction = end.clone().sub(start);
    const len = direction.length();
    const geo = round ? new THREE.CylinderGeometry(width / 2, width / 2, len, 8)
      : new THREE.BoxGeometry(width, len, depth);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, direction.normalize()));
    add(mat, geo, ...start.lerp(end, .5).toArray());
  }
  function tube(mat: Material, path: Vec3[], radius: number, segments = path.length * 2, closed = false) {
    const curve = new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(...p)), closed);
    add(mat, new THREE.TubeGeometry(curve, segments, radius, 6, closed));
  }
  function ring(mat: Material, x: number, y: number, z: number, radius: number, tube: number,
    depth = radius, vertical = false, segments = 32) {
    const geometry = new THREE.TorusGeometry(radius, tube, tube < .013 ? 4 : 6, segments);
    geometry.scale(1, depth / radius, 1);
    if (!vertical) geometry.rotateX(pi / 2);
    add(mat, geometry, x, y, z);
  }
  function disc(mat: Material, x: number, y: number, z: number, radius: number,
    h: number, depth = radius, top = 1, n = 18) {
    if (radius < .055 && n === 18) n = 10;
    else if (radius < .123) n = Math.min(12,n);
    const floor = radius > .59 && h < .128 && top === 1;
    add(mat, new THREE.CylinderGeometry(radius * top, radius, h, n, 1, floor).scale(1, 1, depth / radius), x, y, z);
    if (floor && y > .046) {
      const underside = new THREE.CircleGeometry(radius,n).rotateX(pi/2).scale(1,1,depth/radius);
      add(mat,underside,x,y-h/2,z);
    }
    if (floor) {
      const surface = new THREE.RingGeometry(.09, radius, n, Math.ceil(radius / .162));
      add(mat, surface.rotateX(-pi/2).scale(1, 1, depth/radius), x, y + h/2, z);
      add(mat, new THREE.CircleGeometry(.09, n).rotateX(-pi/2).scale(1, 1, depth/radius), x, y + h/2, z);
    }
  }
  function ball(mat: Material, x: number, y: number, z: number, rx: number,
    ry = rx, rz = rx, n = 12, tilt = 0, roll = 0) {
    const geo = new THREE.SphereGeometry(1, n, Math.max(4, Math.floor(n * .67))).scale(rx, ry, rz);
    if (tilt) geo.rotateX(tilt);
    if (roll) geo.rotateZ(roll);
    add(mat, geo, x, y, z);
  }
  function turn(mat: Material, x: number, y: number, z: number, profile: Point[],
    aspect = 1, n = 24, sweep = 2 * pi, from = 0) {
    const points = profile.map(([r, h]) => new THREE.Vector2(r, h));
    const geometry = new THREE.LatheGeometry(points, n, from, sweep);
    if (aspect !== 1) geometry.scale(1, 1, aspect);
    add(mat, geometry, x, y, z);
  }
  function slab(mat: Material, points: Plan, bottom: number, h: number, holes: Plan[] = []) {
    const path = (p: Plan) => p.map(([x, z]) => new THREE.Vector2(x, -z));
    const profile = new THREE.Shape(path(points));
    profile.holes = holes.map(h => new THREE.Path(path(h)));
    const geometry = new THREE.ExtrudeGeometry(profile, { depth: h, bevelEnabled: false, steps: 1 });
    add(mat, geometry.rotateX(-pi / 2), 0, bottom, 0);
  }
  function deck(mat: Material, points: Plan, y: number, facingUp: boolean, pitch = .43) {
    const facing = facingUp ? -1 : 1;
    const path = points.map(([x,z]) => new THREE.Vector2(x, facing*z));
    const geometry = new THREE.ShapeGeometry(new THREE.Shape(path));
    const region = new TessellateModifier(pitch, 14).modify(geometry);
    add(mat, region.rotateX(facing * pi/2), 0, y, 0);
  }
  // Smooth continuous ribbon. Use the same station parameters for helix walls,
  // elliptical sofa backs and gathered curtains so their edges stay tangent.
  function strip(mat: Material, count: number, edge: (u: number, high: boolean) => Vec3) {
    const position: number[] = [], uv: number[] = [], index: number[] = [];
    for (let i = 0; i <= count; ++i) {
      const a = i * 2;
      position.push(...edge(i / count, false), ...edge(i / count, true));
      uv.push(1, 0, 1, 1);
      if (i) index.push(a - 2, a, a - 1, a - 1, a, a + 1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(index);
    geo.computeVertexNormals();
    add(mat, geo);
  }
  function span(a: Point, b: Point, build: (width: number) => void) {
    const dx = b[0] - a[0], dz = b[1] - a[1];
    place(a[0] + dx / 2, 0, a[1] + dz / 2, Math.atan2(dz, dx), () => build(Math.hypot(dx, dz)));
  }
  function coving(x: number, z: number, y: number, w: number, d: number,
    trim: Material = m.gold, thickness = .028, drop = .025) {
    for (const s of both) {
      box(trim, x, y, z + d * .5 * s, w + thickness, drop, thickness);
      box(trim, x + w * .5 * s, y, z, thickness, drop, d - thickness);
    }
  }
  return { m, sources, add, place, tone, box, rod, tube, ring, ball, disc, pane, turn, slab, deck, strip, span, coving };
}
export type Studio = ReturnType<typeof studio>;
