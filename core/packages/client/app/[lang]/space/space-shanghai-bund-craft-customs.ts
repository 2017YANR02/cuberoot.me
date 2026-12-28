import * as THREE from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { block, localFace, onFace, panel, ribbon, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// East mezzanine of the Customs House. Imaginechina's frontal photograph
// (Shanghai Daily, 2025-09-28) shows two distinct rhythms above the portico.
// The fret pitch and relief depths are estimates fitted to the existing
// 26.3 m ledge in refine_bund_frontages.py. See also customs-junctions.md
// for Acred's oblique view and DvTor8303's 2026-04-17 night photograph.
export const customsHouseCraft: ShanghaiSite = {
  key: 'customsHouseCraft', ways: [], requires: [178407318],
  build(lots, material) {
    // Use the street origin of root/147/5, independent of the clock axis.
    const { g, finish, group } = block('Bund 13 mezzanine', [-1288.8, 1643.9], lots, material);
    g.group.position.y = 0;
    const f = localFace(0, 0, Math.atan2(36.2, 4.2) - Math.PI);
    const stone = heritageFinish(finish('carved granite', 0xbeb39e, .026, .83, .24), 'granite');
    const recess = heritageFinish(finish('carving ground', 0x796c5b, .045, .86, .053), 'granite');
    const edge = heritageFinish(finish('lit arrises', 0xd1bd9d, .031, .77, .68), 'trim');
    const screen = finish('louvre blades', 0xcccac1, .26, .54, .16);
    const box = (x: number, y: number, d: number, w: number, h: number, t: number, m: THREE.Material) =>
      panel(g, f, [w, h, t], [x, y, d], m);
    const carving = (outline: Plan, depth: number) =>
      new THREE.ExtrudeGeometry(new THREE.Shape(outline.map(p => new THREE.Vector2(...p))),
        { depth, bevelEnabled: false });

    // Bridge both existing courses (out 0.67 and 0.91) back to the wall
    // at 0.16. Leaving the back hollow would show daylight at the ends.
    box(0, 10.903, .534, 26.19, .421, .797, recess);
    box(0, 10.718, .794, 26.25, .076, .355, stone);
    box(0, 11.133, .932, 26.29, .081, .151, edge);
    const pitch = 26.07 / 66;
    const key = carving([
      [0, 0], [.14, 0], [.14, .84], [.83, .84], [.83, .28], [.47, .28], [.47, .43],
      [.69, .43], [.69, .69], [.28, .69], [.28, .13], [.98, .13], [.98, 1], [0, 1],
    ], .054).scale(pitch, .347, 1);
    for (let i = 0; i < 66; i++) {
      onFace(g, f, key.clone().translate((i - 33) * pitch, 10.752, .921), stone);
    }
    key.dispose();

    // Twenty upright palmettes carry nineteen sagging festoons. Vary the
    // section along each curve so the bindings catch light at an oblique angle.
    const tablet = carving([
      [-.105, 0], [.105, 0], [.182, .091], [.182, .49], [.126, .565],
      [-.126, .565], [-.182, .49], [-.182, .091],
    ], .226);
    const spacing = 25.72 / 19;
    for (let i = 0; i <= 19; i++) {
      const x = (i - 9.5) * spacing;
      onFace(g, f, tablet.clone().translate(x, 11.196, .733), recess);
      for (let j = -2; j <= 2; j++) {
        const leaf = new THREE.OctahedronGeometry(1).scale(.043, .208 - .018 * Math.abs(j), .061);
        onFace(g, f, leaf.rotateZ(-j * .209).translate(x + .056 * j, 11.496, .956), stone);
      }
      box(x, 11.287, .963, .18, .058, .079, edge);
      if (i === 19) break;
      const rail = (k: number) => Array.from({ length: 13 }, (_, j) => {
        const t = j / 12, angle = k * Math.PI / 3;
        const radius = j % 3 === 0 ? .082 : .111;
        return f(x + .137 + (spacing - .274) * t,
          11.445 - .46 * t * (1 - t) + radius * Math.sin(angle), .827 - radius * Math.cos(angle));
      });
      let a = rail(0);
      for (let k = 1; k <= 6; k++) {
        const b = rail(k);
        ribbon(g, a, b, k === 2 ? edge : stone);
        a = b;
      }
    }
    tablet.dispose();

    // Six pale screens sit behind the carved crest, over solid piers
    // between the five central window bands. Leave the seven sashes clear.
    for (const sign of [-1, 1]) {
      for (const axis of [2.4, 7.2, 11.96]) {
        const x = sign * axis;
        box(x, 11.784, .372, 1.078, 1.142, .382, recess);
        for (const s of [-1, 1]) box(x + s * .554, 11.788, .422, .048, 1.152, .491, screen);
        for (let j = 0; j < 9; j++) {
          const blade = new THREE.BoxGeometry(1.071, .052, .138).rotateX(.426);
          onFace(g, f, blade.translate(x, 11.295 + j * .129, .595), screen);
        }
      }
      // Shallow rectangular stone panels flank the five mezzanine bays.
      const x = sign * 12.064;
      for (const s of [-1, 1]) {
        box(x + s * .931, 8.935, .197, .076, 2.308, .122, stone);
        box(x, 8.935 + s * 1.118, .214, 1.808, .072, .103, stone);
      }
    }
    return group();
  },
};
