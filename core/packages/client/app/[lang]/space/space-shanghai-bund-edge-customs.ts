import * as THREE from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { block, localFace, onFace, panel, planPoint } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Customs House, Bund 13. Shanghai Daily's 28 September 2025 front view
// shows staggered dressed stones on both ends of the portico, a narrow
// outer pilaster, and a dark drip below the cap. Depths and course heights
// are fitted to the existing 25.939 m cornice, not survey dimensions.
export const customsEdge: ShanghaiSite = {
  key: 'customsEdge', ways: [], requires: [178407318],
  build(lots, material) {
    const { g, finish, group } = block('Bund 13 portico returns', [-1288.8, 1643.9], lots, material);
    g.group.position.y = 0;
    const f = localFace(0, 0, Math.atan2(36.2, 4.2) - Math.PI);
    const pale = heritageFinish(finish('dressed corner blocks', 0xc7baa5, .023, .79, .18), 'granite');
    const sand = heritageFinish(finish('warm bedding stone', 0xbcae99, .029, .83, .13), 'granite');
    const trim = heritageFinish(finish('portico cap', 0xd0c3ae, .033, .74, .38), 'trim');
    const shadow = heritageFinish(finish('undercut', 0x7c705f, .032, .82, .055), 'granite');
    const bronze = heritageFinish(finish('flashing', 0x625648, .4, .49, .101), 'bronze');
    const box = (x: number, y: number, d: number, w: number, h: number, t: number, m: THREE.Material) =>
      panel(g, f, [w, h, t], [x, y, d], m);

    // A continuous hooked drip runs round the two exposed ends of the
    // entablature. The top of the coping stops below the 7.55 m window sills.
    const lip = (w: number, edge: number, t: number, bottom: number, h: number, m: THREE.Material) => {
      g.extrude({ points: [
        planPoint(f, -w, .292), planPoint(f, -w, edge), planPoint(f, w, edge),
        planPoint(f, w, .292), planPoint(f, w - t, .292), planPoint(f, w - t, edge - t),
        planPoint(f, -w + t, edge - t), planPoint(f, -w + t, .292),
      ] }, bottom, h, m);
    };
    lip(12.905, 1.298, .107, 7.286, .067, shadow);
    lip(12.989, 1.428, .089, 7.331, .058, trim);
    lip(13.012, 1.455, .086, 7.418, .039, bronze);
    const pitch = 26.08 / 14;
    for (let i = 0; i < 14; i++) {
      const x = (i - 6.5) * pitch;
      box(x, 7.475, 1.055, pitch - .009, .052, .842, trim);
      box(x, 7.505, 1.364, pitch - .017, .025, .168, bronze);
      for (const s of [-1, 1]) {
        box(x + s * .821, 7.512, 1.371, .041, .035, .201, sand);
      }
    }

    for (const s of [-1, 1]) {
      // Joint lines wrap the projecting end piers between the deep
      // architrave and the stepped plinth. The first stone is behind the
      // original anta. Keep its 9.625 m inner edge free for the side gate.
      const course = (a: number, b: number, y: number, h: number, d: number, m: THREE.Material) => {
        const w = (b - a) / 2 - .017, v = h / 2 - .017;
        const face = new THREE.Shape([
          new THREE.Vector2(-w, -v), new THREE.Vector2(w, -v),
          new THREE.Vector2(w, v), new THREE.Vector2(-w, v),
        ]);
        const slab = new THREE.ExtrudeGeometry(face, {
          depth: d - .719, bevelThickness: .009, bevelSize: .012, bevelSegments: 1,
        });
        onFace(g, f, slab.translate(s * (a + b) / 2, y, .719), m);
      };
      for (let j = 0; j < 10; j++) {
        const y = .552 + (j + .5) * .514;
        const split = j % 2 === 0 ? 11.087 : 11.733;
        course(10.472, split, y, .514, .782, j % 3 === 0 ? sand : pale);
        course(split, 12.188, y, .514, .778, j % 3 === 2 ? sand : pale);
        course(12.188, 12.709, y, .514, .901, pale);
        // Return the outside edge to the adjacent rough-cut wing.
        box(s * 12.719, y, .608, .078, .497, .531, sand);
        box(s * 12.194, y, .858, .038, .498, .132, trim);
      }
      // The heavy bottom course projects towards the river only, clear
      // of the top step and the nearest gate hinges.
      for (const [y, h, d, w] of [[.352, .144, .927, 2.314], [.447, .068, .952, 2.338],
        [.513, .078, .914, 2.302], [5.714, .063, .928, 2.321],
        [5.784, .095, .994, 2.379], [6.013, .372, .935, 2.306],
        [6.221, .088, 1.043, 2.442]]) {
        box(s * 11.607, y, (d + .687) / 2, w, h, d - .687, h > .1 ? pale : trim);
      }
      for (const y of [5.696, 5.853, 6.025]) {
        box(s * 12.444, y, .784, .708, .066, .493, trim);
      }
    }
    return group();
  },
};
