import { bayObstacle, bayRect, spanFrame } from './space-shanghai-banks31-dongjiadu-bay-survey';
import {
  boundary, campus, canopy, fence, floors, gate, gatePosts, gateSpan, hall, lotusKey,
  playground, playKey, posts, school, seats, stage, trees, world,
} from './space-shanghai-banks31-dongjiadu-sino-lotus-plan';
import type { Plan } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export function bindLotus(terrain: ShanghaiTerrain, active: ReadonlySet<string>,
  walls: ShanghaiPolygon[], roofs: ShanghaiPolygon[]) {
  const add = (name: string, p: Plan, h: number) =>
    walls.push(bayObstacle('sino/lotus/' + name, p.map(world), h));
  if (active.has(lotusKey)) {
    for (const [i, p] of floors.entries()) add('school/' + i, p, school.h + .7);
    add('hall', hall, stage + .68);
    roofs.push(bayObstacle('sino/lotus/gallery', canopy.map(world), 4.671, 3.975));
    for (const [i, [x, z]] of posts.entries())
      add('gallery/' + i, campus(x - .171, x + .171, z - .171, z + .171), 4.121);
  }
  if (!active.has(playKey)) return;
  terrain.addPaving(boundary.map(world), () => playground - .65);
  for (const [i, [p, q]] of fence.entries())
    add('rail/' + i, bayRect(spanFrame([...p], [...q], .228, 1.891)), 1.891);
  for (const [i, [x, z]] of gatePosts.entries())
    add('gate/' + i, campus(x - .434, x + .434, z - .336, z + .336), 4.02);
  const cover = campus(23.541, 26.377, gate - 4.019, gate + 4.019).map(world);
  roofs.push(bayObstacle('sino/lotus/entry', cover, 4.561, 3.932));
  add('sign', campus(24.801, 25.605, gate + gateSpan / 2 + .754, gate + 14.11), 2.358);
  for (const [i, [x, z]] of seats.entries())
    add('bench/' + i, campus(x - 1.598, x + 1.598, z - .303, z + .303), .692);
  for (const [i, [x, z]] of trees.entries())
    add('tree/' + i, campus(x - .239, x + .239, z - .239, z + .239), 4.111);
}
