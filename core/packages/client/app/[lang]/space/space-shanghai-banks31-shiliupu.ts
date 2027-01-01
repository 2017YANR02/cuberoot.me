import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { bfcTrim, veil } from './space-shanghai-banks31-shiliupu-bfc';
import { cloud } from './space-shanghai-banks31-shiliupu-cloud';
import { dadongmenCourt, dadongmenWestYard } from './space-shanghai-banks31-shiliupu-dadongmen-yard';
import { danfengStreet } from './space-shanghai-banks31-shiliupu-danfeng-lane-street';
import { dongyeGarden } from './space-shanghai-banks31-shiliupu-dongye-garden';
import { gongxiao, lot594, orient } from './space-shanghai-banks31-shiliupu-east';
import { gongheShops } from './space-shanghai-banks31-shiliupu-gongheyuan-shop';
import { gongheYard } from './space-shanghai-banks31-shiliupu-gongheyuan-yard';
import { gateEight } from './space-shanghai-banks31-shiliupu-gucheng-eight';
import { guchengGarden } from './space-shanghai-banks31-shiliupu-gucheng-garden';
import { kioskGarden } from './space-shanghai-banks31-shiliupu-gucheng-shop-garden';
import { teaGarden } from './space-shanghai-banks31-shiliupu-gucheng-tea-garden';
import { guchengApproaches } from './space-shanghai-banks31-shiliupu-gucheng-verge';
import { quayCourt, riverviewCourt } from './space-shanghai-banks31-shiliupu-huiguan-approach';
import { annexCourt } from './space-shanghai-banks31-shiliupu-huiguan-plaza';
import { jiaoyin } from './space-shanghai-banks31-shiliupu-jiaoyin';
import { jingmiDeck } from './space-shanghai-banks31-shiliupu-jingmi-deck';
import { jingmiGarden } from './space-shanghai-banks31-shiliupu-jingmi-garden';
import { jingmiHalls } from './space-shanghai-banks31-shiliupu-jingmi-halls';
import { kangjiaEastStreet, kangjiaWestStreet } from './space-shanghai-banks31-shiliupu-kangjia-street';
import { silverStreet } from './space-shanghai-banks31-shiliupu-laoqingyun-street';
import { mingrenGarden } from './space-shanghai-banks31-shiliupu-mingren-garden';
import { pujiangCourt } from './space-shanghai-banks31-shiliupu-pujiang-court';
import { pujiangEntries } from './space-shanghai-banks31-shiliupu-pujiang-gates';
import { qianyeGarden } from './space-shanghai-banks31-shiliupu-qianye-garden';
import { qianyeHall } from './space-shanghai-banks31-shiliupu-qianye-near';
import { renminStreet } from './space-shanghai-banks31-shiliupu-renmin-lane-street';
import { shibaTerrace } from './space-shanghai-banks31-shiliupu-shiba-terrace';
import { shibaYard } from './space-shanghai-banks31-shiliupu-shiba-yard';
import { shiliupuStreetDetails } from './space-shanghai-banks31-shiliupu-street';
import { tunnelYard } from './space-shanghai-banks31-shiliupu-tunnel-yard';
import { goldenBundTower, piccTower } from './space-shanghai-banks31-shiliupu-west';
import { fangbangStreet, lianyiStreet } from './space-shanghai-banks31-shiliupu-xiaodongmen-street';
import { xueyuanStreet } from './space-shanghai-banks31-shiliupu-xueyuan-street';
import { lujiazhaiStreet } from './space-shanghai-banks31-shiliupu-lujiazhai-street';
import { fangbangShopStreet } from './space-shanghai-banks31-shiliupu-fangbang-street';
import { zixiaGarden } from './space-shanghai-banks31-shiliupu-zixia-garden';
import { zixiaGate } from './space-shanghai-banks31-shiliupu-zixia-gate';

// Building evidence and survey pins in design/space/references/banks31-shiliupu.md.
export const shiliupuSites: ShanghaiSite[] = [
  piccTower, goldenBundTower, lot594, jiaoyin, gongxiao, orient,
];

export const shiliupuDetails: (ShanghaiSite & { maxDistance?: number; baseSite?: string })[] = [
  cloud, veil, bfcTrim, ...shiliupuStreetDetails, mingrenGarden,
  riverviewCourt, quayCourt, annexCourt, pujiangCourt, pujiangEntries, dongyeGarden,
  shibaYard, shibaTerrace, tunnelYard, gongheShops, gongheYard,
  zixiaGarden, zixiaGate, dadongmenCourt, dadongmenWestYard,
  jingmiGarden, jingmiDeck, jingmiHalls, guchengGarden, guchengApproaches,
  fangbangStreet, lianyiStreet, qianyeHall, qianyeGarden,
  gateEight, teaGarden, kioskGarden, danfengStreet, renminStreet, silverStreet,
  kangjiaWestStreet, kangjiaEastStreet, ...xueyuanStreet,
  ...lujiazhaiStreet, ...fangbangShopStreet,
];
