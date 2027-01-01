import { bayObstacle, bayRect, spanFrame } from './space-shanghai-banks31-dongjiadu-bay-survey';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export const cornerKey = 'dongjiaduWangjiazui';
export const northCorner = { way: 1286965572, h: 18.77 };
export const streetOffice = { way: 1286965573, h: 12 };
// The wall turns away from the narrow corner. The public walk stays
// outside the freestanding wall and continues to the narrow west facade.
export const lawnEdges = [
  spanFrame([-198.477, 3703.879], [-194.32, 3690.763], .275, 2.046),
  spanFrame([-194.32, 3690.763], [-159.481, 3695.693], .275, 2.046),
];

export function bindWangjiazui(terrain: ShanghaiTerrain, host: ShanghaiPolygon) {
  if (host.id !== 'way/' + northCorner.way) return;
  const walls = lawnEdges.map((f, i) => bayObstacle('corner/wall/' + i, bayRect(f), f.h));
  terrain.openArcade(host, () => false, walls, [{ ...host, height: northCorner.h - .65 }]);
}
