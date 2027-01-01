import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { entrance } from './space-shanghai-banks31-shiliupu-qianye-door';
import { halls } from './space-shanghai-banks31-shiliupu-qianye-halls';
import { floor, hall } from './space-shanghai-banks31-shiliupu-qianye-kit';
import { lintel } from './space-shanghai-banks31-shiliupu-qianye-lintel';
import { columns, foreword, qianyeKey, qianyeWay, screens } from './space-shanghai-banks31-shiliupu-qianye-plan';

export const shiliupuQianyeSites: ShanghaiSite[] = [{
  key: qianyeKey, ways: [qianyeWay],
  build(lots, material, font) {
    const k = hall(lots, material, font);
    k.slab(-31.139, 0, 0, 18.99, floor, k.floorStone);
    k.slab(0, 22.512, 0, 5.164, floor - .023, k.floorStone);
    entrance(k);
    lintel(k);
    halls(k);
    for (const p of [foreword, ...screens, ...columns]) k.room(p, k.wood);
    return k.complete();
  },
}];
