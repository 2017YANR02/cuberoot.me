# 十六铺、外滩金融中心与复兴东路口

## 定位与原资产

[场景底图](../../../core/packages/client/public/assets/space/shanghai-v1/huangpu.json)来自 [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)，采集于 2026-09-07，许可 ODbL 1.0。原点为东经 121.4991°、北纬 31.2534°，X 向东，Z 向南，单位为米。经纬度取底图建筑轮廓中心。X、Z 取[新增模型入口](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-shiliupu.ts)对应的组定位点。两者有小幅差别，供机位定位。

原高取 2026-12-29 本地建筑清单复核过的 GLB 壳体高度。以下六个地块原先均为 `verified-shell`，合计 80 个三角面。按表中独立的 way 替换，无需删除包含其他楼的整批网格。

| 站点 | OSM way | 东经、北纬 | X、Z | 原高 | 建模依据 |
| --- | --- | --- | --- | ---: | --- |
| `shiliupuPicc` | [250067019](https://www.openstreetmap.org/way/250067019) | 121.491004, 31.229508 | -770.5, 2659.7 | 64 | 人保寿险大厦地上 15 层，招牌顶约 66 米 |
| `shiliupuGoldenBund` | [447024799](https://www.openstreetmap.org/way/447024799) | 121.496022, 31.225886 | -292.95, 3062.9 | 112 | 金外滩国际广场主体 110 米 |
| `shiliupuZhongshan594` | [745677072](https://www.openstreetmap.org/way/745677072) | 121.496727, 31.227069 | -225.8, 2931.1 | 12 | 黄浦 594 街坊北块 80 米 |
| `shiliupuJiaoyin` | [185831247](https://www.openstreetmap.org/way/185831247) | 121.497558, 31.226253 | -146.7, 3021.95 | 89.6 | 交银大厦 80 米 |
| `shiliupuGongxiao` | [447126698](https://www.openstreetmap.org/way/447126698) | 121.498089, 31.225771 | -96.2, 3075.7 | 38.4 | 上海供销大厦 80 米 |
| `shiliupuOrient` | [447126697](https://www.openstreetmap.org/way/447126697) | 121.498833, 31.224991 | -25.45, 3162.45 | 80 | 东方证券大厦 80 米 |

用 Esri World Imagery 的[福佑路](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.4892867,31.2284975,121.4927309,31.2305121&bboxSR=4326&imageSR=3857&size=1216,832&format=jpg&f=image)、[十六铺沿岸](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.4915234,31.2291401,121.4958113,31.2316482&bboxSR=4326&imageSR=3857&size=1216,832&format=jpg&f=image)与[中山南路](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.4943007,31.2246627,121.4997381,31.2278431&bboxSR=4326&imageSR=3857&size=1216,832&format=jpg&f=image)三处影像比对楼列、机房、屋顶开口和绿地。影像中高楼顶部向西北偏移，地面轮廓保留底图坐标。交银大厦东南侧原轮廓进入[支路 745677071](https://www.openstreetmap.org/way/745677071)约 1.84 米。该侧退进 2.83 米，保留另外三条边的方向及原车道。

## 街面与屋顶

- [福佑路 8 号](https://www.sh-kuaizu.com/zlp/1764.html)的[北立面](https://cdn.vanshidc.com/wm/picc-tower/exterior-01-wm.jpg)和[街口实景](https://www.sh-kuaizu.com/uploadfile/image/20221008_new/16652432085933_6341984890dad.jpg)都显示一整栋六边形楼体，北侧错列窗框，东北折角下方有悬挑玻璃雨篷。屋架从西向东升高，顶部红色字牌独立支撑。招牌高度和设备间尺度由照片估计。
- [中山南路 100 号](https://www.sh-kuaizu.com/zlp/1726.html)的[楼层与主体高度资料](https://www.justwork.com.cn/products/%E9%87%91%E5%A4%96%E6%BB%A9%E5%9B%BD%E9%99%85%E5%B9%BF%E5%9C%BA/)给出 22 层、110 米。[街角与入口照片](https://www.jwtgjgc.cn/)用于核对蓝玻璃、水平窗带、金属圆柱、后退门厅、两面玻璃雨篷和深色铺地嵌条。屋面另有估计的局部机房。
- [《外滩新起点》项目介绍](https://www.jzda001.com/index/index/details?id=3082&type=1)记载 594 北块和 596 的三座塔楼高 80 米，共有 15、16 层两种，均以菱形截面石框分割玻璃。该文还给出 594 的 4.5 米层高和相邻交通银行大厦的高度。项目页面有时跳回站点首页，可按标题检索。结合[地块四至](https://www.chinarehh.com/info/465373)和航拍，将 594 处理为窄缝连接的两段，596 两栋分别采用分段和连续的顶层框架。
- [交银大厦地址](https://www.amap.com/place/B00155LAR5)为中山南路 99 号。[街角照片一](https://www.shgxds.cn/images/0loupantu/w1.jpg)和[街角照片二](https://www.shgxds.cn/images/0loupantu/w2.jpg)左侧能看到小方窗、水平石缝、架空转角的金色装饰及外撇屋顶。圆形顶架与四角机房参照航拍，窗洞数量、角部装饰的背面和内部设备为估计。
- [上海市国资委的供销大厦照片](https://www.gzw.sh.gov.cn/shgzw_zxzx_gqdt/20251215/eeca1d2bd1f34f90a99ebf6f942186d5.html)及[供销大厦资料](https://www.quanhuaoffice.com/nei/2940building.html)用于核对中山南路 109 号与 16 层的规模。[东方证券披露的总部地址](https://www.dfzq.com.cn/upload/png_upload/20260407/202604071775551639564.pdf#page=77)为同路 119 号。两栋入口保留数字门牌，未改字库。门牌样式、机电格栅和端部支撑为近似表达。

## 既有地标的增量

三个细节层都不占用新的建筑 way，各自按宿主地块启用。

| 站点与宿主 | 位置 | 核对依据与建模范围 |
| --- | --- | --- |
| `shiliupuVeil`，`fosunArt` | -526, 2731 | [复星集团](https://www.fosun.com/content/details46_2677.html)和[机电承包方](https://www.agapetech.com.cn/blogs/n5-mobile-curtain-system-of-bund/)说明三轨共 675 根流苏。[廊下近照](https://oss.gooood.cn/uploads/2017/10/009-Shanghai-Bund-Finance-Centre-By-Foster-Partners-and-Heatherwick-Studio.jpg)显示底端外翻。沿原轨迹给 451 个外露末端加卷边，保留原红漆切口、拉线和编织。三层的相位和分配沿用既有静态模型。 |
| `shiliupuBfcTrim`，`bundBfc` | S1 约 -450.42, 2858.52，S2 约 -546.55, 2838.77 | [设计团队项目图](https://www.gooood.cn/shanghai-bund-finance-centre-by-foster-partners-and-heatherwick-studio.htm)及[双塔街景](https://oss.gooood.cn/uploads/2017/10/002-Shanghai-Bund-Finance-Centre-By-Foster-Partners-and-Heatherwick-Studio.jpg)可见退台及两道深色设备带。沿原模型第 14、27 层的通风口加折板和金属压边。叶片间距按原洞口拟合。 |
| `shiliupuCloud`，`bundShiliupuPort` | -540, 2572.8 | [设计说明](https://news.sina.cn/sa/2008-08-20/detail-ikknscsk4032305.d.html)、[滨江全景](https://oss.gooood.cn/uploads/2017/10/001-Shanghai-Bund-Finance-Centre-By-Foster-Partners-and-Heatherwick-Studio.jpg)和[夜景](https://dimg04.c-ctrip.com/images/100j14000000vwe0j5F09_W_640_10000.jpg?proc=autoorient)显示白色钢架、玻璃曲面、中心收口和灯带。只补[北厅](https://www.openstreetmap.org/way/515758765)和[南厅](https://www.openstreetmap.org/way/515758786)之间的独立下凹棚段。保留两厅原屋面、树列和步道。用浅色钢栏与深色井底表达下沉空间，未开挖地下层。 |

## 局部核验

从入口独立构建并按正式导出所用的 0.00001 顶点合并容差检查。六个主体合计 36,572 个三角面，首批三个附属层合计 23,192 个三角面，合计 79 个材质批次。后续[白渡路街景与主体接地核验](banks31-shiliupu-street.md)单独统计。检查覆盖顶点、法线、UV、退化三角形、同位置三角形及底部顶点与邻路宽度。交银大厦最靠近支路的受检顶点距路边约 0.54 米。

局部 WebGL 机位检查了人保折角入口和屋顶、交银及供销相邻立面、复星卷边、BFC 百叶和候船厅之间的玻璃棚。三处附属层均与已有宿主一同观察。此处数据只描述源模型，实际 Blender 导出、整张地图合并与站点验收由集成环节另行记录。
