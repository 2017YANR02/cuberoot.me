import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { bindJinglaoGround } from './space-shanghai-banks31-shiliupu-laoqingyun-plan';
import { bindXiaodongmenGround } from './space-shanghai-banks31-shiliupu-xiaodongmen-plan';
import { bindXueyuanGround } from './space-shanghai-banks31-shiliupu-xueyuan-plan';
import { bindLujiazhaiGround } from './space-shanghai-banks31-shiliupu-lujiazhai-plan';
import { bindFangbangGround } from './space-shanghai-banks31-shiliupu-fangbang-plan';

export const westernKey = 'shiliupuKangjiaWest', easternKey = 'shiliupuKangjiaEast';
export const westLanes = [858824303, 858824304, 858807424, 858807423];
export const eastLanes = [858824302, 858807422, 858824301];

// Four walls intersect the game lanes. The southwest corner of 423
// leaves under 11 cm for the reveal, so recess just that corner too.
const recesses: Record<number, Record<number, Point>> = {
  858807423: { 0: [-732.336, 2978.65] },
  858807424: { 0: [-714.347, 2960.729], 1: [-733.524, 2962.03] },
  858824302: { 1: [-672.12, 2952.008] },
  858824303: { 3: [-731.925, 2927.856] },
  858824304: { 1: [-717.052, 2936.814] },
};

export function kangjiaCorners(id: number, points: Plan): Plan {
  return points.map((p, i) => recesses[id]?.[i] ?? p);
}

export function bindKangjiaGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  bindXiaodongmenGround(ground, keys);
  bindJinglaoGround(ground, keys);
  bindXueyuanGround(ground, keys);
  bindLujiazhaiGround(ground, keys);
  bindFangbangGround(ground, keys);
  function bind(key: string, ids: number[]) {
    if (!keys.has(key)) return;
    for (const id of ids) {
      if (!recesses[id]) continue;
      const index = ground.findIndex(item => item.kind === 'building' && item.id === 'way/' + id);
      if (index < 0) continue;
      const plot = ground[index];
      const ring = kangjiaCorners(id, plot.points.slice(0, -1));
      ground[index] = { ...plot, id: 'kangjia-recess-' + id, points: [...ring, ring[0]], minHeight: -1.074 };
    }
  }
  bind(westernKey, westLanes);
  bind(easternKey, eastLanes);
}
