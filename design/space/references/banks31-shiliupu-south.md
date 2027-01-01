# 复兴东路至白渡路、金外滩花园

[第二批模型](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-shiliupu-south.ts)沿用[十六铺首批的坐标与底图](banks31-shiliupu.md)。X 向东、Z 向南，单位为米。下表为各建筑地面轮廓包围盒中心，便于布置机位。原形位来自 [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)，底图采集于 2026-09-07。

## 占地与旧壳核对

对首轮导出前的原 GLB 按建筑 way 运行 `reviewBatchedBuildings`，13 个地块分别唯一匹配完整楼体，合计 380 个三角面。末列依次为原始批次、三角面起点与数量，留供比对。集成时应按 way 重算，切勿按旧偏移量或整批删除。

| 站点 | OSM way | 东经、北纬 | X、Z | 原高 | 原网格和三角面 |
| --- | --- | --- | --- | ---: | --- |
| `shiliupuFuxing2` | [858838998](https://www.openstreetmap.org/way/858838998) | 121.499608, 31.224251 | 48.3, 3244.8 | 64 | root/31 2096+108 |
| `shiliupuLens` | [505655121](https://www.openstreetmap.org/way/505655121) | 121.499831, 31.223769 | 69.55, 3298.55 | 64 | root/31 2000+20 |
| 同上，外马路沿街楼 | [858839000](https://www.openstreetmap.org/way/858839000) | 121.500249, 31.223777 | 109.35, 3297.6 | 12 | root/30 1944+12 |
| `shiliupuCustoms` | [781767761](https://www.openstreetmap.org/way/781767761) | 121.500373, 31.223462 | 121.1, 3332.7 | 12 | root/31 2032+36 |
| 同上，白渡路相邻楼 | [781767762](https://www.openstreetmap.org/way/781767762) | 121.500111, 31.223357 | 96.25, 3344.35 | 12 | root/30 1864+12 |
| `shiliupuWaimaCourt` | [505655123](https://www.openstreetmap.org/way/505655123) | 121.500387, 31.222978 | 122.5, 3386.55 | 19.2 | root/30 1852+12 |
| 同上，外马路侧 | [505655124](https://www.openstreetmap.org/way/505655124) | 121.500815, 31.223114 | 163.25, 3371.4 | 12.8 | root/31 2020+12 |
| `shiliupuGardenEast` | [293563945](https://www.openstreetmap.org/way/293563945) | 121.497707, 31.224345 | -132.6, 3234.35 | 112 | root/107 568+28 |
| 同上 | [293563946](https://www.openstreetmap.org/way/293563946) | 121.497106, 31.224152 | -189.8, 3255.9 | 112 | root/94 348+28 |
| 同上 | [293563947](https://www.openstreetmap.org/way/293563947) | 121.496512, 31.224133 | -246.25, 3257.95 | 112 | root/107 596+28 |
| `shiliupuGardenWest` | [293563951](https://www.openstreetmap.org/way/293563951) | 121.496019, 31.224706 | -293.2, 3194.2 | 112 | root/94 376+28 |
| 同上 | [293563952](https://www.openstreetmap.org/way/293563952) | 121.496304, 31.225092 | -266.1, 3151.2 | 112 | root/107 624+28 |
| 同上 | [293563953](https://www.openstreetmap.org/way/293563953) | 121.496797, 31.225349 | -219.2, 3122.6 | 112 | root/94 404+28 |

其中 505655123、505655124 在 12 月 29 日的历史清单中是 `verified-boundary`。重算得到两栋各 12 面的完整长方体，长度约 53 至 54 米和 15 至 16 米，两栋之间间距约 8.49 米。其余 11 栋均为 `verified-shell`。保留复兴东路轮渡、3 号客运厅、南侧水舍酒店及老码头的既有模型。

## 现状与估计范围

- **复兴东路 2 号**的[搬迁公告](https://epaper.cs.com.cn/zgzqb/html/2017-07/15/nw.D110000zgzqb_20170715_5-B044.htm?div=-1)与[现状立面](https://www.yuyuantm.com.cn/uploads/20220608140305/f900x680.jpg)对应。原来挂复星字样的楼[地上 13 层](https://www.p5w.net/stock/news/gsxw/201011/t3283989.htm)，以此修正底图的 20 层。结合[历史近照](https://s.wsj.net/public/resources/images/BN-FM519_1111fo_P_20141111132525.jpg)，复原弧形窗带、两层退台栏杆、外张玻璃顶楼、西侧屋顶格架和出入口雨篷。用原字库竖排「豫园股份」，圆形徽章仅保留色块与边框。主屋面约 51.7 米，最高格架约 55.2 米，层高系估计。
- **白渡路北侧**从[豫园股份照片](https://www.yuyuantm.com.cn/contact.html)右侧可见玻璃高楼及转折端部。[复兴东路至白渡路影像](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.4979651,31.2229249,121.5013277,31.2248917&bboxSR=4326&imageSR=3857&size=1216,832&format=jpg&f=image)可辨双弧面、错落的屋面条栅和临江独立低楼。高楼沿用 20 层，两侧弧线分别通过原三处定位点。首层门厅和屋面检修设备的尺度根据底图和影像推算，未给未证实的楼名挂牌。
- **外马路 348 号**记载于[市房管局优秀历史建筑名录](https://fgj.sh.gov.cn/yxlsjzcs/20200414/b9946bf8508e4b9689671fcd4146bb86.html)，编号 5A002，1922 年建成的江海南关办公楼。按[白渡路街角照片](https://commons.wikimedia.org/wiki/File:Jianghainanguan_Bangonglou.jpg)制作红色木窗、临江侧挑廊、栏杆、中央拱门、台阶与三组瓦顶。原西北角和东翼一处各压过白渡路边界约 9 厘米，临街外墙后退约 0.85 米。西侧相邻楼和院落南侧两栋按[外马路影像](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.4988066,31.2221022,121.5021255,31.2240435&bboxSR=4326&imageSR=3857&size=1216,832&format=jpg&f=image)恢复浅色立面、深色平屋面和端部设备间。沿街三栋的窗数、颜色和门位为估计。补查[静谧花园西南航拍](https://image.whb.cn/image/fa3c8aede6f94fe9a5c2f876f03aa131.jpg)和[栈桥方向照片](https://www.thepaper.cn/newsDetail_forward_29439437)后，505655123 南面按三组跨层钢窗、两侧小窗、上层退进走廊、圆檐、浅蓝山墙和东端架空顶棚重做。保留原六层体量，树冠和下层雨篷遮挡的底部为推估。
- **中山南路 200 弄金外滩花园**共[六栋高层](https://m.fang.com/xiaoqu/strategy/sh/1210075962.html)。[庭院方向](https://img4.soufunimg.com/viewimage/agents/2014_03/09/M08/01/6B/wKgHv1Mb7lmIMM5oAARO5rfgkKwAACOBwOlEKkABE7-801/1400x930.jpg)和[朝阳面照片](https://img1.soufunimg.com/viewimage/agents/2011_08/02/12/31/92/sh/houseinfo/406071818000/640x480.jpg?t=1)用于核对三列挑台、裸露山墙、成对窄窗和屋顶透空挑架。底图统一标 35 层，[安居客](https://shanghai.anjuke.com/sale/huangpu-q-waitan/b4-o4-y4/)与[中山南路 200 弄房源](https://www.jiazaishanghai.com/index/houses/houses/detail/d/1010061)分别可查到 27、28 层。[六栋同框影像](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.4940544,31.2233083,121.4992698,31.2263589&bboxSR=4326&imageSR=3857&size=1216,832&format=jpg&f=image)显示六栋屋顶相近，模型按南列 27 层、北列 28 层估计，屋顶设备最高约 88 至 91 米，未获得逐栋测绘高度。小区东侧的[题石](https://pic1.ajkimg.com/display/anjuke/23fad72f7b52d936365b1cedc8904d2e/600x400c.jpg?t=1)、门房及绿篱按[入口影像](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.4957479,31.2239580,121.4991105,31.2259248&bboxSR=4326&imageSR=3857&size=1216,832&format=jpg&f=image)布置，保留服务车道和环形人行道。

## 局部检查

六组 59,284 个三角面、62 批材质。按顶点合并容差 0.00001 检查坐标、法线、UV、退化与重复三角面。模型底部顶点至道路边线最近约 0.48 米，位于白渡路。机位复核覆盖复兴东路沿街和临江视角、两组屋面、金外滩花园东门和白渡路入口。此处记录独立构建的源模型，[街景与接地核验](banks31-shiliupu-street.md)单独统计，整图效果与 Blender 导出另行验收。
