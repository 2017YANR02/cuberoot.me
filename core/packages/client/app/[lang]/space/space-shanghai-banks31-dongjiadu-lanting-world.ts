import { bayObstacle } from './space-shanghai-banks31-dongjiadu-bay-survey';
import { grove } from './space-shanghai-banks31-dongjiadu-lanting-beds';
import { bindPaths, bindPools } from './space-shanghai-banks31-dongjiadu-lanting-paths-plan';
import { arcadeTop, footprint, hallGrade, hallRadius, places, porticoes, rooms } from './space-shanghai-banks31-dongjiadu-lanting-place';
import { bindTowers, world } from './space-shanghai-banks31-dongjiadu-lanting-plan';
import type { Plan } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export function bindLanting(terrain: ShanghaiTerrain, keys: ReadonlySet<string>,
  walls: ShanghaiPolygon[], overhead: ShanghaiPolygon[]) {
  bindTowers(keys, walls, overhead);
  for (const p of places) {
    const id = p.west ? 'lanting/west' : 'lanting/east';
    const add = (name: string, plan: Plan, top: number) =>
      walls.push(bayObstacle(id + '/' + name, world(plan), top));
    if (keys.has(p.pathKey)) bindPaths(p, terrain, walls, overhead);
    if (keys.has(p.gardenKey)) {
      bindPools(p, walls);
      for (const [i, [x, z, h]] of grove(p).trees.entries()) {
        const w = .063 * h;
        add('tree/' + i, footprint({ x, z, w, d: w }), .463 * h);
      }
    }
    if (keys.has(p.annexKey)) {
      add('power', p.equipment, p.plantHeight);
      add('club', footprint(p.club, 1.157), p.club.h);
    }
    if (keys.has(p.hallKey)) {
      const h = p.hall;
      const plan = world(footprint(h, hallRadius));
      terrain.addPaving(plan, () => hallGrade - .65);
      overhead.push(bayObstacle(id + '/roof', plan, h.h, 4.62));
      for (const [i, r] of rooms(p).entries()) add('room/' + i, footprint(r), 4.698);
      for (const [i, a] of porticoes(p).entries()) {
        const line = world(footprint(a));
        terrain.addPaving(line, () => hallGrade - .65);
        overhead.push(bayObstacle(id + '/walk/' + i, line, arcadeTop, 3.657));
        for (const [j, [x, z]] of a.piers.entries())
          add('column/' + i + '/' + j, footprint({ x, z, w: .249, d: .247 }), 3.774);
      }
    }
  }
}
