import * as THREE from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { block, localFace, onFace, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Huangpu's 7 May 2026 photograph (The Paper 33108340) shows three
// stepped links in each upper grille and crossed panels down the meeting
// stiles. The 2025 Shanghai Daily frontal view locates the outer pairs.
// Section thickness and polished highlights are estimated from the rails.
export const customsFinish: ShanghaiSite = {
  key: 'customsFinish', ways: [], requires: [178407318],
  build(lots, material) {
    const { g, finish, group } = block('Bund 13 gate tracery', [-1288.8, 1643.9], lots, material);
    g.group.position.y = 0;
    const front = localFace(0, 0, Math.atan2(36.2, 4.2) - Math.PI);
    const bronze = heritageFinish(finish('wrought links', 0x78644f, .53, .43, .142), 'bronze');
    const edge = heritageFinish(finish('burnished bosses', 0xb49468, .62, .34, .39), 'bronze');

    // A hollow stepped outline spans two 189 mm spaces. Its returns
    // sit over the existing horizontal iron and the short uprights.
    const contour = (a: number, b: number, h: number, k: number) =>
      [[-a,-k],[-b,-k],[-b,-h],[b,-h],[b,-k],[a,-k],
        [a,k],[b,k],[b,h],[-b,h],[-b,k],[-a,k]].map(([x,y]) => new THREE.Vector2(x,y));
    const frame = new THREE.Shape(contour(.177, .078, .062, .036));
    frame.holes.push(new THREE.Path(contour(.159, .059, .045, .019).reverse()));
    const link = new THREE.ExtrudeGeometry(frame, { depth: .038, bevelEnabled: false });
    const boss = new THREE.OctahedronGeometry(1).scale(.026, .026, .017);

    // Match the central grille pivots in customsPortico(). All ornaments
    // turn with their leaves, clear of the open passage and the gold text.
    const c = Math.cos(1.04), s = Math.sin(1.04);
    for (const x of [-8, -4, 0, 4, 8]) {
      for (const sign of [-1, 1]) {
        const leaf: Face = (u, y, d = 0) => {
          if (x !== 0) return front(x + u, y, d);
          const a = sign * u - 1.537, b = d - .342;
          return front(sign * (1.537 + a * c + b * s), y, .342 - a * s + b * c);
        };
        for (let i = 0; i < 3; i++) {
          const u = sign * (.503 + i * .378);
          onFace(g, leaf, link.clone().translate(u, 2.318, .321), bronze);
          onFace(g, leaf, boss.clone().translate(u, 2.318, .349), edge);
        }
        for (const [y, h] of [[.425, .052], [1.329, .077], [2.318, .076]]) {
          const u = sign * .132;
          g.beam(leaf(u - .077, y - h, .316), leaf(u + .077, y + h, .316), .021, bronze, .032);
          g.beam(leaf(u + .077, y - h, .322), leaf(u - .077, y + h, .322), .021, bronze, .033);
          onFace(g, leaf, boss.clone().translate(u, y, .338), edge);
        }
      }
    }
    link.dispose();
    boss.dispose();
    return group();
  },
};
