import { CylinderGeometry, LatheGeometry, Vector2, type Mesh } from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { block, localFace, ribbon } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// 97 Yuanmingyuan Road, third-floor copper oriel. Match ampireBund's
// corrected centre on the east wall, including the lane at the north end.
// https://davidchipperfield.com/projects/rockbund-project
const ampire = 380339971;

export const ampire26: ShanghaiSite = {
  key: 'ampire26', ways: [], requires: [ampire],
  build(lots, material) {
    const [, a, b] = lots.get('way/' + ampire)!.points;
    const angle = Math.atan2(b[1] - a[1], a[0] - b[0]);
    const z = 1124.7 + 18.42 * Math.sin(angle);
    const x = a[0] + (z - a[1]) * (b[0] - a[0]) / (b[1] - a[1]);
    const { g, group, finish } = block('Ampire oriel', [x, z], lots, material);
    g.group.position.y = -.44;
    const copper = heritageFinish(finish('copper glazing stops', 0xa07052, .46, .39, .132), 'bronze');
    const glass = heritageFinish(finish('bow glass', 0x645444, .116, .31, .208), 'window');

    // Keep the curved glass between the old flat backs (770 mm at
    // their corners) and the nearest wooden rail (787.5 mm). Break
    // it at both rails and the central band to preserve their depth.
    const base = .177, radius = .786;
    for (const [lo, hi] of [[10.43, 11.172], [11.198, 11.855], [11.937, 12.17], [12.198, 12.52]]) {
      g.add(new CylinderGeometry(radius, radius, hi - lo, 36, 1, true, -Math.PI / 2, Math.PI),
        glass, [0, (lo + hi) / 2, base]);
    }
    for (let i = 0; i <= 6; i++) {
      const f = localFace(0, base, Math.PI / 2 - i * Math.PI / 6);
      const edge = i % 2 ? .0195 : .042;
      for (const s of [-1, 1]) {
        if ((i === 0 && s < 0) || (i === 6 && s > 0)) continue;
        const stop = (y: number) => [
          f(s * (edge - .002), y, .814), f(s * (edge + .005), y, .811),
          f(s * (edge + .015), y, .792), f(s * (edge + .018), y, .765),
        ];
        for (const [bottom, top] of [[10.35, 11.855], [11.937, 12.524]]) {
          ribbon(g, stop(s > 0 ? top : bottom), stop(s > 0 ? bottom : top), copper);
        }
      }
    }
    // Cap the old turned sill and roll the two edges below the rails.
    g.add(new LatheGeometry([new Vector2(.769, 10.408), new Vector2(.804, 10.421),
      new Vector2(.805, 10.443), new Vector2(.778, 10.459)], 30, -Math.PI / 2, Math.PI),
      copper, [0, 0, base]);
    for (const y of [11.185, 12.184]) {
      const profile = [new Vector2(.774, y - .032), new Vector2(.801, y - .02),
        new Vector2(.802, y - .014), new Vector2(.783, y - .009)];
      g.add(new LatheGeometry(profile, 30, -Math.PI / 2, Math.PI), copper, [0, 0, base]);
    }
    const result = group();
    for (const mesh of result.children as Mesh[]) {
      mesh.geometry.rotateY(angle);
      // Quantised depth ties at street zoom must not reveal the backing.
      mesh.renderOrder = mesh.material === glass ? 1 : 2;
    }
    return result;
  },
};
