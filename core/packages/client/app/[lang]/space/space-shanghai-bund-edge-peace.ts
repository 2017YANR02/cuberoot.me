import { palaceFinish } from './space-bund-palace-finish';
import { eastTower, shell, westTower } from './space-bund-palace-kit';
import { datum, survey } from './space-shanghai-bund-palace-residence-plan';
import { block, length, localFace, offsetPoint, panel, ribbon } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// The two towers continue the dentilled brick cornice of Nanjing Road.
// Match the straight run's 294 mm pitch, fitting whole teeth to each facet.
// https://commons.wikimedia.org/wiki/File:Shanghai_Palace_Hotel_20250501.jpg
// https://commons.wikimedia.org/wiki/File:Palace_Hotel_Shanghai_(2023)_-_IMG_01.jpg
export const peaceEdge: ShanghaiSite = {
  key: 'peaceEdge', ways: [], requires: [177998982],
  build(lots, material) {
    const { angle, project } = survey(lots);
    const [x, y, z] = project(datum[0], -.34, datum[1]);
    const { g, finish, group } = block('Palace Hotel corner cornices', [x, z], lots, material);
    g.group.position.y = y;
    const clay = palaceFinish(finish('pressed brick course', 0xb7745e, .028, .815, .027), 'clay');
    const trim = palaceFinish(finish('rubbed brick teeth', 0xae6d56, .026, .798, .027), 'terra');
    const recess = palaceFinish(finish('dentil throats', 0x754f40, .028, .854, .012), 'carve');
    const local = (u: number, v: number, d: number): [number, number, number] => {
      const [px, , pz] = project(u, 0, d);
      return [px - x, v, pz - z];
    };

    for (const tower of [eastTower, westTower]) {
      // Include the two adjoining wall bearings in the mitres without
      // rebuilding the moulding already present on the long elevations.
      const first = shell.indexOf(tower[0]);
      const path = shell.slice(first - 1, first + tower.length + 1);
      const course = (depth: number, height: number) => {
        const at = (i: number, distance: number) => {
          const [u, d] = offsetPoint(path, i + 1, distance);
          return local(u, height, d);
        };
        return [at(0, -.024), ...tower.map((_, i) => at(i, depth)), at(tower.length - 1, -.024)];
      };
      let lower = course(-.012, 27.214);
      for (const [depth, height, surface] of [
        [.134, 27.231, trim], [.134, 27.297, trim], [.107, 27.32, trim],
        [.108, 27.496, recess], [.235, 27.511, recess], [.235, 27.586, trim],
        [.205, 27.617, trim], [.201, 27.663, trim], [.113, 27.686, trim],
        [.113, 27.815, clay], [-.012, 27.837, clay],
      ] as const) {
        const upper = course(depth, height);
        ribbon(g, upper, lower, surface);
        lower = upper;
      }
      for (let i = 1; i < tower.length; i++) {
        const [a, b] = [tower[i - 1], tower[i]];
        const span = length(a, b);
        const [cx, , cz] = local((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2);
        const bay = localFace(cx, cz, angle + Math.atan2(b[1] - a[1], b[0] - a[0]));
        const count = Math.round(span / .294);
        for (let j = 0; j < count; j++) {
          const u = span * ((j + .5) / count - .5);
          panel(g, bay, [.149, .18, .146], [u, 27.419, .149], trim);
          panel(g, bay, [.123, .038, .107], [u, 27.331, .147], clay);
        }
      }
    }
    return group();
  },
};
