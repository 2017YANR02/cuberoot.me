# 中华路 168 弄浦江公馆

[公馆入口](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-shiliupu-pujiang.ts)沿用[十六铺坐标与底图](banks31-shiliupu.md)。中心按占地包围盒计，X 向东、Z 向南，单位均为米。底图来自 [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)。每个 way 用 `reviewBatchedBuildings` 独立核对旧 GLB 的顶、底与外墙。最后一列供比对，合入时按 way 重新查询。

| 主键 | way | 东经、北纬 | X、Z | 原高 | 原网格和三角面 |
| --- | --- | --- | --- | ---: | --- |
| `shiliupuPujiangSouth` | [447024806](https://www.openstreetmap.org/way/447024806) | 121.494927, 31.224183 | -397.15, 3252.45 | 96 | root/107 664+12 |
| `shiliupuPujiangEast` | [447024804](https://www.openstreetmap.org/way/447024804) | 121.495503, 31.224373 | -342.35, 3231.30 | 96 | root/107 652+12 |
| `shiliupuPujiangNorth` | [447024816](https://www.openstreetmap.org/way/447024816) | 121.495016, 31.224780 | -388.65, 3186.00 | 96 | root/107 676+12 |
| `shiliupuPujiangWest` | [447024810](https://www.openstreetmap.org/way/447024810) | 121.494735, 31.224680 | -415.40, 3197.15 | 51.2 | root/24 7104+12 |

## 数量与体量

[房天下小区资料](https://www.fang.com/xiaoqu/sh-1210505382/)与[太平洋房屋小区档案](https://www.taiwu.com/xiaoqu/E00011381.html)列出 5 栋。[地块影像](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.4926992,31.2232149,121.4968211,31.2256258&bboxSR=4326&imageSR=3857&size=1216,832&format=jpg&f=image)可见盐码头街一侧长板楼的两组楼顶结构、东南独立楼、北侧高楼及与高楼呈折角的西侧较低楼体。在 4 个原占地中建 5 个楼梯电梯核，沿用街道边界。[32 层房源](https://m.fang.com/zf/sh/3_513334038.html)和[33 层房源](https://m.fang.com/esf/sh/8_1023122587.html?source_page=13)均有记录。未找到完整逐楼层数表，按高楼 32 层、低楼 16 层估计，主体平屋面约 96 米和 50 米。顶部风机、出屋面管路和楼梯间高度按屋面规模估计。

## 外墙和入口

[盐码头街方向照片](https://imgwcs2.soufunimg.com/house/2019_07/23/24cf2ff8-c74e-41c8-817c-f1822c95fbd4.jpg)同时显示沿街拱窗、底层铺面、门房金色穹顶、弧形梁和柱廊、两栋住宅的阳台与一侧低楼的檐口。按[转角](https://imgwcs2.soufunimg.com/viewimage/house/2019_07/23/2239083e-4a5e-4e2f-9593-e212795ae2e1/216x162.jpg?t=1)、[背向立面](https://imgwcs2.soufunimg.com/viewimage/house/2019_07/23/d1555f7f-3b85-4301-9e56-198c3783b757/216x162.jpg?t=1)及[阳台照片](https://imgs.soufunimg.com/viewimage/house/2012_12/27/sh/1356601759708_000/216x162.jpg?t=1)区分三面凸窗、成对的开敞或封闭阳台、侧墙细窗和设备搁板。门房、车行限高杆、石花钵和[侧门](https://imgs.soufunimg.com/viewimage/house/2012_07/18/sh/1342590225709_000/216x162.jpg?t=1)由 `shiliupuPujiangEntries` 跟随东楼。入口不用未经核实的商户名称。

[庭院圆亭](https://imgs.soufunimg.com/viewimage/house/2012_07/18/sh/1342590225150_000/216x162.jpg?t=1)可见六柱、镂空金属穹顶、三级深色踏步与花池。[园灯照片](https://imgs.soufunimg.com/viewimage/house/2012_07/18/sh/1342590226282_000/216x162.jpg?t=1)用于估计灯盘与石基座。铺地、庭院与树列由 `shiliupuPujiangCourt` 跟随北楼。亭子、花坛、灯具和檐口浮雕的具体尺寸、侧门在西边界上的位置根据照片与可用净空推估，未开挖车库。

## 局部检查

共 58,095 个三角面、67 批材质。按[白渡路一段的道路与底面检查](banks31-shiliupu-street.md)，四栋均从下方命中世界 Y = -1.074。石缘离盐码头街最近约 0.22 米。对北、西楼全部点沿西楼东墙外法线投影，分离距离约 0.26 米。东门沿进深取 17 米、横向 7 条线，并在世界 Y 为 -0.18、0.611、1.395、1.789 处逐层核对，28 条射线与 4 楼和两组庭院的网格均无相交。该检查只覆盖源模型，未修改整城碰撞和导航。
