import { bayObstacle, bayRect } from './space-shanghai-banks31-dongjiadu-bay-survey';
import { bindLanes } from './space-shanghai-banks31-dongjiadu-fuxing-lanes';
import { annexWay, bindCourt, courtKey } from './space-shanghai-banks31-dongjiadu-tan-court-plan';
import { bindGarden } from './space-shanghai-banks31-dongjiadu-tan-garden-plan';
import { bindGates } from './space-shanghai-banks31-dongjiadu-tan-gates-plan';
import { bindGroves } from './space-shanghai-banks31-dongjiadu-tan-grove-plan';
import { pathKey, paths } from './space-shanghai-banks31-dongjiadu-tan-paths-plan';
import { bindSwim } from './space-shanghai-banks31-dongjiadu-tan-pool-plan';
import {
  hallCrest, hallDoors, hallKey, hallWay, houses, lodgeAttic, lodgeDoors, lodgeKey, lodgeWay,
  parcels, porches, roof, west, widthOf,
} from './space-shanghai-banks31-dongjiadu-tan-plan';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

const tanKeys = [lodgeKey, hallKey, courtKey, ...parcels.map(p => p.key)];
export const hasShanghaiTan = (keys: ReadonlySet<string>) => tanKeys.some(k => keys.has(k));

export function bindShanghaiTan(terrain: ShanghaiTerrain, host: ShanghaiPolygon, keys: ReadonlySet<string>) {
  if (host.id === 'way/' + annexWay && keys.has(courtKey)) return bindCourt(terrain, host);
  if (host.id === 'way/' + hallWay && keys.has(hallKey)) {
    const walls: ShanghaiPolygon[] = [];
    const overhead = [bayObstacle('shanghaiTan/hall', host.points, hallCrest)];
    for (const [i, f] of hallDoors(host.points).entries()) {
      terrain.addPaving(bayRect(f, 0, f.d / 2, 6.912, f.d), () => f.h - .65);
      overhead.push(bayObstacle('tan/portico/' + i, bayRect(f, 0, 1.306, 7.069, 2.656), 3.967, 3.485));
      for (const s of [-1, 1]) {
        const column = bayRect(f, s * 2.955, 1.994, .571, .571);
        walls.push(bayObstacle('tan/column/' + i + '/' + s, column, 3.517));
      }
    }
    terrain.openArcade(host, () => false, walls, overhead);
    return;
  }
  if (host.id === 'way/' + lodgeWay && keys.has(lodgeKey)) {
    const walls: ShanghaiPolygon[] = [];
    const overhead = [bayObstacle('shanghaiTan/villa', host.points, lodgeAttic)];
    for (const [i, f] of lodgeDoors(host.points).entries()) {
      terrain.addPaving(bayRect(f, 0, f.d / 2, 4.703, f.d), () => f.h - .65);
      overhead.push(bayObstacle('shanghaiTan/hood/' + i, bayRect(f, 0, 1.091, 4.881, 2.209), 3.461, 3.225));
      for (const s of [-1, 1]) {
        const pier = bayRect(f, s * 2.177, .269, .422, .524);
        walls.push(bayObstacle('shanghaiTan/post/' + i + '/' + s, pier, 3.74));
      }
    }
    terrain.openArcade(host, () => false, walls, overhead);
    return;
  }
  const tower = houses.get(host.id);
  if (!tower || !keys.has(tower.key)) return;
  const { h } = tower;
  const id = 'shanghaiTan/' + h.way;
  const walls: ShanghaiPolygon[] = [];
  const overhead = [bayObstacle(id, host.points, roof(h) + 4.678)];
  if (h === west.houses[0]) {
    if (keys.has(pathKey)) bindLanes(terrain, paths);
    bindGroves(walls, keys);
    bindGates(terrain, walls, keys);
    bindSwim(terrain, walls, overhead, keys);
    bindGarden(terrain, walls, keys);
  }
  for (const [i, f] of porches(host.points, h).entries()) {
    const w = widthOf(f.w);
    terrain.addPaving(bayRect(f, 0, f.d / 2, w + .742, f.d), () => f.h - .65);
    overhead.push(bayObstacle(id + '/canopy/' + i, bayRect(f, 0, 1.303, w + .66, 2.61), 3.552, 3.229));
    for (const s of [-1, 1]) {
      const pier = bayRect(f, s * (w * .5 + .043), .262, .442, .539);
      walls.push(bayObstacle(id + '/pier/' + i + '/' + s, pier, 3.55));
    }
  }
  terrain.openArcade(host, () => false, walls, overhead);
}
