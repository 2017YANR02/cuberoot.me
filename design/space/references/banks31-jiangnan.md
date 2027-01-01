# 卢浦大桥至南浦大桥浦西滨江建筑依据

建模入口为 [jiangnanSites](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan.ts)。建筑轮廓、道路和岸线来自项目 [Shanghai v1 数据说明](../../../core/packages/client/public/assets/space/shanghai-v1/SOURCE.json) 和同目录的 `huangpu.json`，2026-09-07 采集，[© OpenStreetMap 贡献者，ODbL 1.0](https://www.openstreetmap.org/copyright)。表中 X 向东、Z 向南，单位为米。经纬度由场景原点反算至各组定位点，供核对方位。参考 [Esri World Imagery](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer) 辨别屋顶和入口朝向。照片、航片只用于核对外形和相对位置，模型没有嵌入原图。

## 世博会博物馆与江南造船厂

| 场景键名 | X / Z | 经度 / 纬度 | 退役楼块 | 三角面 / 材质批 |
| --- | --- | --- | --- | --- |
| `jiangnanExpoMuseum` | −2063 / 6322 | 121.477422 / 31.196609 | [世博会博物馆](https://www.openstreetmap.org/way/490656158) 490656158 至 490656165 | 15,547 / 12 |
| `jiangnanHospital` | −2197.05 / 6518 | 121.476013 / 31.194848 | [海军医院旧址](https://www.openstreetmap.org/way/496382750) | 2,875 / 10 |
| `jiangnanHangar` | −1963.3 / 6451.1 | 121.478470 / 31.195449 | [飞机制造车间](https://www.openstreetmap.org/way/496382749) | 2,798 / 8 |
| `jiangnanHeadquarters` | −1314.8 / 6049.35 | 121.485284 / 31.199058 | [江南造船厂总办公厅](https://www.openstreetmap.org/way/441873546) | 4,052 / 9 |
| `jiangnanDockMuseum` | −1422.85 / 6352.55 | 121.484149 / 31.196334 | [三号坞展艇](https://www.openstreetmap.org/way/1459898017) | 9,204 / 12 |
| `jiangnanYuanwang` | −1365 / 6366 | 121.484756 / 31.196213 | [二号坞远望1号](https://www.openstreetmap.org/way/441878350) | 22,194 / 12 |
| `jiangnanDockStage` | −1259.6 / 6336.9 | 121.485864 / 31.196475 | [一号坞江南广场膜顶](https://www.openstreetmap.org/way/441878356) | 15,947 / 12 |
| `jiangnanChildrenTheatre` | −849 / 6138 | 121.490179 / 31.198261 | [原上汽通用馆](https://www.openstreetmap.org/way/441870147) | 10,832 / 12 |

### 世博会博物馆

[馆方建筑介绍](https://www.expo-museum.org/sbbwg/n281/n282/n283/n284/n289/index.html)、[航拍](https://www.expo-museum.org/images/2017sbbwg/xinguan/images/201703280145235202.jpg)与[东立面](https://www.expo-museum.org/images/2017sbbwg/xinguan/images/201701050201209048.jpg)可相互校对。主入口向东，外侧浅色石材上开横向条窗，庭院侧用红陶板。四块主体与三段连廊按测绘边线分开，连廊采用 6、12、24 米标高。第八块 [490656165](https://www.openstreetmap.org/way/490656165) 对应玻璃云顶。建模按三个收窄处拆面，分别落在三根收腰支座上，顶部标高 34.8 米，保留中央步行空间。屋顶绿化、机房和窗带长度按实景比例估计。

### 旧厂区三处保护建筑

按[上海发布的厂区位置图](https://n.sinaimg.cn/sinakd20250420s/708/w985h523/20250420/6a26-d4af62ea63558269146a8eb0c1366786.jpg)与[市文旅推广网保护单位说明](https://www.meet-in-shanghai.net/cn/shanghai-cultural-relics-protection-unit/the-former-site-of-the-jiangnan-manufacturing-bureau-286306/)区分西侧狭长凸形旧楼、飞机库和东侧凹形办公楼。相关资料对旧楼名称和照片说明有出入。判断依据如下。

- **海军医院旧址**。西侧狭长楼也曾作为海军司令部、宿舍。根据[修缮模型及沿革](https://news.ifeng.com/mil/history/200906/0610_1567_1195990.shtml)和[门廊、老虎窗照片](https://n.sinaimg.cn/sinakd20250420s/200/w1080h720/20250420/b3d4-ae3f868f4d344d74eabd800c3bcfb26c.jpg)做中央三角山花、通高柱廊、红瓦老虎窗和拱眉。原西墙距[鲁班路中心线](https://www.openstreetmap.org/way/8887473)约 5.6 米，场景路宽 15 米。为避开车行道将这一面内收约 2.67 米，另六个转角保持原位。
- **飞机制造车间**。据[同济大学对修缮团队的采访](https://caup.tongji.edu.cn/c5/dd/c33344a312797/page.htm)和[正面、题字、侧面照片](https://www.sohu.com/a/351510234_556717)，在原地块上还原三联交叉撑大门、阶梯形檐口、翼徽和从右至左的七字题名。题字按可辨笔画简化绘制。
- **总办公厅**。按保护单位说明中西公务厅约 89 米的长边、两层凹形平面和两端门廊建模。保留院子、转角屋脊和对称开窗。现有照片未覆盖完整外墙，单窗尺寸、色彩和屋顶高度为估计值。

### 三座船坞

[2025 年厂区组照](https://finance.sina.com.cn/jjxw/2025-04-20/doc-inetvawu9686624.shtml)的[三坞同框照片](https://n.sinaimg.cn/sinakd20250420s/200/w1080h720/20250420/e9e6-e76a69559470cbeac4c14ca7a62f708e.png)可核对从西到东的顺序。船艇为固定展品，只建公开可见的外部轮廓。场景保留原有连续地表和江面，三号坞以近地展示基座表示，实际下沉深度未表现。

- **三号坞**。根据[上海市退役军人事务局所载退役展艇照片](https://tyjr.sh.gov.cn/shtyjrswj/mtbd/20230425/a1a20bfc59904e59a74a9384ba20ac05.html)和[开放夜景](https://www.shobserver.com/sgh/detail?id=4020682)，使用暗色上部、氧化红下部和东侧两道登艇步桥，沿坞壁设置暖光。舷侧用展艇简称，步桥与展台按场景地面调整。
- **二号坞**。采用[国家航天局资料](https://www.cnsa.gov.cn/n6758968/n6758973/c6771556/content.html)中的船长 191 米、宽 22.6 米、高 37.2 米。[世博会博物馆现场照片](https://www.expo-museum.cn/sbbwg/n281/n282/n335/u1ai26939.html)用于复核船首题名、舷窗、三座碟形天线、绿色甲板和停机标志。船首朝内陆，船尾朝江。舷侧起伏、吊架、桅杆和装饰旗按照片估计。
- **一号坞**。据[膜结构施工单位的竣工说明和照片](https://www.taiyokogyo.com.cn/index.php/2024/09/12/shanghai-expo-jiangnan-square/)搭建双锥白膜、前侧拱桁架、钢索与灯架。[一号坞后续改建为滑板公园](https://sh.people.com.cn/n2/2021/0817/c138654-34870659.html)，2025 年同框照片中仍能看到膜顶。下部按改造后实景重建弧形配套楼，避开穿过棚下的[骑行道](https://www.openstreetmap.org/way/1307691769)。棚的最高点和灯具数量按照片估计。

### 上海儿童艺术剧场

[原上汽通用馆施工资料](https://epaper.shautonews.com/content/2009-10/25/049456.html)记载主体直径 65 米，幕墙顶标高 27 米。结合[竣工记录](https://expo2010.sina.com.cn/site/construction/p/20100119/09555392.shtml)布置螺旋外壳、倾斜铝板接缝和内凹屏幕。按[剧场现状](https://www.shcat.com.cn/zh/about)与[入口照片](https://www.shcat.com.cn/_next/static/media/building.f036273a.jpg)增加金色弧形雨棚、斜柱、玻璃门和剧场名。屏幕仅绘制色带和 SHCAT 字样。幕墙分格简化，前场范围采用原图边线。

## 第一批核对范围

[资源清单](shanghai-resource-manifest-20261227.json)中 `powerArt`、`expoShip`、`expoPingpong` 已分别覆盖发电厂与烟囱、船舶馆和乒乓球博物馆，沿用原资产。在替换前的本地城市模型中逐面比对 15 个底模，14 个采用 12 米回退高度，远望1号为 38 米。首轮八组在独立 Three.js 构建时共 58,792 个三角面。复核主入口后，玻璃门厅改为沿西翼斜墙布置，剧场增设路缘缓坡。后续补足三座船坞，八组现为 83,449 个三角面和 87 个材质批。分组检查有限坐标、退化面和相同顶点的重叠三角面，并从地面附近至 2.4 米检查与原道路宽度、邻楼边线、岸线的交叉。局部预览使用无贴图软件投影，检查入口、屋脊、背面和俯视轮廓。游戏碰撞、完整场景光照、Blender 导出与网页加载需在主场景整合后另行核对。

## 第二批常驻场地

[jiangnanRiverside](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-riverside.ts) 随建筑一起加载。这四组补上原地块内的铺装、附属构筑物和连续岸线，不退役原有模型。临街基面铺在道路标高以下，按道路实际宽度留出净空。树冠、路灯、椅凳和花坛按照片估计数量及间距，未逐株测绘。

| 场景键名 | 坐标基点 X / Z | 三角面 / 材质批 | 依据与取舍 |
| --- | --- | --- | --- |
| `jiangnanDockGardens` | −1382.4 / 6271.6 | 28,345 / 10 | 依据上文三坞照片与[岸线](https://www.openstreetmap.org/way/71118319)，补坞壁、树列、跑道、广场和船台轨道，北侧膜棚归入高架步道。轮滑场、滑板区、足球场及板式网球场分开建模。树木简化冠内细枝，保留双层主干分叉和叶片。 |
| `jiangnanExpoApproach` | −2125.4 / 6245.3 | 16,938 / 11 | 按馆方东侧航拍布置红砖铺地、内环路、南侧三角草坪与北侧旗杆阵。红砖入口沿[蒙自路步道](https://www.openstreetmap.org/way/765656051)接到原门厅高地坪。 |
| `bansongPowerCourt` | −495.15 / 5603.95 | 15,396 / 11 | 主馆、筒身、原连廊与筒顶已由 `powerArt` 提供。依据[同济原作公布的图纸和实景](https://www.gooood.cn/power-station-of-art-shanghai-by-original-design-studio.htm)中烟囱附属建筑平立剖面，在[已有场地](https://www.openstreetmap.org/way/835404105)上补两翼、北侧坡道、长窗、架空层和屋顶天窗。配合[鼎博大厦建成后的东西向实景](https://www.gooood.cn/dingbo-expo-riverside-by-david-chipperfield-architects.htm)，参照[馆方 165 米烟囱高度](https://www.powerstationofart.com/about-psa)，按照片比例设置约 75 米和 117 米两圈检修平台与纵肋，不复原原世博温度计。 |
| `bansongPromenade` | 同电厂轴线 | 15,323 / 12 | 依据[上海市规划和自然资源局 2026 年 8 月公示照片](https://ghzyj.sh.gov.cn/hp/20260807/98652b387a5d488aaea3edb3a8799bfb.html)布置黄浦滨江岩石园的条石、树丛、米黄色跑道、吧台与座椅。红瓦白墙小楼按航片与鼎博临江实景估算，名称和用途未核实。 |

四组合计 83,447 个三角面、44 个材质批。按生成后各片草坪、灌木和树冠的三角形，对照各组范围内的道路宽度、建筑外缘和水岸折线，修正了三号坞旁人行道与苗江路转角的草坪，以及电厂西墙旁的树冠。局部合成透视核对了世博会博物馆及烟囱场地的地坪接缝。原花园港路视点会被补回的混凝土侧翼遮挡，观察连廊可移至 X −425.14、Z 5597.35，按现状地面高度模拟四向移动 2 米均可通行。

## 第三批半淞园滨江建筑

[半淞园四组](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-bansongyuan.ts) 合计 68,411 个三角面、49 个材质批。

| 场景键名 | X / Z | 经度 / 纬度 | 退役楼块 | 三角面 / 材质批 |
| --- | --- | --- | --- | --- |
| `bansongDingbo` | −593 / 5733 | 121.492869 / 31.201900 | [鼎博大厦](https://www.openstreetmap.org/way/1467986572) | 21,049 / 13 |
| `bansongPier` | −547.3 / 5973.3 | 121.493349 / 31.199741 | [滨江客运码头候船棚](https://www.openstreetmap.org/way/793731900) 793731900 至 793731902 | 20,303 / 12 |
| `bansongWorks` | −508.8 / 5333.8 | 121.493753 / 31.205486 | [南市水厂南段](https://www.openstreetmap.org/way/1287057553) 1287057553、1287057562、1287057563 | 20,108 / 11 |
| `bansongTeamlab` | −583 / 5551 | 121.492974 / 31.203535 | [花园港路 100 号 C2 馆](https://www.openstreetmap.org/way/745277155) | 6,951 / 13 |

[世博城市最佳实践区](https://www.ubpa.com.cn/index.php?a=show&c=content&id=198)与[戴卫奇普菲尔德建筑事务所发布的四向立面图、近景和航拍](https://www.gooood.cn/dingbo-expo-riverside-by-david-chipperfield-architects.htm)用于校核鼎博大厦和直至河岸的场地关系。大厦分四层、五层、六层逐级退台，临江面分 48 跨、广场面 46 跨。立面分格、两道露台和挑空入口依次按比例放回场景，主楼檐口约 80 米，未作实测。临江三座白色膜棚分为 2×3、2×5、2×5 共 26 个单元，入江平台依原有凹折岸线放样。码头不同资料名称不一，未设站名牌。

[上海水务发布的南市水厂介绍](https://m.thepaper.cn/baijiahao_20747544)和[园区全景](https://imagepphcloud.thepaper.cn/pph/image/225/427/980.jpg)用于复核白色错层建筑、连廊、绿化屋顶与池面轮廓，仅表现可见外观。1287057563 临 775160466 车道一侧收进约 0.98 米，避开原路面。

依据[场馆地址和入口资料](https://art.team-lab.cn/e/borderless-shanghai/)与[转角、侧立面实景](https://www.miustudio.com/blog/bridge-looks-52xps)，补 C2 馆的斜收玻璃转角、双向入口、屋顶平台和广告字。保留常设场馆文字，字体沿用游戏字库，未复制展品、海报。可从 X −633.57、Z 5628.29 朝 X −613.1、Z 5597.45 看转角和烟囱。入口及屋顶已用局部透视复核，四向移动 2 米的检查仅覆盖地形和既有碰撞索引。

## 接地与路缘复核

场景地面可见底板标高为 −1.00 米，单组原点 −0.65 米。[公共构件](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-kit.ts)将墙基、台阶底、柱墩、台基及展船下的坞床统一伸至 −1.061 米，避免相邻铺地未加载时露出空隙。儿童剧场落客区原轮廓与[服务道路](https://www.openstreetmap.org/way/776439576)终点共用顶点，沿车道外缘把上层石材收进约 3.3 米，余下保留低于路面的原基面，已按 4 米路幅复核。世博馆东广场与 765656051、776439577 人行道之间保留入口铺装过渡。前三批各组的最低点均低于可见地面，合计 232,439 个三角面。

## 树冠近景修正

鼎博大厦、C2 馆和沿线种植区采用游戏[已有的枝叶材质](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-planting.ts)和同一套 Poly Haven tree_small_02 的透明贴图。树上每组枝梢展开成数张双面枝叶，法线向外。露台花坛和草地沿用场景的种植材质。按本地 GLB 贴图进行软件透视抽查，近景可见枝叶间的间隙。光照、全城遮挡及远距离简化效果以整城复导后的实际画面为准。

现场复核时，初版树干笔直、下部枝叶有悬空感，水平石材夜晚也受立面洗墙光影响。现按[枝叶生成器](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-foliage.ts)把根、主干和分叉连续放样。每棵树有五个枝梢，透明枝叶跨过末端木枝，树干采用远视可见的 `Forecourt bark`。每株含 131 个三角面，冠幅受相邻树和道路净距约束，调整灌木不会重新排列乔木。叶色已参照十六铺、塘桥两处使用同一贴图的树冠下调，水平灰色花岗岩切换为步道材质。鼎博、C2 馆两组保留各自立面色彩，增加独立树干后各有 13 个材质批。

## 南浦大桥南侧与世博黄浦体育园

[南浦大桥南侧五组](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-nanpu.ts)共 71,697 个三角面、57 个材质批。渡口与绿道占 41,188 个三角面，体育场地占 30,509 个。

| 场景键名 | X / Z | 经度 / 纬度 | 原有图层 | 三角面 / 材质批 |
| --- | --- | --- | --- | --- |
| `bansongLujiaFerry` | 98.4 / 4865.8 | 121.500134 / 31.209690 | [上船线](https://www.openstreetmap.org/way/442995516)、[下船线](https://www.openstreetmap.org/way/954628961) | 8,490 / 12 |
| `bansongWaima` | 92.7 / 4875.3 | 121.500074 / 31.209604 | [外马路](https://www.openstreetmap.org/way/1117841025)、[跨越渡口步桥](https://www.openstreetmap.org/way/1117838847) | 10,280 / 9 |
| `bansongGreenway` | −218.5 / 5112.6 | 121.496804 / 31.207473 | [沿江步道](https://www.openstreetmap.org/way/1117838848)、[骑行道](https://www.openstreetmap.org/way/1032497155) | 22,418 / 12 |
| `bansongSports` | 同绿道基点 | 同上 | 替换 [北馆](https://www.openstreetmap.org/way/1287055056) 和 [南馆](https://www.openstreetmap.org/way/1287055057)，保留 [网球场地](https://www.openstreetmap.org/way/793731895) | 21,008 / 12 |
| `bansongPitch` | 同绿道基点 | 同上 | 保留[足球场原地块](https://www.openstreetmap.org/way/730656928) | 9,501 / 12 |

### 陆家浜路渡口

[黄浦区政府公报](https://www.shhuangpu.gov.cn/BigFileUpLoadStorage/temp/2019-07-16/4993a396-7ad0-4153-85b1-77318030cd08/%E5%85%AC%E6%8A%A5-2019%E7%AC%AC2%E6%9C%9F.pdf#page=20)记载渡口改造已完成。[2021 年记者现场报道](https://static.zhoudaosh.com/files/cnews/2021/20210105/9163F5EF0A4DAC3D39C03AAC9DB81708AD5604109543DF55794084B96B05E207/10.html)附[两个闸口的正面实景](https://resource.zhoudaosh.com/files/cimages/2021/20210105/fa048549df993ff39d080d175900226758a0b5e3.jpg)、[二层展廊](https://resource.zhoudaosh.com/files/cimages/2021/20210105/aacb948734556108b643f92dc86153bb3b9ffde7.jpg)和[临江扶手](https://resource.zhoudaosh.com/files/cimages/2021/20210105/eeba24cb2056d44b11a433ec07bb2ebcb7aaaa31.jpg)。橙色横板、右侧信息屏、金属百叶、可收拢的门栅与展板框架依照片近似，字库缺少的“浜”用笔画搭建，标识简化，展品、班次和时间未复刻。[航片](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214261/439091)用于核对浮趸、四座引桥与中间两个蓝白棚顶的位置。站房顶约 8 米，尺寸按照片比例估计。

北端与董家渡共用岸顶石、三道栏杆和 6.4 米步带。水边在 X 202.4、Z 4719 对齐，行人道在 X 188.5、Z 4720.1 对齐。步桥 1117841026、1117838847、1117841027 沿用已有桥面和通行标高。桥面在一条客流线上方离地仅约 1.68 米，受旧桥标高限制，未开放二层展廊作为独立游戏通路。站前近景可从 X 66.83、Z 4850.87 朝 X 77.59、Z 4857.41 观察。

### 体育园与绿道

[2022 年场馆报道](https://www.thepaper.cn/newsDetail_forward_21206452)与[停车场和北馆实景](https://imagepphcloud.thepaper.cn/pph/image/230/129/257.jpg)、[斜俯视示意图](https://imagepphcloud.thepaper.cn/pph/image/230/129/258.jpg)、[球场朝南浦大桥实景](https://imagepphcloud.thepaper.cn/pph/image/230/129/259.jpg)、[白色棚顶桁架](https://imagepphcloud.thepaper.cn/pph/image/230/129/260.jpg)及[双色步道](https://imagepphcloud.thepaper.cn/pph/image/230/129/264.jpg)用于校对布局。底图把中间馆标为网球绿地，航片中两片粉色网球场位于长约 75 米的屋顶。补上这座场馆的外墙、北馆屋顶球网、三片室外蓝色场地和一处白膜雨棚。户外足球场兼两片横向小场，球门、弧线、灯架和停车带依据照片估计。十辆停放车辆仅表示使用状态。近景从 X −155.13、Z 5133.8 朝 X −112.26、Z 5068.75 看南浦大桥。

[地面绑定](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-plan.ts)按已加载的场景键名生效，保留原有绿地图层和桥面。步行检查覆盖两处闸门、站房侧翼、门间短墙、中间场馆、球场、停放车辆与空车位。两闸口与露天球场可以落脚，站房实体、中间馆和车辆内部不能落脚。绿道收至 X −248.9、Z 5441.6 的岩石园岸线，圆台和内凹码头保留步行空隙。按绿道范围内 176 段道路、建筑和岸线检查，未发现树、草坪或灌木伸进路面。以上为本地几何和地形检查，场景完整光影需另看实机。

## 南市水厂北段与外马路 1288 号

三组合计 55,072 个三角面、33 个材质批。[水厂](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-works-north.ts)与[外马路楼群](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-waima-block.ts)的 11 个旧轮廓均在城市模型内核对过墙面和屋顶。

| 场景键名 | X / Z | 经度 / 纬度 | 原有图层 | 三角面 / 材质批 |
| --- | --- | --- | --- | --- |
| `bansongWorksNorth` | −508.8 / 5333.8 | 121.493753 / 31.205486 | [南市水厂北段](https://www.openstreetmap.org/way/1287057556) 1287057554 至 1287057561，另含 1287057564 | 26,521 / 12 |
| `bansongWaima1288` | 0 / 4848 | 121.499100 / 31.209850 | [体育楼](https://www.openstreetmap.org/way/700256601)和[沿街商务楼](https://www.openstreetmap.org/way/700246824) | 21,070 / 11 |
| `bansongWaimaCourt` | 同上 | 同上 | 门前场地，不退役其他楼块 | 7,481 / 10 |

北段按[上海水务公开实景](https://imagepphcloud.thepaper.cn/pph/image/225/427/980.jpg)、[另一方向的示意图](https://imagepphcloud.thepaper.cn/pph/image/225/427/982.jpg)及[上海城投水务的光伏屋顶介绍](https://www.shanghaiwater.com/xingyejujiao/1920.html)搭建外观。将北侧连续三块厂房合为一体，保留轮廓退台与中央高窗，西侧还原草屋顶，东侧各设四跨浅拱顶。图库中的 1287057554、1287057556 两栋高度分别为 20.5 米、31.4 米，与实景中相邻屋脊和窗层比例差距大，分别约取 11.5 米、18 米。1287057556 临路面局部收进约 2.21 米，以保留[原道路](https://www.openstreetmap.org/way/775160471)。临苗江路机位可由 X −264.03、Z 5256.4 朝 X −317.93、Z 5263.64 看连拱屋面。

[区政府场馆开放公告](https://www.shhuangpu.gov.cn/main/023d1876-46e6-4e46-b3d1-5db4245629a6/488c2450-750b-4d33-a740-a0b36611a870/2019%E5%85%83%E6%97%A6%E6%9C%9F%E9%97%B4%E4%BD%93%E8%82%B2%E5%9C%BA%E9%A6%86%E5%BC%80%E6%94%BE%E5%85%AC%E5%91%8A%EF%BC%88%E7%BB%88%EF%BC%89.pdf#page=2)和[地图上的场馆条目](https://mapcarta.com/N4714164489)均给出外马路 1288 号。按[正门石刻与竖向条窗照片](https://dynamic-media-cdn.tripadvisor.com/media/photo-o/16/e2/d7/8b/caption.jpg?h=1200&s=1&w=1200)、[外滩 1288 两楼与南浦大桥同框照片](https://www.justwork.com.cn/products/%E5%A4%96%E6%BB%A91288/)还原石材竖梃、两栋之间的玻璃塔、入口扶手、转角红字与门前绿地。体育馆石刻的“体”和“育”按笔画补入。楼层高度及北侧体育楼和南侧商业楼的对应关系依照片与底图用途推断，未给租户、商铺设置标识。入口石刻可从 X 58.41、Z 4832.73 看向 X 27.3、Z 4828.604，南侧转角可从 X 50.23、Z 4901.74 看向 X 34.476、Z 4891.33。两点均以地形索引验证了四向移动。

## 半淞园路 20 号与苗江路转角

合计 56,069 个三角面、36 个材质批。三组在同一街区使用两组测量轴线，不更改原有城市车道、草地和桥面。

| 场景键名 | X / Z | 经度 / 纬度 | 原有图层 | 三角面 / 材质批 |
| --- | --- | --- | --- | --- |
| `bansongWorksGarden` | −508.8 / 5333.8 | 121.493753 / 31.205486 | [水厂西侧楼群](https://www.openstreetmap.org/way/1287058601) 1287058599 至 1287058601，另含 1287058620 | 28,694 / 12 |
| `bansongBaseOffice` | −250 / 5056 | 121.496473 / 31.207981 | 三栋无楼块，保留其南侧两座仓房和体育馆的轮廓 | 18,496 / 12 |
| `bansongMiaojiangHalls` | 同上 | 同上 | [苗江路深灰顶长仓](https://www.openstreetmap.org/way/1287055055)与[红瓦顶低楼](https://www.openstreetmap.org/way/1287055054) | 8,879 / 12 |

[水厂西侧](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-works-garden.ts)沿用北段照片所见的白墙、横窗和深色长屋面。根据 Esri World Imagery [圆形园路](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214266/439082)和[西侧长楼](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214267/439080)补庭院、对齐树行，保留原图 1287058615 至 1287058619 五处绿地。三栋楼以底图高度为参考，1287058599 沿用约 12 米。西侧屋顶设备和窗列开间按同类建筑推估。

[半淞园路 20 号](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-base.ts)按[项目资料、平面图、门面与北面效果图](https://www.shanghaichuangyiyuan.com/6835.html)及[入口连同两侧低楼的照片](https://www.justwork.com.cn/products/base%E5%8D%8A%E6%B7%9E%E5%9B%AD%E8%B7%AF/)还原十层白色框架、内收的双开间、黑色雨篷和屋顶露台。出租信息也有[十二层的标注](https://www.urlou.com/listing/item-29237.html)，这里采信含平面图的十层说明。底图缺少整栋轮廓，按[航空影像西段](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214264/439085)、[东段](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214264/439086)的楼脚和道路推估三栋位置及朝向，地面实体同步使用这三块轮廓，保留人行道和楼间巷路。阳台所在楼层、侧楼窗序和楼顶构件有推估。

[转角两栋](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-miaojiang.ts)按 [Esri 西侧](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107132/219541)与[东侧影像](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107132/219542)区分两副坡顶和转角朝向。楼体高度沿用底图约数，檐下高窗、卷帘门、雨篷及挡水沿为相应年代厂房的近似处理，不标注未经确认的单位名称。三组已查道路净距和实体落脚，实机外观由整城复导复查。

## 保屯路 288 号黄浦滩名苑

[住宅](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-baotun.ts)和[沿街裙房与庭院](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-baotun-court.ts)合计 56,054 个三角面，24 个材质批。

| 场景键名 | X / Z | 经度 / 纬度 | 原有图层 | 三角面 / 材质批 |
| --- | --- | --- | --- | --- |
| `bansongBaotunResidences` | −996.3 / 5562.3 | 121.488631 / 31.203433 | [沿路南楼](https://www.openstreetmap.org/way/1287059321)、[沿路北楼](https://www.openstreetmap.org/way/1287059322)、[内院北楼](https://www.openstreetmap.org/way/1287059323)、[内院南楼](https://www.openstreetmap.org/way/1287059324) | 33,842 / 12 |
| `bansongBaotunCourt` | 同上 | 同上 | 不移除楼块，另外补沿街裙房、低楼和刻字墙的地面实体 | 22,212 / 12 |

[项目层数资料](https://m.fang.com/xiaoqu/sh-1211098368.html)列为 31、31、19、20 层。[楼群航拍](https://www.biwuke.com/Public/Home/images/multimage/166451074353087.jpg)及[另一面实景](https://www.biwuke.com/Public/Home/images/multimage/166451074389118.jpg)能辨别高低两组。沿路两栋原记录仅 61.6 米、65 米，内院北楼则为默认 12 米，和实拍的相对高度均不合。此处据楼层数重建，内院南楼仍约 62 米。各层约 3.08 米，在屋顶另加机房和压顶线脚。高两栋的最高构件约 100 米，属照片推算。

[临江面](https://img8.jiwu.com/newbuildpic/11/2/16675/16675617_m.jpg)按中央连排阳台、塔冠中轴、上层双道腰线建模。[内院一面](https://img8.jiwu.com/newbuildpic/11/2/16735/16735517_m.jpg)保留狭窗和贯通竖向石带。[临街入口](https://img8.jiwu.com/newbuildpic/11/2/16735/16735543_m.jpg)及[院门石墙](https://img11.soufunimg.com/viewimage/house/2019_01/29/M21/11/B7/ChCE4FxQGOeIJS9LAErjUwNMDtgABJOegCVRbkASuNr852/216x162.jpg?t=1)据实景补店窗、台阶、植栽、雨篷和中英文字。底图没有裙房和门墙轮廓，深度、庭院小径、开间划分按影像近似。沿街车道、楼间入口、院内十字路与两栋低楼、刻字墙分别做过落脚检查，绿植与原有路面、建筑和新增实体无交叠。

## 半淞园路花园校舍

[红瓦校舍](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-campus.ts)及[花园、操场与保屯路行道树](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-campus-court.ts)合计 26,271 个三角面，23 个材质批。

| 场景键名 | X / Z | 经度 / 纬度 | 原有图层 | 三角面 / 材质批 |
| --- | --- | --- | --- | --- |
| `bansongGardenCampus` | −978 / 5702 | 121.488823 / 31.202178 | 底图缺楼，补四翼及廊、亭和连接段的实体 | 15,032 / 11 |
| `bansongGardenCourts` | 同上 | 同上 | 不移除楼块，延续保屯路 288 号前庭铺地 | 11,239 / 12 |

[校舍简介](https://www.hixuexiao.net/front/school/20527/intro/field_detail)及[区政府公开的校舍楼层资料](https://www.shhuangpu.gov.cn/BigFileUpLoadStorage/temp/2019-11-18/d82c5a71-4f81-4ee9-9147-ba10586f893d/%E4%B8%8A%E5%A4%96%E9%BB%84%E6%B5%A6%E5%8C%BA%E5%A4%96%E5%9B%BD%E8%AF%AD%E5%B0%8F%E5%AD%A6%E8%83%BD%E6%BA%90%E5%AE%A1%E8%AE%A1%E6%8A%A5%E5%91%8A.pdf#page=7)给出半淞园路 609 号的欧式校舍、两个操场和首层 4.2 米、二至四层各 3.6 米的尺度。[北面航拍](https://www.biwuke.com/Public/Home/images/multimage/166451074353087.jpg)、[尖顶亭一面](https://www.biwuke.com/Public/Home/images/multimage/166451074389118.jpg)与[浅石山墙实景](https://n.sinaimg.cn/sinakd20210901s/488/w1253h835/20210901/1660-f605bf58bb8ca2c43732e72271f66b52.jpg)供核对各翼间的空隙、瓦顶和窗带。[报道](https://sghexport.shobserver.com/html/baijiahao/2023/03/27/990856.html)提及足球、篮球活动。操场界线、设施、庭院栽植和连廊细部为估绘，未搭建室内。

这一带使用 Yangzi Che 等人 [3D-GloBFP part X](https://doi.org/10.6084/m9.figshare.28906499.v3) 第 2435 格的 2020 年轮廓补充 OSM，按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 使用。将 WGS84 投影至场景局部米制坐标后，校舍参考第 685120、685126、685127、685128 条和 [Esri 西侧](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214274/439074)、[东侧影像](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214273/439075)拆分相连屋面，按实景调整轴线与体块。没有沿用偏高的遥感估高，也没有把航拍可见操场上的 685122、685129 视为独立在用楼栋。七段实体和模型共用同一组坐标，随校舍键启用。球场与院前铺装开放走动。

## 保屯路与半淞园路转角

[红白高层和低裙房](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-corner.ts)与[街角庭院](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-corner-court.ts)合计 43,792 个三角面，24 个材质批。

| 场景键名 | 高层中心 X / Z | 经度 / 纬度 | 原有图层 | 三角面 / 材质批 |
| --- | --- | --- | --- | --- |
| `bansongBaotunCorner` | −879.4 / 5669.5 和 −914.0 / 5737.4 | 121.489859 / 31.202470 和 121.489495 / 31.201860 | 两楼及南楼裙房均为补缺，按首层两块实体接地 | 34,316 / 12 |
| `bansongCornerGardens` | 同上 | 同上 | 随场地启用停车位内九辆车和曲廊四根立柱的实体 | 9,476 / 12 |

[转角全景](https://www.biwuke.com/Public/Home/images/multimage/166451074353087.jpg)中的红白高层紧靠校舍，两楼朝向不同。[另一面](https://www.biwuke.com/Public/Home/images/multimage/166451074389118.jpg)能看见南楼凸窗和红色横带。北楼按上节同一许可的 3D-GloBFP 第 2435 格第 685121 条拟合折线，南楼上部按 685117，底部按 685116 调整为连续弧形裙房。两楼主体分别采用约 50.3 米、50.1 米，各估一层门厅和十六层住宅，屋顶另加机房和框架。窗列及店面未逐户核对，不使用未经确认的小区名。

[北段路口](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214273/439076)与[南段停车带](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214274/439076)可见白色弧形顶棚、花园、停车行列和沿街树带。顶棚大致对齐 685119，按约 4.2 米高的步行廊处理。道路两侧树木、车辆占位与轮挡间距均为近似。保留原车道，近地面至 1.79 米抽查绿化和楼体、车辆、立柱无交叉，部分树枝在车顶上方。

## 城市最佳实践区联合馆一、二及服务楼

据[园区楼号和地址表](https://www.21hu.cn/property/%E4%B8%8A%E6%B5%B7%E4%B8%96%E5%8D%9A%E5%9F%8E%E5%B8%82%E6%9C%80%E4%BD%B3%E5%AE%9E%E8%B7%B5%E5%8C%BA)分辨两座原案例联合馆与 C1 服务楼。四组合计 49,937 个三角面，47 个材质批。

| 场景键名 | X / Z | 经度 / 纬度 | 原有图层 | 三角面 / 材质批 |
| --- | --- | --- | --- | --- |
| `bansongDesignCentre` | −864.7 / 5534.1 | 121.490014 / 31.203686 | [联合馆一 B1](https://www.openstreetmap.org/way/441873536) | 12,896 / 12 |
| `bansongJointTwo` | −818.9 / 5361.1 | 121.490495 / 31.205240 | [联合馆二 B2](https://www.openstreetmap.org/way/441877188) | 18,170 / 12 |
| `bansongPracticeService` | 同 B2 | 同 B2 | 补 C1 服务楼和扶梯底座两块实体 | 10,039 / 12 |
| `bansongDesignPlaza` | 同 B1 | 同 B1 | 补入口雕塑基座，保留步行道 | 8,832 / 11 |

[半淞园路 499 号 B1](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-joint-one.ts)按[天华的上海设计中心南馆项目](https://www.thape.com/news/82)及[完工航拍](https://www.thape.com/news_images/82/_10A4933_pd_%E5%89%AF%E6%9C%AC.jpg)复建弧形屋脊、三组山墙和屋顶的黑色玻璃盒。原有南侧退进约 13 米的轮廓保留。按南立面比例估算檐口约 13.4 米，拱顶 18.5 米，与 3D-GloBFP 第 2435 格第 688744 条约 18.5 米相符。带字的黑色构架约 20.8 米。[广场](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-design-plaza.ts)按[南入口照片](https://www.thape.com/news_images/82/_10A4820_pd_%E5%89%AF%E6%9C%AC.jpg)补树带、地灯、花箱和金属雕塑，雕塑用多组椭球近似。广场铺装分缝、灯具数量和植栽位置为估绘。

[半淞园路 377 号 B2](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-joint-two.ts)按[建筑师说明及照片](https://www.area-arch.it/en/ubpa-b2-and-c1-pavilion/)和[南面实景](https://www.21hu.cn/wp-content/uploads/2020/04/1586245812-1585237911-1585237817-1585236459-1585236314-746.jpg.thumb_.460x305.jpg)保留单跨和双跨厂房的错位，补白色连桥、透光孔、红陶外墙及屋面白色条带。外墙按 1.2 米板材分格。两部分屋顶分别取约 21.5 米和 20.4 米，参照第 688757 条的 23.1 米核对量级。[2010 年老照片](https://3.bp.blogspot.com/_pJYYLYomCys/TJWrTy0MYhI/AAAAAAAABps/jBZ7Ie_oV0A/s1600/Case%2BJoint%2BPavilion%2B2.JPG)中的展期大字现状不明，未保留。

[半淞园路 387 号 C1](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-service.ts)据[服务楼照片](https://www.21hu.cn/wp-content/uploads/2020/04/1586245816-1585237913-1585237819-1585236459-1585236387-751.jpg.thumb_.460x305.jpg)与 B1 航拍辨别楼层和开窗。楼体在底图中缺失，按第 688755 和 688756 条调整为两层、三角窗和外扶梯，共享[占地和接地轮廓](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-ubpa-plan.ts)。建筑主体估高约 13 米，顶层构件至 14.6 米，未采用远高于现场比例的 31.7 米遥感高度。两楼间保留地面走道，架空连接段底净高大于 5 米。遥感数据沿用上文校舍所列来源和许可。

原始 B1 东北角及 B2 西南角分别与既有步行道路面边缘相交约 0.9 米和 0.16 米。保留楼块与道路轮廓，新增近地构件退让，中心线可通行，广场绿化与原道路及新增建筑无交叠。

## 城市足迹馆与局门路、蒙自路围成的场地

[西区装焊工场](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-footprint.ts)、[吊车梁和双层网架](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-footprint-frame.ts)及[广场](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-footprint-court.ts)合计 58,981 个三角面，24 个材质批。

| 场景键名 | X / Z | 经度 / 纬度 | 原有图层 | 三角面 / 材质批 |
| --- | --- | --- | --- | --- |
| `jiangnanFootprint` | −1894.8 / 6328 | 121.479189 / 31.196555 | [城市足迹馆](https://www.openstreetmap.org/way/441870728) | 41,194 / 12 |
| `jiangnanFootprintCourt` | 同上 | 同上 | 龙华东路沿街七辆车按停车位置补地面实体 | 17,787 / 12 |

[世博建设回顾](https://www.thepaper.cn/newsDetail_forward_9344292)区分西区装焊工场、北侧原世博会博物馆所在的部件装焊工场、东区船舶馆所在的装焊车间。上海博物馆[罗泽国《工业遗产 留韵世博》图版](https://www.shanghaimuseum.net/mu/asset1/20150521/1e031b1d-8f28-4191-8b77-472692ebaf2d.pdf#page=91)记录 2007 年车间、2008 年雪景、2009 年施工全景与 2010 年开馆后的西门。[另一张偏北侧的入口照片](https://n.sinaimg.cn/front/381/w1268h713/20190314/h05X-hufnxfn3831454.jpg)核对立柱横隔板、门头字和百叶的位置。

原楼块是约 133.6 米乘 66.1 米的矩形，保留地面，不开放室内。西端外露钢架按照片净宽推算至约 38.2 米，檐口约 27.8 米，主屋脊约 29.7 米。3D-GloBFP 同格 684915、684917 两处估高 34.1 和 35.5 米供对照，构架高度和斜撑密度均为估绘。两侧开敞部分及东端服务带按[西半幅](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214284/439061)与[东半幅航片](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214284/439062)分辨，近地门窗和设备细部没有逐项量测。

[馆方沿革](https://www.expo-museum.cn/sbbwg/n281/n282/n283/n513/u1ai28705.html)提及 2011 年在原城市足迹馆办纪念展。模型沿用老照片可读的中英文馆名，未确认今天仍保留同款铭牌，未复刻临时展陈、排队设施和装饰。第 684919 条位于北侧[今为空旷草坪的区域](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107141/219530)，未据此增加楼栋。按[蒙自路入口和南面旧场地痕迹](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107142/219530)及[局门路转角航片](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107142/219531)补石材拼花、沿街行道树、转角绿地和[龙华东路临街停车带](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107140/219530)。栽植、空车位和灯柱是约数。

## 联合馆二广场与成都活水公园

[金色餐厅](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-infill.ts)、[联合馆二广场](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-practice-court.ts)和[成都活水公园](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-wetland.ts)合计 29,545 个三角面，35 个材质批。

| 场景键名 | X / Z | 经度 / 纬度 | 原有图层 | 三角面 / 材质批 |
| --- | --- | --- | --- | --- |
| `bansongPracticeInfill` | −818.9 / 5361.1 | 121.490495 / 31.205240 | [底图标名成都案例馆的四边形](https://www.openstreetmap.org/way/441877191) | 2,988 / 11 |
| `bansongPracticeCourt` | 同上 | 同上 | 以飞轮的基座范围挡住行人 | 10,009 / 12 |
| `bansongLivingWaterPark` | −907.51 / 5450.31 | 121.489564 / 31.204439 | [活水公园绿地](https://www.openstreetmap.org/way/441877180)范围内补植，补三处池及小亭四块实体 | 16,548 / 12 |

[天华完工照片](https://www.thape.com/news_images/82/_10A4933_pd_%E5%89%AF%E6%9C%AC.jpg)前景红砖的汉堡之家旁有一座金色折面楼，三角平面削去西南角。[N2-5 楼设计图](https://www.21hu.cn/wp-content/uploads/2020/04/1586245819-1585237914-1585237820-1585236917-N2-5.jpg)和[园区说明](https://www.21hu.cn/property/%E4%B8%8A%E6%B5%B7%E4%B8%96%E5%8D%9A%E5%9F%8E%E5%B8%82%E6%9C%80%E4%BD%B3%E5%AE%9E%E8%B7%B5%E5%8C%BA)对应两层简餐厅、异形窗及转角退进的首层橱窗。[航片](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214270/439076)中浅灰色折角屋面位于此处。按这一判断采用两层和约 10.7 米女儿墙，四边形楼块保持原位置，不把展期名称刻到门头。上层背面开窗是推估。下方步行广场按同一张完工照补环形地面拼缝和旧机械，未考证飞轮的具体用途和生产年代。[建筑师照片](https://www.area-arch.it/en/ubpa-b2-and-c1-pavilion/)和[C1 楼前场地](https://www.21hu.cn/wp-content/uploads/2020/04/1586245816-1585237913-1585237819-1585236459-1585236387-751.jpg.thumb_.460x305.jpg)核对成对的叶片灯、树箱与地面颜色。

[新华社场馆资料](https://www.xinhuanet.com/world/2010sbh/zg/chengdu.htm)给出 2,680 平方米的案例区和人工湿地、亲水台等设施。[上海世博记第七篇](https://www.pudong.gov.cn/assets/daj/pddaxxw/smsbzPDF/%E4%B8%96%E5%8D%9A%E8%AE%B0-7.pdf#page=15)与[开园前报道](https://news.sina.com.cn/c/sd/2010-04-08/120720031953.shtml)说明八角井、芙蓉花和仿鱼鳞的植被塘床。[南侧鸟瞰](https://i0.sinaimg.cn/dy/o/2010-05-25/1274726260_hTmUtf.jpg)、[塘床及小亭](https://www.21hu.cn/wp-content/uploads/2020/04/1586245821-1585237915-1585237821-1585236701-E68890E983BDE6B4BBE6B0B4E585ACE59BAD.jpg)与[西半幅航片](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214270/439075)供核对岸线、小亭、木栈道和池壁。屋檐翘起幅度、鳞片数量、石材、灯具和树距是估算。水面用场景已有反射材质，保留原绿地和底城树木。地面碰撞和模型共享[池、亭和飞轮的轮廓](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-ubpa-plan.ts)，机位已按实际步行面核对。

## 原国家电网企业馆

| 场景键名 | X / Z | 经度 / 纬度 | 退役楼块 | 三角面 / 材质批 |
| --- | --- | --- | --- | --- |
| `jiangnanStateGrid` | −1755.3 / 6196.3 | 121.480655 / 31.197738 | [国家电网企业馆](https://www.openstreetmap.org/way/441870720) | 25,103 / 12 |

[Atelier Brückner 的白天和夜间实景](https://www.atelier-brueckner.com/zh-hans/gongcheng/guo-jia-dian-wang-guan)、[CCDI 的设计和建造资料](https://damassets.autodesk.net/content/dam/autodesk/www/apac/zh-cn/images/aec-bim/pdf/2010-03.pdf#page=3)及[央广封顶报道](https://www.cnr.cn/sbpd/sbdt/201002/t20100208_506003660.html)用于核对两片网墙、斜置魔盒、前场入口和屋顶。结合[北半幅航片](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214281/439063)和[南半幅航片](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214282/439063)保留原四角。3D-GloBFP 同格 684892 和 684893 两条高度为 28.1 米及 26.2 米，取[主体](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-state-grid.ts)约 25.94 米，最高设备约 27.8 米。

[建筑报道](https://mixinfo.id-china.com.cn/a-213-1.html)提到的 14.9 米、14.9 米和 13.9 米是魔盒内部屏幕的尺寸。外壳另按照片估计宽约 22.3 米、深约 27.3 米、高约 20.6 米，底沿离地约 6 米。正面[金属反光单元与格栅](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-grid-screen.ts)按昼夜照片简化为错色银板、斜向接缝和灯带，未还原动态灯光或内部演示。地面仍为原有封闭楼块，入口前止步，门头沿用展时名称，现状标识未核实。

## 世博浦西高架步道

| 场景键名 | X / Z | 经度 / 纬度 | 地面处理 | 三角面 / 材质批 |
| --- | --- | --- | --- | --- |
| `jiangnanExpoDeck` | −1471.02 / 6268.43 | 121.483642 / 31.197090 | 复用五条梯道的位置，补 74 个下部结构实体 | 59,306 / 12 |

[三号坞设计资料](https://www.archiposition.com/items/20210727034831)指出基地北邻弧形步道。[世博会博物馆的回顾](https://www.expo-museum.org/sbbwg/n281/n282/n333/n526/n529/u1ai29060.html)收录[卢浦大桥旁的白色悬挑膜顶、支架和栏杆](https://www.expo-museum.org/images/thumbnailimg/month_2312/202312070351146985.jpg)与[梁底网格及承台](https://www.expo-museum.org/images/thumbnailimg/month_2312/202312070351144381.jpg)，后者用作同届世博构造参考。结合[西端正射影像](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214284/439064)、[中段](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214282/439067)、[东梯](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214282/439069)和[东端](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214282/439070)拟合两排白膜之间的弧线。主桥宽约 24 米，长约 480 米，按 80 段展开。桥面高出地面约 6 米，采用[当届世博试点的高差](https://news.sina.com.cn/c/2007-11-27/082012976091s.shtml)，没有找到浦西段实测标高。

[主梁和桥面](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-deck.ts)、[白膜及支架](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-deck-roof.ts)、[梯段](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-deck-stairs.ts)和通行检测用同一份[中心线、承台和平台高度](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-deck-plan.ts)。五处梯道均按三跑、每跑 12 级估绘，起点和终点在世界坐标的标高分别为 −0.64、5.36 米，两个中间平台分别为 1.36 和 3.36 米。下表的 X / Z 为梯道中心，顶部含平接段。

| 自西向东 | 下口 X / Z | 接主桥 X / Z | 梯宽（米） |
| --- | --- | --- | --- |
| [西端](https://www.openstreetmap.org/way/441873545) | −1674.4 / 6430.7 | −1661.59 / 6411.31 | 13.8 |
| [西侧回折梯](https://www.openstreetmap.org/way/441873535) | −1620 / 6397 | −1611.76 / 6376.94 | 6.2 |
| [北梯](https://www.openstreetmap.org/way/441873539) | −1587.3 / 6294.1 | −1581.14 / 6320.08 | 9.4 |
| [三号坞西侧](https://www.openstreetmap.org/way/441873533) | −1475.8 / 6309.4 | −1481.90 / 6286.94 | 8.4 |
| [二号坞东侧](https://www.openstreetmap.org/way/441873564) | −1344.90 / 6265.16 | −1349.14 / 6240.82 | 7.4 |

东梯下口在商店门外留出约 3 米，顶端跨过两段骑行道。主桥下 54 根柱、梯下 20 根柱，半径约 0.57 和 0.32 米。估绘包括柱距、梯宽、檐高和照明位置。局部使用场景地面查询与步行函数，五道楼梯分别双向通过。从西侧地面到东端观景后折回至东梯下楼约 650.9 米，往返各采样 2,500 步。桥下中线抽查约 468 米及下方骑行道约 340 米可步行，地面无法穿过 74 根立柱。

在同一组坡度和桥墩数据下，针对[桥下两段骑行道](https://www.openstreetmap.org/way/730656919)及[东边接续路段](https://www.openstreetmap.org/way/1307691769)检查地面与车辆外廓。底图把 441873564 全线按地面楼梯禁车，实际只在下口接地。把已建模的五道楼梯交给[分段通行标高](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-deck-paths.ts)后，按宽 0.72 米、长 1.91 米、高 1.9 米，双向沿中心和两侧各偏移 0.417 米检查，共 8,262 个位置没有阻挡，五处楼梯入口仍限制骑行。此处为本地通行检测，未模拟骑车时的动态转弯。

## 国家电网馆前场与局门路

[局门路树列、龙华东路步带和馆前停车场](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-grid-court.ts)以 `jiangnanGridCourt` 载入，基点与馆体相同，16,422 个三角面、11 个材质批。根据[入口临街实景](https://www.atelier-brueckner.com/zh-hans/gongcheng/guo-jia-dian-wang-guan)、[南边场地及停车线](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214283/439063)、[西梯后方](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214283/439064)、[北梯前场](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214283/439065)和[东侧原地块](https://www.openstreetmap.org/way/1117672141)安排树列、矮灌木、露天地坪和八行车位。15 辆车的车型和位置为示意，避开入口视线，车身和地面实体共用同一份[车位坐标](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-workshops-plan.ts)。3D-GloBFP 的 684891、684890 和 684924 与本期航片的空地、停车线和绿色覆盖物存在差异，未据其补回历史展馆。

## 一号坞运动公园和二号坞东侧入口

| 场景键名 | X / Z | 经度 / 纬度 | 轮廓及保留范围 | 三角面 / 材质批 |
| --- | --- | --- | --- | --- |
| `jiangnanDockShop` | −1354.7 / 6270.4 | 121.484865 / 31.197072 | [喜士多](https://www.openstreetmap.org/way/1518592750) | 10,724 / 12 |
| `jiangnanDockWashroom` | −1269.4 / 6248.8 | 121.485761 / 31.197266 | [东侧服务点](https://www.openstreetmap.org/way/1467986577) | 4,904 / 9 |
| `jiangnanDockCourts` | −1382.4 / 6271.6 | 121.484574 / 31.197061 | 保留[板式网球场](https://www.openstreetmap.org/way/1467986576)的运动场地 | 5,080 / 10 |
| `jiangnanDockSkate` | −1382.4 / 6271.6 | 121.484574 / 31.197061 | [轮滑](https://www.openstreetmap.org/node/13464078225)和[滑板](https://www.openstreetmap.org/node/13464078217)区，保留原地表 | 17,206 / 12 |

[两处服务用房](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-dock-shops.ts)沿原有外缘收口。东梯正对的便利店有店名和位置记录，未查到这一家店的近照。[门楣和玻璃门](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-dock-retail.ts)参照[上海同品牌门店](https://commons.wikimedia.org/wiki/File:Convenience_stores_in_Shanghai_02.jpg)和[门头近照](https://www.sohu.com/a/542466400_121221424)估绘，玻璃后只做一层陈列架。东侧服务点有[公厕位置](https://www.openstreetmap.org/node/9551554977)、[无障碍入口](https://www.openstreetmap.org/node/13464078226)和[东侧人行道](https://www.openstreetmap.org/way/1467986573)，按[上空影像](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214282/439070)保留屋面。入口退进原轮廓 1.6 米，木色檐口和玻璃分格为估绘。[远望一号附近的服务设施项目](https://www.hjydcs.com/cases/yuanwang/)仅作材料参考，未核实是同一栋。

[板式网球](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-padel.ts)场地以[北端](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214283/439069)和[南端](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214284/439069)的航片确认四片场地和朝向。[国际板式网球联合会规则第 5 页](https://www.padelfip.com/wp-content/uploads/2024/11/FIP-Rules-of-Padel.pdf#page=5)用于确定每片内场 10 米乘 20 米，按实景简化围玻璃、金属网、顶灯和出入口。场地周围与中网共用 [28 段地面阻挡](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-dock-plan.ts)。八条横向入场路径均通过，无法直接穿过球网或端墙。

[上海开园报道](https://sh.people.com.cn/n2/2021/0817/c138654-34870659.html)、[轮滑场](https://www.whb.cn/u/cms/www/202110/1621255131z9.jpg)、[首场赛事照片](https://obj.shine.cn/files/2021/10/17/aaabbb51-e335-4f97-9953-25bc29efe255_0.jpg)及[滑板碗池和街式区](https://m.thepaper.cn/newsDetail_forward_14938785)用于区分北侧蓝绿轮滑场、中间十段坡台及南侧两个不规则碗池。场景未下挖底城地面，池沿局部抬至世界标高 0.891 米。[台阶、碗池](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-dock-bowl.ts)与[行走高度](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-dock-skate-plan.ts)共用坡度和池缘函数。模型横纵选取 11 条碗池剖面、十段坡台及一道轮滑场对穿路线，步行均通过，实景深度和精确池形未测绘。

[改造后立面](https://www.thepaper.cn/newsDetail_forward_21100183)和[弧形配套楼](https://www.sohu.com/a/483941084_121124692)说明一号坞膜棚内仍有两层用房。[现场航拍](https://n.sinaimg.cn/sinakd20121/79/w2048h1231/20220124/4047-77e74bb4df083f0b4ed0dfba167e905b.jpg)用于核对两顶白膜和红色题字。保留前文的 `jiangnanDockStage` 宿主，以[弧形店面和金属端墙](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-dock-club.ts)替换原舞台底部的简模，按[三角面轮廓裁剪膜面字样](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-dock-fabric.ts)。原模型把[骑行道](https://www.openstreetmap.org/way/1307691769)上约 53.5 米的棚下通廊当成实体。加载棚顶后只将该轮廓的占用高度改到 3.08 至 24.68 米，下面用配套楼、两根立柱和两侧支脚分别限制通行。按 278.7 米道路中线及左右偏移各 0.417 米双向复核，6,732 处自行车外廓均通过。配套楼和支撑共五处实体中心不可通行。

## 步道近景、船台和展艇夜景

[梯口前场](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-deck-aprons.ts)以 `jiangnanExpoAprons` 载入，基点与 `jiangnanDockGardens` 相同，9,839 个三角面、12 个材质批。五个下口设置排水槽和地坪接缝。西端参照[折线围栏](https://www.openstreetmap.org/way/442024452)和[车道与停车带](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214285/439064)，留出通向楼梯的两个缺口，八辆停放车辆和五段围栏共用[地面坐标](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-deck-apron-plan.ts)，车辆颜色和数量为示意。

[连廊构件](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-deck-fittings.ts)以 `jiangnanExpoFittings` 载入，基点与 `jiangnanExpoDeck` 相同，31,388 个三角面、8 个材质批。八处栏边向外让出约 0.58 米，布置 12 张条木座椅和四组双桶。梯段正面包边、踏步前缘、扶手支座及中间平台排水格栅按地面视角复查。[同济大学的浦西园区场地设计介绍](https://upforum.tongji.edu.cn/_t648/f4/d3/c11688a128211/page.htm)说明高架步道上下空间及夜景照明属于设计范围，未提供现状布灯图。梯侧有遮光罩的小灯和踏步短灯均属估绘，避免整段栏杆发亮。桥面和桥下中线、五道楼梯双向复查均通过，桥下骑行的 8,262 处位置均有净空。

[文汇报的展艇尾部实景](https://wenhui.whb.cn/u/cms/www/202304/231733511eb6.jpg)、[三号坞夜间俯视](https://k.sina.cn/article_2149981442_p80261d0202702fn35.html)和[两坞夜间同框](https://www.shobserver.com/sgh/detail?id=4020682)用于补[双环、展台及嵌灯](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-dock-display.ts)。[展艇登艇口航拍](https://www.21boya.cn/main/dianping/images/upload/15911684301233.jpg)与 2025 年三坞同框照都显示双环朝南面江、两道舷梯朝东。按该朝向取轮廓南北两端，展艇和地面阻挡共用坐标。展台两端各有约 4.1 米缓坡，净宽 6.26 米，标高从 −0.636 米渐变到 −0.288 米。[实景夜间侧视](https://www.thepaper.cn/newsDetail_forward_24435597)显示远望 1 号的甲板边缘、天线支座和反射面有分散白光，展艇坞壁为暖光。模型只用局部材质模拟灯光，保留白天颜色，未复刻临时水镜和雾效。四条横贯展台的路线均双向通过，长度约 161 至 173 米，另核对两条外廊和四条平行步道。展台侧墙、步桥下方支撑及二号坞和三号坞长边共 18 处阻挡中心均无法穿越。

## 三号坞西侧服务院

[西侧四座低楼](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-dock-services.ts)以 `jiangnanDockServices` 载入，沿用船坞基点 X −1382.4、Z 6271.6，13,495 个三角面、12 个材质批。底图没有这四栋的建筑轮廓，保留原道路、地表和展艇。使用前述 3D-GloBFP 第 2435 格第 684770、684771、684774、684775、684776 条，结合[东排北部屋顶](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214283/439067)、[东排南部](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214284/439067)、[西排北部](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214283/439066)及[西排南部](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214284/439066)估绘位置。[2023 年开馆时夜间全景](https://k.sina.cn/article_2149981442_p80261d0202702fn35.html)左侧能辨出檐下条窗和上下两层。东排原高度数据约 17 米，未见相应上部楼层，按约 8.57 米建模。[公厕点位](https://www.openstreetmap.org/node/9551554976)附近单层屋檐按约 4.63 米处理，[供水点](https://www.openstreetmap.org/node/13854715635)在北侧约 18 米。入口方向、墙面分格、遮檐和供水台样式为估绘。

移开原地块内横穿楼房的草带和树列。地面复查覆盖三条穿院纵线、一条横线、东侧步带、两处入口和供水台前方，四座楼和供水台中心均有阻挡。沿[730656919](https://www.openstreetmap.org/way/730656919)临近路段的中线及左右各偏移 0.417 米，双向 6,576 处自行车外廓均有净空。

## 龙华东路 68 号上海 KPL 电竞中心

| 场景键名 | X / Z | 经度 / 纬度 | 范围 | 三角面 / 材质批 |
| --- | --- | --- | --- | --- |
| `jiangnanDockArena` | −1534.03 / 6347.63 | 121.482980 / 31.196378 | [主馆](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-arena.ts) | 15,355 / 12 |
| `jiangnanArenaForum` | −1534.03 / 6347.63 | 121.482980 / 31.196378 | [玻璃篷房和东侧前场](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-arena-forum.ts) | 11,660 / 12 |

[市政府报道](https://www.shanghai.gov.cn/nw15343/20251126/c0d32c7c30ec4c0a93f30d7531147aa6.html)列出主馆 5,000 平方米与体验馆 500 平方米。[开业报道](https://www.shanghai.gov.cn/nw4411/20250214/63c9ab590d624bfdaaafc263d97f974d.html)确认 2025 年 2 月已启用。[解放日报现场报道](https://m.jfdaily.com/wx/detail.do?id=859680)明确与三号船坞相距不足百米。对照[主馆屋顶西南角](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214284/439065)、[北边折角与世博连廊](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214283/439065)、[入口](https://mt1.google.com/vt/lyrs=s&x=439066&y=214284&z=19)和[体验馆、树池及跑道](https://mt1.google.com/vt/lyrs=s&x=439067&y=214284&z=19)，主馆估算范围为船坞局部坐标 X −219 至 −162 米、Z 49 至 103 米。之前参考的 3D-GloBFP 第 2435 格 663633 号旧基底位于[工业博物馆施工用地](https://xz.ghzyj.sh.gov.cn/xg/wu_1hv3ncvtv5v5knicf819j2ep67.pdf#page=3)内，舍弃该估位。

根据[开业日正立面](https://www.jfdaily.com/news/detail?id=859680)、[转角与玻璃房](https://mz2.eastday.com/images/17394623/122f94a711fa4cf1b847c65f958f3cce.jpeg)和[入口与体验馆](https://j.021east.com/p/1739452102041416)设置黑色压型外墙、银色竖肋、双面屏、六组玻璃门、篷房和旗阵。只保留静态场地名称。玻璃房按 20 米乘 25 米估绘，方位和离主馆的距离未实测。屋顶设施、柜台、座椅和内侧双环灯为简化表达。两座建筑和十处旗座与[地面实体共用平面](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-arena-plan.ts)。本地检查主馆与世博连廊及配件的地面投影，相距至少 2.24 米。沿入口、服务区、体验馆和跑道等十条路线双向走查，均可通行，12 处实体中心均有阻挡。[西段骑行道](https://www.openstreetmap.org/way/730656919)约 401.6 米，双向沿中线及左右各偏移 0.417 米，共抽查 9,714 个车身位置，均有净空。

## 68 号足球公园

[市国资委 2025 年 12 月开园消息](https://www.gzw.sh.gov.cn/shgzw_zxzx_gqdt/20251208/3aab4bacd9954f37ae6c7f4a6c10a5db.html)确认龙华东路 68 号的足球公园约 8,400 平方米，包含四片 6 至 8 人制人工草场和高杆投光灯。[正对一号船坞的照片](https://www.gzw.sh.gov.cn/cmsres/3c/3c4d16d058344d3295c7c45f1bf61ff5/ee6df7033a974fd2d6b73e2297a56fc1.png)可见东边两片较宽，西北场一部分在双峰膜棚下，靠近西端有一座小型值班房。[底图的单个足球点位](https://www.openstreetmap.org/node/13464078213)落在西南场内。以两座膜顶、钢桁架高点和对岸梅赛德斯-奔驰文化中心校核相机方位，按地面白线估绘开间。围网分段、净高、灯位、出入口和值班房细部未实测。

[四片草场](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-dock-football.ts)以 `jiangnanDockFootball` 载入，沿用一号船坞基点，12,586 个三角面、10 个材质批。将原树带移至南侧界外。四周围网、八座球门和值班房共享[地面坐标](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-dock-football-plan.ts)，与半淞园共用[球门几何](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-football.ts)。西北场两端球网后退避开膜棚支脚。本地对照模型检查 13,197 对投影范围相交的三角面，球场及值班房均未穿过膜面、拉索、桁架和立柱，抽样顶点至膜面最小竖向间距约 1.91 米。两条横穿四片球场的通道和五条外围线路均双向通过，29 处实体中心均有阻挡。沿[骑行道](https://www.openstreetmap.org/way/1307691769)邻近的 361 米中线及左右各偏移 0.417 米，双向共复查 8,700 个自行车位置，均有净空。

## 苗江路 200 号琴键春园

| 场景键名 | X / Z | 经度 / 纬度 | 范围 | 三角面 / 材质批 |
| --- | --- | --- | --- | --- |
| `jiangnanSpringGarden` | −714.4 / 6139.8 | 121.491593 / 31.198245 | [岸墙、步道、休息座和双排树列](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-spring-garden.ts) | 31,075 / 12 |
| `jiangnanSpringFlowers` | −714.4 / 6139.8 | 121.491593 / 31.198245 | [18 条花带和前景花朵](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-spring-flowers.ts) | 28,351 / 12 |

[央广的七园介绍](https://www.cnr.cn/shanghai/xyl/20170609/t20170609_523794120.shtml)区分了琴键春园和岩石园。[黄浦区 2026 年 3 月的报道](https://www.shanghai.gov.cn/nw17239/20260323/69575193a5964e5bbecbb3907b284faa.html)和[地图点位](https://www.openstreetmap.org/node/7293815586)将琴键春园定位在苗江路 200 号。[樱花树列](https://www.shanghai.gov.cn/cmsres/82/82efd945a2144f2fbdc9905302d73acd/489fc4924a9abec6c313900ae3c00af3.jpg)、[橙色花带](https://www.shanghai.gov.cn/cmsres/9d/9ddfd41eb85c4b7d949e381e72582e4f/14c53e21b3dc910075beb9426f84158c.jpg)和[步道小灯与木座椅](https://www.shanghai.gov.cn/cmsres/8b/8b01cc21c55142e1903f3b1617d3f4e9/86065a5c10d3d4b2b7d1a98f9fa64cdb.jpg)用于判断近景。按[树冠范围](https://mt1.google.com/vt/lyrs=s&x=439079&y=214279&z=19)、[西端转弯处](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214280/439078)及[东侧码头接口](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214278/439080)对照平面。[苗江路入口弧线](https://www.openstreetmap.org/way/835404106)沿用现有中心线。按春季盛花时段估绘花带数量、配色、树距、休息座及沿江灯具，未模拟季节变化。花带按宽度衔接外滩花墙已有的花叶细节，近路一侧单独绘制花冠、叶形和枝梗。

[园路、树和花带坐标](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-spring-plan.ts)共用同一基准。抽查 17 条花间步道、105.8 米入口、280.5 米跑道和 199.5 米临水直线，双向 9,088 处落脚点均可通行。复核树干、花床、木座椅和草带，未占用原有道路。

## 一号船坞至船舶馆滨水步道

| 场景键名 | X / Z | 经度 / 纬度 | 范围 | 三角面 / 材质批 |
| --- | --- | --- | --- | --- |
| `jiangnanShipWalk` | −1148.3 / 6448.4 | 121.487034 / 31.195473 | [临江护岸、三座帆棚、木平台及月牙形看台](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-ship-walk.ts) | 17,960 / 10 |
| `jiangnanShipGrove` | −1148.3 / 6448.4 | 121.487034 / 31.195473 | [两处灰顶休息棚、饮水点、树列及照明](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-ship-grove.ts) | 17,863 / 10 |

沿用[水边折线](https://www.openstreetmap.org/way/71118319)和[骑行道](https://www.openstreetmap.org/way/1307691769)。[西端帆棚](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214284/439072)、[东端斜向帆棚](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214283/439075)和[临水看台](https://mt1.google.com/vt/lyrs=s&x=439077&y=214281&z=19)用于核对临水平台及转角。[绿化带内两块浅灰色屋顶](https://mt1.google.com/vt/lyrs=s&x=439073&y=214284&z=19)缺少近景照片，暂按高 4.7 至 5 米的敞棚处理，保留通行。按[饮水点坐标](https://www.openstreetmap.org/node/13854748656)配置饮水台。参考[上观新闻 2025 年 6 月现场报道](https://www.shobserver.com/wx/detail.do?id=934622)和[步道照片](https://images.shobserver.com/img/2025/06/24/l_CB20250624204959258095.jpg)估绘路面、树列、护栏和照明。膜面曲率、立柱、灯位、花池及座椅布置未经现场测量。

[共用平面](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-ship-plan.ts)给出 30 个柱脚、5 条花池和饮水台。逐一检查 36 处实体中心均阻挡，跑道 745.7 米、临水步道 592.4 米、骑行道 567.8 米和三条经休息棚或饮水台穿过花池开口的路线均双向走通。沿骑行道中心及向两侧各偏移 0.417 米，双向抽查 13,734 个车身位置，未发现碰撞。

## 江南制造局翻译馆

[上海博物馆第 92 页](https://www.shanghaimuseum.net/mu/asset1/20150521/1e031b1d-8f28-4191-8b77-472692ebaf2d.pdf#page=92)有 2007 年职工医疗门诊部的外廊、入口和 2010 年世博改造后的外观照片。[国防科工局 2013 年报道](https://www.sastind.gov.cn/n10086205/n10086403/c10260152/content.html)确认翻译馆靠近中国船舶馆，为二层木结构。[规划保护图](https://xz.ghzyj.sh.gov.cn/xg/wu_1hv3ncvtv5v5knicf819j2ep67.pdf#page=3)与[龙华东路南侧红瓦屋顶](https://mt1.google.com/vt/lyrs=s&x=439072&y=214280&z=19)对照，[307448821](https://www.openstreetmap.org/way/307448821)是相符的孤立长条形建筑。

[翻译馆](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-translation.ts)采用原轮廓长约 41.5 米、宽约 11.5 米，基点 X −1151.375、Z 6136，经度 121.487001、纬度 31.198279。`jiangnanTranslationHall` 替换无名简模，16,864 个三角面、10 个材质批。按外观照片估绘檐高 8.78 米、屋脊 12.29 米、两层露廊、外檐栏杆、出挑木枋、红瓦屋面、山墙抹灰和廊下门窗。北墙和部分开间缺少正面照片，位置及窗扇数量为推断。保留原有地面阻挡，不开室内通道。

## 上海工业博物馆 A 馆在建工程

| 场景键名 | X / Z | 经度 / 纬度 | 范围 | 三角面 / 材质批 |
| --- | --- | --- | --- | --- |
| `jiangnanIndustryHall` | −1127.21 / 6241.02 | 121.487255 / 31.197336 | [主体框架、大跨空间和连续波浪屋面](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-industry-hall.ts) | 24,524 / 8 |
| `jiangnanIndustryGate` | −1127.21 / 6241.02 | 121.487255 / 31.197336 | [悬挑圆筒、弧形网架和裙房](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-industry-gate.ts) | 24,266 / 8 |
| `jiangnanIndustryWorks` | −1127.21 / 6241.02 | 121.487255 / 31.197336 | [场地围挡、临时用房和通风井](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-industry-works.ts)及[塔吊](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-industry-cranes.ts) | 16,184 / 11 |
| `jiangnanIndustryCourt` | −993.85 / 6164 | 121.488657 / 31.198028 | [沿街步道、停车位、植栽和活动护栏](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-industry-court.ts) | 11,950 / 12 |

[2026 年 12 月 30 日上梁报道](https://www.chinanews.com/cj/2026/12-31/10757868.shtml)确认 A 馆主体钢结构完成，幕墙仍在施工。[劳动报记者的现场照片](https://www.51ldb.com/shsldb/ms/content/01a2ca3e2808c001000066d533acd97d.html)可见[两台蓝色塔吊、已铺设部分屋面板的钢架、临时红色支柱、弧形网架和黄色临边护栏](https://www.51ldb.com/picture/9e236a90-2653-48f4-b7a2-7025820d1109.jpg)。本组按该时点处理。按[华城项目资料](https://www.shhcpm.com/new/detail-2.htm?YID=26&tid=4556)取主楼 45 米、地上七层，裙房按三层、约 23 米估绘。[设计单位项目简介](https://m.thepaper.cn/newsDetail_forward_29540225)明确南北向圆筒直径 35 米。[市国资委介绍](https://www.gzw.sh.gov.cn/shgzw_zxzx_gqdt/20260525/0eda5f468caa42b3abca388005a3a35a.html)说明纵向、环向和斜向构件共同组成水平筒壳，北端为大跨度悬挑。

[保护图和地下空间控制图](https://xz.ghzyj.sh.gov.cn/xg/wu_1hv3ncvtv5v5knicf819j2ep67.pdf#page=2)用于定位 102-14 地块与西北侧缺口。按[设计鸟瞰图](https://mz2.eastday.com/images/17474111/701e8e70943d42c5889920a988bddc8c.jpeg)中船舶馆的四个屋角、翻译馆和剧场相互校正朝向。结合[通风井所在的围合区域](https://mt1.google.com/vt/lyrs=s&x=439071&y=214281&z=19)、[临江施工边界及临时房](https://mt1.google.com/vt/lyrs=s&x=439073&y=214283&z=19)和[上观新闻围挡近照](https://www.shobserver.com/wx/detail.do?id=934622)处理室外细部。楼层间距、平台退进、立柱位置、弧度、屋面板完成比例、塔吊、树池和车位均为估绘。现场围挡会随施工变化，未拓建或移除既有中国船舶馆。

[各组平面](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-industry-plan.ts)在船舶馆的横向连桥处留凹口。模型局部检查中，新主体与旧连桥最近相隔约 3.22 米，外围挡至旧场地地坪约 2.34 米。按实体范围调整西侧围挡，保留足球场通道。四条路线分别约 457.3、363.7、193.6、137.4 米，覆盖船舶馆西侧、工地西缘、翻译馆和龙华东路，双向步行 8,782 个采样位置均通过。13 只木花箱、13 段短护栏和 4 辆停放车辆的中心均有阻挡，东段骑行道双向 13,734 处车身复查通过。此处只验证本地几何、行走和车辆净空，未模拟施工活动。

## 三号船坞地下场馆入口

[上海市政府开幕报道](https://www.shanghai.gov.cn/nw4411/20240223/1403cfb270bb426e970009a2ade14f8d.html)与[新民晚报](https://paper.xinmin.cn/html/xmwb/2024-05-24/12/185251.html)核对使用时间和位置。[澎湃新闻现场记录](https://m.thepaper.cn/detail/26453010)说明比赛层距地面约 10 米，从电梯下行。[门厅与远望一号同框](https://sports.ifeng.com/c/8XY5GVFAD)可见玻璃门、弧面小雨棚、白色花箱、收拢的遮阳伞、方灯与船头栏杆。按[白顶排布](https://mt1.google.com/vt/lyrs=s&x=439068&y=214283&z=19)及[临北出口](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214282/439068)区分三个约 10 米宽的地面棚房与西面的深色平台。首层以 2024 年照片为准，未核实后续展牌变动。后两间的墙面、附房细节与暗色平台的分格为估绘。

[地面入口](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-lobby.ts)以 `jiangnanDockLobby` 载入，8,938 个三角面、11 个材质批。只做地表外观，保留地下比赛厅及其通道的封闭地面。[前厅、花箱与灯座范围](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-dock-plan.ts)也用于步行和骑行阻挡。[船首横栏](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-yuanwang.ts)连接两边的石壁。原北端的枕木和局部树带让出前厅与访客通道，保留南端露天轨道。新增入口组与周边船坞、高架等高于局部基准 0.1 米的三角面相交数为零。两座船坞及入口 30 个阻挡中心均不可穿越，经过入口和两侧的五条线路及四条展台纵线均双向通过，沿[骑行道](https://www.openstreetmap.org/way/730656919)的 401.55 米一段双向左中右共 9,714 个样点可骑行。核对使用本地地形与软件预览，未在此处核实整城实机光照。

## 龙华东路 98 号公交站

[新民晚报开站记录](https://www.sohu.com/a/645053415_121286085)给出 2023 年 2 月搬迁时间、四条候车廊、八座调度亭、配套楼、两座保安岗亭和八个公交车蓄车位。[实景正视](https://p6.itc.cn/q_70/images03/20230223/5768df592e2548d18afe9d514c30d919.jpeg)用于确认红色支柱、斜拉杆、白色双臂灯和二层站房的窗列。[劳动报浦西滨江 1 路现场](https://www.51ldb.com/shsldb/ms/content/018adfc58d22c0010000ada09aaa8097.html)可见低弧篷、灰色百叶调度亭和车道侧沿石。

站内车道与[航拍](https://mt1.google.com/vt/lyrs=s&x=439068&y=214281&z=19)有数米偏移，按原车道和[站点关系](https://www.openstreetmap.org/relation/15541928)落位，未移动底图道路。从北向南参照[浦西滨江 1 路](https://www.openstreetmap.org/relation/16311233)、[915 路](https://www.openstreetmap.org/relation/16916499)、[327 路](https://www.openstreetmap.org/relation/18197035)与[45 路](https://www.openstreetmap.org/relation/14301148)、[66 路](https://www.openstreetmap.org/relation/14543731)与[306 路](https://www.openstreetmap.org/relation/17481855)制作双面示意牌。车身外形参考[上海公交照片](https://wenhui.whb.cn/u/cms/www/202007/27171926cquu.jpg)，车色、示意车数量及西侧停车位根据[另一版俯视图](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214281/439067)估绘。

[候车廊与站房](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-bus.ts)为 `jiangnanLonghuaBus`，23,847 个三角面、11 个材质批。[场地和停放车辆](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-bus-depot.ts)为 `jiangnanLonghuaDepot`，17,684 个三角面、12 个材质批。四段斑马线只在原车道上方画线，其余车辆、建筑和种植均让开车道。每座站台标高 −0.532 米，双端坡长约 1.35 米，与[行走高度和阻挡](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-bus-plan.ts)共用参数。本地沿四条站台纵向和五条场地通道双向通过，站内 15 段道路双向骑行左右偏移共测 9,078 点，另抽取 1,612 个直行位置核对 11.8 米车身，未模拟公交车辆转弯。站内 92 处阻挡中心不可穿越。

## 卢浦大桥至江南船厂滨江步道与旧轮渡站

[世博轮渡历史照片](https://sghexport.shobserver.com/html/baijiahao/2022/12/08/917769.html)、[L5 站志愿者记录](https://news.sina.com.cn/o/2010-05-13/150317506180s.shtml)和[上海海事局后续通告](https://www.sh.msa.gov.cn/tzgg/105005.jhtml)用于区分历史用途与现存码头。[L3 旧站点](https://www.openstreetmap.org/node/699811779)距[现状篷屋](https://mt1.google.com/vt/lyrs=s&x=439064&y=214286&z=19)约 42 米，按白篷和后侧拱廊的实际投影落位。[L5 旧站点](https://www.openstreetmap.org/node/699811616)附近[两拱小厅和后侧长厅](https://mt1.google.com/vt/lyrs=s&x=439058&y=214288&z=19)分别单建。GloBFP 的 684908、684909、663728、663730 用于估计两站主篷和附属房的高度。每站白篷 4 跨 3 排、两艘趸船和四道带弧顶的引桥。水侧保留栏杆，未假设现有轮渡载客或允许登船。窗型、背面、构架和座椅由局部照片及投影估绘。

| 模型 | 三角面 / 材质批 | 依据和范围 |
| --- | --- | --- |
| [`jiangnanExpoPier3`](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-expo-piers.ts) | 17,022 / 11 | 东站，九孔拱廊及两侧辅助房 |
| [`jiangnanExpoPier5`](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-expo-portico.ts) | 18,386 / 10 | 西站，侧面双拱小厅及后排雨棚 |
| [`jiangnanExpoQuay`](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-expo-quay.ts) | 10,371 / 6 | [原水岸](https://www.openstreetmap.org/way/71118319)上方的木步道、坡带、红色跑道和广场，向东顺接远望一号所在船坞 |
| [`jiangnanExpoWharf`](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-expo-wharf.ts) | 24,536 / 11 | [双组休息棚和种植槽](https://mt1.google.com/vt/lyrs=s&x=439062&y=214287&z=19)、灯柱、老码头系缆桩及[陆侧树群](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214286/439061) |

[步道坡度、篷柱、雨棚与座椅共用平面](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-quay-plan.ts)。本地地形双向复核 27 条线。步道中心 1,074.50 米，至原船坞处高差 1.7 厘米。另测两条侧线和一条边坡线。跑道 814.03 米，核对中线及左右偏移约 1.18 米。原[骑行道](https://www.openstreetmap.org/way/730656919)此段 863.61 米，双向偏移骑行 20,904 处均通过。132 个新增实体的中心均不可穿越。软件投影用于核查透视和遮挡，光照和远景仍需以整城画面为准。

## 局门路临江馆舍

[园区介绍和三处会馆照片](https://www.alayizhan.cn/alayidian/index.html)确认局门路 735 号现有西侧半圆柱廊、东侧玻璃厅。按[航拍西半](https://mt1.google.com/vt/lyrs=s&x=439061&y=214286&z=19)、[屋面分界及附房](https://mt1.google.com/vt/lyrs=s&x=439062&y=214286&z=19)与 GloBFP 的 684880、684881 定位。主体轮廓在底图中缺失，保留原道路和其他建筑。西厅外观以[入口实景](https://16102703.s21i.faiusr.com/2/ABUIABACGAAgn-K8kAYo7Ovn8gIwwB448BY.jpg)及[临江侧夜照](https://16102703.s21i.faiusr.com/2/ABUIABACGAAglOq8kAYozLqfPTDAKziAHQ.jpg)为准。入口上方有四字弧形题名，城市字库缺的两个字由笔画构成。东厅的玻璃竖塔、挑檐、幕帘和柱列参照[园区正面照](https://www.alayizhan.cn/alayidian/index_files/ABUIABACGAAg5qu9kAYo_PW9qgYw3QI4xgE.jpg.webp)。侧廊高度、背立面分格、顶层通风机、屋面条带和场地陈设为估绘。

局门路 801 号的浦西管理中心位于乒博馆南侧。[历史沿革](https://www.quanhuaoffice.com/office/sub_newhouse.asp?id=2270)说明由原江南造船厂舾装综合楼改建，[局门路一侧](https://cdn.vanshidc.com/wm/pu-xi-shi-bo-guan-li-center/exterior-01-wm.jpg)和[停车区一侧](https://www.quanhuaoffice.com/images/hpq/puxishibo01.jpg)的两面山墙有不同的窗形。按[入口近照](https://www.quanhuaoffice.com/images/hpq/puxishibo02.jpg)布置拱下格扇、旋转门和环形花窗。根据[俯视图](https://mt1.google.com/vt/lyrs=s&x=439057&y=214286&z=19)、GloBFP 684956 及道路间隙估绘楼顶，檐角最高约 27.8 米。建筑仅供外观观看，旋转门固定，未推断内部通道和通行权限。

| 模型 | 三角面 / 材质批 | 范围 |
| --- | --- | --- |
| [`jiangnanLubinHall`](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-jumen-lubin.ts) | 21,295 / 9 | [西侧弧形门廊](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-jumen-portico.ts)、九开间江面廊台、附房与北雨棚 |
| [`jiangnanJumenHall`](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-jumen-east.ts) | 10,896 / 10 | 东厅、玻璃竖塔、双面挑檐和设备屋顶 |
| [`jiangnanJumenWest`](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-jumen-west.ts) | 22,312 / 10 | 管理中心两端山墙、拱窗及[入口金属花饰](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-jumen-doors.ts) |
| [`jiangnanJumenCourt`](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-jumen-court.ts) | 23,749 / 11 | 藤架、花桶、草坪、树池、引导绳、临街围栏和内庭石铺 |
| [`jiangnanJumenParking`](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-jumen-parking.ts) | 20,664 / 6 | [东侧](https://www.openstreetmap.org/way/442024451)、[中间](https://www.openstreetmap.org/way/981106906)与[西侧](https://www.openstreetmap.org/way/981106907)停车区，65 辆静态示意车，停车数量和车型并非实时记录 |

[门廊与实体](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-jumen-plan.ts)、[庭院障碍物](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-jumen-court-plan.ts)与地面行走共用位置。局门路入口、花桶之间、四根自由柱后、建筑周界、门前及停车区中间通道本地检查 15 条线，单程合计约 1,561 米，双向 11,904 个采样位置通过。152 处独立阻挡的中心均不可穿越。前一段滨江通路 27 条线复查通过。局部软件投影用于观察取景和几何接缝。

## 江滨路 99 号与海外滩

[原工程说明](https://www.easyjobmaterials.com/cases/detail/id/1971.html)列出 25 层酒店和两座 18 层住宅。办公楼楼层采用[分楼层数表](https://bkso.baidu.com/item/%E7%BB%BF%E5%9C%B0%E6%B5%B7%E5%A4%96%E6%BB%A9%E4%B8%AD%E5%BF%83/3606674?fromModule=lemma_inlink)的 22、18、19 层，并参考[办公项目资料](https://www.biwuke.com/138/index.html)、[龙华东路背立面](https://www.biwuke.com/138/Public/Home/images/2023-12-29/658e6c23b5d08.jpg)、[打浦路东角](https://www.lvdihai-waitan.cn/images/0loupantu/w1.jpg)和 [B 楼](https://www.lvdihai-waitan.cn/images/0loupantu/w2.jpg)的层间带。楼高由层数和影像估绘，北住宅另对照 GloBFP 664047 的 63 米量级。江滨路 99 号按[旧酒店实拍](https://static.1000meetings.com/images/venue/359/original_hotel-exterior--sunset-view.jpg)复原外壳，[交易报道](https://www.guandian.cn/m/show/412131)之后的使用状态未确认，未保留旧酒店及未经实证的新屋顶招牌。

[黄浦绿地缤纷城改造报道](https://m.winshang.com/news641349.html)、[中庭活动照](https://news.winshang.com/member/FCK/2018/6/28/20186289483690866x.jpg)、[沿街实拍](https://www.lvdihai-waitan.cn/images/0loupantu/g1.jpg)和[公共场所英文译名](https://www.shhk.gov.cn/hkjy_nas/9a8f244d-913e-4fb6-86de-bd8192ef649f/6450727c-7845-45e9-bebd-d57040acdc99/%E9%87%8D%E8%A6%81%E5%85%AC%E5%85%B1%E5%9C%BA%E6%89%80%E6%A0%87%E8%AF%86%E8%8B%B1%E6%96%87%E8%AF%91%E5%86%99%E6%8C%87%E5%8D%97.pdf#page=82)用于确定双层回廊、铺地、栏板色带和入口字牌。结合[南中庭影像](https://mt1.google.com/vt/lyrs=s&x=439045&y=214287&z=19)、[北中庭影像](https://mt1.google.com/vt/lyrs=s&x=439045&y=214285&z=19)与[另一角度](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214285/439046)校正斜视偏移。北小南大，地面贯通[既有步道](https://www.openstreetmap.org/way/350260799)。上方桥面、玻璃栏板和张拉膜仅供观察。东北角[球场线型](https://mt1.google.com/vt/lyrs=s&z=20&x=878094&y=428570)、[开平路停车区](https://mt1.google.com/vt/lyrs=s&z=19&x=439044&y=214286)、[海珀日晖门廊](https://mt1.google.com/vt/lyrs=s&z=20&x=878094&y=428573)、[临江露台](https://mt1.google.com/vt/lyrs=s&z=19&x=439046&y=214288)可辨认，体量、景观、车位、商铺分隔和屋面细部均为估绘。

| 模型 | 三角面 / 材质批 | 依据和范围 |
| --- | --- | --- |
| [`jiangnanJiangbin99`](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-haiwaitan-river.ts) | 24,886 / 12 | OSM 822355186。25 层，折面客房窗、四柱入口雨棚和端面棕色石材 |
| [`jiangnanHaiwaitanA`](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-haiwaitan-offices.ts) | 15,274 / 11 | OSM 350260808。22 层，朝向大圆庭的内凹立面 |
| [`jiangnanHaiwaitanB`](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-haiwaitan-offices.ts) | 13,624 / 11 | OSM 350277174。18 层，沿龙华东路的退台及机房 |
| [`jiangnanHaiwaitanFinance`](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-haiwaitan-offices.ts) | 16,528 / 11 | OSM 350277175。19 层，转角悬挑橱窗和屋顶双面字牌 |
| [`jiangnanRihuiNorth`](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-haiwaitan-rihui.ts) | 17,112 / 11 | OSM 350277177。北座，公共门厅和曲面阳台 |
| [`jiangnanRihuiSouth`](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-haiwaitan-rihui.ts) | 17,124 / 11 | OSM 350277185。南座，沿轮廓分段贯通的透明栏板 |
| [`jiangnanBinfenCourts`](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-haiwaitan-courts.ts) | 28,488 / 7 | 南侧异形开口膜、北侧圆天窗与 24 根自由柱 |
| [`jiangnanBinfenWest`](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-haiwaitan-retail.ts) | 10,592 / 12 | 开平路一侧两组沿街商铺 |
| [`jiangnanBinfenEast`](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-haiwaitan-retail.ts) | 14,580 / 12 | 两组曲线商业街和临打浦路入口 |
| [`jiangnanBinfenTerrace`](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-haiwaitan-retail.ts) | 8,994 / 12 | 东南角临江低楼 |
| [`jiangnanBinfenGalleries`](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-haiwaitan-links.ts) | 7,740 / 11 | 商街字牌、两侧栏板色带和连接两座圆庭的上层廊桥 |
| [`jiangnanBinfenTennis`](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-haiwaitan-tennis.ts) | 1,592 / 8 | 东北角单打练习场、双侧入口和中央低网 |
| [`jiangnanBinfenSquare`](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-haiwaitan-square.ts) | 9,663 / 10 | 双色拼石、灯柱、雕塑及 16 处树池 |
| [`jiangnanRihuiGarden`](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-haiwaitan-garden.ts) | 23,479 / 11 | 住宅门廊、树带和分散式庭院 |
| [`jiangnanBinfenParking`](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-haiwaitan-parking.ts) | 9,074 / 7 | 开平路口示意停车区及 20 辆静态车 |
| [`jiangnanBinfenRoofGarden`](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-haiwaitan-roofs.ts) | 13,821 / 11 | 屋顶设备、临江挑檐、木廊架与种植池 |

[中庭与裙楼平面](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-haiwaitan-plan.ts)和[广场设施](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-jiangnan-haiwaitan-square-plan.ts)与地面阻挡共用位置。本地沿 28 条选线双向步行，共 35,176 个采样位置通过。原步道长 341.36 米，另测左右各两条偏移线。首轮自选的三条补充线分别穿过西裙楼、酒店柱和东裙楼，按实际间隙重新选线后复核。四条边路、中庭和住宅口共 33,468 个自行车位置、四条边路和住宅口共 22,908 个汽车位置可通过，汽车按直线段检查车身，未模拟转弯。新增 118 个实体阻挡的中心不可穿越。局部软件预览用于核查接缝、机位和朝向。
