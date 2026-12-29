import { Vector3 } from 'three';
import { belly, pair, park, terminalKit } from './space-shanghai-bund-terminal-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// 北外滩「一滴水」架空层。设计方照片及施工资料确认玻璃壳下的 V 形钢柱。
// https://www.archdaily.com/217518/shanghai-terminal-frank-repas-architecture
// https://doc.xuehai.net/b490751858f2c545d3eadac51.html
// 柱脚和两臂水平投影取自 bund-terminal-park 的 legs()，只收口柱顶
// 原有直径 671 mm 钢管与 784 mm 外套之间的环缝。倒角和接缝宽度为估算。
const forks = [
  [-33.5, 1.31, .88, 3.79], [-26.6, 9.78, 4.12, .86], [-15.4, 11.42, 4.65, -.29],
  [-3.52, 9.88, 4.56, -1.08], [20.3, 3.62, 4.32, -1.26], [31.1, -4.67, 2.41, -2.13],
  [19.4, -11.51, 4.52, .33], [4.18, -11.48, 4.84, .12], [-13.92, -11.21, 4.77, -.61],
  [-29.18, -8.79, 3.83, -.73],
] as const;

export const cruiseFinish: ShanghaiSite = {
  key: 'bundTerminalColumnHeads', ways: [], requires: [656626139],
  build(lots, material, font) {
    const k = terminalKit(lots, material, font);
    const trim = k.batch(k.m.silver), sleeve = k.batch(k.m.steel), joint = k.batch(k.m.gasket);
    trim.material.name = 'Water Drop column bevels';
    sleeve.material.name = 'Water Drop transition sleeves';
    joint.material.name = 'Water Drop collar seams';
    // Axial distance from the bottom of the existing socket, outer radius,
    // and finish of the band leading up to this section.
    const sections = [
      [-.134, .329, sleeve], [-.117, .35, trim], [-.061, .35, sleeve],
      [-.049, .356, joint], [-.022, .396, trim], [-.012, .407, sleeve],
      [.012, .407, trim], [.026, .385, joint],
    ] as const;
    const base = park + .32;
    for (const [x, z, dx, dz] of forks) for (const side of pair) {
      const axis = new Vector3(side * dx, belly - base, side * dz);
      const origin = new Vector3(x, base, z).addScaledVector(axis, .963);
      axis.normalize();
      // Use the same section orientation as Members.strut, including
      // the twelve flats. Both ends return inside their mating tubes.
      const u = new Vector3(0, 1, 0).cross(axis).normalize();
      const v = axis.clone().cross(u);
      const edge = (i: number): Vec3[] => {
        const angle = (i % 12) * Math.PI / 6;
        const radial = u.clone().multiplyScalar(Math.cos(angle)).addScaledVector(v, Math.sin(angle));
        return sections.map<Vec3>(([offset, radius]) => {
          const p = origin.clone().addScaledVector(axis, offset).addScaledVector(radial, radius);
          return [p.x, p.y, p.z];
        });
      };
      let a = edge(0);
      for (let i = 1; i <= 12; i++) {
        const b = edge(i);
        for (let j = 1; j < sections.length; j++)
          sections[j][2].quad(a[j - 1], b[j - 1], b[j], a[j]);
        a = b;
      }
    }
    const group = k.group();
    group.name = 'North Bund Water Drop | inclined column heads';
    return group;
  },
};
