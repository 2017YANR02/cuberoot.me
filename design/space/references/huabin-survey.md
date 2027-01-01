# 华滨家园与春申港两岸的地理核对

## 小区边界

上海徐汇长桥街道的华滨家园在龙吴路 1323 弄。[上海徐汇公布的居民区概况](https://m.thepaper.cn/newsDetail_forward_5553823)记载两期共 12 栋住宅、23 个门牌，2011 至 2012 年交房。东侧是[龙吴路](https://www.openstreetmap.org/way/47006792)，南侧以[中心通道](https://www.openstreetmap.org/way/499565654)为界，西侧和北侧沿[春申港](https://www.openstreetmap.org/way/544043620)。[房产资料](https://www.jia.com/zxq/shanghai/lp-15649/xqcs/)也用「春申塘」指称西、北两侧水道。通道以南是龙吴路 1343 弄[华沁家园](https://m.fang.com/xiaoqu/strategy/sh/1211039908.html)。

按 [OpenStreetMap 华滨家园地块](https://www.openstreetmap.org/way/1431475998)的多边形计算，重心在 WGS84 经度 121.4454048、纬度 31.1419226，场景坐标约为 `(-5109.9, 12409.6)`。外包范围为东经 121.4442096 至 121.4468242、北纬 31.1402265 至 31.1440315，按场景投影约 6.44 公顷。该范围用于选景，未核实产权边界。

场景使用米制 X 向东、Z 向南。经纬度投影时将角度差转为弧度，分别乘以 `6378137 × cos(31.2534°)` 和 `6378137`。起点取经度 121.4991、纬度 31.2534，Z 用原点纬度减目标纬度。商业地图或街景坐标需先核准坐标系。

[上海底图](../../../core/packages/client/public/assets/space/shanghai-v1/huangpu.json)内的 12 个住宅闭环与 OSM 顶点投影至 0.1 米后逐点一致。底图另含龙吴路双向车道、中心通道及[沿河步道](https://www.openstreetmap.org/way/545850449)。地块边界和春申港河道中心线需另查 OSM。11 栋住宅沿用了 12 米缺省高度，仅 544164098 匹配到 70.5 米的模型估值。

## 住宅与商业

下表按北到南排列。经纬度取 **OSM 原始轮廓重心**，角度和楼层列为[场景采用的估计](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-homes-plan.ts)。角度从正东向北量至楼体长边。正南立面法线向东偏转同一角度。记录号指 3D-GloBFP 第 2435 网格内用于核对凹凸轮廓的候选。不同资料中高楼屋顶相对地面有偏移，取形时先对齐楼列、河道和街角，再校正楼体长度与进深。

| OSM way | 经度 | 纬度 | 记录号 | 东偏北 | 估计层数 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1302204177 | 121.4455640 | 31.1437168 | 645765 | 2.2° | 17 |
| 1302204176 | 121.4455892 | 31.1431046 | 459423 | 3.2° | 25 |
| 1302204175 | 121.4449321 | 31.1427406 | 459422 | 9.8° | 35 |
| 544164099 | 121.4456026 | 31.1423226 | 459420 | 16.3° | 34 |
| 1302204174 | 121.4445627 | 31.1420487 | 459419 | 1.5° | 35 |
| 544164098 | 121.4458024 | 31.1417698 | 645746 | 22.7° | 32 |
| 1302204173 | 121.4447602 | 31.1414045 | 459376 | 2.8° | 34 |
| 544164100 | 121.4460193 | 31.1413322 | 459366 | 29.2° | 14 |
| 1302204172 | 121.4447602 | 31.1409451 | 459374 | 10.1° | 15 |
| 544164102 | 121.4462447 | 31.1408440 | 459363 | 19.4° | 15 |
| 544164101 | 121.4454361 | 31.1408272 | 459373 | 19.2° | 13 |
| 1302204167 | 121.4447208 | 31.1404159 | 459368 | 13.6° | 15 |

[房天下 2018 年航拍](https://img360wcs.soufunimg.com/2018/01/24/sh/720/298e6128240b429a9339b66b72c75838/html/index.html?nc=1210467982&type=hangpai&channel=esf&p=100)提供三个方向的视角。沿[中心花园上方向南](https://img360wcs.soufunimg.com/2018/01/24/sh/720/298e6128240b429a9339b66b72c75838/html/pano/ufgwm4z4ZAMD2vsH/pano.tiles/mobile_f.jpg)观察，按窗列间距与深色底层分段计数。结合[东侧俯视](https://img360wcs.soufunimg.com/2018/01/24/sh/720/298e6128240b429a9339b66b72c75838/html/pano/t5Y4SLhxxuyI4vHh/pano.tiles/mobile_d.jpg)和[西岸朝南](https://img360wcs.soufunimg.com/2018/01/24/sh/720/298e6128240b429a9339b66b72c75838/html/pano/X4IFmqMfu1wAqtxP/pano.tiles/mobile_b.jpg)的角度复核遮挡。544164102 可辨约 14 排住宅窗与一层沿街商业，544164101 约有 10 排浅色窗和 3 层深色底座。部分楼层被树冠或前楼遮挡，取同组相对高度估计。尚无逐栋竣工资料。

南侧原始轮廓中，544164102 和 1302204167 离车道中心线最近的角点各约 6.9 米和 7.6 米。两处均可容纳向南开口的沿街商铺。[中心通道布局](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-street-plan.ts)按通道东偏北 16.15° 的方向分别布置两侧商铺。北排从西到东分约 62 米、59 米和 59 米三段，留出通行口和[华滨南入口](huabin-gate.md)。各段纵深和进退关系由影像估计。

## 过街与隔河视野

[外围轮廓](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-neighbors-plan.ts)将 49 个原始建筑编号对应到 [47 栋外围主体](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-neighbors.ts)。覆盖中心通道南边首排、春申港西岸和龙吴路以东两处街坊。另从扩展天际线取聚鑫园三栋，补底图缺失的龙瑞路圆厅与弧形附楼、幼儿园连廊。

| 位置 | 地图依据与取形 |
| --- | --- |
| 华沁北排 | 1302204195 与 1302204194 对应西楼，1302204196 与 1302204197 对应东楼。[南向航拍](https://img360wcs.soufunimg.com/2018/01/24/sh/720/298e6128240b429a9339b66b72c75838/html/pano/ufgwm4z4ZAMD2vsH/pano.tiles/mobile_f.jpg)和 3D-GloBFP 记录 459135、459126 均支持两栋连体双单元。西楼按可辨窗列约 28 层，东楼参考相对高度及约 94 米的模型估值取 33 层。各栋沿中线分成两个碰撞轮廓。 |
| 通道西端 | 底图南界在北纬 31.14°，西楼和[近河商业楼](https://www.openstreetmap.org/way/1302204170)被裁切。按完整 OSM 轮廓和记录 459133 补回约 69 米长、37 米深的商业楼。参照[河弯处商业街区](https://img360wcs.soufunimg.com/2018/01/24/sh/720/298e6128240b429a9339b66b72c75838/html/pano/X4IFmqMfu1wAqtxP/pano.tiles/mres_b/l2/4/l2_b_4_4.jpg)采用六层蓝灰玻璃和红色转角。 |
| [中恒苑](https://www.openstreetmap.org/way/1431475997)河畔 | [长桥第三幼儿园平福园](https://www.shangnaxue.net/school/1792793163152306177.html)的地点亦见[徐汇区政府采购文件第 16 页](https://sh-gov-open-doc.oss-cn-shanghai.aliyuncs.com/1108QZ/54768aae-e546-4261-a254-f05cb562af8e.pdf#page=16)。[南栋 1303420425](https://www.openstreetmap.org/way/1303420425)标作幼儿园，[北栋 1303420426](https://www.openstreetmap.org/way/1303420426)标作住宅。两栋的实际用途归属未逐栋核实，模型依屋面与外墙实景定位。 |
| 西岸住宅 | 1303420411 至 1303420423 及 1303420428 至 1303420434 共 20 栋，按可辨窗列估为六层。[2018 年北排](https://img360wcs.soufunimg.com/2018/01/24/sh/720/298e6128240b429a9339b66b72c75838/html/pano/ufgwm4z4ZAMD2vsH/pano.tiles/mres_r/l2/5/l2_r_5_5.jpg)已有红瓦坡顶和老虎窗，[当时的南排](https://img360wcs.soufunimg.com/2018/01/24/sh/720/298e6128240b429a9339b66b72c75838/html/pano/X4IFmqMfu1wAqtxP/pano.tiles/mres_b/l2/5/l2_b_5_4.jpg)尚可辨灰平顶与楼梯间斜檐。[较新影像](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.44267164799942,31.140032611144115,121.44435293967915,31.142008904769177&bboxSR=4326&size=560,770&imageSR=3857&format=jpg&f=image)显示南排屋面也已呈红色，两片均取坡顶。1303420418、1303420420 靠河的端墙约收进 0.9 米、1.3 米，给岸边步道留出约 4 米。 |
| 西岸北段 | [坤政商务楼](https://www.openstreetmap.org/way/1303420437)按红砖色立柱、浅色竖带和深色坡屋顶取形。1303420438、1303420439 按[俯视图](https://img360wcs.soufunimg.com/2018/01/24/sh/720/298e6128240b429a9339b66b72c75838/html/pano/X4IFmqMfu1wAqtxP/pano.tiles/mres_d/l2/2/l2_d_2_4.jpg)处理为相接的蓝灰色长楼和侧楼。侧楼原始轮廓涵盖了露天空地，沿西侧收窄以留出院子。[北边的低屋](https://img360wcs.soufunimg.com/2018/01/24/sh/720/298e6128240b429a9339b66b72c75838/html/pano/X4IFmqMfu1wAqtxP/pano.tiles/mres_d/l2/2/l2_d_2_5.jpg)对应 1303420441 至 1303420443，取蓝色板顶，南边的 1303420424 取灰顶。 |
| 龙吴路口 | 龙瑞路 135 号的[徐汇实验幼儿园](https://www.thepaper.cn/newsDetail_forward_2298700)沿[园界](https://www.openstreetmap.org/way/544553363)布置三栋教学楼 1302204178 至 1302204180。结合[俯视角度](https://img360wcs.soufunimg.com/2018/01/24/sh/720/298e6128240b429a9339b66b72c75838/html/pano/t5Y4SLhxxuyI4vHh/pano.tiles/mobile_d.jpg)和记录 460316、460337、460339、460340，中排楼长由约 43 米缩至约 27 米，东侧留出活动场地。对街圆厅、弧翼及前池据记录 460341 至 460344 和[龙瑞路口卫星图](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.44603423135887,31.140032611144115,121.44950189544828,31.144075029922654&bboxSR=4326&size=990,1350&imageSR=3857&format=jpg&f=image)补形，未核实圆厅用途。 |
| [中海瀛台一期](https://www.fang.com/xiaoqu/sh-1210124662/)西排 | [龙吴路临街三塔](https://img360wcs.soufunimg.com/2018/01/24/sh/720/298e6128240b429a9339b66b72c75838/html/pano/t5Y4SLhxxuyI4vHh/pano.tiles/mobile_r.jpg)对应 1303420394 至 1303420396。按记录 460346、460370、460376 及相接屋面，楼长约 60 米，东偏北约 37°。由南到北取 29、30、31 层。 |
| 瀛台内外两排 | 1303420397 至 1303420399 结合记录 460354 至 460356、460377 至 460383、460385、460407 至 460411 按约 50 米双端凸出楼体，东偏南约 35°。1303420400 至 1303420402 据记录 460365、460400、460386 按约 37 米单核楼体，东偏北约 44°。[沿龙瑞路向东看](https://img360wcs.soufunimg.com/2018/01/24/sh/720/298e6128240b429a9339b66b72c75838/html/pano/t5Y4SLhxxuyI4vHh/pano.tiles/mobile_b.jpg)可辨内排约 18 层，外排被前楼遮住，按相对高度同取 18 层。 |
| 瀛台北口 | 1303420403 取记录 460418 的单核轮廓。按[龙吴路朝北的航拍](https://img360wcs.soufunimg.com/2018/01/24/sh/720/298e6128240b429a9339b66b72c75838/html/pano/t5Y4SLhxxuyI4vHh/pano.tiles/mres_r/l2/4/l2_r_4_5.jpg)估计屋檐高度。相机离地约 109 米，沿视轴距楼约 237 米。按正方形视角 90° 反投影，屋檐低于地平线约 0.23 个半幅，楼身约 54 米。按 18 层处理，未直接采用 68.5 米的遥感估值。 |
| 龙瑞路商住楼 | [龙瑞路](https://www.openstreetmap.org/way/168556207)北侧 1303420393 取记录 460352 的五段弧形，南侧 1302204216 取记录 460350 的折线。[北侧航拍](https://img360wcs.soufunimg.com/2018/01/24/sh/720/298e6128240b429a9339b66b72c75838/html/pano/t5Y4SLhxxuyI4vHh/pano.tiles/mres_b/l2/5/l2_b_5_3.jpg)可辨露台和转折。2020 年 2 月 24 日的百度街景可见[北侧阳台与底商](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224163853050GF&pos=1_3&z=4)、[南侧柱廊与上层住宅](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224163853050GF&pos=1_0&z=4)和[路边护栏](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224163853050GF&pos=2_7&z=4)。两侧均按底商一层、住宅五层。部分[西段店招](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224163851060GF&pos=3_7&z=5)和[东段店招](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224163854662GF&pos=1_4&z=4)按历史照片简写和估位，未核实商户现况。 |

[楼间绿化和园路](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-neighbors-garden.ts)以屋角、院落和[可辨的树带与道路](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.44676979646874,31.14169449441974,121.44992221836821,31.14398519839424&bboxSR=4326&size=1050,893&imageSR=3857&format=jpg&f=image)作参照。树位和步道转弯位置由场景估计。171 株树的树干、8 段护栏和 35 根柱廊立柱与建筑共用地面碰撞索引，树冠和低矮绿篱留出行走空间。中心通道、龙吴路、河岸和水面另行建模。

西岸 20 栋住宅的草带与北侧散水从 `westVerge` 共用地块轮廓，行走标高分别为 −0.650 米和 −0.685 米。每段各取 5 个位置，启用 `huabinWestPlanting` 后 200 处与模型一致，关闭后同一批位置回到原地形。龙瑞路南侧 1302204216 的窗间墙使用普通石饰面。此前误用带建筑泛光的材质，局部四机位的夜间墙面亮度中位落在 116 至 122，修改后为 26 至 28，日景各差不超过 0.2。统计以 8 位 RGB 加权，仅观察同一面墙，未加完整城市环境贴图和泛光。近景机位 `[-4786.684,1.19,12453.4] → [-4778.62,9.39,12467.986]`，视场 59°。

### 西岸两栋楼的南北顺序

[2018 年正上方航拍](https://img360wcs.soufunimg.com/2018/01/24/sh/720/298e6128240b429a9339b66b72c75838/html/pano/X4IFmqMfu1wAqtxP/pano.tiles/mobile_d.jpg)中，上中路在顶端。以 1303420434、433、432、430、431、422、421、423 八栋住宅屋面中心做平面相似变换，按 18.5 米屋顶高度估计相机约高 138 米，八处平面偏差最大约 3.2 米。[2025 年 4 月 7 日垂直影像](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.44298689018937,31.14155974712712,121.44428989124116,31.1429072200533&bboxSR=4326&size=372,450&imageSR=3857&format=jpg&f=image)也能辨认北侧阶梯形体量和南侧淡色屋面。

- [从华滨向西看](https://img360wcs.soufunimg.com/2018/01/24/sh/720/298e6128240b429a9339b66b72c75838/html/pano/ufgwm4z4ZAMD2vsH/pano.tiles/mres_r/l2/5/l2_r_5_4.jpg)可辨三个红色尖顶、圆弧窗带、白线球场和东低西高两级屋面。其中两处红尖顶在俯拍中投到场景 `[-5278,12368]` 和 `[-5264,12354]` 左右，均在北侧地块。GloBFP 459405、459406 给出约 10.2 和 12.6 米，按三、四排窗分别取约 10.5 和 13.6 米。
- 南楼靠近 1303420422、423。[侧向实景](https://img360wcs.soufunimg.com/2018/01/24/sh/720/298e6128240b429a9339b66b72c75838/html/pano/ufgwm4z4ZAMD2vsH/pano.tiles/mres_r/l2/5/l2_r_5_3.jpg)可辨三排拱窗，按三层白色折角楼处理，屋顶条板取较新的影像。GloBFP 459401、459402 的高度与窗列不符，仅用于比对转角。两栋[建筑、散水和碰撞轮廓](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-pingfu-plan.ts)都收在各自原地块内。

隔河机位为 `[-5217.87,1.154,12386.36] → [-5271.44,5.19,12363.613]`，视场 46°。每栋沿外墙向外偏移 0.629、1.122、1.694 米各走一圈，共 614.02 米，局部地形中 2,841 个采样点未检出阻断。邻接操场和岸线另行核对。

### 平福路桥东侧聚鑫园

[平福路 188 号聚鑫园](https://www.bcshanghai.com/office/336/caohejingjuxinyuan)有四栋六层办公楼。[楼宇资料](https://www.lezubangong.com/loupan/l1046)给出的层高为 4.5 米。沿用前述约 138 米机高，[2018 年河弯处航片](https://img360wcs.soufunimg.com/2018/01/24/sh/720/298e6128240b429a9339b66b72c75838/html/pano/X4IFmqMfu1wAqtxP/pano.tiles/mres_b/l2/4/l2_b_4_4.jpg)西楼两个转角顶部和底部相对地平线的像素距分别约为 471 与 589、427 与 539。由此估算西楼约高 28 米。3D-GloBFP 两栋临河楼 459341、459133 的推算高度约 86 米和 90 米，与层数和航拍均不符，这里只参考轮廓。

- [建筑模型](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-juxin.ts)按六层加女儿墙取 27.74 米。西北楼 [1302204169](https://www.openstreetmap.org/way/1302204169)保留原有七个转角，东北楼 [1302204170](https://www.openstreetmap.org/way/1302204170)补全裁切边。两栋均有[粉红色折角和蓝灰金属分格](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224113609199GF&pos=1_4&z=4)以及[窄侧开扇](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224113610199GF&pos=1_4&z=4)。南楼 [1302204168](https://www.openstreetmap.org/way/1302204168)及内院东楼 [1302204171](https://www.openstreetmap.org/way/1302204171)参照[庭院上方航拍](https://img360wcs.soufunimg.com/2018/01/24/sh/720/298e6128240b429a9339b66b72c75838/html/pano/X4IFmqMfu1wAqtxP/pano.tiles/mres_b/l2/4/l2_b_4_3.jpg)取黄色转角。南楼的[楼梯间窄窗](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224113616247GF&pos=1_3&z=4)由西墙转到南面。三栋超出主图的楼沿用天际线编号和原平面，替换原 12 米占位。
- [入口与围墙](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-juxin-gate.ts)沿[街坊北沿](https://www.openstreetmap.org/way/545850452)与[平福路](https://www.openstreetmap.org/way/232168647)布置。朝西入口参照 2020 年 2 月 24 日的[园名石墙和伸缩门](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224113612277GF&pos=2_4&z=4)、[黄色岗亭和砖柱](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224113612277GF&pos=1_3&z=4)。[2025 年影像](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.4428818094594,31.138523441466795,121.44534069854097,31.14043685302197&bboxSR=4326&size=702,639&imageSR=3857&format=jpg&f=image)可辨内院绿带、屋顶设备带和车道。门前与平福路东侧步道以 9 米开口、−0.632 米标高相接。
- 推荐河湾机位 `[-5300.026,1.018,12622.266] → [-5259.2,10.88,12654.32]`，视角 54°。门外机位 `[-5304.07,1.089,12713.88] → [-5288.22,2.79,12710.99]`，视角 64°。在独立地形中沿四楼外墙偏移 0.688 和 1.081 米各走一圈，再查入口五条平行线和三条内院通道。16 条路线合计 2,514.3 米，14,213 个行走位置未见阻断。最大步面差 98 毫米，位于内院东楼南角与原地形交界。

## 朝西北俯瞰

[华滨家园相机](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-cameras.json)从东南看向西北。用 1440 × 900 像素、垂直视角 45°、高度 165 米的日景，沿地面投影辨别上中路后方缺楼的位置，再查[西北侧航片](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.43657696566044,31.14030210572935,121.4476104423086,31.14991407926943&bboxSR=4326&size=1050,1070&imageSR=3857&format=jpg&f=image)。这里采用的影像日期为 2025 年 4 月 7 日。原图左上角对应场景坐标 `[-5950, 11520]`，图中朝右、朝下每像素分别增加 1 米 X、Z。

[园南和百色路的轮廓表](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-yuannan-plan.ts)里，`record` 指 3D-GloBFP 第 2435 网格的原始记录，`way` 指底图已有的建筑。[四组模型](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-yuannan.ts)共补 48 个建筑体量，另沿用上中路两栋原有轮廓。住宅层数按遥感估高取约六层，部分短楼和灰顶楼取四至五层。27 条楼间道路按可见空隙和转角估位，宽约 2.6 至 4.6 米。另有 4 条通往楼门的短步道，宽约 2.3 米。239 株树按道路两侧与屋前绿带布置，树干与新增楼体按地块同步加入碰撞。四处草地、31 条道路和步道及一处院落共用各自的模型高度和行走高度。

| 地块 | 判读和取形 |
| --- | --- |
| [园南二村](https://www.openstreetmap.org/way/1431475990) | 补东南部 17 栋。靠北六处浅屋面保留灰白色，其余沿上中路布置红瓦坡顶。[俯视图](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.43657696566044,31.141290252541882,121.44198862325455,31.1451530082636&bboxSR=4326&size=1545,1290&imageSR=3857&format=jpg&f=image)能辨认转折楼，记录 646055、459514、459500 的相邻单元错开约 4 至 5 米。北面原有高层保留。 |
| [园南三村](https://www.openstreetmap.org/relation/19625995) | 北片 1431475991 补 18 栋，记录 646110 和 646106 的楼梯单元沿百色路分三段错开。南片 1431475992 补三栋，保留沿上中路的 [1203106017](https://www.openstreetmap.org/way/1203106017) 和 [1203106018](https://www.openstreetmap.org/way/1203106018) 的内凹轮廓，加坡屋面。两片之间留出园南中学校园。西南侧另有院落，按记录 459326、645844、459320、459316 简化为四处灰顶或蓝顶低楼，用途未核实。 |
| [百色路 133 弄](https://www.openstreetmap.org/way/1431475996) | [航片](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.44204116361954,31.143850451101624,121.4440376974892,31.14578182896248&bboxSR=4326&size=570,645&imageSR=3857&format=jpg&f=image)上可见沿百色支路两栋短楼、东侧三排斜向楼和南侧一栋长楼。取深灰色坡顶及灰色平屋面，南界截至[徐汇区考试院](https://www.openstreetmap.org/way/544164097)。 |

百色路 133 弄采用 2025 年 4 月航片中的旧貌。[徐汇区政府的搬迁报道](https://www.xuhui.gov.cn/xwzx_zwxx/20250911/563257.html)记载，配合泉江路南延伸工程，小区已于 2025 年 9 月 10 日集中搬迁。南排长楼按[同篇报道的照片](https://www.xuhui.gov.cn/xwzx_zwxx/20250911/563257/0d653bde93972e7a3b6da1a5934f8928.jpg)和记录 645877 的北侧四处凹口建六层，补屋顶水箱、包阳台、窗栅和门前树列。西侧墙色与路口参考[2019 年 5 月百色支路街景](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905180731245839M&pos=0_0&z=3)。车道入口与[百色支路人行道](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-garden-sidewalks.ts)共用连接点和高程。

同一机位还有几处应保留的低平区域。

- [园南中学](https://www.openstreetmap.org/way/543913616)内能辨红色跑道和绿场，[上海工商外国语学校](https://www.openstreetmap.org/way/544164096)内能辨蓝色内场和红色跑道。校园与[上海植物园](https://www.openstreetmap.org/way/47005216)林地各自建模，详见[西北侧两所学校](huabin-homes.md#西北侧两所学校)和[展览温室](huabin-conservatory.md)。
- 左下方若干矩形水面属于[长桥水厂](https://www.openstreetmap.org/way/543913617)。地点与[上海城投公开文件第 20 页](https://www.chengtou.com/images/Attach/Attaches/month_2107/202107160510397603.pdf#page=20)描述相符。
- 右侧龙吴路、百色路、上中路间，航片中有草地、露天停车带和裸地。[徐汇区规划资源局已审定 xh290-09 地块住宅设计方案](https://www.xuhui.gov.cn/xxgk/portal/article/detail?id=8a4c0c069a97abda019f3bed24c42ce5&menuCode=xhxxgk_gtj_xmgl_xzxkjg)。[上中隐翠的项目进展](https://sh.newhouse.fang.com/loupan/1210224134/dongtai/)已列出 2026 年 12 月的园林施工照片，预计 2028 年 6 月交付。当前场景按较早的航片复原这处开敞地。

### 园南二村北部

[徐汇区 2019 年报道](https://m.thepaper.cn/newsDetail_forward_5040850)说明高层小区共有五幢。[北部轮廓和通路](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-yuannan-towers-plan.ts)对齐百色路 667543958。[北部模型](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-yuannan-towers.ts)沿用这五幢的原始底图轮廓，低楼和沿街设施单独加载。

| 建筑 | 判读和取形 |
| --- | --- |
| 四幢折角楼 | [北排](https://www.openstreetmap.org/way/1365674778) 1365674778 至 1365674780 和南侧 1365674781。三栋原高仅 12 米。3D-GloBFP 记录 646099、646097、646101、646104 的主体高度约 55、59、58、55 米，北侧内角处可见接近方形的附属轮廓。按[折角正面](https://img3.soufunimg.com/viewimage/agents/2013_11/30/M05/09/9D/wKgFr1KZhh-IeuhjAAIssobJN6cAAPBjAGv2pkAAizK847/640x480.jpg?t=1)和[背面](https://img3.soufunimg.com/viewimage/agents/2013_11/30/M01/09/93/wKgFr1KZOx6IQ48pAANkhxk-IUAAAO9sAD3cycAA2Sf953/640x480.jpg?t=1)补转角凸窗、顶层连续两排挑窗和山墙的窄窗。 |
| 阶梯楼 | [1365674804](https://www.openstreetmap.org/way/1365674804) 北宽南窄。参考[新民晚报 2024 年 11 月的改造报道](https://www.sohu.com/a/826820398_121286085)和[改造后外墙](https://q3.itc.cn/q_70/images03/20241114/3dda417e8d7b49c79d221d0cc4783a35.jpeg)，北立面采用白色墙面、转角窗、内凹楼梯平台和石拱。照片依外形匹配，入口尺寸为估计。 |
| 院内低楼 | 1365674802、1365674803 和 1365674805 至 1365674807 取六层，依据[楼间视角](https://img3.soufunimg.com/viewimage/agents/2013_11/30/M02/09/9D/wKgFqFKZhhqIDvO3AAIFXTqwVycAAPBjgJPe8UAAgV1588/640x480.jpg?t=1)和[南面阳台](https://img3.soufunimg.com/viewimage/agents/2013_11/30/M00/09/93/wKgFqFKZOxSIdaVCAAIe8LigJMUAAO9qwNuNJoAAh8I559/640x480.jpg?t=1)取浅粉墙、红瓦顶与铁窗栅。1365674801 保留城市原模型。 |

[2018 年华滨向西航拍](https://img360wcs.soufunimg.com/2018/01/24/sh/720/298e6128240b429a9339b66b72c75838/html/pano/ufgwm4z4ZAMD2vsH/pano.tiles/mres_r/l2/3/l2_r_3_4.jpg)和[相邻画幅](https://img360wcs.soufunimg.com/2018/01/24/sh/720/298e6128240b429a9339b66b72c75838/html/pano/ufgwm4z4ZAMD2vsH/pano.tiles/mres_r/l2/3/l2_r_3_5.jpg)可见五幢楼的顶部。阶梯楼的遥感记录 646061 高 69.8 米，显著高于其他四幢。在第一幅图中取横坐标 361 至 366 和 454 至 459 两组窗列，各取最上方连续 15 层。两组层距约 5.81 和 5.99 像素。第一排窗到画幅地平线的距离除以各自层距，约为 21.5 和 21.6 层。这个比值用于比较楼顶相对高差。五幢都按约 18 层估算，檐口约 54 米，屋顶机房约 58 米。航拍只支持它们接近等高，不能精确反推出每栋层数。

[2019 年门前街景](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181152415439M&pos=1_7&z=4)中，灰砖门柱之间有拱形铁门，旁边另留人行口。向东的[车站](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181152510699M&pos=1_0&z=4)和[出租车临停位](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181152526019M&pos=2_1&z=4)共用沿街铺装。站牌只保留站名，线路板和广告简化。院内车道和短步道根据楼间空隙估计。

| 核对位置 | 相机位置 | 看向 | 垂直视角 |
| --- | --- | --- | --- |
| 华滨屋顶远望 | `[-5138,122,12370]` | `[-5847.83,30,12171.79]` | 10.5° |
| 折角楼的阳台 | `[-5884.33,2.22,12170.55]` | `[-5864.34,24.63,12144.32]` | 69° |
| 阶梯楼转角 | `[-5840.4,1.42,12226.02]` | `[-5822.21,18.61,12238.62]` | 72° |
| 百色路门口 | `[-5901.37,1.383,12109.56]` | `[-5896.19,2.108,12117.66]` | 53° |

### 园南二村东侧蓝顶

在[二村和三村的俯视图](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.43657696566044,31.141290252541882,121.44198862325455,31.1451530082636&bboxSR=4326&size=1545,1290&imageSR=3857&format=jpg&f=image)中，1365674780 与 1365674781 两座折角楼之间有一片长约 34 米的蓝顶。北端削角，南端东侧伸出一段，中间两道亮线。3D-GloBFP 的 646107 在同一处，估高 25.6 米，航片上未看到支持该高度的侧墙。依据同片区[蓝色低棚及金属柱](https://img3.soufunimg.com/viewimage/agents/2013_11/30/M02/09/9D/wKgFqFKZhhqIDvO3AAIFXTqwVycAAPBjgJPe8UAAgV1588/640x480.jpg?t=1)的做法，暂按两道低折顶、开放柱间和约 3 米梁下净空处理。实拍未定位到这处棚下，具体用途、高度、柱距均未核实。

[柱位和顶面](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-yuannan-towers-plan.ts)与[室外模型](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-yuannan-towers.ts)共用转角和排架坐标。留出原东西通路和南向弯道。从 `[-5786.53,1.155,12169.41]` 朝 `[-5791.08,1.933,12157.5]`，垂直视角 61°，可检查折檐与立柱。从 `[-5761.22,67.521,12189.61]` 朝 `[-5790.3,.274,12156.36]`，垂直视角 55°，可比对两侧楼距。

### 园南一村东排与百色路

[园南一村](https://www.openstreetmap.org/way/1395436771)在园南小学西侧。底图已有四栋住宅。保留原建筑编号及轮廓，根据[2025 年航片](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.4349167,31.1431947,121.4362722,31.1445511&bboxSR=4326&size=387,453&imageSR=3857&format=jpg&f=image)分别取各自朝向。北排 1365674782 和 1365674783 长约 69 米，南排 1365674784 和 1365674785 长约 46 米，与 GloBFP 646119、646116、646079、646077 的房顶长轴接近。屋顶向街道一侧的投影偏移未用于平移整栋楼。

- [住宅](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-yuannan-one.ts)取六层，临百色路一栋首层为商铺。[阳台](https://www.fang.com/xiaoqu/sh-1210526478/)、[窗架](https://img3.soufunimg.com/viewimage/agents/2013_09/18/M00/03/C9/wKgFr1I5X-GIRKSxAAOArqIT0S8AAF6kwMupNQAA4DG861/380x288.jpg?t=1)、[山墙](https://img3.soufunimg.com/viewimage/agents/2013_12/14/M04/0A/C8/wKgFqVKrutSIHpa4AANbSSG_uR4AAQ2ZgBWd2QAA1th919/380x288.jpg?t=1)及[楼间矮篱](https://img3.soufunimg.com/viewimage/agents/2013_12/05/M08/0A/02/wKgFqFKf4VyIIT7sAAEdFJerofEAAPo8wE8BAAAAR0s091/380x288.jpg?t=1)参考小区公开外景。照片没有逐栋定位，窗列、楼道数和防雨棚的位置为同类住宅推算。
- [店面](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-yuannan-one-street.ts)从东往西依次可辨红底[惠好的](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181152261339M&pos=1_6&z=4)、黄底蓝字[联华](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121710241041304827G&pos=1_7&z=4)、绿底[华氏大药房](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121710241041304827G&pos=1_0&z=4)。店招只对应 2017 和 2019 年的街景。西端店名无法辨认，保留底板。路缘处有[铁栏杆和行道树](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181152261339M&pos=2_7&z=4)。
- [步道](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-yuannan-one-plan.ts)与小学西侧巷道相接。北线从 `[-6092.505,12166.466]` 经 `[-6060.819,12162.607]` 至 `[-6015.24,12156.738]`。南线从该处经过 `[-6006.197,12213.78]`、`[-6065.442,12221.517]`、`[-6061.057,12249.172]` 至 `[-6001.747,12241.852]`。

### 园南一村西南排和二村西排

[一村西侧航片](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.43391842319188,31.142691624385108,121.43572581174759,31.14436249081357&bboxSR=4326&size=516,558&imageSR=3857&format=jpg&f=image)显示三排约 46 米长的住宅、一栋短楼及幼儿园北侧约 72 米长的住宅。原轮廓 1365674788、1365674787、1365674786、1365674795、1365674796 与 GloBFP 646118、646115/646117、646073、646069、646065/646067 对照。两组屋顶各有两条相接记录，在航片中均连续，保留地图原有的五栋。短楼东南角单独转折。

[二村西排航片](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.43571530367458,31.143706720656166,121.43714440160235,31.144811648455633&bboxSR=4326&size=408,369&imageSR=3857&format=jpg&f=image)显示两栋长约 59 米的住宅。1365674800、1365674799 与 GloBFP 646083、646125 对照。两栋北墙的西端均退约 4.7 米，入口沿折线分开。百色路边的[一村北窗](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121710241041192497G&pos=1_7&z=4)和[二村北窗](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181152343539M&pos=1_0&z=4)可辨浅粉墙面和底层窗栏。在两侧均未辨认到东排商铺的延续。

七栋沿用原楼位。1365674787 和 1365674796 在底图使用默认 12 米高度，依据前后楼排的房顶与同片外景，七栋暂按六层住宅、双坡红瓦顶表现。31 个单元入口按楼长、楼间道和台阶估算。可沿下列三段检查路线。

| 路线 | 场景 XZ，单位为米 |
| --- | --- |
| 一村北排 | `[-6148.532,12174.101] → [-6094.135,12166.828] → [-6060.819,12162.607] → [-6015.24,12156.738]` |
| 二村楼间 | `[-6013.886,12165.279] → [-5989.3,12159.939] → [-5944.788,12153.878]` |
| 幼儿园北巷 | `[-6120.462,12256.605] → [-6115.374,12280.025] → [-6111.181,12281.698] → [-6039.405,12272.891] → [-6041.455,12253.354] → [-6047.802,12247.534]` |

一村北排从西向东走到二村时，在 `[-6015.44,1.069,12156.77] → [-5990.66,1.069,12153.456]` 以 66° 视场对照。二村的[转角玻璃](https://img3.soufunimg.com/viewimage/agents/2013_11/30/M00/09/93/wKgFqFKZOxSIdaVCAAIe8LigJMUAAO9qwNuNJoAAh8I559/640x480.jpg?t=1)、[下层窗栏和树冠](https://img3.soufunimg.com/viewimage/agents/2013_09/18/M00/03/C9/wKgFr1I5X-GIRKSxAAOArqIT0S8AAF6kwMupNQAA4DG861/640x480.jpg?t=1)以及[外挑窗罩](https://img1.soufunimg.com/viewimage/agents/2009_06/07/sh/houseinfo/1244365708112_000/640x480.jpg?t=1)按片区照片估算。窗型、乔灌木位置与冠幅均有简化。灌木和窗下花池与院内草坪共用标高，乔木保留原树干位置。按同机位检查 17 处街景和 8 组远近层级。

### 百色路西段与上海植物园三号门

从龙川北路东侧人行道接到园南二村，南北两侧各约 234 米。[2026 年上海市花卉节交通提示](https://www.shanghai.gov.cn/nw17239/20260427/a50209dcaec54c2d851abbfb2534e024.html)列明三号门在百色路 940 号，附近有百色路龙川北路站和龙川北路百色路站。[植物园进园路](https://www.openstreetmap.org/way/50900133)和[百色路北侧站点](https://www.openstreetmap.org/node/11802550474)用于定位。路口人行道端点沿用龙川北路的实测模型，门口内侧接现有步道。

- [三号门正面](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181152201189M&pos=1_4&z=4)和[售票亭](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181152201189M&pos=1_3&z=4)可辨深灰色小瓦、低檐、并列窗口、轻型门廊和独立铁栅。售票亭外形取自 2019 年街景，现行售票方式未据此推断。
- 北侧两层商铺在本地街图缺失，按 GloBFP 646120 和 [2025 年 4 月 7 日影像](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.43377131016992,31.143805535337417,121.43688169977739,31.145117075652234&bboxSR=4326&size=888,438&imageSR=3857&format=jpg&f=image)拟合约 60 米长的[临街轮廓](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-yuannan-verge-lots.ts)，公园排树、碰撞和店面共用。[2023 年街角](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012230616131108802GP&pos=1_7&z=4)确认二层和屋顶设备。[丰裕酒楼和上海金庄贸易商行](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181152143429M&pos=1_3&z=4)、[清美鲜食和白云家居](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181152171409M&pos=1_3&z=4)的题字和拱窗还原 2019 年的门面，未核实当下商户。商铺宽度、门楣高度及饰面颜色按照片估计。
- [南侧围墙西段](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181152171409M&pos=2_7&z=4)和[东段](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181152292829M&pos=2_7&z=4)按浅色斜板、深色菱形栏片、沿墙矮篱与道路侧栏杆组合。北侧乔木和路缘按同一组点避让。

| 比对位置 | 场景 XYZ 观察点与目标，单位为米 | 视场 |
| --- | --- | --- |
| 丰裕酒楼 | `[-6165.38,1.874,12144.564] → [-6163.526,4.611,12129.245]` | 52° |
| 三号门 | `[-6110.976,1.674,12136.117] → [-6105.407,2.642,12118.2]` | 59° |
| 站棚 | `[-6058.864,1.432,12127.067] → [-6054.305,1.551,12119.202]` | 60° |

以无头 Chromium 和 ANGLE Metal 在 M5 Max 上复核 35 组同机位与 8 组远近层级。沿街步行、三号门进出和公交站附近车辆共增加 33 条路线，连同一村及周边 106 条共 8,703.17 米。合并公园树干和龙川北路设施后，36,465 个采样点无碰撞，最大相邻步面差 63 毫米。该结果针对局部地形与模型，完整场景仍按游戏预览验收。

### 园南一村龙川北路沿街五栋

从北向南为 [1365674789](https://www.openstreetmap.org/way/1365674789)、[1365674790](https://www.openstreetmap.org/way/1365674790)、[1365674791](https://www.openstreetmap.org/way/1365674791)、[1365674792](https://www.openstreetmap.org/way/1365674792)、[1365674793](https://www.openstreetmap.org/way/1365674793)。五栋位于扩展天际线 `skyline-261218`，原高均为默认 12 米。与 GloBFP 644839、646114、646070、646066、459524 以及[航片](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.43391842319188,31.142691624385108,121.43572581174759,31.14436249081357&bboxSR=4326&size=516,558&imageSR=3857&format=jpg&f=image)比对后保留各自八角轮廓。原轮廓另供天际线替换核对。[地块](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-yuannan-longchuan-plan.ts)沿东侧人行道外沿对位，五栋分别向东平移 0、0.633、0、1.291、2.128 米。末两栋原西角进入步道约 0.46 和 1.07 米。

- [北排](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012230616130924820GP&pos=1_0&z=4)西墙单列窗，南侧有[两次转折的角窗](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012230616130917335GP&pos=1_0&z=4)。三栋均按六层、粉墙、红瓦坡顶和带小通风口的屋脊处理。靠近[龙川北路百色路站](https://www.openstreetmap.org/node/11150804332)的位置，根据[2020 年街景](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224143826045GF&pos=2_4&z=4)将站棚退到黄墙边，两个方向的站棚和护栏说明见[百色路口以南](huabin-conservatory.md#百色路口以南)。
- [南排](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224143832232GF&pos=1_4&z=4)的店招上方可辨五排窗。底层连排商铺按两栋共约 55 米表现，店招取[舟山海鲜批发](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224144041920GF&pos=1_7&z=4)、[网鱼网咖](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224144039904GF&pos=1_0&z=4)和[沪联地产](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224144038904GF&pos=1_0&z=4)。门面和店名仅表示 2020 年 2 月拍摄时的状态。楼门、后场设备、院内通道及其净宽为推算。
- [模型](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-yuannan-longchuan.ts)的站棚机位为 `[-6167.350,2.347,12227.710] → [-6153.991,7.205,12222.562]`，底商机位为 `[-6138.300,2.347,12293.030] → [-6124.941,7.205,12287.882]`，垂直视角 68°。可从 `[-6123.832,12233.073]` 沿院内车道南行，再向东转入楼间通道。直行车起点取 `[-6119.097,12256.884]`，避免车尾进入楼体。

### 园南一村龙川北路弯道

[2025 年航片](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.43458043179078,31.141020757956646,121.43694474821538,31.143041967345916&bboxSR=4326&size=675,675&imageSR=3857&format=jpg&f=image)上，幼儿园以南可见三排面向龙川北路的条楼和东侧的六排短楼。[沿路三栋](https://www.openstreetmap.org/way/1365674808)为 1365674808 至 1365674810，约长 55 米。[内侧六栋](https://www.openstreetmap.org/way/1365674811)为 1365674811 至 1365674816，长约 41 至 45 米。[地块模型](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-yuannan-curve-plan.ts)保留各自的底图轮廓。沿街三栋按[商铺上方五排窗](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224144034888GF&pos=1_0&z=4)和[南面折角阳台](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224144032888GF&pos=1_0&z=4)取六层，西山墙留白。内侧六栋按屋面宽度和同组住宅估算为六层。屋脊高约 20.19 米，原底图估高范围 20.1 至 25.5 米，单栋层数和门洞位置待复核。

[龙川北路东幅](https://www.openstreetmap.org/way/1270822642)与[西幅](https://www.openstreetmap.org/way/667543957)分别接上前段路缘。[斑马线](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224144035888GF&pos=2_0&z=4)处保留中央开口。[机动车和非机动车之间的黑栏、路侧银栏](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224144031888GF&pos=2_0&z=4)均随道路弯折。小区入口[中间的弧形矮栏](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224144034888GF&pos=2_7&z=4)终止于两条通路合流前，[底图支路](https://www.openstreetmap.org/way/1303403795)继续通入小区。各楼门之间的小路、绿地和树位根据航片推算。

按 2020 年 2 月 24 日[街景中的良友门面](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224144034888GF&pos=1_0&z=4)，浅色墙面和深红压边从园南新村入口向南连续约 68 米。中段有[多乐之日和易居房友](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224144032888GF&pos=1_7&z=4)、[剪吧设计院和心意小厨](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224144031888GF&pos=1_7&z=4)、[老百姓大药房](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224144031888GF&pos=1_0&z=4)，南端有[南汇蔬菜水果批发](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224144029887GF&pos=1_7&z=4)和[中国邮政](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224144029887GF&pos=1_0&z=4)。[店面与入口模型](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-yuannan-curve-shop.ts)按拍摄时的状态表现。商户进深、招牌宽度与门房位置为估算。

局部复核 39 处楼门、14 条楼间路、双侧人行道、自行车道、机动车道、斑马线和入口。103 条路线合计 5,037.94 米，29,775 个采样点均可通行，最大相邻高差 62 毫米。斑马线抽查 `[-6135.294,12344.126] → [-6113.696,12334.399]`，沿入口向东抽查 `[-6116.578,12348.090] → [-6008.100,12303.600]`。

### 园南一村西南角

[西南两排](https://www.openstreetmap.org/way/1365674820)分别对应 1365674819 与 1365674817、1365674820 与 1365674818。南排沿街端的底图轮廓伸入现有自行车道约 1.35 米。[地块模型](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-yuannan-pairs-plan.ts)以 3D-GloBFP 的 459475 和 459487 为依据，每排分为两段前后错开的住宅。按 2020 年 2 月 24 日的[西端照片](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224143845862GF&pos=1_3&z=4)和[西南斜视](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224143847268GF&pos=1_3&z=4)取六层，朝街山墙有窄窗、空调机和浅粉色涂层。[入口北侧](https://www.openstreetmap.org/way/1365674794)保留八角轮廓和街角的[链家门面](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224144035888GF&pos=1_7&z=4)。东南 [1365674821](https://www.openstreetmap.org/way/1365674821) 长约 50 米，取同村常见的六层红瓦顶。该栋的层数、里弄内楼门和绿地位置为估算。

[路东站棚](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224143845862GF&pos=2_4&z=4)与[路西两节站棚](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224144021886GF&pos=2_3&z=4)均接入人行道。东侧站棚按两个街景机位估计，离[底图停靠点](https://www.openstreetmap.org/node/11221928812)约 14 米。沿街[出租车扬招牌与护栏](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224143850737GF&pos=1_0&z=4)取同年拍摄时的样式。复看东侧站棚及住宅山墙可用 `[-6073.120,2.347,12461.290] → [-6047.354,6.487,12459.659]`，垂直视角 58°。

### 长桥街道社区卫生服务中心

[上海市政府](https://www.shanghai.gov.cn/nw17239/20261012/a564a1250dc04cf19f99c0161468e459.html)与[徐汇区卫健委名录](https://www.xuhui.gov.cn/gzfw-cssh-yl-lb/20200717/269838.html)列出的地址为龙川北路 9 号。本地[底图](https://www.openstreetmap.org/way/544014077)仅保留院界。[院区模型](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-changqiao-plan.ts)结合[航片](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.4351058354407,31.140347021493557,121.43703932087236,31.14173941018394&bboxSR=4326&size=552,465&imageSR=3857&format=jpg&f=image)和 3D-GloBFP 459462、459457、459236、459458 至 459460 取各段进深。依据[北翼两层与三层的高差](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224144021886GF&pos=1_0&z=4)拆开北楼，临街主楼按[五层墙面和三层外廊](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224144019824GF&pos=1_0&z=4)处理，门口用[绿色中英文横匾](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224143850737GF&pos=1_4&z=4)。[两层转角](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224144014740GF&pos=1_7&z=4)和[上中路侧窗栅](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905180734428289M&pos=1_7&z=4)沿南立面延伸到[东端](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181157120639M&pos=1_7&z=4)。外观以 2019 至 2020 年街景为准。院内步道、后排高度和绿化分布为推估，未还原内部功能。

门牌对照机位为 `[-6048.293,2.347,12502.685] → [-6028.861,4.376,12499.911]`，垂直视角 54°。南面窗栅机位为 `[-6002.880,2.347,12535.190] → [-6006.593,6.417,12519.653]`，垂直视角 66°。局部几何检查覆盖园南一村弯道、西南角和院区的 179 条路线，合计约 8,143 米。48,539 个采样点均落在已铺地面且未撞到静态障碍。5 条横跨站台路缘的路径有 12 厘米高差，其他路径相邻点高差至多 62 毫米。

### 园南幼儿园

[园南幼儿园](https://www.openstreetmap.org/way/833439116)在一村东排南侧。[航片](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.4348641,31.1425120,121.4363563,31.1435540&bboxSR=4326&size=426,348&imageSR=3857&format=jpg&f=image)中东楼和西楼隔着一块绿色活动场。东楼 1365674797 取 646075 的北侧折角，西楼 1365674798 合并 459523、459525、459526、646064 的相邻轮廓。两栋投影约 401、467 平方米，西楼东侧露台按一层处理，其余按三层估计。

[园舍模型](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-yuannan-kindergarten.ts)使用[校讯中心的公开外景](https://www.021school.cn/schools/12763)。依据[橙色园名和铁栏杆](https://www.021school.cn/oss/ejzyh2hph7qjmjpnhgf8aa1r0dnq)、[折返梯和浅蓝台基](https://www.021school.cn/oss/8aelro1eryavmtmn2ofgg1jxmizt)、[曲线梯和蓝黄立柱](https://www.021school.cn/oss/spbebqejttlyl7jbr7c1009dm38s)还原外观。照片没有给出拍摄方向，楼梯和园名在院落内的位置为推测。

| 取景 | 相机 | 注视点 | 垂直视角 |
| --- | --- | --- | --- |
| 一村北排 | `[-6069.936,1.21,12162.574]` | `[-6049.268,5.78,12152.443]` | 62° |
| 一村南排 | `[-6064.898,1.21,12224.946]` | `[-6042.315,6.13,12209.074]` | 60° |
| 百色路店面 | `[-6079.914,1.792,12132.297]` | `[-6057.483,3.715,12139.672]` | 53° |
| 园舍屋顶 | `[-6015.047,45.682,12300.212]` | `[-6047.81,4.13,12283.775]` | 61° |

### 园南小学

[园南小学](https://www.openstreetmap.org/way/544051486)位于园南二村。地块东沿接住宅院落。[2025 年航片](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.4357363,31.1427635,121.4371129,31.1442727&bboxSR=4326&size=393,504&imageSR=3857&format=jpg&f=image)可见北面两排校舍、两道连接、南楼顶狭长彩色场地、红跑道和条纹球场。模型以 [646078 与 646081 对应的轮廓](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-yuannan-primary-plan.ts)为主，另取 646076 和 646082 的低楼体量。

- [操场照片](https://xxschool.oss-cn-shanghai.aliyuncs.com/4u1t7dem0onvraxr0g6jsw5vh7jk)中临跑道的一排为两层，有浅橙色立柱、青绿窗裙、中央雨棚和绿色篮架。北排按三层估计。[校门照片](https://xxschool.oss-cn-shanghai.aliyuncs.com/rl4uqzeodqev7r0zugslbwkrhysj)能辨金色竖排校名和圆弧转角，入口放在西侧巷道与附楼之间，具体位置未核实。[院落照片](https://www.021school.cn/oss/z6lf5t8dh4zvtie6eyj3macsrqvx)用于还原曲径、矮灌木、圆石桌和凳子。
- [学校简介](https://ynxx.xhedu.sh.cn/cms/app/info/doc/index.php/25075)载四道 150 米跑道。内道按离内沿 0.30 米计算，直段和弯道合计 150 米。外侧路面与西附楼最近约 0.59 米。跑道宽度和弯道半径为估计值。
- [2025 年徐汇区办学条件公示第 30 项](https://www.shanghai.gov.cn/xhqywjy/20250411/5c18b5ed91324ff48f27a95a654ab73d.html)列占地 7,280 平方米、校舍建筑面积 3,976.95 平方米、运动场地 2,440 平方米。模型地块投影约 7,447 平方米，逐层加总约 3,887 平方米，含连廊、不含雨棚。跑道及内场约 1,956 平方米，加上屋顶场地约 2,400 平方米。公示没有列出运动场地的分项，这里仅用总数比对规模。

[模型](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-yuannan-primary.ts)分为校舍 `huabinYuannanPrimary` 与场地 `huabinYuannanField`。以下机位以场景米为单位，第一处仿照操场照片采用低机位。

| 取景 | 相机 | 注视点 | 垂直视角 |
| --- | --- | --- | --- |
| 南楼立面 | `[-5956.741,0.23,12255.81]` | `[-5960.278,5.549,12223.668]` | 40° |
| 屋顶球场 | `[-5930.68,39.949,12255.425]` | `[-5959.987,2.551,12211.067]` | 53° |
| 操场及院落 | `[-5983.342,43.72,12191.482]` | `[-5955.243,1.039,12240.993]` | 62° |

### 两处校舍的长焦窗面

龙瑞路徐汇实验幼儿园与园南小学共用[窗洞和连廊交界计算](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-school-window.ts)。玻璃接入内退的四面斜边，砖墙在窗洞位置断开。简化模型删去细窄的斜边后，后方有内退约 0.95 米的墙面封底。

本地按 1080 × 810、Chromium 无头模式、ANGLE Metal、Apple M5 Max 验证，幼儿园取六个远望机位，小学取五个。每次仅显示对应校舍，分别在 4 米和 0.026 米近裁剪面绘制玻璃为白、其他材质为黑的遮罩。参考值大于 249 且近裁剪面缩短后小于 95 的像素计入误遮。两组在更新后均未测到该方向的误遮。反向比较参考值小于 4、缩短后大于 158 的像素，幼儿园尚有 83 个，小学 49 个，分别约占参考玻璃像素的 0.0095% 和 0.0093%。改用 0.2 米后，这 11 个机位的两个方向都未测到差异。裁剪面变化仅用于局部核对。

### 园南新村门前与植物园南沿

从园南二村的灰砖门柱向东走约 110 米，可以看到四座黑砖柱上的[前两个字](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181152563269M&pos=2_0&z=4)和[后两个字](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181152563269M&pos=2_1&z=4)。面朝南，左起为“园南新村”。[住宅区介绍](https://m.fang.com/xiaoqu/strategy/sh/1210330940.html)给出的地址是百色路 451 弄。门牌保留新村二字，北侧[公交站](https://www.openstreetmap.org/node/11802550470)用“园南二村”。

[南侧路面](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-yuannan-walk-plan.ts)从二村接到[园南中学校门](huabin-homes.md#西北侧两所学校)。按 2019 年 5 月的[岗亭与里侧店面](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181152563269M&pos=1_7&z=4)、[沿街围墙](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181152577489M&pos=2_0&z=4)和[蓝色拱棚](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181153117449M&pos=1_7&z=4)区分车行入口、墙后院路与人行口。门杆抬起供通行。靠近学校的[蓝底路牌](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181153153159M&pos=1_6&z=4)按图保留龙吴路、上中路、平福路三个方向。墙画与铺面仅取轮廓和色块，门后路面按楼间净距推算。

[西段航片](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.43657696566044,31.141290252541882,121.44198862325455,31.1451530082636&bboxSR=4326&size=1545,1290&imageSR=3857&format=jpg&f=image)与斑马线两侧的[西向视角](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181152577489M&pos=2_1&z=4)、[东向视角](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181152563269M&pos=2_5&z=4)均可见斜向过街。沿百色路方向估计，北端比南端靠东约 5.9 米。两端路缘的坡面和步行高度使用同一组三角形。

[北侧路面](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-yuannan-park-plan.ts)按[植物园边界](https://www.openstreetmap.org/way/47005216)与路缘之间的空隙布置。[西段浅色柱与细栏](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181152451619M&pos=2_4&z=4)往东逐渐换成[黄色墙段和红柱](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181152489339M&pos=2_4&z=4)。[出租车停靠牌与公交亭](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181152598839M&pos=1_4&z=4)前方断开栏杆。与天然居围墙交接处保留[带坡道的铁门](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181153074789M&pos=2_4&z=4)，按照片中的关闭状态处理。植株位置和围墙分段为估计。徐汇区[2023 年道路改造报道](https://www.thepaper.cn/newsDetail_forward_24546806)涉及百色路店招和逸夫小学附近绿化，尚不能据此确认这段围墙的现况。

| 核对位置 | 相机位置 | 看向 | 垂直视角 |
| --- | --- | --- | --- |
| 园南新村砖柱 | `[-5789.1,1.47,12095.11]` | `[-5797.07,1.27,12104.41]` | 45° |
| 斜向过街 | `[-5789.1,1.47,12095.11]` | `[-5778.83,.31,12089.26]` | 58° |
| 北侧候车亭 | `[-5761.48,1.47,12091.13]` | `[-5754.94,1.98,12081.62]` | 51° |
| 植物园东邻侧门 | `[-5702.62,1.47,12083.72]` | `[-5700.4,1.43,12071.44]` | 53° |
| 学校西面的路牌 | `[-5647.52,1.49,12076.47]` | `[-5639.97,4.37,12078.7]` | 59° |

### 园南临街住宅

从百色路向南看，3D-GloBFP 记录 646110、646111、645895 的高度估值依次约 22.9、22.9、24.7 米。参考同片区住宅照片，三栋暂按六层加坡屋顶建模，檐口高约 18 米，未取得逐幢实测高度。前两栋的屋面各有三段和两段错位，最东一栋较直。沿用园南北片的[主体和坡顶](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-yuannan-plan.ts)。[立面与门口](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-yuannan-front-plan.ts)单独加载，只有和楼体同时出现时才登记伸出墙外的阳台、雨棚及门前铺地。

- 正对百色路的[浅粉色北墙](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181153035639M&pos=1_7&z=4)能看清窄窗、横向短窗、金属防护栏和管线。[靠近新村入口的一段](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181152598839M&pos=1_0&z=4)有两组向外倾斜的浅灰雨篷。东端[树后的墙面](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181153138309M&pos=1_7&z=4)也保留窄窗和外挑窗罩。
- [园南三村相册](https://www.fang.com/xiaoqu/sh-1210526480/)中的[背面花篱](https://img3.soufunimg.com/viewimage/agents/2013_11/23/M04/09/0C/wKgFr1KQSjaITdBtAAGiZ8Mxb0YAAOI1wM7MrcAAaJ_981/480x640.jpg?t=1)、[转角门厅](https://img3.soufunimg.com/viewimage/agents/2013_11/23/M01/09/0C/wKgFqVKQSjWIDpwHAAHlcBdcNacAAOI3QBGr3UAAeWI399/480x640.jpg?t=1)、[金属窗架](https://img3.soufunimg.com/viewimage/agents/2013_11/23/M03/09/0C/wKgFr1KQSjiIemGLAAF09GJWPw0AAOI3gAzS3EAAXUM204/480x640.jpg?t=1)和[南侧连续阳台](https://img3.soufunimg.com/viewimage/agents/2013_12/01/M06/09/AA/wKgFr1Kakr2IGue1AANfBHeqsy8AAPGjABGfHQAA18c793/640x480.jpg?t=1)用于补充街景被树木遮挡的位置。院内照片作为同片区形制参考，未逐幢配准。窗扇开合、空调、晾衣架和门前小路按开间及通路估计。

| 核对位置 | 相机位置 | 看向 | 垂直视角 |
| --- | --- | --- | --- |
| 百色路北窗 | `[-5733.22,1.42,12087.47]` | `[-5736.3,4.72,12098.7]` | 58° |
| 墙后人行道 | `[-5663.91,1.37,12088.53]` | `[-5676.03,5.31,12096.93]` | 66° |
| 南面阳台 | `[-5661.78,1.32,12115.02]` | `[-5677.24,7.74,12107.33]` | 61° |

### 园南三村内排

3D-GloBFP 记录 646108、646109、645894 为百色路往南第二排，估计高度介于 20.2 和 23.4 米之间。646106 接续西侧错层楼排，645859 和 645858 沿东侧弯道平行布置，三者高度估计在 22.0 至 22.8 米之间。六栋均按六层住宅和红色坡顶表现。2025 年航片可见东侧两栋相近的檐口凹口，按每栋三处楼梯间估计。另四栋沿屋面转折和门廊开间排布，合计 18 处入口。每条入户路从对应门前平台接到[院内巷道](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-yuannan-plan.ts)。

房天下 2013 年照片可辨[转角深红色阳台下墙](https://img3.soufunimg.com/viewimage/agents/2013_12/01/M06/09/B6/wKgFqFKa7SGII57RAAM4jP6BavMAAPLLwEEBR4AAzik122/640x480.jpg?t=1)、[南向包窗和外机](https://img3.soufunimg.com/viewimage/agents/2013_12/01/M07/09/B6/wKgFr1Ka7R2IB-VXAAOMRl5tSSsAAPLKwMXj34AA4xe134/640x480.jpg?t=1)及[背面雨篷、线架和花篱](https://img3.soufunimg.com/viewimage/agents/2013_11/23/M04/09/0C/wKgFr1KQSjaITdBtAAGiZ8Mxb0YAAOI1wM7MrcAAaJ_981/480x640.jpg?t=1)。[徐汇区 2023 年答复](https://www.xuhui.gov.cn/xxgk/portal/article/detail?id=8a4c0c068ad64f8c018b22cd47df055d)提到园南三村修缮计划，[上海市住建委项目记录](https://xsbjpt.zjw.sh.gov.cn/XSCreditInfoInterWeb/CreditBookAnounce/DisplayCredit?reportid=F172021481E350A1)中「园南三村屋面及相关设施改造项目」编号为 2403XH0026-C01。照片早于这一轮改造。各栋墙色和附属物采用片区样式，施工后的具体色板尚未核实。

| 核对位置 | 相机位置 | 看向 | 垂直视角 |
| --- | --- | --- | --- |
| 第二排门前通路 | `[-5718.48,1.176,12119.311]` | `[-5692.26,5.83,12127.7]` | 63° |
| 西侧错层与南窗 | `[-5769.215,1.252,12187.137]` | `[-5746.272,8.203,12169.774]` | 56° |
| 中部楼间距 | `[-5744.268,55.822,12207.11]` | `[-5690.061,1.57,12142.862]` | 63° |

再往南，646093 和 646089 的北面各有两个短翼，645850 和 646085 有两处楼梯间凹口，阳台所在的长墙向南凸出。以 3D-GloBFP 转折点和航片中的红瓦边线为参照，在已留出的车道之间调整比例。四栋的墙体、坡顶、碰撞范围和入户路共用一份凹口位置。646051 和 646045 是西南角两道短楼，后一栋门前的小路向西转到支路。六栋合计九处门廊，楼层依数据估高分别取五、六、六、六、六、四层。西侧 646091、646088、646086 的檐口较低，分别按三、四、两层估计。低楼的用途待核。

从 `[-5717.855,1.27,12176.3]` 看向 `[-5714.366,4.833,12188.423]`，垂直视角 61°，可核查门口的回折和窗台。从 `[-5697.881,38.44,12200.005]` 朝 `[-5715.074,8.311,12189.825]`，垂直视角 60°，可核查屋顶边缘和侧墙的衔接。

### 园南三村南门与平福路

[上中路北侧](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-yuannan-lane-plan.ts)沿 way 1375058254 放样。上中路与平福路交点 `[-5452.6,12251.3]` 为原点。沿街向东为正，朝小区为负深度。采用上文的 2025 年航片和 2019 年 5 月街景。门宽、树间距、立面尺寸以及影像遮挡处的路径均为估计。

- 上中路的两栋沿用 [1203106017](https://www.openstreetmap.org/way/1203106017) 和 [1203106018](https://www.openstreetmap.org/way/1203106018) 各自的 28 角轮廓。[西栋](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905180648324099M&pos=1_7&z=4)和[东栋](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905180648268319M&pos=1_7&z=4)均有浅粉凸窗、深粉凹墙和同色空调百叶。按六层和坡顶建模，屋脊约 20.39 米。地形沿用原轮廓，楼高跟随模型。北面两排 645851、645848 的 3D-GloBFP 估高分别约 20.1 和 19.8 米。[院内七处门廊、十四组阳台及两段路](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-yuannan-front-plan.ts)随两排房屋的立面细节一起生效。
- [南门正面旧照](https://img3.soufunimg.com/viewimage/agents/2013_12/01/M02/09/B6/wKgFr1Ka7SKIEdSlAAJKwD_YSXEAAPLKgM7cxMAAkrY657/800x600.jpg?t=1)可辨两行金字，上排为「园南新村」，下排为「三号门」。2019 年[贴白砖的金字墙](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905180648351459M&pos=4_1&z=5)仍在原位，旁边的伸缩门已换成[红顶岗亭边的道闸和步行栏杆](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905180648351459M&pos=4_2&z=5)。模型把闸杆抬起，车道和净宽约 1.25 米的步行口都能通过。[淡蓝色弧形栏杆](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905180648324099M&pos=2_7&z=4)沿粉墙排开。东栋最接近路缘处没有布置树池。
- 靠平福路的 459334 由两段近方形楼体错开约 3.64 米。[楼侧的窄窗和小雨篷](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181156070039M&pos=1_7&z=4)以及[弧顶侧门的竖牌](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181156070039M&pos=2_7&z=4)可辨。过街路线分成[西侧斑马线](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181156125779M&pos=2_6&z=4)、[种植岛中的斜穿通道](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905180648221149M&pos=2_0&z=4)和[东侧斑马线](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181154367219M&pos=2_1&z=4)。东面与[工商外国语学校外的铺地](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-garden-sidewalks.ts)共用边线和高程。
- [徐汇区 2024 年名录](https://www.xuhui.gov.cn/gzfw-xhcydh/20200811/271560.html)中平福路 19 号为阳光养老院。按[红墙和灰色挑檐](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181154424479M&pos=1_3&z=4)、[砖柱铁门](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181154424479M&pos=1_4&z=4)与[机构档案的二层描述](https://www.chunzuo.net/zh/institutions/shanghai/shang-hai/shang-hai-xu-hui-qu-yang-guang-yang-lao-yuan)处理临街轮廓。459335 的遥感估高约 14 米，与可见层数有差异。模型取二层约 8.1 米檐高，北侧 459336 收在校界内。档案没有标注核验日期，未据此还原内部或推断当前运营状态。
- 南门东侧红色小广场的位置取自航片，中心约 `[-5533,12240]`。房天下 2011 年的[花池近照](https://img1.soufunimg.com/viewimage/agents/2011_05/21/14/36/61/sh/houseinfo/405919237600/360x270.jpg?t=1)和[通道方向照片](https://img1.soufunimg.com/viewimage/agents2/2011_08/14/19/11/5/sh/houseinfo/402099913000/360x270.jpg?t=1)可见石台、金球和银色曲面。照片缺少精确定位，[花池和小品](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-yuannan-civic.ts)按这组外观特征近似摆放，不能据此确认小品至今仍在原位。

### 上中路 600 号和 602 号

[600 号黑色铁门](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905180648419449M&pos=2_0&z=4)西侧的[二层红楼](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905180648419449M&pos=1_7&z=4)与记录 459315 对应。首层仅靠门角开窗，沿街上层为深框双扇窗。更西侧的[三道银色栏杆](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905180648464539M&pos=2_0&z=4)和树后两段红墙参考 459502、459505 的位置。

[602 号门牌](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905180648373329M&pos=2_7&z=4)内侧为一排[连续拱形顶棚](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905180648373329M&pos=1_0&z=4)。模型把 459317、459319 所在的上盖、支柱和门扇拆开，留出棚下通道。旁边的 459321、459323、459324 依据航片估计体量。院内 645844 的长边约 47 米，沿长墙排布窗列。仅按公共外观建模，场地用途及未拍到的墙面细节仍需实景复核。[西侧沿街建筑](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-yuannan-west.ts)和[住宅及后排开窗](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-yuannan-homes.ts)共用门前道路和楼间通道。

| 核对位置 | 相机位置 | 看向 | 垂直视角 |
| --- | --- | --- | --- |
| 上中路南门 | `[-5586.13,1.18,12322.32]` | `[-5587.25,1.13,12311.96]` | 60° |
| 三号门正面 | `[-5581.01,1.17,12322.36]` | `[-5585.78,.953,12313.21]` | 53° |
| 步行闸 | `[-5581.87,1.08,12315.5]` | `[-5585.23,.92,12309.26]` | 58° |
| 进门看主路 | `[-5586.67,1.087,12311.28]` | `[-5600.85,3.772,12279.6]` | 58° |
| 平福路侧门 | `[-5478.79,1.08,12204.99]` | `[-5484.5,1.07,12209.38]` | 65° |
| 平福路口 | `[-5458.01,1.43,12250.93]` | `[-5464.18,.396,12241.23]` | 67° |
| 上中路 602 号 | `[-5607.07,1.423,12331.85]` | `[-5609.97,2.083,12321.94]` | 67° |

### 上中路隧道西口隔声屏

2019 年 5 月从 [园南三村辅路](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905180648324099M&pos=1_4&z=4)看向南，灰色隔板上部有浅色折边，朝住宅一侧有[低绿篱和路缘](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905180648324099M&pos=2_4&z=4)。北排隔板在 [600 号外侧](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905180648419449M&pos=1_5&z=4)结束，向西转为[矮斜撑](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905180648419449M&pos=2_5&z=4)。2020 年 2 月拍摄的[主路一侧](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300122002281436341305O&pos=2_0&z=4)可见浅灰色分块底座。[南排隔板](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300122002281436298015O&pos=1_4&z=4)与[中央绿篱](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300122002281436298015O&pos=2_4&z=4)分别位于两个方向车道的外侧和中间。

[西段模型](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-yuannan-screen.ts)直接接入[隧道西口](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-garden-portal-plan.ts)。以 [68867611](https://www.openstreetmap.org/way/68867611) 和 [1210496278](https://www.openstreetmap.org/way/1210496278) 两条车道中线约束分车带。北排约 182 米、南排约 174 米，斜顶与洞口齐平。屏障西端、灯距、板缝、混凝土基座开始抬升的位置根据街景推定。道路标线与洞口的车道对齐，保留西端合流处。

| 核对位置 | 相机位置 | 看向 | 垂直视角 |
| --- | --- | --- | --- |
| 北侧辅路向东看接缝 | `[-5502.4,1.35,12280.05]` | `[-5487.04,2.23,12277.63]` | 61° |
| 从主路向西看灯杆 | `[-5519.89,1.26,12298.84]` | `[-5576.93,1.37,12330.57]` | 51° |
| 西端向东看洞口 | `[-5668.34,1.14,12382.42]` | `[-5615.2,1.48,12352.28]` | 50° |

## 百色路北侧与龙吴路转角

[街坊轮廓](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-bocui-plan.ts)和[立面](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-bocui.ts)沿用底图 1267862857 至 1267862876 的 20 个闭环。依据[百色路北侧俯视图](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.44204116361954,31.1451530082636,121.44650709464378,31.14847677481484&bboxSR=4326&size=1275,1110&imageSR=3857&format=jpg&f=image)确定屋顶间隔、院落、步道和转角。模型分成博翠双塔、博翠内院、百龙沿街楼、百龙内院四组。

- 百色路 88 号博翠中心建成晚于 2020 年的遥感资料。[办公楼资料](https://www.quanhuaoffice.com/office/3393.html)列出两栋 13 层主楼、4.5 米标准层和 10 米大堂。1267862857 仅画出连通的底座，场景在底座以上另分两座，檐口约 65 米。按[双塔外景](https://cdn.vanshidc.com/wm/park-place-south-tower/exterior-01-wm-w480.webp)的斜向分界调整深浅色玻璃与银色竖翼，[入口](https://cdn.vanshidc.com/wm/park-place-south-tower/exterior-03-wm-w480.webp)留出[下沉庭院](https://www.quanhuaoffice.com/images/xh/bocui05.jpg)。
- 博翠东南侧的[四层楼](https://www.001zf.com/admin/umeditor/php/upload/20241114/17315626193128.jpg)对应 1267862875。北侧内院沿用 13 个闭环，其中窄段 1267862871 按低连廊处理，其余楼按四层取形。底图与[招商资料](https://www.lezubangong.com/loupan/l3079)的分栋方式有差异。
- 百龙小区朝向路口的 1267862869 和北邻 1267862872 都是[六层沿街楼](https://news.xinmin.cn/2024/12/08/32789354.html)。以[新民晚报的改造报道](https://news.xinmin.cn/2024/11/28/32783665.html)为准，沿路口折线还原白墙、红瓦、老虎窗、深色连窗、浅色空调格栅和转角门楣。首层店面保留分间和雨棚，未推定在营商户。
- [文汇报的加梯报道](https://wenhui.whb.cn/zhuzhan/cs/20230208/506960.html)确认 2023 年启用 14 部加装电梯。[梯间外景](https://wenhui.whb.cn/u/cms/www/202302/08175549p5ow.jpg)可见浅色井道、转角玻璃、抬高的平台和灰墙脚。按航片里两排楼背面的浅色凸出轮廓近似排布，南排 9 座、北排 5 座，间距、井道宽度和各自的入户路是估计值。
- [文汇报](https://www.whb.cn/zhuzhan/hsttupian/20210515/404810.html)和[小区资料](https://m.fang.com/xiaoqu/strategy/sh/1210306342.html)可核对内院两栋高层。[新民晚报 2017 年报道](https://shanghai.xinmin.cn/xmsq/2017/07/19/31163024.html)明确其中一栋共 15 层。两栋十字楼 1267862867、1267862868 在[2024 年航拍](https://pic0.xinmin.cn/2024/11/27/14156799704774625002.jpg)中的檐线接近，故都按 15 层建模，保留粉红阳台和一红一白两座屋顶机房。阶梯形的 1267862870 估为六层，按航拍补错落的红瓦坡顶。
- 百色路北侧步道和龙吴路西侧步道顺着各自路缘转角。两条斑马线端点的降坡同时切开路缘与铺地，坡面和行走高度共用同一组三角形。楼间步道在电梯和阶梯楼之间收窄，最窄段约 3.35 米。

### 百龙小区比对机位

按楼角、屋脊与门楣在报道照片中的位置反推近似镜头。下表均用场景坐标 `[X,Y,Z]`，画面比例 4∶3，角度为垂直视场角。后两处为场景巡览用的自选机位。比对采用 M5 Max 上的 Chromium 和 Metal，范围限于街坊源码和相邻几组的日景预览，照片与场景光照、遮挡树冠和远景均有差别。

| 画面 | 相机位置 | 看向 | 视场角 |
| --- | --- | --- | --- |
| [路口航拍](https://pic0.xinmin.cn/2024/11/27/14156799704774625002.jpg) | `[-5023.95,43.86,11948.85]` | `[-5095.67,16.86,11892.69]` | 60.04° |
| [百色路一面](https://pic0.xinmin.cn/2024/11/27/3805607778141712819.jpg) | `[-5108.49,28.43,11994.19]` | `[-5126.84,5.51,11903.84]` | 45.71° |
| [转角门楣](https://pic0.xinmin.cn/2024/11/27/16393613237913918280.jpg) | `[-5037.75,24.19,11950.39]` | `[-5097.55,13.07,11877.42]` | 34.15° |
| 内院电梯 | `[-5139.35,1.31,11909.2]` | `[-5118,7.18,11911.55]` | 60° |
| 华滨北望 | `[-5100,74,12233]` | `[-5167,25,11858]` | 32° |

## 百色路沿街与天然居

往西以[百色路北侧航片](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.43962430682993,31.144703850621536,121.4428818094594,31.147398796473894&bboxSR=4326&size=930,900&imageSR=3857&format=jpg&f=image)、[底图](https://www.openstreetmap.org/way/1431475993)和 2018 年航拍核对。模型分为[地块与通行范围](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-tianran-plan.ts)和[楼体](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-tianran.ts)。

- 百色路 100 号为[上海园林格兰云天大酒店](https://www.wingontravel.com/hotel/detail-shanghai-458825/grand-skylight-gardens-hotel/)。[正南航拍](https://img360wcs.soufunimg.com/2018/01/24/sh/720/298e6128240b429a9339b66b72c75838/html/pano/X4IFmqMfu1wAqtxP/pano.tiles/mres_f/l2/4/l2_f_4_3.jpg)显示屋顶黄底招牌和西段阶梯形立面，按五排客房窗与底层大堂估为六层。[主入口照片](https://dimg04.c-ctrip.com/images/200u15000000xfcst00CF_C_1200_800_R5_Q70.jpg)可见白色窗框、圆柱和方格灯箱。底图 1267862817 把东侧雨棚计入主楼，模型将雨棚单列，下方留约 4.8 米净高，柱脚与 1267862818 车道分开。
- 百色路 238 弄的[天然居](https://www.taiwu.com/xiaoqu/E00022112.html)兼有高层和低层住宅。1267862828 至 1267862833 六个原始闭环，按[百色路西段](https://img360wcs.soufunimg.com/2018/01/24/sh/720/298e6128240b429a9339b66b72c75838/html/pano/X4IFmqMfu1wAqtxP/pano.tiles/mres_f/l2/4/l2_f_4_1.jpg)、[植物园一侧航拍](https://img360wcs.soufunimg.com/2018/01/24/sh/720/298e6128240b429a9339b66b72c75838/html/pano/X4IFmqMfu1wAqtxP/pano.tiles/mres_f/l2/4/l2_f_4_2.jpg)和[平福路视角](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300011512121107498515B&pos=1_0&z=4)的可见窗排，分别估为 13、13、14、16、16、17 层。3D-GloBFP 记录 645890、645920 的高度为 46.4 和 47.5 米，支持园内两座窄塔约 16 层。南侧按成对阳台和红褐色竖带取形，北侧保留折角。
- 1267862834 至 1267862838 在原图中有几处压住楼间道路。按航片和记录 645889、645891、645893、645914 至 645916、645921 至 645923、645934、645937 至 645940 复核，取五排七段，主体三层，上部退台。三条横路和一条纵路沿用底图，补窄步道和入口。1267862839 的西段按[2019 年 5 月街景](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181153449279M&pos=1_4&z=4)取三层深灰色墙面，东端按航拍估为 11 层，单独处理高度和碰撞。
- [北侧人行道](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-baise-north-plan.ts)沿 667543958、1375058253、1375058252、1270942534 四段车道布置。按 2015 年 12 月的[入口门架](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300011512121107498515B&pos=1_0&z=4)与[百色路路牌](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300011512121107498515B&pos=1_7&z=4)，以及 2019 年 5 月的[红黄格墙](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181153223229M&pos=1_4&z=4)、[折线护栏](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905180731433789M&pos=2_4&z=4)、[出租车临时上下客点](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181153449279M&pos=1_4&z=4)及[停靠区路面文字](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181153449279M&pos=2_4&z=4)补[街面细节](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-baise-north.ts)。人行道在小区与酒店入口降低。门架、标牌、树木和护栏属于历史外观复原，现状和点位未经现场测量。

## 酒店后院

[酒店北院](https://www.openstreetmap.org/way/1431475994)夹在植物园和博翠之间。[独栋与停车区的平面](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-baise-villas-plan.ts)按[2025 年航片](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.44151575996962,31.145736913198274,121.4439851571242,31.147892869880163&bboxSR=4326&size=705,720&imageSR=3857&format=jpg&f=image)和底图 1267862819、1267862820 两条内部车道配准。[建筑与景观](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-baise-villas.ts)分成北排、南排和西侧院落。

- [2010 年的酒店介绍](https://travel.sina.com.cn/news/2010-05-25/1832136888.shtml)提到 30 栋别墅。[酒店庭院外景](https://z.cdrst.com/foto/hotel-sf/bd47/granderesp/grand-skylight-gardens-hotel-shanghai-general-1244ac16.jpg)可见两层浅色横板外墙、白框格窗与红灰坡顶。按可分辨的屋面建 23 个独立体量，含底图 1267862841 至 1267862856 和记录 645930、645932、645933、646206、646207、646209、646253。原来两处连在一起的轮廓分开，檐口高度约 6.4 米，屋脊约 8 至 9 米。门廊朝向和引路按与邻楼、树木、车道的距离估计，现有资料不足以还原报道中的全部栋数。
- 西侧[停车区](https://www.openstreetmap.org/way/1267862821)保留露天车位和进出口。北端 1267862840 按[从南向北的航拍](https://img360wcs.soufunimg.com/2018/01/24/sh/720/298e6128240b429a9339b66b72c75838/html/pano/X4IFmqMfu1wAqtxP/pano.tiles/mres_f/l2/4/l2_f_4_3.jpg)估为三层，南端按记录 645926、645928 补两处低楼。
- 停车区南方的红色网球场在[天然居地块](https://www.openstreetmap.org/way/1431475993)内。[开发商公告](https://stock.finance.sina.com.cn/hkstock/go.php/CompanyNoticeDetail/code/00262/aid/180946/.phtml)列有天然居会所的网球设施。[场地表面和围网](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-huabin-tianran-plan.ts)随天然居内院加载，中心约为 `[-5441.8,11924.9]`。按[国际网联规则第 1 条](https://www.itftennis.com/media/7221/2024-rules-of-tennis-english.pdf#page=5)取双打界线长 23.77 米、宽 10.97 米。围网和通向南侧步道的开口仅作示意，未核实权属和开放情况。

## 来源与限度

- 地图轮廓来自 [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)，采用 ODbL 1.0。OSM 轮廓编号为 way ID，园南三村的组合边界使用 relation ID。
- 建筑轮廓参考 Yangzi Che、Xuecao Li、Xiaoping Liu 等的 [3D-GloBFP Part X 第 3 版](https://doi.org/10.6084/m9.figshare.28906499.v3)，采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。模型使用投影、简化、对齐及调整后的轮廓。高度为 2020 年遥感资料推算值，方法及局限见[高度来源说明](shanghai-height-estimates-20261229.md)。
- [Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9) 的[西岸影像元数据](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/0/query?geometry=121.44374,31.14105&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields=*&returnGeometry=false&f=pjson)标明来源为 Vantor Vivid Advanced，影像日期为 2025 年 4 月 7 日，分辨率 0.34 米，标称定位精度 8.47 米。
- 影像仅作外观和相对位置参考。门窗尺寸、颜色、屋面设备和楼层均为场景估计，未现场测绘。公开影像所示年代和现状可能有差异。没有随场景打包航拍或街景照片。
