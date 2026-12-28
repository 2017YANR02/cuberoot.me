import * as THREE from 'three';
import { block, localFace, onFace, panel, type Face } from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { printFace } from './space-shanghai-white-magnolia-kit';

// KKAA's western brick screen and shopfronts, https://kkaa.co.jp/project/mifa-1862-shipyard/?language=en
// The owner's exterior and plaque photographs show the glass overhang, the
// ceramic MIFA sign and two plates at right angles. Their scale and placement
// are estimates from the existing SH1862 end beams and the north door reveal.
export const shipyardFacade: ShanghaiSite = {
  key: 'mifaWestCanopy',
  ways: [],
  requires: [166110060],
  build(lots, material, font) {
    // SH1862 uses metres from the L104 window. West is -X, inland is +Z.
    const { g, finish, group } = block('MIFA 1862 west canopy and gate', [1031.18531, 753.48724], lots, material);
    g.group.position.y = 3;
    const iron = finish('black steel', 0x222429, .48, .41, .061);
    const alloy = finish('glazing shoes', 0x8c9593, .57, .31, .048);
    const glass = architecturalGlass(finish('canopy glass', 0x84afab, .11, .22, .005));
    const opal = finish('warm diffusers', 0xffe1ac, .07, .34, .78);
    const chalk = finish('ivory ceramic', 0xe1dfd4, .08, .49, .158);
    const clay = finish('fired clay', 0xcf713f, .04, .76, .093);
    const brass = finish('address plate', 0xdfad54, .53, .35, .162);
    const west = 113.385;
    const wall = localFace(-west, 0, Math.PI / 2);

    // SH1862 04 has a continuous 5.31 m beam beneath two barrel roofs.
    // Keep its two different structural pitches at the change of roof.
    for (const [start, span, count] of [[-1.8, 30.38, 15], [28.58, 14.85, 7]]) {
      const pitch = span / count;
      for (let i = 0; i <= count; i++) {
        const u = start + i * pitch;
        if (i < count) {
          const pane = new THREE.PlaneGeometry(pitch - .016, 2.26);
          pane.rotateX(-Math.PI / 2).translate(u + pitch / 2, 5.316, 1.256);
          onFace(g, wall, pane, glass);
          panel(g, wall, [pitch - .021, .031, .022], [u + pitch / 2, 5.314, 2.386], alloy);
          panel(g, wall, [pitch - .29, .027, .043], [u + pitch / 2, 5.221, .094], opal);
        }
        if (start > 0 && i === 0) continue;
        // Taper the web between the end plate and the outer fixing.
        const profile = new THREE.Shape();
        profile.moveTo(.12, 4.987);
        profile.lineTo(.12, 5.278);
        profile.lineTo(2.264, 5.278);
        profile.lineTo(2.264, 5.214);
        profile.closePath();
        const rib = new THREE.ExtrudeGeometry(profile, { depth: .048, bevelEnabled: false });
        onFace(g, wall, rib.rotateY(-Math.PI / 2).translate(u + .024, 0, 0), iron);
        panel(g, wall, [.138, .037, 2.189], [u, 5.286, 1.198], iron);
        panel(g, wall, [.219, .329, .072], [u, 5.129, .134], iron);
        for (const d of [.321, 2.19]) {
          panel(g, wall, [.17, .047, .118], [u, 5.326, d], alloy);
        }
      }
    }

    const caption = (face: Face, text: string, x: number, y: number, d: number,
      width: number, height: number, ink: THREE.Material, vertical = false) => {
      const print = printFace(font, text, width, height);
      if (vertical) print.rotateZ(Math.PI / 2);
      onFace(g, face, print.translate(x, y, d), ink);
    };

    // The existing concrete sill ends 355 mm past the brick plane.
    // Set the cabinet between two posts, with its full plinth on the sill.
    const station = -1.8 + 4.5 * 30.38 / 15;
    panel(g, wall, [.9, .116, .684], [station, .159, -.085], iron);
    panel(g, wall, [.963, 1.934, .74], [station, 1.172, -.085], iron);
    const side = localFace(-west + .085, station - .4815, Math.PI);
    panel(g, side, [.682, 1.565, .017], [0, 1.26, .006], alloy);
    panel(g, side, [.604, 1.492, .015], [0, 1.26, .019], iron);
    caption(side, 'MIFA 1862', 0, 1.26, .03, 1.183, .125, chalk, true);
    caption(side, 'MIFA 1862', 0, .337, .004, .57, .09, chalk);
    onFace(g, wall, new THREE.TorusGeometry(.184, .033, 6, 28).translate(station, 1.401, .312), iron);
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      const x = station + .184 * Math.cos(a), y = 1.401 + .184 * Math.sin(a);
      g.beam(wall(x, y, .34), wall(x, y, .35), .021, chalk, .021, true);
    }
    const mosaic = [
      [chalk, alloy, clay, clay], [clay, alloy, chalk, clay],
      [undefined, clay, clay], [clay, alloy, clay, clay],
    ];
    for (const [col, stack] of mosaic.entries()) {
      for (let row = 0; row < stack.length; row++) {
        const tile = stack[row];
        if (!tile) continue;
        panel(g, wall, [.182, .093, .04],
          [station + (col - 1.5) * .202, .375 + row * .118 + (col === 1 ? .066 : 0), .302], tile);
      }
    }

    // The east jamb of the double-height opening is 60 mm outside the
    // interior lining. Keep the centre clear for the existing open leaf.
    const jamb = 66.3462763242 - .06;
    const address = localFace(-jamb + .441, -1.8, Math.PI);
    const plaque = localFace(-jamb, -1.154, Math.PI / 2);
    panel(g, address, [.793, .493, .048], [0, 2.016, .02], brass);
    caption(address, '滨江大道', 0, 2.135, .048, .469, .105, iron);
    caption(address, '1777号', 0, 1.936, .048, .614, .153, iron);
    panel(g, plaque, [.981, .566, .035], [0, 1.911, .014], chalk);
    caption(plaque, '浦东新区文物保护点', 0, 2.096, .035, .685, .049, iron);
    panel(g, plaque, [.864, .005, .006], [0, 2.053, .033], iron);
    caption(plaque, '祥生船', -.153, 1.931, .035, .277, .084, iron);
    caption(plaque, '旧址', .202, 1.931, .035, .178, .084, iron);
    // The city font subset lacks 厂. Draw its two strokes at the same cap height.
    panel(g, plaque, [.076, .009, .006], [.05, 1.966, .033], iron);
    g.beam(plaque(.018, 1.966, .034), plaque(.009, 1.892, .034), .009, iron, .005);
    caption(plaque, 'Former Site of Xiangsheng Shipyard', 0, 1.805, .035, .674, .031, iron);
    for (const x of [-.451, .451]) for (const y of [1.668, 2.154]) {
      g.beam(plaque(x, y, .028), plaque(x, y, .042), .023, brass, .023, true);
    }

    const result = group();
    for (const child of result.children as THREE.Mesh[]) {
      child.geometry.rotateY(Math.PI - 3.14059812383);
      child.geometry.computeBoundingSphere();
    }
    return result;
  },
};
