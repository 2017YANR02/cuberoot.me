import { CylinderGeometry, LatheGeometry, Quaternion, Vector2, Vector3 } from 'three';
import { block, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// Trace Image, SOM's curtain wall and curved canopy at the office entrance.
// https://traceimage.cn/project/shanghai-white-magnolia-plaza/
// Keep the 24 panels, two pairs of stays and ladder rails of magnoliaLobby.
// The seat and pin sections are estimates from its 98 mm stay diameter.
function officeBearing(plan: Plan) {
  const tip = (i: 0 | 1, s: number) => plan.reduce((a, b) => s * a[i] > s * b[i] ? a : b);
  const sw = tip(0, -1), se = tip(1, 1), nw = tip(1, -1), ne = tip(0, 1);
  return Math.atan2(se[1] - sw[1] + ne[1] - nw[1], se[0] - sw[0] + ne[0] - nw[0]);
}

export const magnoliaFinish: ShanghaiSite = {
  key: 'whiteMagnoliaCanopyJoints',
  ways: [],
  requires: [442978949],
  build(lots, material) {
    const { g, finish, group, outline } = block('White Magnolia canopy joints', [-521.54, 236.7], lots, material);
    const steel = finish('Satin sockets', 0xcad5d7, .59, .29, .113);
    const zinc = finish('Cast forks', 0x748388, .51, .38, .064);
    const dark = finish('Recessed washers', 0x364349, .38, .47, .04);
    const up = new Vector3(0, 1, 0);
    const turn = new Quaternion().setFromAxisAngle(up, -officeBearing(outline(442978949)));
    const point = (x: number, y: number, z: number) => new Vector3(x, y, z).applyQuaternion(turn);
    const nose = (u: number) => point(15.08 * u, 4.83, 20.22 + 9.85 * (1 - u * u) ** 1.53);
    // Lock the outer transverse rail to the radial ribs on their underside.
    // Stop before the narrow ends where the canopy turns into the wall.
    for (let i = -10; i <= 10; i++) {
      const u = i / 12;
      const { x, y, z } = point(14.55 * u, 5.15, 19.022 + 1.005 * u * u).lerp(nose(u), .665);
      g.add(new CylinderGeometry(.105, .085, .084, 12), zinc, [x, y - .066, z]);
      g.add(new CylinderGeometry(.055, .053, .041, 6), steel, [x, y - .125, z]);
    }
    const sleeve = (shape: number[][]) => new LatheGeometry(shape.map(([y, r]) => new Vector2(r, y)), 12);
    for (const side of [-1, 1]) for (const fork of [-1, 1]) {
      const head = point(4.25 * side, 9.21, 19.42);
      const foot = nose((side * 3 + fork * 2) / 12);
      const pull = head.clone().sub(foot).normalize();
      const axle = up.clone().cross(pull).normalize();
      const align = new Quaternion().setFromUnitVectors(up, pull);
      const across = new Quaternion().setFromUnitVectors(up, axle);
      const along = (d: number, offset = 0): Vec3 => {
        const { x, y, z } = foot.clone().addScaledVector(pull, d).addScaledVector(axle, offset);
        return [x, y, z];
      };
      // Turned sockets return into the original stay at both ends. The
      // upper shoulders start below the point where each pair separates.
      g.add(sleeve([[.072,.038], [.072,.065], [.092,.081], [.291,.081], [.32,.101],
        [.368,.101], [.406,.072], [.502,.072], [.528,.038]]), steel, along(0), align);
      g.add(sleeve([[-1.05,.038], [-1.01,.078], [-.724,.078], [-.708,.088],
        [-.657,.088], [-.622,.038]]), zinc, [head.x, head.y, head.z], align);
      g.add(new CylinderGeometry(.053, .053, .312, 10), dark, along(.177), across);
      for (const s of [-1, 1]) {
        g.beam(along(-.017, s * .061), along(.238, s * .09), .054, zinc, .118);
        g.add(new CylinderGeometry(.07, .07, .037, 10), dark, along(.177, s * .126), across);
        g.add(new CylinderGeometry(.052, .052, .049, 6), steel, along(.177, s * .16), across);
      }
    }
    return group();
  },
};
