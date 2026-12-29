# 连云港连岛中心渔港防波堤定位

2026-12-27 核对。目标是西连岛村西北侧、彩色消波块围绕的新红白塔。[扬子晚报的现场报道](https://www.yzwb.net/news/yw/202509/t20250928_270457.html)和[灯塔目录的西连岛第 2 项](https://www.ibiblio.org/lighthouse/cnjsn.htm)可以核对外观。目录第 1 项是原短堤上的红色钢塔。

## 场景定位

以下是 WGS84 建模候选点，按东经、北纬排列。小数位用于模型拼接，估计误差只供场景取景参考。未取得灯塔测量成果或防波堤竣工图。

| 位置 | 东经 | 北纬 | 根据与估计误差 |
| --- | ---: | ---: | --- |
| 西南堤头灯塔 | 119.42843° | 34.77575° | 堤头展宽区中的近似塔轴，约 10–15 米 |
| 主转折 | 119.43068° | 34.77703° | 两段影像拟合轴的交会处，约 10–15 米 |
| 东侧接陆处 | 119.43847° | 34.77754° | 结合岸线与工程总长反推，约 20–40 米 |

从塔向岸，沿真北顺时针约 **55.6°** 走约 **250 米**，向右转约 **30°**，沿 **85.5°** 走约 **715 米**。面朝岸时左侧为外海，右侧为港池。反向从岸看，先向 265.5°，再向 235.6°。[开工资料](https://yyj.moa.gov.cn/fzgh/201904/t20190419_6209236.htm)和[连云港发布的竣工报道](https://www.ourjiangsu.com/a/20231120/1700469871395.shtml)均给出防波堤总长 965 米和码头长 557 米。两段分长是建模估计，工程起止桩号和堤头圆弧计长方式未公开。

## 位置依据

- [海事局 2016 年第 41 期航行公告，云海航 059 号](https://bhhb.org.cn/webfile/upload/2017/12-01/131251188473906250.pdf#page=7)列出渔港水域边界。该刊注明采用 CGCS2000，航海用途等同于 WGS84。第 6 点到第 5 点长约 704 米，真方位约 85.48°，平行于长堤且在其海侧约 40 米。第 11 点距候选塔位约 9 米，第 1 点距候选接陆处约 22 米。水域界点只用于核对方向和范围。
- [Copernicus Sentinel-2](https://dataspace.copernicus.eu/data-collections/copernicus-sentinel-missions/sentinel-2) 的 50SQD 瓦片覆盖全堤。采用 2026 年 [10 月 2 日](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2C_50SQD_20261002_0_L2A)、[10 月 7 日](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2B_50SQD_20261007_0_L2A)、[10 月 14 日](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2A_50SQD_20261014_1_L2A)、[10 月 27 日](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2B_50SQD_20261027_0_L2A)、[11 月 21 日](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2C_50SQD_20261121_0_L2A)、[11 月 26 日](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2B_50SQD_20261126_0_L2A)、[12 月 1 日](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2C_50SQD_20261201_0_L2A) 七期 L2A 的 B08 近红外数据。各像元 10 米，在 WGS84 / UTM 50N（EPSG:32650）内用短堤两侧的半峰边缘估计中心线。长堤避开码头和船只，按外海侧边缘拟合方向并向港内平移约半个亮带宽度。转回 EPSG:4326 后求大地线方位角，七期结果分别落在 55.5°–55.7° 和 85.3°–85.6°。多期一致性只能说明走向稳定，无法分辨塔身中心。
- [OpenStreetMap 的 2022 年施工期短堤](https://www.openstreetmap.org/way/1062479794)仅作初步比对。[MarineRadar](https://www.marineradar.com/lighthouse/xlindo-22048)列出的东经 119.4281°、北纬 34.7757° 与灯塔目录所链地图的视图中心取整值相同，距本表候选位置约 31 米，未作为独立测量点。未混用 GCJ-02 或 BD-09 坐标。

## 堤宽与取景

原图为 1921 × 1280 像素。按两段堤顶边线、海平线和约 30° 的转角反推，横向 36 毫米画幅的等效焦距约 29–30 毫米，俯角约 14°。以灯塔轴为中心朝转折点看，机位约在塔后 71 米、向港池一侧偏 11 米、高出台面 22 米。相机内参、潮位和各构筑物标高未知，下面的宽度为同一机位下的透视估算。

| 部位 | 建模参考 | 限定 |
| --- | --- | --- |
| 堤顶通道连侧墙 | 约 6–7 米 | 按原图推算，卫星像元不足以分辨通道 |
| 堤身两侧临水线之间 | 约 38–42 米 | 含护坡和消波块。近红外亮带半峰宽约 19–25 米，深色或浸水部分响应弱 |
| 堤头 | U 形平台约 11 米，临水总宽约 48–50 米 | 彩色块沿端头环绕，外层和下层继续延伸至水中 |
| 码头 | 从主转折往岸约 90–100 米开始，泊船立壁偏向港内约 24–30 米 | 起点和偏距由影像及原图估计，557 米按工程报道 |

[江苏省文旅项目资料](https://file.smejs.cn/group1/M00/03/E7/rBIAAWQLGUCAHlEFACUwZSxyvMU392.pdf#page=14)记载了扭王字块安装。[专项债项目资料](https://www.governbond.org.cn/uploadFiles/32/attachFiles/202306/fe12dd91-653d-4d56-9e8c-ba65ef448919.pdf#page=80)中的 9.5 米指渔港周边改扩建道路，不能套用到堤顶。灯塔目录的约 20 米是灯光焦平面海拔，塔身高度需从台面另计。

## 地球中景真彩地图

[连岛 WebP](../../../core/packages/client/public/assets/space/atlas/liandao-20261201.webp)来自 [Sentinel-2C 2026-12-01 影像记录](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2C_50SQD_20261201_0_L2A)中的 [TCI 真彩 GeoTIFF](https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/50/S/QD/2026/12/S2C_50SQD_20261201_0_L2A/TCI.tif)。拍摄时刻按影像记录为北京时间 10 时 58 分，整景云量约 0.018%。采用 B04、B03、B02 三个可见光波段，未混入近红外、其他日期影像、地图标注或生成图。

- 源投影 EPSG:32650，左上外缘 (699960, 3900000)，东西、南北像元间距均为 10 米。取本区所需的 9 个内部数据块，按目标像元中心反投影并双线性采样。
- 输出为正北朝上的 EPSG:3857，按西、南、东、北排列的投影边界为 `[13282212, 4120948, 13307212, 4145948]` 米。投影范围为 25 千米见方，WGS84 椭球上中心横向跨度约 20.56 千米、纵向约 20.46 千米，地面分辨率约 10 米。
- 按 MapLibre 图像源的左上、右上、右下、左下顺序，WGS84 外缘经纬度为 `[[119.31614046515718, 34.86793139153235], [119.54071928618706, 34.86793139153235], [119.54071928618706, 34.68346447983227], [119.31614046515718, 34.68346447983227]]`。若按左上外缘为原点，塔、主转折、接陆点分别约在像素 (1024, 1024)、(1045, 1010)、(1116, 1004)。
- WebP 为 2048 × 2048 像素，质量 90，保留完整 Alpha。四边各 164 像素由透明平滑过渡到不透明，中心不调色。文件共 662002 字节，SHA-256 为 `384053cd278ac91514c62b1d0d2110188021a31edf098a542e48bb4d1a3f3a34`。

影像公开使用时保留署名 **Contains modified Copernicus Sentinel data 2026**。[Copernicus 数据使用说明](https://ecds.ecmwf.int/licences/ec-sentinel)。施工期矢量位置参考 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。

## 海岸宽幅真彩地图

[海岸 WebP](../../../core/packages/client/public/assets/space/atlas/liandao-coast.webp)覆盖连岛周边约 82 千米，供地图缩放到渔港之前显示。[东侧 50SQD](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2C_50SQD_20261201_0_L2A)与上图同源，西侧补入 [50SPD](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2C_50SPD_20261201_0_L2A) 的 [TCI 真彩数据](https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/50/S/PD/2026/12/S2C_50SPD_20261201_0_L2A/TCI.tif)。两景均由 Sentinel-2C 于 2026-12-01 过境时获取，轨道 R132，处理基线 05.13，西侧整景云量约 0.005%。公开使用时同样保留 **Contains modified Copernicus Sentinel data 2026**。

- 两景共用 EPSG:32650，原图左上角北坐标均为 3900000 米，西、东两景左上角东坐标分别为 600000、699960 米。取两份 GeoTIFF 内置的 40 米概览数据，共读取 35 个必要数据块。两景相差 2499 像素，重叠 246 像素，重叠带平滑混合后按目标像元中心双线性采样。
- EPSG:3857 的西、南、东、北边界为 `[13244712, 4083448, 13344712, 4183448]` 米，对应的 WGS84 经度、纬度边界为 `[118.97927223361235, 34.405992113345214, 119.87758751773188, 35.14385728479287]`。椭球上中心横向跨度约 82.23 千米，纵向约 81.86 千米。北朝上，连岛灯塔位于画幅中心。上图的四边对应宽幅图的像素外缘 `[768, 768, 1280, 1280]`。
- WebP 为 2048 × 2048 像素，质量 90，四边各 164 像素平滑羽化，中心完全不透明。文件共 938910 字节，SHA-256 为 `28da23a13db22ba3b681dddd3196e452d716249f7cd1983e56125c2034ebc001`。
