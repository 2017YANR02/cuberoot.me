import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { hallNPlan, xuhuiHallNGround } from './space-shanghai-xuhui26-hall-n-plan';
import { mangoWays, xuhuiMangoGround } from './space-shanghai-xuhui26-mango-plan';

type Outline = ShanghaiPolygon['points'];
type Site = { ways: number[]; ground: Outline[][] };

// Keep only the solid frontage at pedestrian height. The original
// survey walls remain indexed. Do not close elevated links or canopies.
const sites: Site[] = [
  { ways: [hallNPlan.way], ground: [xuhuiHallNGround] },
  { ways: mangoWays, ground: xuhuiMangoGround },
];

export function xuhui26Ground(polygons: readonly ShanghaiPolygon[]): ShanghaiPolygon[] {
  const hosts = new Set<string>();
  for (const p of polygons) if (p.kind==='building') hosts.add(p.id);
  const additions: ShanghaiPolygon[] = [];
  for (const { ways, ground } of sites) {
    if (!ways.every(way => hosts.has('way/'+way))) continue;
    ground.forEach((rings,i) => rings.forEach((points,j) => {
      const id = 'way/'+ways[i]+'/xuhui26/'+j;
      if (!hosts.has(id)) additions.push({ id, kind: 'building', points });
    }));
  }
  return additions;
}
