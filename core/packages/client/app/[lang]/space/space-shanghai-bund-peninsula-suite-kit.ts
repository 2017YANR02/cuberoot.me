import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { studio, both, pi } from './space-bund-regent-interiors-kit';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { type block, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';

export { both, pi };
export type Mat = THREE.Material;
export type Suite = ReturnType<typeof fittings>;

export function fittings(site: ReturnType<typeof block>) {
  // Use the existing light-aware finishes. The two UV channels carry the
  // ambient and local lamp contribution through the Blender import.
  const kit = studio(site);
  const { add, place, m: base } = kit;
  const surface = (role: Parameters<typeof regentFinish>[1], name: string, colour: number,
    emission = .36, rough = .53, metal = .04) =>
    regentFinish(site.finish(name, colour, metal, rough, emission), role);
  const m = {
    ivory: base.plaster,
    plaster: surface('solid', 'Champagne mouldings', 0xe3cdb0, .43, .53),
    brass: surface('metal', 'Gilded trim', 0xdab07a, .52, .26, .51),
    bronze: surface('metal', 'Bronze frames', 0x835931, .35, .33, .59),
    nickel: surface('metal', 'Satin nickel', 0xd7d2c8, .47, .23, .57),
    nero: surface('calacatta', 'Saint Laurent marble', 0x62595a, .42, .249, .09),
    marble: base.shell,
    tile: base.tile,
    parquet: base.oak,
    walnut: surface('walnut', 'Ribbon mahogany', 0x76422e, .39, .34, .09),
    macassar: surface('walnut', 'Striped ebony', 0x422b25, .35, .29, .12),
    lacquer: base.piano,
    china: base.satin,
    linen: base.duvet,
    flax: surface('linen', 'Champagne damask', 0xd2b696, .37, .76),
    plum: surface('velvet', 'Mulberry velvet', 0x723956, .39, .77),
    veil: surface('linen', 'Pleated organza', 0xf2e5d2, .43, .81),
    carpet: surface('cloth', 'Oyster cut pile', 0xc4aa90, .34, .91),
    rug: surface('rings', 'Aubergine carpet', 0x855966, .36, .9),
    green: base.leaf, flower: base.garnet,
    shade: base.glow, lamp: base.wick, crystal: base.crystal,
    clear: base.glass, mirror: surface('mirror', 'Tinted glass', 0xc1b8ab, .58, .135, .29), spa: base.spa,
    water: site.finish('Whirlpool water', 0x90aca7, .28, .162, .087),
  };
  // Trim and cutlery need few vertices. Large surfaces receive an explicit
  // sampling grid for indirect light, especially behind the silk drapes.
  function box(mat: Mat, x: number, y: number, z: number, w: number, h: number, d: number,
    radius = 0, pitch = 0, tilt = 0, roll = 0) {
    const n = (size: number) => pitch ? Math.ceil(size / pitch) : 1;
    const shape = radius
      ? new RoundedBoxGeometry(w, h, d, 1, Math.min(radius, .46 * w, .46 * h, .46 * d))
      : new THREE.BoxGeometry(w, h, d, n(w), n(h), n(d));
    if (tilt) shape.rotateX(tilt);
    if (roll) shape.rotateZ(roll);
    add(mat, shape, x, y, z);
  }
  function disc(mat: Mat, x: number, y: number, z: number, r: number, h: number, depth = r, top = 1, steps = 10) {
    const shape = new THREE.CylinderGeometry(top * r, r, h, steps).scale(1, 1, depth / r);
    add(mat, shape, x, y, z);
  }
  function plane(mat: Mat, x: number, y: number, z: number, w: number, d: number, pitch = .45, up = true) {
    const geom = new THREE.PlaneGeometry(w, d, Math.ceil(w / pitch), Math.ceil(d / pitch));
    add(mat, geom.rotateX(up ? -pi / 2 : pi / 2), x, y, z);
  }
  function border(mat: Mat, x: number, y: number, z: number, w: number, h: number, rail: number, d: number) {
    for (const s of both) {
      box(mat, x, y + s * (h - rail) * .5, z, w, rail, d);
      box(mat, x + s * (w - rail) * .5, y, z, rail, h - 2 * rail, d);
    }
  }
  function inset(x: number, y: number, z: number, w: number, h: number, mat = m.walnut, rail = m.brass) {
    box(mat, x, y, z, w, h, .028, 0, .54);
    border(rail, x, y, z + .018, w - .087, h - .087, .012, .012);
  }
  function coving(x: number, z: number, y: number, w: number, d: number, mat: Mat = m.brass, strip = .028, drop = .025) {
    for (const s of both) {
      box(mat, x, y, z + s * d * .5, w + strip, drop, strip);
      box(mat, x + s * w * .5, y, z, strip, drop, d - strip);
    }
  }
  function floorBand(mat: Mat, x: number, y: number, z: number, w: number, d: number, strip: number) {
    for (const s of both) {
      box(mat, x, y, z + s * (d - strip) * .5, w, .004, strip);
      box(mat, x + s * (w - strip) * .5, y, z, strip, .004, d - 2 * strip);
    }
  }
  function frame(x: number, z: number, yaw: number, render: () => void) {
    place(x, 0, z, yaw, render);
  }
  function arc(mat: Mat, x: number, y: number, z: number, r: number, t: number, n = 16) {
    add(mat, new THREE.RingGeometry(r - t, r, n, 1, 0, pi), x, y, z);
  }
  function leaf(at: Vec3, rx: number, ry: number, rz: number, mat: Mat, tilt = 0, roll = 0) {
    const shape = new THREE.IcosahedronGeometry(1, 0);
    shape.setAttribute('normal', shape.attributes.position.clone());
    add(mat, shape.scale(rx, ry, rz).rotateX(tilt).rotateZ(roll), ...at);
  }
  function light(x: number, z: number, y = 3.34) {
    disc(m.bronze, x, y - .009, z, .055, .018, .055, 1, 8);
    disc(m.lamp, x, y - .02, z, .037, .007, .037, 1, 8);
  }
  // Centred door jambs support real openings. Side rooms share the exposed
  // wall thickness, rather than occupying separate disconnected room boxes.
  function partition(a: Point, b: Point, high: number, holes: number[][] = [], finish: Mat = m.ivory) {
    kit.span(a, b, w => {
      let left = -w / 2;
      // Run the head course across every jamb in one piece. This keeps
      // daylight from leaking through the top of a subdivided wall.
      const head = holes.length ? Math.max(...holes.map(([, , h = 2.52]) => h)) + .042 : high;
      if (head < high) {
        box(finish, 0, (high + head) / 2, 0, w, high - head, .128, 0, .89);
        for (const s of both) box(m.plaster, 0, head, s * .067, w - .003, .047, .029);
      }
      function panel(l: number, r: number, bottom: number) {
        if (r <= l + .001) return;
        box(finish, (l + r) / 2, (bottom + head) * .5, 0, r - l, head - bottom, .128, 0, .89);
        if (bottom === 0) for (const s of both) {
          box(m.macassar, (l + r) / 2, .067, s * .076, r - l, .135, .036);
          box(m.brass, (l + r) / 2, .141, s * .077, r - l, .013, .039);
        }
      }
      for (const [centre, width, h = 2.52] of holes) {
        const l = centre - w / 2 - width / 2, r = l + width;
        panel(left, l, 0);
        panel(l, r, h);
        for (const s of both) {
          box(m.macassar, centre - w / 2 + s * (width * .5 - .029), h * .5, 0, .066, h, .192);
          box(m.brass, centre - w / 2 + s * (width * .5 - .010), h * .5, 0, .017, h, .207);
        }
        box(m.macassar, centre - w / 2, h, 0, width + .132, .12, .202);
        box(m.brass, centre - w / 2, h - .054, 0, width + .109, .017, .215);
        box(m.brass, centre - w / 2, .007, 0, width - .074, .012, .133);
        left = r;
      }
      panel(left, w / 2, 0);
    });
  }
  return { ...kit, m, box, disc, plane, border, inset, coving, floorBand, frame, arc, leaf, light, partition };
}
