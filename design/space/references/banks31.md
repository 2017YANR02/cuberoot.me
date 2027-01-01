# 黄浦江中段与华滨家园建模记录

从[分区进度](../progress/index.html#places)选区后，可进入上海场景。地理分区按验收范围着色。蓝区可以有已建成的建筑，绿区只代表记录中注明的路线与机位通过。建筑组、原有地图轮廓和实测路线分别统计。一座分段塔楼可以占多个轮廓，一组建筑也可以只含道路或园林。

## 取形依据

| 范围 | 资料与估算说明 | 取景键 |
| --- | --- | --- |
| 华滨家园 | [住宅](huabin-homes.md)、[入口](huabin-gate.md)、[园林](huabin-garden.md)、[沿街](huabin-street.md)、[周边](huabin-survey.md) | `huabinGarden`、`huabinEntrance`、`huabinCourtyard` |
| 十六铺 | [金外滩等沿线建筑](banks31-shiliupu.md)、[复兴东路以南](banks31-shiliupu-south.md)、[陆家宅](banks31-shiliupu-lujiazhai.md)、[方浜中路](banks31-shiliupu-fangbang.md) | `shiliupuQuayView` |
| 董家渡 | [金融城、老码头与复兴库区](banks31-dongjiadu.md) | `bundDongjiaduRiver`、`dongjiaduAisle` |
| 半淞园、江南船坞 | [南市电厂、码头和世博会博物馆](banks31-jiangnan.md) | `powerArtBend`、`bundJiangnanDock` |
| 老白渡、塘桥 | [沿岸办公楼与商业街](banks31-laobaidu.md) | `laobaiduQuayView`、`tangqiaoEmbankment` |
| 南码头 | [世博大道和白莲泾片区](banks31-nanmatou.md) | `nanmatouSkyline`、`bailianjingVault` |

## 植物园南区

从 `huabinGarden` 望向西北可见园南、百色路的校园和植物园。近看可选 `huabinSchools`、`huabinBotanicSouth`、`huabinGlasshouse`。树群边界以 [OpenStreetMap 园区](https://www.openstreetmap.org/way/47005216) 为准，南侧草地、温室前场与林间疏密参考[园南航片](huabin-survey.md)。航片西侧未覆盖的约 295 米按边界及道路估算。树木位置、树种和高度是模拟值。河道、建筑、步行道和温室前场均留出净空。增量载入和行走碰撞共用树干位置。

## 植物园北区和高架栈桥

在 `huabinColdHouses` 查看两栋高山温室，在 `huabinCanopy` 从林间入口走上栈桥。两栋温室的高度和长轴参考[植物园温室研究第 125 页](https://pdf.hanspub.org/wjf_2210492.pdf)和[网壳结构资料](https://www.tal-china.com/content/?506.html)，建模分别采用 13.95 米高、32 米长和 19.65 米高、40.9 米长。[园内实拍](https://www.shrimpstudio.cn/shang-hai-zhi-wu-yuan-bei-yuan/)和[北区开放时的报道](https://www.shobserver.com/wx/detail.do?id=659874)用于判断水岸方向、树木与桥的位置关系。温室短轴、栈桥弯道和纵坡按照片估算。桥面、通行层、桥墩位置和树干净空共用[高架步道中心线](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-botanic-gallery-plan.ts)。桥下林路和桥面需要分别实走。

## 南浦大桥两岸

西侧可从 `dongjiaduHaichaoExchange` 望向陆家浜路口。用 [289658165](https://www.openstreetmap.org/way/289658165) 与 [1515071115](https://www.openstreetmap.org/way/1515071115) 拼合带折角的门厅和独立高塔，入口方向、竖向窗带和屋冠参考[街角近景](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300122101061431302197I&pos=0_0&z=4)。海潮路东侧两排住宅对照[沿街立面](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300122002191511114115O&pos=0_1&z=3)、[南侧阳台](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121709121143258351A&pos=0_2&z=3)和[街区资料](https://www.fang.com/xiaoqu/sh-1210019127/)。[北翼](https://www.openstreetmap.org/way/289659612)旧的 12 米高度仅接近商业裙房。按本地 2020 年 3D-GloBFP 屋顶群高度和照片窗带估算，北翼约 83 米，[南翼](https://www.openstreetmap.org/way/289659610)约 102 米。二者的楼层数和设备间尺寸未实测。渲染与地形碰撞都读[同一份楼体参数](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-haichao-plan.ts)。

东侧的滨江双桥参考[设计访谈和航拍](https://www.sohu.com/a/281029807_708443)。在 `nanmatouTwinWalk` 看两条路面，在 `nanmatouTwinSupports` 看坡脚及桥底。[跑步道](https://www.openstreetmap.org/way/730934055)和[骑行道](https://www.openstreetmap.org/way/914661635)分别读取主城的三维道路分段，保留原来的桥面和坡度。桥下沿街步道仍为独立地面层。桥墩基座和栏杆按主城桥位对齐，断面尺寸和照明间距为估算。坡脚支承应进入梁腹，并低于坡道最低一侧，避免穿过彩色铺装。

## 海潮路街角

从 `dongjiaduZhongfuCorner` 到 `dongjiaduHaichaoMarket`，用[中福花苑一期](https://www.amap.com/place/B0FFK7WCPO)、[蓬莱路幼儿园中福部](https://www.021school.cn/schools/12685)和[海潮路 133 号](https://sh.city8.com/shopping/8datg7794m01b2f555)核对门面顺序。按[东北转角](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300122101061431355907I&pos=1_0&z=4)重画弧形轮廓，使沿街窗格、檐带和行人碰撞共用弧线。[西侧街景](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300122002191511064895O&pos=1_4&z=4)和[南侧退台楼](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300122101061527261787I&pos=0_3&z=3)用于比对砖色、退台、竖窗、外机和底层玻璃。楼高、圆角半径及店铺分隔按可见比例估算，招牌反映取样时的街面。游戏使用独立几何，未嵌入街景照片。

西排住宅 1515071111–1515071114 使用各自的十八边轮廓。参照[海潮路南段](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300122002191511267375O&pos=0_3&z=3)、[侧面](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300122002191511223465O&pos=0_3&z=3)、[北段](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300122002191511184225O&pos=0_3&z=3)的立面分段、楼梯间和阳台，按各楼可见窗排与檐口方向估算 24–26 层，高约 74–81 米。背街窗格、机房位置和顶盖有推算。用 `dongjiaduHaichaoWestRoof` 核对高差和间距，用 `dongjiaduHaichaoWestWalk` 复核落地面与夜间窗光。

## 普育东路和海西小区

沿 [987283656](https://www.openstreetmap.org/way/987283656)、987283657、987283659、987283662 的地块轮廓建立两排多层住宅。西山墙的入户窗、空调机位和沿街底商参考[市场上方](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300122101101401407287I&pos=0_2&z=3)和[南侧门面](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300122101101401428847I&pos=0_2&z=3)。市场按[改造记录](https://thirdpage.thepaper.cn/h5/jrtt/28868630)及[近照](https://imagepphcloud.thepaper.cn/pph/image/323/807/664.jpg)重做绿色门楣、分节雨篷、立柱和入口三级台阶。底商外扩轮廓与台阶共用同一尺寸计算碰撞和踏面高度。核对机位包括 `dongjiaduHaixiMarket`、`dongjiaduHaixiWest` 和 `dongjiaduHaixiRoof`。

檐高、屋面通风帽数量、院内窗格、店面进深及南侧沿街商铺的现状有推算。保留公开街面，未复原商铺内部。北面 101 弄有[重建记录](https://zjw.sh.gov.cn/gqdt/20250211/04f835f8db744a9e9e898dc123e0deb2.html)，分开核对新旧轮廓。

## 百色路西口

从 `huabinBaiseFront` 看[百色路](https://www.openstreetmap.org/way/47006770)西段两侧。比对[航片](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.43174325208125,31.143625872280595,121.43405502814086,31.144883513678362&bboxSR=4326&size=660,420&imageSR=3857&format=jpg&f=image)与 2019 年的[沿街店面](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181151585819M&pos=0_1&z=3)、[阳台和楼梯窗](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181151500649M&pos=0_2&z=3)。北排 1215497459、1215497460 的凸阳台朝路，南排 1194290349、1194290350 的凸阳台朝院内。按一层底商、五层住宅估算层高。坡屋顶在斜摄航片上偏向人行道，入口以实测通行宽度校正。店名、陈列和开灯位置为示意。

龙川北路路口西南角 1220514054–1220514057 参考[街角横向百叶](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181152075659M&pos=1_0&z=4)、[入口柱头](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300121905181152023319M&pos=1_7&z=4)与[南侧视线](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224143824043GF&pos=0_0&z=3)。四处屋面和院外小径取自航片。院内遮挡部位、树冠和后排开窗为估算，未确定建筑用途。旧墙、旧顶按原始轮廓逐面核对，加载新地块后才移除对应的旧模型。

## 国货路沿街

海潮路口以西的 [1435272421](https://www.openstreetmap.org/way/1435272421) 和 [1435272420](https://www.openstreetmap.org/way/1435272420) 使用街道原坐标，按[街角](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300122101061529283047I&pos=0_0&z=3)、[商铺](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300122101061529225847I&pos=0_0&z=3)、[东段](https://mapsv0.bdimg.com/?qt=pdata&sid=09000300122101061529159117I&pos=0_0&z=3)的连续街景区分首层、窗带、晾架和空调。沿街店铺表示拍摄时的外观，屋面设备、背面、楼层净高和阳台进深为近似。楼顶及碰撞高度用同一组数据。

[国货路 49073765](https://www.openstreetmap.org/way/49073765) 沿用原道路中心线和路幅。仅在两栋沿街住宅前布置行道树、灯杆和过街标线，树距、灯距和店面尺寸按街景估算。

## 平福路北段

[平福路 1077374330](https://www.openstreetmap.org/way/1077374330) 从底图北端节点接到[桥梁 232168648](https://www.openstreetmap.org/way/232168648)。在[实景](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224113601287GF&pos=0_0&z=1)里，中线两侧都有路边停车，西侧有连续院墙。[中恒苑入口](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224113552998GF&pos=2_4&z=4)和[南侧门](https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200224113558077GF&pos=2_3&z=4)分别留出人行道降坡。桥面投影和车道净宽分开计算，避免把停车位算作可行驶车道。南段只接到实作的车道末端。街树、车位和灯杆间距为估算。新增路面及桥头台阶使用实作三角面计算脚下高度，桥底净空由单独的桥梁轮廓提供。

## 工程和导出

遵循[正式工程位置和导出要求](../README.md#文件在哪里)和[计算保护](../../../docs/contributing/compute.md)。主城仍由 `shanghai.blend` 提供。米制坐标和原点相同的增量工程为 `design/space/scenes/shanghai-riverfront.blend`，与主城的导出指纹绑定。工程只在 Pro 内置盘编辑。需要比较另一轮时先将增量工程、导出收据、GLB、分片索引及资源清单做本地可恢复备份。

1. [地块清单](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31.ts)只登记一次每个地块。沿街组件按所属建筑组启用。若对现有工程做了手工修改，用该工程的 Blender 后台模式执行 [build_riverfront_layer.py](../scripts/build_riverfront_layer.py) 的 `--export`。手工修改未同步回参数时不要重建。
2. 需要从参数重建时，在仓库根用 `node design/space/scripts/lujiazui_parts.mjs --riverfront` 导出完整分区输入到本轮暂存目录。以全新 Blender 后台进程、禁用自动执行、指定非零脚本错误码，调用上一步脚本并在 `--` 后传入该 JSON。替换既有增量前必须另传 `--replace` 和上轮已核准的工程 SHA-256。发现文件与收据不一致时先比对人工编辑。
   大场景可在重建时用 `--save-only`，核对保存文件的 SHA-256 后，另起进程打开该文件并用 `--export`。脚本按完整建筑组分批，每批约 95 万三角面。重新打开已保存的增量工程，在一次性 Blender 后台导出进程中可用 `--export --release-batches` 逐批释放已导出的几何。该选项不改动磁盘上的工程，只限后台导出。合并时重排静态节点、网格、材质和缓冲区索引，核对每个原始对象标识、批次长度和组归属。遇到中断不得沿用上一轮清单安装。
3. 复核 Blender 报告的建筑组和原轮廓数，检查 `.local-data/space/shanghai-increment/shanghai.json`。运行 `node design/space/scripts/shanghai-stream.mjs increment`。核对实际主城内每栋旧建筑的墙面、上下盖轮廓、基高及屋顶高度。阶梯式建筑按每段原有标高单独核验。匹配遗漏、重复、体积超限会阻止切换。导出成功尚不能证明运行页面已使用新分片，应比较页面、公共索引、本机索引和资源清单的版本。
   网页分别为主城和增量选取 Meshopt 压缩版本。解码不可用时，只在原版符合预算的情况下重试该层。验收时检查浏览器实际加载的文件、主城与增量的首批传输量之和及近看分片，完整资源文件总量单独记录。
4. 用 `node design/space/scripts/shanghai-preview.mjs --refresh districts-年月日-序号.json.gz --riverfront` 刷新轻量回退，文件名使用新的一组数字日期与序号。确认证据与正式分片使用相同地块清单后，在 `space-shanghai-silhouettes.ts` 指向新文件。保留未改的其他地块。
5. 地图入口按区域实际点击，进入后记录网址、机位和载入版本。用相同机位核对白天和夜晚，步行时以实际输入复走，检查阻挡、涉水、跳层、碰撞与远近景切换。因保护中断的路线要重跑。证据放在本机验收目录；用 [ledger.js](../progress/ledger.js) 记录范围，运行 `node design/space/progress/sync.mjs` 和同命令的 `--check` 对齐看板与跟踪文档。

本地网页、旧独立测试包和线上版本分开验收。地块的高度、门楼饰面、绿植和夜景均有估算，具体见各段记录。
