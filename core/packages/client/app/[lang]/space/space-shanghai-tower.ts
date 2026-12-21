import { streetLobby } from './space-shanghai-tower-lobby';
import { towerGardens } from './space-shanghai-tower-gardens';
import { damperChamber } from './space-shanghai-tower-eye';
import { observatory } from './space-shanghai-tower-observatory';
import { towerCrown } from './space-shanghai-tower-crown';
import type { MaterialFactory } from './space-shanghai-geometry';
import { transferFloors, suspension, innerWalls } from './space-shanghai-tower-frame';
import { towerKit } from './space-shanghai-tower-kit';
import { outerWall } from './space-shanghai-tower-skin';

export function shanghaiTower(material: MaterialFactory) {
  const kit = towerKit(material);
  transferFloors(kit);
  streetLobby(kit);
  innerWalls(kit);
  suspension(kit);
  towerGardens(kit);
  outerWall(kit);
  towerCrown(kit);
  observatory(kit);
  damperChamber(kit);
  return kit.build();
}
