# 会馆弄与金外滩国际广场

[会馆弄建筑入口](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-shiliupu-huiguan.ts)沿用[十六铺底图](banks31-shiliupu.md)。东经、北纬和世界 X、Z 取各自占地包围盒中心，X 向东，Z 向南，长度单位为米。底图来自 [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)。合入前按每个 way 在原 GLB 用 `reviewBatchedBuildings` 核对原顶、底和四周，均仅一组匹配。重导时按 way 重新查询。

| 主键 | way | 东经、北纬 | X、Z | 原高 | 原网格和三角面 |
| --- | --- | --- | --- | ---: | --- |
| `shiliupuRiverview` | [447024807](https://www.openstreetmap.org/way/447024807) | 121.495107, 31.226265 | -379.95, 3020.65 | 12 | root/23 7052+12 |
| `shiliupuHuiguanEast` 北楼 | [1460171664](https://www.openstreetmap.org/way/1460171664) | 121.495678, 31.226618 | -325.65, 2981.4 | 12 | root/24 9676+28 |
| `shiliupuHuiguanEast` 南楼 | [1460171665](https://www.openstreetmap.org/way/1460171665) | 121.495740, 31.226379 | -319.80, 3008.00 | 12 | root/23 9608+28 |
| `shiliupuBundAnnex` | [1455832162](https://www.openstreetmap.org/way/1455832162) | 121.495575, 31.225528 | -335.45, 3102.75 | 29.7 | root/23 9596+12 |

## 酒店与临街两翼

[上海市国资委](https://www.gzw.sh.gov.cn/shgzw_zxzx_gqdt/20250410/3b011518cb0f4d41a8a77ca4ea666d90.html)确认外滩滨江国际人才公寓位于中山南路 36 号的滨江欣景大酒店，2025 年揭牌。按[酒店资料](https://hotels.ctrip.com/hotels/117933555.html)中的[门廊正面](https://dimg04.c-ctrip.com/images/1mc5j12000dvi7i0613D7_W_1280_853_R5_Q70.jpg)建玻璃雨篷、三间入口、中央旋转门、灯笼和招牌。[楼体夜景](https://dimg04.c-ctrip.com/images/1mc1d12000jf2gktc5999_W_1280_853_R5_Q70.jpg)可见竖向窗柱、浅色拱肩、折返檐口和侧向竖招。[Agoda](https://www.agoda.com/riverview-hotel-on-the-bund/hotel/shanghai-cn.html)标 20 层，[Hotels.com](https://www.hotels.com/ho125100992/shanghai-riverview-hotel-shanghai-china/)标 21 层。模型估作 20 层，3 层门厅以上接两道小窗层和 15 层客房。顶层设备间高度另按比例估计。

[光明食品集团](https://www.brightfood.com/default/detail?id=46168)和[全国城市农贸中心联合会](https://www.cawa.org.cn/index.php/home/member/HomeDetail.html?id=1163)分别列明上海蔬菜集团地址及 A 座。北楼按[联合会正面照片](https://www.cawa.org.cn/Public/Upload/image/20220721/62d8a4c02f8ea.jpg)建三开间、横向石缝、外开窗、上层窄高窗、绿徽及上蔬集团红字、五球灯和矮墙。[另一张较早街景](https://www.jwtgjgc.cn/images/0loupantu/1.jpg)屋顶仍有旧招牌，未重复叠加。南楼保留独立占地，门窗参考上述两张照片左侧低楼及酒店前景。南楼名称、门窗用途、后院立面和屋顶设施精确尺寸均未核实。欣、景、蔬三字用本地几何描出，沿用原有城市字体其余字形。

## 裙房与广场

[暖通设计说明](https://www.sohu.com/a/215532660_100016430)注明两层餐饮裙房、22 层办公主楼及位于裙房屋顶的闭式冷却塔。保留[既有主楼](banks31-shiliupu.md)，单独补足裙房、设备平台、风机、管路和格栅。[Esri 地块航片](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.4938144,31.2252246,121.4971770,31.2271914&bboxSR=4326&imageSR=3857&size=1216,832&format=jpg&f=image)用于定位北楼的条状屋面、裙房机组、广场波形深色铺装以及成排绿地。主楼楼顶在影像中随高楼倾斜投影向西北偏移，未另建一座屋顶。两楼之间的下沉空间只表达地面路径，未开挖地下层。裙房立面和铺装带宽度按比例估计。

`shiliupuRiverviewCourt`、`shiliupuQuayCourt`、`shiliupuAnnexCourt` 分别跟随酒店、临街两楼和裙房。合计 57,379 个三角面、58 批材质。按[白渡路一段的检查](banks31-shiliupu-street.md)，四个主体均从下方命中世界 Y = -1.074，轮廓与道路最近处是南翼会馆弄侧约 0.27 米。道旁新增绿化、树池和铺装的低处投影离车道边缘最少约 0.33 米。这些为源模型局部检查。
