# 中华路东门路至盐码头街

[本段入口](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-shiliupu-zhonghua.ts)沿用[十六铺坐标与底图](banks31-shiliupu.md)。下列中心是建筑占地的包围盒中心，X 向东、Z 向南，单位为米。原底图来自 [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)。以 `reviewBatchedBuildings` 按 way 连同原顶、底与侧墙逐一核对，末列记录合入前原 GLB 匹配结果。合入时按 way 重算。

## 滨江名人苑

| 主键 | way | 东经、北纬 | X、Z | 原高 | 原网格和三角面 |
| --- | --- | --- | --- | ---: | --- |
| `shiliupuMingrenNorth` | [1333613415](https://www.openstreetmap.org/way/1333613415) | 121.493748, 31.226714 | -509.35, 2970.65 | 12 | root/23 9156+12 |
| `shiliupuMingrenCenter` | [1333613416](https://www.openstreetmap.org/way/1333613416) | 121.494045, 31.226236 | -481.05, 3023.85 | 77.9 | root/24 9252+12 |
| `shiliupuMingrenSouth` | [1333613417](https://www.openstreetmap.org/way/1333613417) | 121.494410, 31.225700 | -446.35, 3083.50 | 78.3 | root/23 9168+12 |

[小区资料](https://www.fang.com/xiaoqu/sh-1210030953/)列出中华路 88 弄 1 至 6 号、3 栋，[房源介绍](https://m.fang.com/esf/sh/3_511845201.html)提到 6 个单元。[地块航片](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.4920509,31.2250819,121.4958091,31.2272802&bboxSR=4326&imageSR=3857&size=1216,832&format=jpg&f=image)显示三幢均为高层且同形，各有两座机房。俯拍可见楼顶偏离地面投影，模型以底图原占地为准。[31 层房源](https://www.taiwu.com/zufang/TWZ2026121100586-1.html)和 [32 层房源](https://www.taiwu.com/ershoufang/TWS2026101800480.html)均有记录，尚无逐幢层数表。按北楼 31 层、另两楼 32 层估计，室外地坪至主体平屋面约 90、93、93 米。另设机房、开敞矩形钢架和通风设备。

[南向面](https://img1.soufunimg.com/viewimage/agents/2009_07/14/sh/project/1247538016334_000/216x162.jpg?t=1)有成对浅色竖向构件和弧形阳台，[首层](https://img1.soufunimg.com/viewimage/agents/2009_07/14/sh/project/1247537974455_000/216x162.jpg?t=1)有成对的切角通道。[北向面](https://img1.soufunimg.com/viewimage/agents/2009_07/14/sh/project/1247538010806_000/216x162.jpg?t=1)有凸窗、深色窄窗与两个电梯核。阳台封闭比例、机房内格栅与洞口尺寸按照片估计。[东侧门廊](https://img1.soufunimg.com/viewimage/agents/2009_07/14/sh/project/1247537978863_000/216x162.jpg?t=1)上的圆形采光孔采用贯穿开口，院内另建[深色题字墙](https://img1.soufunimg.com/viewimage/agents1/2011_05/23/12/63/68/sh/houseinfo/402411401800/216x162.jpg?t=1)、[水池和棕榈](https://img1.soufunimg.com/viewimage/agents/2011_05/26/10/2/69/sh/houseinfo/407569971000/216x162.jpg?t=1)。题字墙位置和庭院灯具按航片与街道净空近似布置，水池保留喷嘴和静水面。庭院以 `shiliupuMingrenGarden` 接入，依赖三块占地，宿主为中楼。

主体与庭院合计 53,248 个三角面、45 批材质。按[前一段的接地与净空检查](banks31-shiliupu-street.md)，3 栋底面均命中世界 Y = -1.074，地面片在东门路一侧距路边最近约 1.01 米。每栋从南向北沿 2 个门洞分别取 5 个水平偏移与 4 个高度，120 条射线未与主体相交。该检查只反映源模型几何通畅程度，未改变游戏碰撞规则。
