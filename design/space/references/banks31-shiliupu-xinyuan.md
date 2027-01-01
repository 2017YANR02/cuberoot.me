# 新源广场双塔与白渡路侧低楼

[这一批模型](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-shiliupu-xinyuan.ts)在复兴东路、中山南路、白渡路和豆市街之间。底图及坐标换算见[十六铺](banks31-shiliupu.md)。X 向东、Z 向南，单位为米。表中位置取各栋地面轮廓包围盒中心。

## 原有占地

| 站点 | OSM way | 东经、北纬 | X、Z | 原高 | 原批次、三角面起点和数量 |
| --- | --- | --- | --- | ---: | --- |
| `shiliupuXinyuan268` | [505655117](https://www.openstreetmap.org/way/505655117) | 121.498555, 31.223551 | -51.85, 3322.75 | 128 | root/94 652+12 |
| `shiliupuXinyuan318` | [505655118](https://www.openstreetmap.org/way/505655118) | 121.497999, 31.223515 | -104.8, 3326.75 | 128 | root/107 1296+12 |
| `shiliupuXinyuanCourt` | [505655119](https://www.openstreetmap.org/way/505655119) | 121.498762, 31.223222 | -32.15, 3359.4 | 19.2 | root/23 7872+12 |
| 同上，西侧折角楼 | [505655120](https://www.openstreetmap.org/way/505655120) | 121.498205, 31.223131 | -85.15, 3369.5 | 19.2 | root/24 7988+48 |

两塔在 2026-12-29 清单中为 `verified-shell`，两座临街低楼为 `verified-boundary`。对首轮导出前的原 GLB 用 `reviewBatchedBuildings` 按 way 重算，分别得到唯一的完整匹配，共 84 个三角面。东侧低楼距东塔约 13.25 米，西侧低楼距西塔约 6.28 米，两栋低楼之间约 13.41 米。门厅和屋面均各自归属主体，保留楼间通道。表末列仅作历史核查，合图仍按 way 重算。

## 建筑依据

- [中山南路 268 号](https://www.amap.com/place/B001576GQA)和[中山南路 318 号](https://static.cninfo.com.cn/finalpage/2015-04-24/1200903289.PDF#page=30)分别对应这组塔楼。广场也叫东方国际金融广场，可查阅[双塔街景](https://www.officezj.com/loupanshow/3021)与 [OSM 商业地块](https://www.openstreetmap.org/way/1366786990)。这里与北侧 119 号东方证券大厦分属两个项目。
- [黄浦区能耗白皮书](https://www.ttbems.com/ttbems_govhtml2014/pdf/bps2015.pdf#page=29)以地上 40 层描述该项目，提及镀膜玻璃及局部大理石。高层建筑数据库在复兴东路按 Huaxia Financial Square 收录，[A 塔](https://www.skyscrapercenter.com/building/id/1951)与[B 塔](https://www.skyscrapercenter.com/building/huaxia-financial-square-tower-b/1952)均给出 42 层、191 米。[数据库照片](https://s3.amazonaws.com/images.skyscrapercenter.com/thumbs/22369_500x650.jpg)能与[金外滩花园一侧的双塔图](https://lezu850.oss-cn-shanghai.aliyuncs.com/uploads/images/building/n_v25f1c27d619f441568785f836cf795d4e.jpg)相互印证。由此修正底图按住宅每层 3.2 米推导出的 128 米高度。
- 模型保留双塔不同的朝向、宽度和进深。用两层门厅、31 层标准段、7 层退台与约两层高的顶部结构表达上述楼层口径。办公部分约至 158 米，顶部桁架约至 166 米，细长构件伸到约 191 米。分段高度、退台尺寸及长针落点均按现状图估计，未获得施工图。
- [街角照片](https://www.officezj.com/uploads/images/20220327/60b75fc4cee430c4536708f34dc09c77.jpg)可见宽面的绿玻璃、横向压条、侧墙竖向主肋、塔冠开口和短杆。[门厅照片](https://lezu850.oss-cn-shanghai.aliyuncs.com/uploads/images/building/n_v2ac4c7d9ff958469ead6cf1c0e5fc062d.jpg)可见环形雨篷、旋转门、大理石边柱、黑色铺地嵌条和棕榈花池。两座塔楼共用门厅构造，门牌与门的尺寸、数量和位置为近似。
- [街坊影像](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.4963679,31.2224398,121.4997305,31.2244066&bboxSR=4326&imageSR=3857&size=1216,832&format=jpg&f=image)用于核对两座低楼平面、屋面机房、西楼四座圆形通风设备与街道树列。低楼沿用 6 层体量，外装构造和窗格分布为估计。步道内收，保留东北角原天桥和楼梯，不修改道路网。

## 源模型复核

独立构建三组得到 54,427 个三角面、32 批材质。按 0.00001 容差合并顶点后检查坐标、法线、UV、退化和重合三角面，按[街景的逐面测量方式](banks31-shiliupu-street.md)，白渡路一侧铺地至路边的最窄余量约 1.44 米。局部机位覆盖双塔北立面、塔冠钢架、旋转门、低楼屋顶、白渡路树池和中山南路铺地。正式合并和 Blender 导出由集成环节另行核验。
