# 中华路东业大厦

[三栋住宅](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-shiliupu-dongye.ts)隔中华路与[浦江公馆](banks31-shiliupu-pujiang.md)相望。坐标与地面按[十六铺底图](banks31-shiliupu.md)，单位米，中心取原占地包围盒。底图来自 [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)。按 `reviewBatchedBuildings` 分别找到下列完整旧壳。网格序号供比对，更新时按 way 再查。

| 主键 | way | 东经、北纬 | X、Z | 原高 | 旧网格和三角面 |
| --- | --- | --- | --- | ---: | --- |
| `shiliupuDongyeEast` | [447024818](https://www.openstreetmap.org/way/447024818) | 121.493870, 31.224370 | -497.70, 3231.65 | 105.6 | root/107 688+12 |
| `shiliupuDongyeCentre` | [447024803](https://www.openstreetmap.org/way/447024803) | 121.493616, 31.224302 | -521.85, 3239.20 | 64 | root/23 7028+12 |
| `shiliupuDongyeWest` | [447024820](https://www.openstreetmap.org/way/447024820) | 121.493290, 31.224353 | -552.90, 3233.50 | 96 | root/94 444+12 |

## 栋数与高度

[房天下楼盘资料及交易记录](https://m.fang.com/xiaoqu/sh/1210863054.html)列明中华路 185 号和中华路 169 弄 1、2 号，共三栋。[上海都市圈](https://msh.dushiquan.net/xiaoqu/31798/)亦列三栋。[地块影像](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.4919860,31.2233471,121.4953486,31.2253139&bboxSR=4326&imageSR=3857&size=1216,832&format=jpg&f=image)中西端楼的投影明显偏西，保留三处原占地，按整院纳入最西侧的楼。楼盘记录有 28 层和[25 层房源](https://www.taiwu.com/ershoufang/TWS2026082700312.html)。按照片和底图高低次序，将 28 层配置在东侧临街，25 层在西，较矮的中楼按原 64 米估 20 层。未核实逐栋层数、层高、出屋面电梯间与天线的确切尺寸。

## 立面和院落

[东南角照片](https://imgs.soufunimg.com/house/2010_12/31/sh/1293766282178_000.jpg)可见红色石材竖框、两层青绿色横窗、上方退台、窄窗、挑出的厨房搁板和后翼转角。[阳台照片](https://imgs.soufunimg.com/house/2012_02/23/sh/1329976233195_000.jpg)显示西侧的弧形栏板、东侧封窗、下部金属护栏及错开的外机。[侧墙和屋顶](https://imgs.soufunimg.com/house/2012_02/23/sh/1329976233655_000.jpg)用于估计梯间竖窗与架空女儿墙。裙房独立标 185，历史租户招牌没有作为现状复刻。

`shiliupuDongyeGarden` 随东楼加载。[入口照片](https://imgs.soufunimg.com/house/2012_02/23/sh/1329976236262_000.jpg)和[铭牌特写](https://imgs.soufunimg.com/house/2012_02/23/sh/1329976232205_000.jpg)用于门柱压顶、石材名牌、伸缩门和告示栏。[院落实景](https://imgs.soufunimg.com/house/2012_02/23/sh/1329976238427_000.jpg)可见小尺度绿带、坡边扶手和自行车。[健身区](https://imgs.soufunimg.com/house/2012_02/23/sh/1329976240360_000.jpg)用于估计运动设施。树位、车位数量和地面铺装按可用空间布置，门柱与绿篱避开南侧通道 [116982911](https://www.openstreetmap.org/way/116982911)。

## 源模型检查

三栋楼和庭院共 51,548 个三角面、40 批材质。按[白渡路一段的底面和道路检查](banks31-shiliupu-street.md)，三座基础均从下方命中世界 Y = -1.074，低位网格距南侧支路边最少约 0.21 米。含阳台、外机、檐口的全部顶点沿东楼南墙投影，西楼与中楼的投影相离约 0.32 米，中楼与东楼相离约 1.28 米。庭院主门沿进深 29 米，在宽 2.66 米内取横向 7 条线，世界 Y 为 -0.18、0.611、1.395、1.789 处共 28 条射线均能穿过。此处只检查建模网格，未修改导航。
