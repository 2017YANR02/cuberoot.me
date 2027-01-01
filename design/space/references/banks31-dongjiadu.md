# 董家渡金融城、外马路五库与老码头

## 定位与替换范围

[建模入口](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-dongjiadu.ts)按 [黄浦江底图](../../../core/packages/client/public/assets/space/shanghai-v1/huangpu.json) 的米制 X、Z 坐标放置。原点在东经 121.4991°、北纬 31.2534°，X 向东、Z 向南，组原点 Y 为 −0.65 米。表中经纬度是底图轮廓外接矩形的中心，原高为替换前壳体的高度。模型标高另见各小节。

底图来自 [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)，采集于 2026-09-07，许可 ODbL 1.0。谷泰三段、赖义码头街七层后楼、外滩九里六幅轮廓和海琪园四栋的原高由底图层数换算。其余旧壳体中除 12 米占位外，估高来自 Yangzi Che、Xuecao Li、Xiaoping Liu 等的 [3D-GloBFP Part X 第 3 版](https://doi.org/10.6084/m9.figshare.28906499.v3)，许可 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。投影、匹配及估计局限见[底图高度说明](shanghai-height-estimates-20261229.md)。楼体由现场照片、规划图和公开楼层数据重建，屋面设备、立面进深、石材色、夜灯亮度和入口细节为目视估计。没有打包原照片。

| 组与建筑 | OSM way | 东经、北纬 | 原高（米） |
| --- | --- | --- | ---: |
| `dongjiaduT2` 上银金融大厦 | [1286965537](https://www.openstreetmap.org/way/1286965537) | 121.499156, 31.217841 | 12 |
| `dongjiaduT3` | [1286965528](https://www.openstreetmap.org/way/1286965528) | 121.498195, 31.216145 | 12 |
| `dongjiaduT4` 建信人寿 | [1286965527](https://www.openstreetmap.org/way/1286965527) | 121.499223, 31.215884 | 12 |
| `dongjiaduNorthHQ` A1 | [858839019](https://www.openstreetmap.org/way/858839019) | 121.501226, 31.217902 | 12 |
| A2 | [858839020](https://www.openstreetmap.org/way/858839020) | 121.500480, 31.217641 | 12 |
| `dongjiaduSouthHQ` B1 | [858839011](https://www.openstreetmap.org/way/858839011) | 121.500458, 31.215760 | 12 |
| B2 | [858839009](https://www.openstreetmap.org/way/858839009) | 121.501390, 31.215790 | 12 |
| B3 | [858839010](https://www.openstreetmap.org/way/858839010) | 121.500971, 31.215246 | 12 |
| C1 | [858839008](https://www.openstreetmap.org/way/858839008) | 121.500461, 31.214741 | 12 |
| C2 | [858839007](https://www.openstreetmap.org/way/858839007) | 121.499803, 31.214280 | 12 |
| `dongjiaduPICC` 中山南路 700 号 | [369549537](https://www.openstreetmap.org/way/369549537) | 121.501608, 31.217354 | 56 |
| 西侧后楼 | [369549508](https://www.openstreetmap.org/way/369549508) | 121.501038, 31.217310 | 35.5 |
| `dongjiaduMarket` 南楼 | [1286965539](https://www.openstreetmap.org/way/1286965539) | 121.501478, 31.216417 | 12 |
| 东北小楼 | [1286965540](https://www.openstreetmap.org/way/1286965540) | 121.501541, 31.216879 | 12 |
| 西北小楼 | [1286965541](https://www.openstreetmap.org/way/1286965541) | 121.501040, 31.216870 | 12 |
| `dongjiaduDocks` 复兴一库 | [859488816](https://www.openstreetmap.org/way/859488816) | 121.502194, 31.221278 | 21.4 |
| 二库 | [859488823](https://www.openstreetmap.org/way/859488823) | 121.502631, 31.220319 | 34.8 |
| 三库 | [859488824](https://www.openstreetmap.org/way/859488824) | 121.502858, 31.219714 | 25.1 |
| 四库 | [859488825](https://www.openstreetmap.org/way/859488825) | 121.503154, 31.218852 | 33.5 |
| 五库 | [859488826](https://www.openstreetmap.org/way/859488826) | 121.503362, 31.217967 | 33.9 |
| `dongjiaduShikumen` 壹号演绎空间 | [404033607](https://www.openstreetmap.org/way/404033607) | 121.501170, 31.221556 | 9.5 |
| 外马路入口 | [859488812](https://www.openstreetmap.org/way/859488812) | 121.501596, 31.221801 | 12 |
| 北楼 | [859488813](https://www.openstreetmap.org/way/859488813) | 121.501184, 31.221936 | 12 |
| 中山南路西楼 | [859488814](https://www.openstreetmap.org/way/859488814) | 121.500797, 31.221603 | 12 |
| `dongjiaduFuxing` 西列北楼 | [858839013](https://www.openstreetmap.org/way/858839013) | 121.501540, 31.219630 | 12 |
| 西列南楼 | [858839014](https://www.openstreetmap.org/way/858839014) | 121.501788, 31.218908 | 48.6 |
| 东列由北向南第 1 栋 | [859488827](https://www.openstreetmap.org/way/859488827) | 121.502223, 31.219403 | 12 |
| 第 2 栋 | [859488828](https://www.openstreetmap.org/way/859488828) | 121.502472, 31.218675 | 12 |
| `dongjiaduFuxingSouth` 第 3 栋 | [859488831](https://www.openstreetmap.org/way/859488831) | 121.502727, 31.217991 | 12 |
| 第 4 栋 | [858839018](https://www.openstreetmap.org/way/858839018) | 121.502952, 31.217313 | 12 |
| `dongjiaduDachuzhan` 大储栈仓库 | [859488820](https://www.openstreetmap.org/way/859488820) | 121.502005, 31.220080 | 23.1 |
| 中山南路侧低楼 | [859488819](https://www.openstreetmap.org/way/859488819) | 121.501382, 31.220004 | 12 |
| `dongjiaduFuxingHalls` 东北双坡厅 | [859488822](https://www.openstreetmap.org/way/859488822) | 121.502146, 31.219765 | 25.2 |
| 东南双坡厅 | [859488821](https://www.openstreetmap.org/way/859488821) | 121.502397, 31.219034 | 28.5 |
| 王家码头街西厅 | [859488830](https://www.openstreetmap.org/way/859488830) | 121.502071, 31.218195 | 12 |
| 王家码头街东厅 | [859488829](https://www.openstreetmap.org/way/859488829) | 121.502375, 31.218218 | 12 |
| 公义码头街北厅 | [859488832](https://www.openstreetmap.org/way/859488832) | 121.502560, 31.217600 | 31.6 |
| `dongjiaduLunda` 外马路 974 号 | [1286966217](https://www.openstreetmap.org/way/1286966217) | 121.502428, 31.214313 | 12 |
| `dongjiaduGutai` 谷泰滨江大厦底座 | [289656294](https://www.openstreetmap.org/way/289656294) | 121.501492, 31.213792 | 0 至 32 |
| 谷泰中段 | [289656297](https://www.openstreetmap.org/way/289656297) | 121.501475, 31.213801 | 32 至 70.4 |
| 谷泰上段 | [289656302](https://www.openstreetmap.org/way/289656302) | 121.501491, 31.213801 | 70.4 至 86.4 |
| 谷泰东裙房 | [298132748](https://www.openstreetmap.org/way/298132748) | 121.501878, 31.213725 | 12 |
| `dongjiaduLaiyi` 赖义码头街临江楼 | [1286966215](https://www.openstreetmap.org/way/1286966215) | 121.502611, 31.214706 | 12 |
| 北后楼 | [1286966216](https://www.openstreetmap.org/way/1286966216) | 121.502159, 31.214867 | 12 |
| 南后楼 | [289656300](https://www.openstreetmap.org/way/289656300) | 121.501915, 31.214414 | 22.4 |
| `dongjiaduHuiguan` 会馆码头街南侧 | [369549487](https://www.openstreetmap.org/way/369549487) | 121.501864, 31.213465 | 40.8 |
| `dongjiaduJiuliEast` 外滩九里 10 号 | [505655112](https://www.openstreetmap.org/way/505655112) | 121.499723, 31.221360 | 112 |
| 9 号 | [505655109](https://www.openstreetmap.org/way/505655109) | 121.499320, 31.220803 | 96 |
| 3 号 | [505655110](https://www.openstreetmap.org/way/505655110) | 121.498955, 31.221346 | 96 |
| `dongjiaduJiuliWest` 外滩九里 1、2 号 | [505655111](https://www.openstreetmap.org/way/505655111) | 121.498020, 31.221221 | 60.8 |
| 5、6 号 | [505655106](https://www.openstreetmap.org/way/505655106) | 121.497550, 31.220628 | 96 |
| 7、8 号 | [505655108](https://www.openstreetmap.org/way/505655108) | 121.498457, 31.220658 | 96 |
| `dongjiaduZixia` 紫霞路街角旧楼 | [858839045](https://www.openstreetmap.org/way/858839045) | 121.500003, 31.220828 | 29.2 |
| `dongjiaduPoolLane` 亲水西座 | [859488810](https://www.openstreetmap.org/way/859488810) | 121.501450, 31.221386 | 12 |
| 亲水东座 | [859488811](https://www.openstreetmap.org/way/859488811) | 121.501635, 31.221428 | 12 |
| 六开间弄堂 | [859488815](https://www.openstreetmap.org/way/859488815) | 121.501547, 31.221270 | 10.3 |
| 东侧坡顶小楼 | [859488808](https://www.openstreetmap.org/way/859488808) | 121.501298, 31.221187 | 12 |
| 10B 西侧山墙小楼 | [859488809](https://www.openstreetmap.org/way/859488809) | 121.501146, 31.221157 | 12 |
| `dongjiaduOilWorks` 临中山南路转角楼 | [858839005](https://www.openstreetmap.org/way/858839005) | 121.501162, 31.220896 | 12 |
| 10B 后方钢窗厂房 | [858839006](https://www.openstreetmap.org/way/858839006) | 121.501218, 31.220987 | 19 |
| 南排东侧坡屋顶 | [858839012](https://www.openstreetmap.org/way/858839012) | 121.501719, 31.221064 | 14.2 |
| 南排西侧坡屋顶 | [859488817](https://www.openstreetmap.org/way/859488817) | 121.501552, 31.221005 | 12 |
| 外马路服务楼 | [859488818](https://www.openstreetmap.org/way/859488818) | 121.501940, 31.221025 | 12 |
| `dongjiaduBayNorth` 黄浦湾一期北楼 | [293563955](https://www.openstreetmap.org/way/293563955) | 121.499640, 31.220112 | 12 |
| 一期南楼 | [293563954](https://www.openstreetmap.org/way/293563954) | 121.499515, 31.219461 | 12 |
| `dongjiaduBaySouth` 黄浦湾 4 号 | [501429428](https://www.openstreetmap.org/way/501429428) | 121.498240, 31.218712 | 12 |
| 3 号 | [501429422](https://www.openstreetmap.org/way/501429422) | 121.499268, 31.218695 | 12 |
| 临江 7 号 | [501429427](https://www.openstreetmap.org/way/501429427) | 121.500637, 31.218936 | 12 |
| `dongjiaduBayWest` 6 号 | [501429424](https://www.openstreetmap.org/way/501429424) | 121.497288, 31.219424 | 72.9 |
| 5 号 | [501429425](https://www.openstreetmap.org/way/501429425) | 121.497412, 31.218845 | 12 |
| `dongjiaduBayLodges` 南园东楼 | [1318376926](https://www.openstreetmap.org/way/1318376926) | 121.500172, 31.218877 | 72.8 |
| 南园西楼 | [1318376927](https://www.openstreetmap.org/way/1318376927) | 121.499899, 31.218794 | 12 |
| 谢宅 | [1318376928](https://www.openstreetmap.org/way/1318376928) | 121.500194, 31.218650 | 11.7 |
| `dongjiaduHaiqiNorth` 海琪园北楼 | [505655116](https://www.openstreetmap.org/way/505655116) | 121.498704, 31.222697 | 112 |
| `dongjiaduHaiqiWest` 西楼 | [505655115](https://www.openstreetmap.org/way/505655115) | 121.498515, 31.222246 | 96 |
| `dongjiaduHaiqiWest` 西南楼 | [505655114](https://www.openstreetmap.org/way/505655114) | 121.498797, 31.221915 | 64 |
| `dongjiaduHaiqiSouth` 南楼 | [505655113](https://www.openstreetmap.org/way/505655113) | 121.499399, 31.222006 | 96 |
| `dongjiaduHuangpuPrimary` 黄浦区第一中心小学北楼 | [1286966211](https://www.openstreetmap.org/way/1286966211) | 121.497884, 31.222364 | 12 |
| `dongjiaduHuangpuPrimary` 南楼 | [1286966210](https://www.openstreetmap.org/way/1286966210) | 121.497938, 31.221990 | 12 |
| `dongjiaduShenjiang` 申江新苑北楼 | [505646888](https://www.openstreetmap.org/way/505646888) | 121.497390, 31.222254 | 80 |
| `dongjiaduShenjiang` 南楼 | [505646887](https://www.openstreetmap.org/way/505646887) | 121.497430, 31.221716 | 80 |
| `dongjiaduShanghaiTanWest` 中华路北楼 | [505636157](https://www.openstreetmap.org/way/505636157) | 121.494737, 31.221673 | 80 |
| `dongjiaduShanghaiTanWest` 中华路南楼 | [505636158](https://www.openstreetmap.org/way/505636158) | 121.494475, 31.221068 | 80 |
| `dongjiaduShanghaiTanNorth` 白渡路双塔 | [505646882](https://www.openstreetmap.org/way/505646882) | 121.495585, 31.221590 | 112 |
| `dongjiaduShanghaiTanSouth` 紫霞路低塔 | [505646878](https://www.openstreetmap.org/way/505646878) | 121.495143, 31.220963 | 96 |
| `dongjiaduShanghaiTanSouth` 紫霞路高塔 | [505646879](https://www.openstreetmap.org/way/505646879) | 121.495453, 31.220939 | 112 |
| `dongjiaduShanghaiTanEast` 东南双塔 | [505646880](https://www.openstreetmap.org/way/505646880) | 121.496418, 31.220762 | 112 |
| `dongjiaduShanghaiTanVilla` 中庭低楼 | [1318376925](https://www.openstreetmap.org/way/1318376925) | 121.496139, 31.221223 | 22.4 |
| `dongjiaduShanghaiTanHall` 中庭南侧低楼 | [505646881](https://www.openstreetmap.org/way/505646881) | 121.495855, 31.220878 | 16 |
| `dongjiaduShanghaiTanCourt` 外郎家桥街沿街附楼 | [858839023](https://www.openstreetmap.org/way/858839023) | 121.496707, 31.221268 | 9.8 |
| `dongjiaduFuxinTowers` 福鑫大楼西塔 | [505646884](https://www.openstreetmap.org/way/505646884) | 121.496210, 31.221764 | 96 |
| `dongjiaduFuxinTowers` 福鑫大楼东塔 | [505646885](https://www.openstreetmap.org/way/505646885) | 121.496581, 31.221941 | 96 |
| `dongjiaduFuxinTowers` 白渡路连接楼 | [505646886](https://www.openstreetmap.org/way/505646886) | 121.496385, 31.221887 | 9.6 |
| `dongjiaduFuxinRow` 福鑫大楼南排 | [505646883](https://www.openstreetmap.org/way/505646883) | 121.496569, 31.221561 | 25.6 |
| `dongjiaduZhongfu` 中复大楼 | [505636155](https://www.openstreetmap.org/way/505636155) | 121.495120, 31.222466 | 64 |
| `dongjiaduYuelai` 悦来小区 | [505636156](https://www.openstreetmap.org/way/505636156) | 121.494889, 31.222144 | 64 |
| `dongjiaduShangwen` 尚文中学 | [245775579](https://www.openstreetmap.org/way/245775579) | 121.498209, 31.220035 | 12 |
| `dongjiaduSinoSouthWest` 外滩壹号院西南栋 | [734461621](https://www.openstreetmap.org/way/734461621) | 121.495164, 31.219088 | 71.3 |
| `dongjiaduSinoSouthEast` 外滩壹号院东南栋 | [734461622](https://www.openstreetmap.org/way/734461622) | 121.495859, 31.219006 | 65.5 |
| `dongjiaduSinoMiddleEast` 外滩壹号院中排东栋 | [734461623](https://www.openstreetmap.org/way/734461623) | 121.495962, 31.219580 | 12 |
| `dongjiaduSinoMiddleWest` 外滩壹号院中排西栋 | [734461624](https://www.openstreetmap.org/way/734461624) | 121.495008, 31.219624 | 12 |
| `dongjiaduSinoNorthWest` 外滩壹号院西北栋 | [734461625](https://www.openstreetmap.org/way/734461625) | 121.495560, 31.220148 | 12 |
| `dongjiaduSinoNorthEast` 外滩壹号院东北栋 | [734461626](https://www.openstreetmap.org/way/734461626) | 121.496483, 31.220037 | 27.6 |
| `dongjiaduSinoPlaza` 壹号汇商业楼 | [734461627](https://www.openstreetmap.org/way/734461627) | 121.494498, 31.219318 | 12 |
| `dongjiaduSinoClub` 北座商住楼 | [734461628](https://www.openstreetmap.org/way/734461628) | 121.494501, 31.220045 | 12 |
| `dongjiaduWangjiazui` 紫霞路转角楼 | [1286965572](https://www.openstreetmap.org/way/1286965572) | 121.497239, 31.220098 | 12 |
| 王家嘴角街南侧办公楼 | [1286965573](https://www.openstreetmap.org/way/1286965573) | 121.497285, 31.219762 | 12 |

以上 107 幅轮廓均按完整原壳体替换，合计约 2,588 个三角面。谷泰主楼三段和裙房相连，外滩九里三组楼共用长屋面。既有 T1 主塔、董家渡天主堂、商船会馆、临江花苑和水舍各有独立模型，保持原位。

## 外滩中心

[KPF 的方案](https://www.kpf.com/project/greenland-bund-centre)与[澎湃新闻发布的定位航拍](https://imagecloud.thepaper.cn/thepaper/image/184/134/272.jpg)用于核对错台、四座高塔与七幢总部楼的相互位置。[另一角度](https://imagecloud.thepaper.cn/thepaper/image/184/134/271.jpg)把 T3 标成金色以便识别，实际幕墙按蓝灰玻璃和浅色铝翼处理。楼顶的文字依据拍摄当时的标志，不能用来判断今天的承租人。

- 北侧 T2 有「上海银行」题名。[CTBUH 表格](https://www.skyscrapercenter.com/complex/3557)将 Tower 2 写为 141 米，但其地图上 Tower 4 位于上银大厦的实际地块，和项目方楼号相反。按[楼号航拍原文](https://www.thepaper.cn/newsDetail_forward_17108678)和[上银金融大厦设备供应商资料](https://www.flory.cn/sys-nd/144.html)，T2 取 150 米。南侧 T4 依[华建集团项目资料](https://www.thepaper.cn/newsDetail_forward_22664416)取 30 层、150 米。
- T3 参照[项目租售发布资料](https://www.jiemian.com/article/7078549.html)取 240 米、约 14 米门厅、4.5 米标准层及约 655 平方米停机坪。50 层的外观分区参照航拍楼号图，CTBUH 记作 45 层，内部楼层划分仍有不确定性。西南角原轮廓离[熙福路](https://www.openstreetmap.org/way/1421107660)中心线只有 1.44 米。沿场地边收进门厅西侧两端 0.81 米和 2.43 米，保留原路宽。
- A1、A2、B1、B2、B3、C1、C2 依航拍依次取 77、55、55、100、64、55、49 米。华建集团的资料同时给出 A1 和三栋 B 楼层数。[沿街近照](https://images.shobserver.com/img/2023/6/27/9b236c2c86a8409c8adaf20e5f3fb3f8.jpg)可见成组浅色竖片、层间深色横梁及挑高门头。

## 复兴五库和对街办公楼

[文汇报](https://www.whb.cn/zhuzhan/xinwen/20181218/231020.html)介绍仓库沿革，[上观新闻](https://www.jfdaily.com/wx/detail.do?id=414831)记录五处底层向市民贯通的改造。沿外马路从北向南按五座滨水体块分配库号，历史产权界线未复核。参考[黄浦区滨江办航拍](https://imagecloud.thepaper.cn/thepaper/image/268/51/728.jpg)、[从北向南看一库](https://imagecloud.thepaper.cn/thepaper/image/268/51/727.jpg)、[外马路街口近照](https://images.shobserver.com/img/2023/6/27/a04ac6be85d6423083ccf3f216ea4996.jpg)和[沿江窗格与阳台](https://images.shobserver.com/news/news/2018/5/2/39ab85ed-fa59-434e-bbea-96502dcb2387.jpg)，保留一、五库渐收的端部，二库的石框格，三库窄阳台及屋顶玻璃房，四库退台。遥感原高在部分仓库明显高于照片中的层数比例，按外观估计含屋面设备约 20 至 27 米。通廊宽度、柱距、玻璃店面和后勤间的位置同样为近似。

[上海市国资委的项目说明](https://www.gzw.sh.gov.cn/shgzw_zxzx_xxjb/20150629/0054-52163.html)确认六座独立办公塔与五库隔街相对。[总图与方案](https://www.zhitongpm.cn/index.php?a=index&aid=608&c=View&m=home)和[竣工后滨江照片](https://m.thepaper.cn/newsDetail_forward_24432707)对照定位。西侧两栋较短，东侧四栋的南端三角形延伸仅属裙房。D 楼依据[上海绿色建筑发展报告第 83 页](https://www.shgbc.org/uploads/202506/30/250630091313299.pdf#page=83)地上 12 层，其余楼参照航拍层数和相对高度估算，屋面约 58 至 60 米。黑色裙边、窄边横遮阳片、转角叠层阳台及长边深色竖梃按照片区分。

[上海黄金交易所](https://www.sge.com.cn/gyjjs/lxwm)地址为中山南路 699 号。按[公义码头街口照片](https://www.meipian.cn/3xvf1tzw)把竖牌和门牌设在最南一栋的西南角，面向中山南路。六幢裙房有双层玻璃门厅、窄竖百叶和石饰面，东侧四幢的窄边每层设四道水平遮阳板。屋顶进排风设备的排列为估计。

## 大储栈仓库与复兴地块巷道

外马路 574 号大储栈仓库旧址的名称和门牌取自[黄浦区第二批文物保护点第 53 项](https://www.shhuangpu.gov.cn/uploadfile/6051185f-9fc3-44b3-93e3-e4aa4c122c1a/%E9%BB%84%E6%B5%A6%E5%8C%BA%E7%AC%AC%E4%BA%8C%E6%89%B9%E6%96%87%E7%89%A9%E4%BF%9D%E6%8A%A4%E7%82%B9%E5%85%AC%E5%B8%83%E5%90%8D%E5%8D%95.pdf#page=3)。按[旧照和现状合照](https://www.meipian.cn/3xvf1tzw)辨认临街五跨、灰砖填墙、高排钢窗、拱门和北端双窄窗，估计三层，女儿墙顶 18.78 米，设备房约 21.16 米。向西按[影像中的两块独立屋面](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214243/439093)另建一栋两层平顶楼，高度取自原 12 米占位，建筑用途尚未核实。北面[新码头街绿地的规划范围](https://www.shhuangpu.gov.cn/uploadfile/2bcfdcff-11f3-4b02-844c-3b6fd3d766a5/%E9%BB%84%E5%BA%9C%E5%8F%9120212.pdf#page=75)在外马路和中山南路之间，结合影像保留硬地和小径。现状绿地面积和坐凳位置无法精确判断。

在六幢办公楼之间，按[从江面看屋脊的数量](https://imagecloud.thepaper.cn/thepaper/image/268/51/728.jpg)、[街口的山墙比例](https://images.shobserver.com/img/2023/6/27/a04ac6be85d6423083ccf3f216ea4996.jpg)和[南片影像](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214246/439094)设置五幢两层浅色厅堂。最高处约 11.3 至 11.9 米。原高达 31.6 米的轮廓改用屋脊高限制相机，行人和车辆仍受整幅原轮廓阻挡。

[四处巷口照片](https://www.meipian.cn/3xvf1tzw)内的竖牌自北向南写联勤码头街、木行码头街、竹行码头街和盐码头街。仅在片区模型内还原标牌，不据此改动市政道路名称或历史街址。复原黑色方灯、木条花箱、石牌、绿篱和两侧石边，花箱留在路边以便步行。

## 老码头广场

[三益中国的改造资料](https://www.archdaily.cn/cn/927414/shang-hai-lao-ma-tou-gai-zao-xiang-mu-san-yi-jian-zhu)给出[街坊鸟瞰](https://images.adsttc.com/media/images/5db8/7e30/3312/fd7c/7e00/01da/large_jpg/5.jpg)、[广场侧双山墙](https://images.adsttc.com/media/images/5db8/7eb9/3312/fd14/3300/0562/large_jpg/18.jpg)、[石库门券顶及门环](https://images.adsttc.com/media/images/5db8/8404/3312/fd14/3300/0582/large_jpg/26.jpg)和[外马路门洞与扇形铁框](https://images.adsttc.com/media/images/5db8/8200/3312/fd7c/7e00/01f0/large_jpg/24.jpg)。[临池正面](https://images.shobserver.com/img/2021/10/15/d6b829c8c72642b4b21e062af9c04051.jpg)对应三樘木门和两侧圆拱窗。[中山南路西楼](https://images.shobserver.com/img/2021/10/15/229ae89a9b7f42bb8d5b722291b4922a.jpg)对应立式招牌和浅石色商铺门框。保留 [东面水池](https://www.openstreetmap.org/way/404033604) 和 [西面窄水池](https://www.openstreetmap.org/way/404033605)。西楼东北角贴 [404033608 小径](https://www.openstreetmap.org/way/404033608) 的两端局部退进 0.53 和 1.16 米，留出突出门套及行人空间。

[Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9) 用于复核[水池与街坊](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/17/53560/109773)、[复兴办公东西楼列](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107122/219547)、[商业街区](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214249/439093)和[主塔天际线](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/17/53562/109772)。影像屋顶受倾斜投影影响，地面仍按街道和 OSM 轮廓对齐。

[园区介绍](https://www.creater.com.cn/space/8)和[改造记录](https://www.creater.com.cn/news/40?lang=en-us)用于核对历史厂房、石库门与办公楼的不同用途。三益中国的[临江侧鸟瞰](https://images.adsttc.com/media/images/5db8/83e8/3312/fd14/3300/0581/large_jpg/30.jpg)与[西楼屋顶](https://images.adsttc.com/media/images/5db8/8494/3312/fd7c/7e00/01fb/large_jpg/32.jpg)能辨认南翼的钢窗加层、服务楼、相邻双坡屋面和亲水平台。[砖墙与白色折梯](https://images.adsttc.com/media/images/5db8/836f/3312/fd14/3300/057f/large_jpg/35.jpg)用于复原北楼的白石窗套、黑色勒脚、檐沟、外楼梯和顶部餐厅。二层落差按照片估为 4.704 米，分两段各 14 级。顶部平台向西延至右手店门前，转角铁栏沿用照片中的菱形铁花。室内没有开放。

在[南翼夜景](https://images.adsttc.com/media/images/5db8/8462/3312/fd7c/7e00/01fa/large_jpg/40.jpg)中，10B 的白色窗框、窄檐灯与后方六开间钢窗厂房可相互定位。按[内街树列](https://images.adsttc.com/media/images/5db8/84c4/3312/fd7c/7e00/01fc/large_jpg/33.jpg)、[广场地灯](https://images.adsttc.com/media/images/5db8/854a/3312/fd14/3300/0587/large_jpg/39.jpg)和[俯瞰铺装](https://images.adsttc.com/media/images/5db8/8494/3312/fd7c/7e00/01fb/large_jpg/32.jpg)布置 `dongjiaduOilPlaza`，两处水面均在地坪上留孔。亲水座、六开间弄堂及南排旧厂房的局部墙面退进约 1.06 至 3.44 米，避让 [257425034](https://www.openstreetmap.org/way/257425034)、[257425037](https://www.openstreetmap.org/way/257425037) 和 [257425038](https://www.openstreetmap.org/way/257425038) 三条步道。被树冠遮挡的小楼门窗及露台家具为近似复原。

## 外滩九里

[小区总图](https://image.lizihang.com/group1/M00/ED/31/Cgp9PV-b1A6AQbt7AA6All2D8qY462.jpg.1500x1000.wbp.jpg)中的楼号、指北针与六幅底图轮廓吻合。[《上海商报》的介绍](https://msn.finance.sina.com.cn/gdxw/20110913/0927295288.html)用来复核 9、10 号两栋的临江朝向。[近拍立面](https://img3.soufunimg.com/viewimage/agents/2013_11/27/M02/09/62/wKgFr1KVyfuIc9FBAAJTzbq2mWkAAOqagAyJloAAlPl624/1400x1050.jpg?t=1)、[山墙和侧翼](https://img3.soufunimg.com/viewimage/agents/2013_11/27/M00/09/62/wKgFqFKVyf-IVhe2AAHimjztKK0AAOqYgMr_i4AAeKy811/1400x1050.jpg?t=1)、[阳台和拱形顶窗](https://img3.soufunimg.com/viewimage/agents/2013_11/27/M04/09/62/wKgFqFKVyf6IZt4SAAHd0Yto77MAAOqXwICdNIAAd3p341/1400x1050.jpg?t=1)及[东楼方案](https://image.lizihang.com/group1/M00/08/98/rBAOKFfM5RqEL_ZeAAAAAPHKIR0457.jpg.1500x1000.wbp.jpg)用于确定阳台位置、转角弧面和高层檐口比例。

按[东侧航片](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214241/439090)、[中央花园](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107120/219544)和[西南两楼](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107121/219543)辨别各楼屋顶进深和连体关系。10、9、3 号的主体檐口取约 104、95、88 米，1 至 2、5 至 6、7 至 8 号取约 59、88、91 米。楼层与檐高按可见立面估算。总图明确东南角旧楼在小区以外。

`dongjiaduJiuliGarden` 沿总图的南北两条园路连接毛家园路、泳池、[双拱铁门](https://image.lizihang.com/group1/M00/08/98/rBAOKFfM5PKEXzxYAAAAAPOnUHM538.jpg.1500x1000.wbp.jpg)、[石柱凉亭](https://image.lizihang.com/group1/M00/30/59/Cgp9PV-NAYKAAjATAB04aA1xWdE938.jpg.1500x1000.wbp.jpg)和西侧球场。池畔躺椅、灯具、玫瑰花带和铁花纹样为近似。小区内可步行的设置只用于游戏体验。

紫霞路街角旧楼与外滩九里按总图区分。[临江侧鸟瞰右上角](https://images.adsttc.com/media/images/5db8/83e8/3312/fd14/3300/0581/large_jpg/30.jpg)和[屋顶影像](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214242/439091)可见浅色塔帽和两段弧顶。按七层、檐高约 24.3 米和角塔最高约 35.6 米复原。楼名和使用单位未核实。

## 海琪园

[房天下地址](https://www.fang.com/xiaoqu/sh-1210027315/)和[上海焦点的原楼盘介绍](https://m.focus.cn/xtopic/TURBd056STNNemc1?anchor=xiangqing)将四栋板楼定位在中山南路 398 弄、白渡路、豆市街和毛家园路间。平台挑高取 5.4 米。[街坊航片](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.4966937,31.2214559,121.5002769,31.2233064&bboxSR=4326&imageSR=3857&size=1200,725&format=jpg&f=image)、[白墙弧形窗](https://imgwcs2.soufunimg.com/viewimage/house/2019_07/19/8e7ef1c8-8c4b-41d0-a02c-7b46f6229bd0/1400x1050.jpg?t=1)、[门岗后的圆角房间](https://imgwcs2.soufunimg.com/viewimage/house/2019_07/19/3ae012cd-4453-47aa-b0f1-d94202461415/1400x1050.jpg?t=1)及[西南楼间空隙](https://imgwcs2.soufunimg.com/viewimage/house/2019_07/19/c8a878a0-5d47-426c-afd8-18966d9a7e35/1400x1050.jpg?t=1)用于判断各楼的位置与朝向。房源记录有 [18 层](https://www.taiwu.com/zufang/TWZ2026122100041-1.html)、[30 层](https://www.taiwu.com/zufang/TWZ2026110200555-1.html)、[31 层](https://www.taiwu.com/zufang/TWZ2026102400242-1.html)和 [32 层](https://m.fang.com/esf/sh/8_1021436840.html) 多种口径。按航片与底图高差将北楼、西楼、西南楼、南楼分别估为 32、30、18、30 层，檐高分别为 98.02、92.05、56.21、92.05 米。每幢与房源的对应关系、弧窗具体分布和设备间高度未由竣工图核实。

`dongjiaduHaiqiCourt` 包含高台和南北两部楼梯。`dongjiaduHaiqiGarden` 依据[原庭院方形绿篱](https://img1.soufunimg.com/viewimage/agents/2011_02/16/75/35/sh/houseinfo/405276415900/1400x1050.jpg?t=1)、[圆形树阵](https://img1.soufunimg.com/viewimage/agents/2009_07/23/sh/project/1248316276756_000/1400x1050.jpg?t=1)和[木廊](https://img1.soufunimg.com/viewimage/agents/2009_07/23/sh/project/1248316320760_000/1400x1050.jpg?t=1)组织铺装与花坛。停车廊、半开门闸及横竖两款铭牌归 `dongjiaduHaiqiGate`，依据[梁下管道](https://imgwcs2.soufunimg.com/viewimage/house/2019_07/19/7e3be2c3-a468-43e1-a023-3fc5d6be914d/1400x1050.jpg?t=1)、[车库出口](https://imgwcs2.soufunimg.com/viewimage/house/2019_07/19/8ebeb222-2567-4213-aa03-b0e20d86a430/1400x1050.jpg?t=1)、[石墙阴刻门牌](https://img1.soufunimg.com/viewimage/agents/2009_07/23/sh/project/1248316271355_000/1400x1050.jpg?t=1)和[林中竖匾](https://imgwcs2.soufunimg.com/viewimage/house/2019_07/19/b6de1f0b-e1ab-4a0d-82ae-d5f1d24675ca/1400x1050.jpg?t=1)重建。楼梯、车库和两款铭牌的确切位置为估计。车库只做到卷帘门。`dongjiaduHaiqiStreet` 按[入口灯杆和树篱](https://imgwcs2.soufunimg.com/viewimage/house/2019_07/19/97e18599-8326-487b-b16b-cbbc0f0b3851/1400x1050.jpg?t=1)、[水平栏杆](https://img1.soufunimg.com/viewimage/agents/2009_07/23/sh/project/1248316278098_000/1400x1050.jpg?t=1)补齐临街地面、57 株乔木及内侧围墙。沿中山南路的步道在停车廊转角收窄至约 1.69 米。

## 黄浦区第一中心小学

[新闻晨报](https://ep.shxwcb.com/2024/12/13/20241213-05-1_20241213010741.html)记录学校 2009 年迁入白渡路 128 号，占地 5,325 平方米。原作设计工作室的[项目图集](https://www.sohu.com/a/147190385_652964)中，[总图](https://img.mp.sohu.com/upload/20170608/5b274a44159e41a9b7971191c5c8c297_th.png)、[一层](https://img.mp.sohu.com/upload/20170608/5589971b99634a44b926c7d479b18206_th.png)和[四层](https://img.mp.sohu.com/upload/20170608/dc8d947ccb584e9ca501d2b7776a1a31_th.png)显示南北六层楼之间有两段三层连廊。两楼分别使用底图轮廓，檐口估高 24.21 米，屋顶机房最高约 26.66 米。南楼朝操场的一半底层架空，梁下约 4.12 米，西连廊底层也留出通道。东入口、南入口各七级踏步。

按[章明访谈](https://culture.ifeng.com/c/7fAm8mEcpll)和[院内照片](https://img.mp.sohu.com/upload/20170608/7860bddffad14cd6afb9a1b07e469a6d_th.png)，在 `dongjiaduHuangpuCourt` 中做礼堂上方的木剧场、七排看台和四个圆形天窗。两侧连廊用[带数字的彩色玻璃砖](https://img.mp.sohu.com/upload/20170608/9140aa2a874641118b770e5edb00d57d_th.png)。屋顶斜天窗与[灰色百叶](https://img.mp.sohu.com/upload/20170608/4ab69cf0bdf54a63a3b1a13d32fda7f4_th.png)依据实景。操场 `dongjiaduHuangpuField` 采用[建成后照片](https://img.mp.sohu.com/upload/20170608/74fa51bc3f7b4889ba94203fe4833b02_th.png)中的红色跑道，未沿用总图中的球场线。[校门铭牌](https://5b0988e595225.cdn.sohucs.com/images/20191205/1f32c065bac84d07a218dfb156bcfcd8.jpeg)、[升旗台和连廊](https://xxschool.oss-cn-shanghai.aliyuncs.com/k5llie7s2m0fmxhq7vlblyl5byiz)另组 `dongjiaduHuangpuEntry`。校徽、英文小字、栏杆间距、旗杆高度和行道树位置为估计。场内步行路径仅供体验。

## 申江新苑

[白渡路 188 弄 1 至 2 号](https://sh.dushiquan.net/xiaoqu/30818/)在黄浦一中心西侧。底图两楼均高 80 米，[太平洋房屋](https://www.taiwu.com/ershoufang/TWS2026101600170.html)列 18 层，[隔壁学校操场照片左侧](https://img.mp.sohu.com/upload/20170608/74fa51bc3f7b4889ba94203fe4833b02_th.png)可辨深色三层基座和浅色阳台。按 18 层的[西面](https://img1.soufunimg.com/viewimage/agents/2009_09/24/sh/project/1253780746564_000/1400x1050.jpg)和[圆弧阳台](https://img1.soufunimg.com/viewimage/agents/2009_09/24/sh/project/1253780955306_000/1400x1050.jpg)估算，檐口约 54.35 米，楼梯间最高约 58.49 米。两楼保留各自 T 形轮廓，窗框、空调架与后封阳台分布为近似。

按照[屋顶航片](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.4963154,31.2211595,121.4984275,31.2229741&bboxSR=4326&imageSR=3857&size=710,714&format=jpg&f=image)、[外郎家桥街围墙](https://img1.soufunimg.com/viewimage/agents/2009_09/24/sh/project/1253780743559_000/1400x1050.jpg)和[西侧横梁](https://img1.soufunimg.com/viewimage/agents/2009_09/24/sh/project/1253780954222_000/1400x1050.jpg)补建两栋绿顶附楼。将[刻字石墙](https://img1.soufunimg.com/viewimage/agents/2009_09/24/sh/project/1253780957756_000/1400x1050.jpg)、[门卫室](https://img1.soufunimg.com/viewimage/agents/2009_09/24/sh/project/1253780961918_000/1400x1050.jpg)、伸缩门和附楼并入 `dongjiaduShenjiangGate`。附楼用途、外墙开门位置、院内铺装和车位未据实测。`dongjiaduShenjiangYard` 保留三面出入口，配置 26 株树及沿街矮墙。

## 上海滩花园

[紫霞路 199 弄的楼栋资料](https://www.fang.com/xiaoqu/sh-1210082682/)与[项目早期调研](https://www.dcbbs.com/p-23483.html)提到的楼数口径有别。对照[小区俯拍](https://p7.itc.cn/images01/20220403/227466116b8647778107bd671a6dd8a1.jpeg)和实际占地，北排、东南排两栋相连的长楼各分作两座塔，连同中华路和紫霞路各两座，合计 8 座高层。原底图这 6 幅均以向外凸出的厨房、楼梯间和客厅分段，保留每处凹凸和两座南楼对缝处的实墙。

[南面全景](https://p8.itc.cn/images01/20220403/b20feaac66d844428d1f1a05165b187d.jpeg)可见南排一低一高、外侧有封闭阳台，两塔顶各架一组[玻璃顶架](https://p6.itc.cn/images01/20220403/2eb7957aafc1452a898e7298aab7ab14.jpeg)。[18 层](https://jiazaishanghai.com/index/houses/houses/detail/d/1058632)、[27 层](https://shanghai.anjuke.com/sale/huangpu-q-waitan/y4/)、[30 层](https://www.taiwu.com/zufang/TWZ2026111700232-1.html)和 [31 层](https://zu.fang.com/sh/chuzu/3_512893410_1.htm)房源能说明这个小区有多种层高。按照片的相对尺度，暂取南排西 18 层、东 27 层，中华路一对各 27 层，白渡路和东南两对各 31 层。檐口约 55.88、83.13 和 95.23 米。具体门牌与逐幢实高未经测绘确认。

[北立面](https://imgs.soufunimg.com/viewimage/house/2010_04/27/sh/1272368844324_000/1400x1050.jpg)和[侧立面](https://img1.soufunimg.com/viewimage/agents/2012_11/11/10/60/34/sh/houseinfo/000162891700/1400x1050.jpg)用于校准楼梯窗宽度、尽端小窗、底层门厅，另据[砖墙与窗台近照](https://img3.soufunimg.com/viewimage/agents/2013_11/21/M07/08/DB/wKgFqVKNfHGIds8vAAINgs4vkLEAAN13wNvQxUAAg2a010/1400x1050.jpg)补错层短窗、浅色横带和砖色竖框。[中庭低楼](https://img1.soufunimg.com/viewimage/agents2/2012_11/11/10/84/6/sh/houseinfo/000163515700/1400x1050.jpg)取六层，檐口约 19.45 米，屋顶局部机房至 22.58 米，南面分成左右两排阳台和中央楼梯窗，屋顶照照片留出两处小院、种植面和步石。

[小区介绍](https://www.sohu.com/a/535032304_121272415)和[建筑专题资料](https://m.dcbbs.com/p-58243.html)记有礼拜堂改建成会所的经过，未能找到门牌与 505646881 准确对应的证据。南侧这栋低楼依据[俯视照右下角](https://p7.itc.cn/images01/20220403/227466116b8647778107bd671a6dd8a1.jpeg)和本地轮廓复原斜向砖墙、侧窗、后退的楼顶平台和高低花池。用五层主楼、北面局部楼梯间和西南窄翼表现体量，檐口约 16.82 米，局部至 20.95 米。门廊和竖窗比例据现有资料推断，不挂建筑身份牌。

东侧 858839023 按[沿街俯视影像](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.4955062,31.2203510,121.4970824,31.2219679&bboxSR=4326&imageSR=3857&size=560,672&format=jpg&f=image)和旧底图还原两层附楼、灰色四坡屋顶和南侧短棚。影像里的球场是蓝色，较早的[中庭照片](https://img1.soufunimg.com/viewimage/agents2/2012_11/11/10/84/6/sh/houseinfo/000163515700/1400x1050.jpg)显示绿色。取蓝色球场、绿色外缘，球场内划线和网柱按 [ITF 场地规格](https://www.itftennis.com/media/7221/2025-rules-of-tennis-english.pdf#page=5)布置，西面留两处步行入口。照片下缘的小水池与木台置于低楼和球场之间，面积按照片估算。

`dongjiaduShanghaiTanPaths` 沿白渡路、毛家园路、外郎家桥街和紫霞路等街道留出人行道，对照[院内道路](https://p5.itc.cn/images01/20220403/8ca124299d5643a8870fbbdd3f50da6a.jpeg)补浅色缘石、红砖、灰石路面与横向排水篦。`dongjiaduShanghaiTanGrove` 和 `dongjiaduShanghaiTanEastGrove` 按[园路座椅](https://img3.soufunimg.com/viewimage/agents/2013_11/21/M04/08/DB/wKgFqVKNfGuIFd5ZAAK9H-9ZG2IAAN16AMjyg4AAr03594/1400x1050.jpg)、[草坪近照](https://img3.soufunimg.com/viewimage/agents/2013_11/21/M05/08/DB/wKgFqFKNfG-IRRoQAAKu0lrBcPQAAN15QBHfbEAAq7q737/1400x1050.jpg)与[俯视图](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.4940982,31.2200815,121.4973872,31.2224980&bboxSR=4326&imageSR=3857&size=1183,1017&format=jpg&f=image)布置 134 株乔木、28 张长椅、57 盏低位灯和树下种植带。树位、照明和园内支路走向按现有轮廓估算。

`dongjiaduShanghaiTanGates` 按[小区评测](https://m.anjuke.com/sh/fednr/3354/gonglue?is_title_transparent=1)提到的 5 个出入口，依据[白渡路北门](https://imgs.soufunimg.com/viewimage/house/2010_04/27/sh/1272368848094_000/1400x1050.jpg)和[车库近照](https://imgs.soufunimg.com/viewimage/house/2010_04/27/sh/1272368852022_000/1400x1050.jpg)做灰色钟亭、圆顶、石柱、黑铁门、车库入口拱窗、道闸和黄黑限高杆。四处地上门扇均向内收起。车库仅表现入口和遮棚内可见的部分。南侧与东面三处门柱样式据北门推定，牌面分别用白渡路 288 号与紫霞路 199 弄。

`dongjiaduShanghaiTanPool` 参考[俯拍](https://p7.itc.cn/images01/20220403/227466116b8647778107bd671a6dd8a1.jpeg)中两座灰顶亭和两段水面之间的窄水道，保留西南[红滑梯与石像](https://imgs.soufunimg.com/viewimage/house/2010_04/27/sh/1272368785175_000/1400x1050.jpg)、东北[短墙与花池](https://imgs.soufunimg.com/viewimage/house/2010_04/27/sh/1272368787360_000/1400x1050.jpg)和[池边扶梯、木躺椅](https://imgs.soufunimg.com/viewimage/house/2010_04/27/sh/1272368853065_000/1400x1050.jpg)。按可见范围估算池形和标高。池畔石板按水面轮廓挖空，南侧与东侧连接园路，西南亭从北侧登八级台阶。

`dongjiaduShanghaiTanGarden` 根据[石柱、下沉庭院与环形草带](https://img3.soufunimg.com/viewimage/agents/2013_11/21/M05/08/DB/wKgFqFKNfG6ITOGfAAJaXrG35t4AAN15QA6keYAAlp2531/1400x1050.jpg)、[侧面雕塑和红色双滑道](https://img1.soufunimg.com/viewimage/agents2/2012_11/11/10/99/9/sh/houseinfo/000163129100/1400x1050.jpg)、[正面鸟雕与红砖路](https://img3.soufunimg.com/viewimage/agents/2013_11/21/M00/08/DB/wKgFr1KNfG6IJ1_hAAL-D8l-cNgAAN14gG0XzgAAv4n294/1400x1050.jpg)塑造五根浅色花柱、铜色器皿、卵石、折翼鸟像和连排滑道。外圈比中央高约 0.44 米，内外各三级。环岛和[弯曲小径](https://img3.soufunimg.com/viewimage/agents/2013_11/21/M05/08/DB/wKgFqFKNfG-IRRoQAAKu0lrBcPQAAN15QBHfbEAAq7q737/1400x1050.jpg)补乔木 9 株、矮棕榈 4 株、木撑和 3 张长椅。上述方位、台阶、树种及具体数量按照片和场地推定。

## 外滩兰庭

复兴东路与白渡路之间的两幅地块在游戏底图中留空。根据[董家渡 2 号地块](https://www.zhaotoubiaowang.com/project/detail_for_754593.html)和[3 号地块](https://www.zhaotoubiaowang.com/project/detail_for_755203.html)的工程说明，西区在悦来街与如意街之间，东区在如意街与豆市街之间，各有两栋 29 层住宅、两处配套建筑和变电站。两区全部依附相邻地块 505636155，不撤销任何旧轮廓。用[总图](https://p4.itc.cn/images01/20220401/f8a822bb3a9147e0a8d12b0f15179ad0.jpeg)、[单体图](https://p6.itc.cn/images01/20220401/23a54db1730f45d8b7eb03e7307130e5.jpeg)、[公示图](https://p8.itc.cn/images01/20220401/46ac0d5aec094c37b74345607d713bdf.jpeg)和[航片](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.4950334,31.2216715,121.4984695,31.2241419&bboxSR=4326&imageSR=3857&size=1235,1039&format=jpg&f=image)估位。图纸出处见[2022 年项目介绍](https://www.sohu.com/a/534484561_121272415)。以如意街和白渡路交会处 X −213.6、Z 3464.2 为基准，地块横轴方位角 −0.395 弧度。四栋均取图上 99.95 米，首层和其余楼层分别按 5.013、3.265 米估算，其上为屋面设备及冠部。

| 组 | 位置 | 东经、北纬（估计） | 宽、深（米） |
| --- | --- | --- | --- |
| `dongjiaduLantingWestNorth` | 西区北栋 | 121.496069, 31.222727 | 58.44, 14.31 |
| `dongjiaduLantingWestSouth` | 西区南栋 | 121.495769, 31.222132 | 30.07, 13.82 |
| `dongjiaduLantingEastNorth` | 东区北栋 | 121.496894, 31.223080 | 30.31, 17.46 |
| `dongjiaduLantingEastSouth` | 东区南栋 | 121.497473, 31.222786 | 33.22, 17.46 |

[设计方 GOA](https://www.goa.com.cn/project/greentown-the-bund-garden)说明窗扇高度为 2.5 米。对照[北侧效果图](https://static.goa.com.cn/8cb5dc919c0045518b2ae64e1f152f8d.jpg)、[转角窗](https://static.goa.com.cn/a6595eac4b8f42a8805f2e928a97e94e.jpg)和[夜间航拍](https://static.goa.com.cn/070451fb3809455eb6ac0991917286c2.jpg)，四栋共用浅米色金属线脚、暗铜色腰线和顶部暖色灯带。西北栋双核心筒处合并长立面，其余三栋依各自开间改变竖肋、转角阳台长度和门厅朝向。[水院照片](https://static.goa.com.cn/f1f1fa3f4f0f48678bd5322c6b330f9b.jpg)可见石材包柱、金属檐口、低矮绿化及树岛。沿如意街的门牌参考[上海市东方公证处](https://www.sh-notary.org.cn/dfgzc/gzfw/yhgzfl/index_90.jhtml)公布的 3 号地块预售许可证、[对应地址](https://sh.focus.cn/loupan/110149124.html)和[楼盘列出的两组门牌](https://sh.jiwu.com/loupan/1528382.html)，暂取西 22 弄、东 55 弄。

每侧以 `dongjiaduLantingWest` 或 `dongjiaduLantingEast` 开头，后接 `Annex`（会所、变电站）、`Hall`（大堂与两段连廊）、`Paths`（外墙、三座门、院内外路面）、`Garden`（水院、绿地、树木）。[黄浦区绿化验收文件](https://www.shhuangpu.gov.cn/uploadfile/736a91b2-8148-4e83-bb4d-be2ca6f96031/%E9%AA%8C2.pdf#page=1)列西区地面绿化 3,483.1 平方米、屋顶绿化 368.14 平方米。模型地面绿地按 16 块分布，合计约 3,464 平方米，东区 14 块约 2,799 平方米。屋顶草坪参照航片中设备两侧的可见部分，无法确认其余屋顶绿化的具体位置。水池形状、树位、屋面设施、门墙、会所内外通道及照明均属近似复原。

## 中复大楼与悦来小区

复兴东路 248 号的中复大楼用[万仕行所列的 18 层](https://vanshidc.com/loupan/zhong-fu-building.html)。[另一份楼盘资料](https://shangban.cc/shanghai/buildings/zhong-fu-da-lou-2325)写 19 层。[复兴东路正面](https://cdn.vanshidc.com/wm/zhong-fu-building/exterior-01-wm.jpg)可分辨六层临街裙房和上部十二排窗，机房再上约 5.2 米，结构顶部估计 63.4 米。[中华路转角](https://cdn.vanshidc.com/wm/zhong-fu-building/exterior-03-wm.jpg)有窄窗、竖向管线、灰色横带和通信塔。[从东侧看](https://img1.soufunimg.com/viewimage/agents/2009_07/13/sh/project/1247448270363_000/1400x1050.jpg)中复大楼的主立面有五列窗、浅色竖肋和赭色窗下墙。两侧的幕墙与塔顶设备分别估计。

`dongjiaduZhongfuHotel` 依附 505636155，按原轮廓拐角接出北面和西面裙房，含复兴东路 260 号的[如家酒店](https://www.amap.com/place/B00156EE4U)、[悦来街一侧的院门和外楼梯](https://cdn.vanshidc.com/wm/zhong-fu-building/exterior-02-wm.jpg)。两块北立面招牌的字距、颜色及门柱位置据图估计。楼梯可从下面经过，未提供上楼入口。

白渡路北侧的悦来街 38 弄按[16 层房源记录](https://www.taiwu.com/ershoufang/TWS2026052400050.html)和[小区资料](https://www.fang.com/xiaoqu/sh-1210319632/)定高，屋面约 48.1 米。南侧保留六段退台，西边山墙参考[路口照片](https://cdn.vanshidc.com/wm/zhong-fu-building/exterior-04-wm.jpg)。窗笼、晾衣架、帆布雨篷、空调外机参考[南面全景](https://img1.soufunimg.com/viewimage/agents/2009_07/13/sh/project/1247448220224_000/1400x1050.jpg)与[窗台细节](https://img1.soufunimg.com/viewimage/agents/2009_07/13/sh/project/1247448213620_000/1400x1050.jpg)。`dongjiaduYuelaiShops` 依附 505636156，含底商、两端低楼和东面坡屋顶。良友金伴、[上海全华厨具](https://img1.soufunimg.com/viewimage/agents/2009_07/13/sh/project/1247448145565_000/1400x1050.jpg)、新亚食品、[美容美发](https://img1.soufunimg.com/viewimage/agents/2009_07/13/sh/project/1247448219363_000/1400x1050.jpg)沿用 2009 年 7 月的街景，今天的经营情况待核。字库缺字时缩为仍可读的招牌。

`dongjiaduYuelaiCourt` 使用两栋楼的地块。临街铺装、树池、停车架、院内绿化带和灯位参照[航片](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.4942978,31.2217254,121.4976709,31.2234142&bboxSR=4326&imageSR=3857&size=1232,722&format=jpg&f=image)与街景估计，行道树和地被用现有滨江植物材质。两端低楼和北面裙房的轮廓、楼层、门牌分布及内部通道属于近似复原。

## 福鑫大楼

[白渡路 258 弄](https://www.fang.com/xiaoqu/sh-1210012226/)小区的[楼层问答](https://sh.zu.anjuke.com/fangyuan/4891550615856129)和[房源资料](https://sh.5i5j.com/zufang/28470/)显示，1、2 号为 22 层塔楼，3、4 号为 7 层板楼。当地面轮廓仍一致时，本地 3D-GloBFP 高度表给出对应的 64.2、68.4 和 22.5 米，西塔的匹配有一定偏移。两座塔楼的檐口取 66.53 米，南侧长楼为 21.80 米。门牌与塔楼的东西顺序未确定。

[前排低楼上方的合照](https://img1.soufunimg.com/viewimage/agents2/2012_11/11/10/84/6/sh/houseinfo/000163515700/1400x1050.jpg)能看见灰色端墙的一、三层各有三扇拱窗，院内侧的弧窗、空调搁板和间隔数层的白腰线。双塔的上部朝两端留出露台。[小东门街道办公楼信息](https://jpg.zfcg.sh.gov.cn/sh-gov-open-doc/1108QZ/d7804181-a58c-48cf-8938-fc069d93cd57.pdf#page=20)记载白渡路 252 号的一至三层作为街道办公场地。模型按照片保留三层裙房和 505646886 的独立地面轮廓，连接楼的二、三层延伸到两侧山墙，底层不跨越原有窄缝。办公范围和入口细节按邻近地址与体量推断。 [两塔俯拍](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.4955903,31.2214918,121.4970614,31.2222734&bboxSR=4326&imageSR=3857&size=525,326&format=jpg&f=image)中的屋面中央为棕色多边形顶盖，暂按八边形矮顶和侧面设备表现。

[屋顶俯视照](https://p7.itc.cn/images01/20220403/227466116b8647778107bd671a6dd8a1.jpeg)里的南排偏东，西端有红色顶面和浅色格架，主体屋面覆盖蓝色方阵。按光伏板形态表现方阵，早期照片中屋顶还是浅灰色。楼下采用向院内的两个入口，朝毛家园路一侧按旧照做白边折角阳台、深色栏板和外置空调。

`dongjiaduFuxinYard` 依附上面四幅地块。沿三条街保留人行道，外郎家桥街入口横穿内院到西侧车棚。按[小东门街道办公场地资料](https://jpg.zfcg.sh.gov.cn/sh-gov-open-doc/1108QZ/d7804181-a58c-48cf-8938-fc069d93cd57.pdf#page=20)的数量分两排划出八个室外机动车位，在旧照中长棚位置布置二十个单车位。车位细分、照明和门牌墙位置属于推定。入口采用白渡路 258 弄，旧字库缺少楼名时仍可辨认地址。

## 黄浦湾

按[金盘网建筑师资料](https://www.kinpan.com/Detail/Index/2015072211045919307810e753936ac)中的[临江面](https://img.kinpan.com/Files/design/2015072211045919307810e753936ac/FocusImg2.jpg)、[沿路山墙](https://img.kinpan.com/Files/design/2015072211045919307810e753936ac/FocusImg3.jpg)和[日景照片](https://img.kinpan.com/Files/design/2015072211045919307810e753936ac/FocusImg4.jpg)复原一期弧面、两端浅色转折、通长栏板、竖向凹口和屋顶格栅。两栋楼各用底图的八个转折点控制弧线，入口相对。楼层记录和角度受限的照片分开校对，具体层高、门廊和屋顶设备为估算。

按[分栋航拍](https://p6.itc.cn/q_70/images03/20230215/c0cc210504364461ae830f718e5512e0.jpeg)和[销售平面](https://p0.itc.cn/q_70/images03/20230215/2635da93d2bc41d28dc233b958bf787b.jpeg)定位楼号。1、2 号楼的销售层标为 27、28 层，[上海公拍网标的资料](https://www.gpai.net/sf/Catelog.do?Web_Auction_ID=864)与之有出入。本版按外立面分格做首层与上方 23 排，屋顶机房最高约 87 米。3、4、6 号楼取 22 层，5 号楼取 21 层，参考[沿街实景](https://www.toshiba-airconditioning.com.cn/upload/case/61d69409411cb.jpg)区分错列玻璃、朝南凹阳台和格栅。7 号楼按[房源楼层记录](https://www.fang.com/houses/esf_16415_sh/c23000-d20/)取 29 层，含屋顶设备高约 99 米。与南园相邻低楼 1318376926 在原数据估高 72.8 米，按[南入口望向江边](https://5b0988e595225.cdn.sohucs.com/images/20200103/bab4782a63ff4f45a7965b5df0881f41.jpeg)中的坡顶、立面层数改为约 12.7 米。东侧椭圆落客檐与 7 号楼之间留有通道。

依据[李焱《时代建筑》2019 年第 6 期](https://www.sohu.com/a/364541568_681890)中的[总平面](https://5b0988e595225.cdn.sohucs.com/images/20200103/7ed738ad382b46abb5a484d2cb8bf4ad.jpeg)和[保护评估表](https://5b0988e595225.cdn.sohucs.com/images/20200103/3d8385e036c9421ea4212a28c479db05.jpeg)，将南端的善德堂谢宅、东北端的马头墙小楼与中部的保留院落分开。东北小楼原址在文中分别标作中山南路 500 弄和 550 弄，未另作门牌。中部 `dongjiaduBayCourt` 无原建筑轮廓，按[场地影像](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214244/439088)和现有红线估计位置。沈宅按迁移后朝南布局复现前后两进，参照华建集团的[平面测绘](https://5b0988e595225.cdn.sohucs.com/images/20200103/8789433a781a488bbd6a82a535f2768b.png)及[立面测绘](https://5b0988e595225.cdn.sohucs.com/images/20200103/7efef07ee6a4482ca0c280ca48a02665.png)做内院砖拱、木廊、门楼。陆宅取[保护档案](https://www.sohu.com/a/418001655_805742)记载北楼占地 242.52 平方米和高度 12.7 米，按[清水砖近景](https://p0.itc.cn/q_70/images03/20200913/70235fc5af984086a8f000b54381870d.png)处理北面砖券、红砖腰线，南面三层柱廊。其间以仿吉安里石库门衔接。里弄分户、色彩、院内构件和新建建筑高度为近似。

黄浦湾地坪 `dongjiaduBayGarden` 和入口 `dongjiaduBayGates` 沿原街道中心线下接外滩九里与老码头。按[新码头街照片](https://img.kinpan.com/Files/design/2015072211045919307810e753936ac/FocusImg3.jpg)的浅色院墙、[王家码头路出入口](https://image.thepaper.cn/depository/image/13/890/147.jpg)的深色照壁与钢格栅、[门内倒影池](https://image.thepaper.cn/depository/image/13/890/153.jpg)布置南北两侧。东侧公共绿地的双弯池岸、暖色短灯、石树池和木桥参考[设计团队的水边实景](https://5b0988e595225.cdn.sohucs.com/images/20200103/3f2cabd5bd854daabdd8f1bf57b1af84.jpeg)与[北岸航片](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214244/439091)。西端按[转角平台航片](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214245/439090)布置座位。池岸形状、步道宽度、桥面高度、树种、户外家具和灯位为估计。场景内路线用于游览，未核实现实小区的通行权限。

## 董家渡 10 号地块

[泛海控股的项目介绍](https://www.fhkg.com/webpage/ch/cms/industrial/infor_gk.shtml)和[上海市绿色建筑协会的效果图](https://www.shgbc.org/xiangmujijin/202005081614197048.html)用于确定中华路以东、王家码头路以北的住宅和两栋沿街商住楼。[融创项目介绍](https://www.sunac.com.cn/mobile/product.aspx?pid=652&type=14)将外滩壹号院定位在中华路 518 弄。这里使用一期范围，与王家码头路南侧的后续开发分开。住宅层数依据[招标摘要](https://www.zhaotoubiaowang.com/project/0-107003-121016-1243-4.html)的 18 至 22 层范围和[俯视图](https://www.fanghuitong.cn/uploads/allimg/190529/3-1Z529231538.png)估计。西南、东南两栋暂按 22、20 层，中间两栋均 22 层，西北、东北两栋分别 18、20 层，尚未核实逐栋楼号。上层约 3.2 米参考[户型介绍](https://www.fanghuitong.cn/loupan/616.html)，首层约 4.55 米。

住宅北面突出双核心筒，南面按[立面正视](https://imgwcs2.soufunimg.com/viewimage/house/2019_04/05/f16ba0ca-75ad-4f65-bd7b-e49155c76c16/1400x1050.jpg)分隔凹阳台和排列紧密的窗洞。低层凸起的齿饰参考[实景照片](https://www.sunac.com.cn/upload/img/2019-07-16/d487a0a8-ccf4-40f4-886a-387bf8da7347.jpg)。山墙、门厅和各翼顶部按[庭院照片](https://imgwcs2.soufunimg.com/viewimage/house/2019_04/05/f9632059-62c4-4717-a91e-465b6685bc9a/1400x1050.jpg)和[航片](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.4934992,31.2183118,121.4971980,31.2209529&bboxSR=4326&imageSR=3857&size=1317,1100&format=jpg&f=image)估计。门头英文字样为近似布置，屋顶栏板、风机、检修梯和管线未实测。

[中华路 518 号](https://www.amap.com/place/B0G1HCMIZ0)的外滩壹号汇分为南面五层商业楼和北面四层商业及十一层住宅。北楼塔楼所在端和南楼天窗位置对照[沿街航片](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=121.4936778,31.2185903,121.4952646,31.2209079&bboxSR=4326&imageSR=3857&size=538,919&format=jpg&f=image)。入口、灯箱、悬挑雨棚、石墙和转角喷泉参考[开业实拍](https://img3.winshang.com/Upload/member/header/2021/11/27/132824913291655979.jpg)与[面向内院的立面](https://imgwcs2.soufunimg.com/viewimage/house/2019_04/05/60c4231c-cf54-47a5-9d32-9593a6141b52/1400x1050.jpg)。KAWA、930 等名称参考[开业名单](https://m.winshang.com/news693814.html)，MANNER 参考[门店位置](https://coffeemap.city/shop/manner-coffee-rong-chuang-wai-tan-yi-hao-hui)，图案由几何线条重画。具体铺位和当前营业情况待核。

`dongjiaduSinoPromenade` 依附两栋商业楼，补中华路人行道、转角水池、导视牌、铺地、树池及北侧公园。入口位置对照 [Kmchang28 拍摄的小南门站 1 号口](https://commons.wikimedia.org/wiki/File%3AExit_1_of_Xiaonanmen_Station_in_Shanghai_2025.jpg)。照片标注的东经 121.494544°、北纬 31.218808°和约 1° 朝向换算到游戏约为 X −433.57、Z 3850.76，面向北。在商业楼南面开出宽约 5.46 米、深约 6.53 米的门洞，场景只开放至平台栏杆。南面和西面各一条坡道，沿墙五步台阶。台阶、栏杆与站口净空尺寸均为近似值，未建地下站厅。

## 花衣街与王家嘴角街

花衣街 12 号尚文中学沿用教学楼的实测轮廓。按黄浦区公开的[校舍建筑表和外墙照片](https://www.shhuangpu.gov.cn/uploadfile/4a0fc32a-ce82-41f2-aad4-7f1a4edc709a/%E5%B0%9A%E6%96%87%E4%B8%AD%E5%AD%A6%E8%83%BD%E6%BA%90%E5%AE%A1%E8%AE%A1%E6%8A%A5%E5%91%8A.pdf#page=9)布置六层主楼、两层礼堂和一层门房。主楼采用[审计报告第 40 页](https://www.shhuangpu.gov.cn/uploadfile/4a0fc32a-ce82-41f2-aad4-7f1a4edc709a/%E5%B0%9A%E6%96%87%E4%B8%AD%E5%AD%A6%E8%83%BD%E6%BA%90%E5%AE%A1%E8%AE%A1%E6%8A%A5%E5%91%8A.pdf#page=40)的 20 米高度，保留东端竖题校名、弧形砖矮墙和北立面的挑窗、铝框及露台。礼堂与门房的体量分别按 466 和 99 平方米总建筑面积推算，屋面设备和楼层细部按照片估计。

南侧首层走廊、红色跑道、三片短球场与六副蓝色球架依据[从黄浦湾向北的照片](https://image.thepaper.cn/depository/image/13/890/388.jpg)和[场地航片](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214244/439088)。`dongjiaduShangwenField` 与主楼同地块。绿化、场线、柱距和门口布置为估计。通行仅为场景内游览用途。

王家嘴角街北楼按[文汇报的路口记录](https://wenhui.whb.cn/third/zaker/201711/03/373632.html)及[外墙近景](https://wenhui.whb.cn/u/cms/www/202010/0301252717t9.jpg)定位，保留三层、斜切角米白墙面和两层外挑铁栏。建筑高度依窗间距估为 18.77 米。南楼据[航片](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214244/439087)做并列的两块深色屋面。附近有[15 号办事点](https://english.shanghai.gov.cn/en-BusinessEnvironmentHuangpu/20260724/ff39714354184a40985ab6227b0fbac3.html)和[21 号一二层工程](https://qccdata.qichacha.com/tenderV2Attach/3ffbd0bcacb8e77974501ab2fde60a9a.pdf#page=4)。南楼按两层办公立面推定，保留原 12 米轮廓高度。具体门牌与轮廓未一一核对，入口朝向及花坛为估计。

## 中山南路人保大厦与外滩潮方

[中国人保采购公告](https://ec.picc.com/cms/default/webfile/4ywgg5/20240925/1023600141950517248.html)将旧楼定位在中山南路 700 号，[中民投公布的地块范围](https://www.cm-inv.com/cn/companyNews/915.htm)明确将其排除在新开发楼群之外。按[《再走董家渡路》里的沿街近照和工地回望](https://www.meipian.cn/3ckd5dog)取 17 层、浅粉色石墙、顶部折角红字、拱窗鼓座和带棱线的铜色穹顶。[董家渡滨江照片](https://imagecloud.thepaper.cn/thepaper/image/268/51/728.jpg)再次确认它位于深色总部楼南侧。屋檐、穹顶和顶杆估高分别约 58、75 和 80 米。西侧后楼按原 35.5 米估高近似，未确认产权和开窗细节，未加机构题字。

[项目发布资料](https://www.thepaper.cn/newsDetail_forward_13435099)和[项目分期航拍](https://m.winshang.com/news729911.html)将中山南路西侧最临江的三栋楼定位为一期「外滩潮方 CIAO PLAZA」，与二期 GLBC MALL 分开。按[上观新闻现场报道](https://www.jfdaily.com.cn/wx/detail.do?id=626469)的[南面夜景](https://images.shobserver.com/img/2023/6/27/b75a91b0f43f4bfe8265da365b2adb17.jpg)和[内部连廊](https://images.shobserver.com/img/2023/6/27/c1be22e0d50b4dda8d3c85be2a7c10c7.jpg)，南侧约 25 米，两座北楼约 18 米，包括屋顶竖片和设备。沿[西北楼南端的人行线](https://www.openstreetmap.org/way/1501426668)将首层店面收进约 5.6 米。上部两座连廊按[街坊航拍](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107124/219546)估算落位，栏板改用简化菱形。庭院遮阳伞、花箱、招牌和商户开口为示意。保留地面公共通道，未开挖下沉广场，未接管跨中山南路的董家渡花桥。

## 赖义码头街至会馆码头街

[伦达金融大厦的地址和高度](https://finance.sina.cn/2024-07-18/detail-incepxfy8709779.d.html)与[楼层说明](https://www.taolouwang.cn/news/3317/)对应外马路 974 号，亦称三盛宏业大厦。地上 18 层，地下 2 层，外观高度取 81 米。参照[转角全景](https://meizi-chao-pub.8531.cn/1815312201994858498_720px.jpg?height=960&width=720)、[第一财经的沿街照片](https://img.yicaiglobal.com/src/image/2024/07/60801738445509.jpg)和[江面航拍](https://img3.winshangdata.com/api/server-file/file/access?fileKey=20241218191718402.png)，主入口朝外马路，上部玻璃外凸的圆弧正对赖义码头街路口。临街铭牌用门牌号指示位置。

赖义码头街口参照[鸟瞰图近端的白球屋顶](https://img3.winshangdata.com/api/server-file/file/access?fileKey=20241218191718402.png)和[转角全景右侧的石质山墙](https://meizi-chao-pub.8531.cn/1815312201994858498_720px.jpg?height=960&width=720)，按临江面约九排窗及弧形屋盖建模，球顶离地约 40 米。按[后楼屋面影像](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214252/439094)和底图估算北、南两座后楼的檐高分别为 12.6、22.4 米。使用单位未确认。

[谷泰滨江大厦的楼层记录](https://m.leju.com/sh/house/41364/)和[租赁资料](https://www.gutaibinjiang.cn/)均列地上 26 层。按[白色塔身及镂空尖顶](https://www.gutaibinjiang.cn/images/0loupantu/w1.jpg)、[旋转门入口](https://www.gutaibinjiang.cn/images/0loupantu/r1.jpg)和[地面西侧转角](https://imgs.soufunimg.com/viewimage/house/2010_07/20/sh/1279611597894_000/1400x933.jpg?t=1)建模。三个重叠轮廓为同一栋楼的上下分段，东西转角各有退台。按 OSM 保留三段标高，将两个标准层折合一个挑高大堂。尖顶钢构最高约 104 米，按照片比例估计。

中山南路 969 号[二层平面和宗地图第 2 至 3 页](https://imgcdn.gpai.net/upload/courtfile/2025-12/202512101539016925.pdf#page=2)及[院内照片](https://imgcdn.gpai.net/upload/courtfile/2025-12/202512101538548739.jpg)确认，东侧五层裙房连接谷泰主楼。按共用墙线拼接，取消原先低层接缝内的窗柱。[临江侧照片](https://imgcdn.gpai.net/upload/courtfile/2025-12/202512101538521543.jpg)及[屋顶影像](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214254/439094)用于复核弧形坡道、花槽、圆角石墙和错台。裙房檐口取 19.2 米，坡道高差取 1.83 米。坡道宽和坡度为近似值。

同一张宗地图（2010 年）标明南侧旧楼六层。[2025 年临街照片左侧](https://imgcdn.gpai.net/upload/courtfile/2025-12/202512101538521543.jpg)为深色竖框玻璃立面和退台机房。新楼层数未见测绘资料，按照片和原六层数取檐高 24.56 米，机房顶约 27.86 米。原底图西端侵入[支路末端](https://www.openstreetmap.org/way/580765488)约 0.17 米，西墙向内移 1.32 米，保留东侧临江面位置。[南外滩金融中心规划公示](https://ghzyj.sh.gov.cn/nw2268/20230908/22fd6717cadb417085e5959ef0134d58.html)仅用于核对更南侧的开发边界。

按[伦达西南角的街拍](https://imgwcs3.soufunimg.com/open/2024_07/18/article/6ee080c3-f09c-4b79-8d12-86a458cf8146.jpg)区分靠院墙的设备井、中央两列窄窗和顶部两层的弧形窗。`dongjiaduWaimaFront` 在[外马路](https://www.openstreetmap.org/way/1298040473)西侧分三段，避让[会馆码头街](https://www.openstreetmap.org/way/117575165)和[赖义码头街](https://www.openstreetmap.org/way/604428868)路口。三根旗杆、深色花坛、路灯和门廊石象依据转角照片，较远一侧石象按对称布置。谷泰东侧六级圆角石阶按临江照片估高。车位线、树池、庭院铺装的布局为示意。

## 临水步道与花园

北段 `dongjiaduWarehouseQuay` 在 [781769196 沿水步道](https://www.openstreetmap.org/way/781769196) 及 [257425041 商铺前步道](https://www.openstreetmap.org/way/257425041) 上分设石材步行带。按[五库改造报道](https://www.thepaper.cn/newsDetail_forward_1926361)、[一库](https://imagecloud.thepaper.cn/thepaper/image/268/51/727.jpg)、[三至五库](https://imagecloud.thepaper.cn/thepaper/image/268/51/728.jpg)与[花坛和环灯近照](https://images.shobserver.com/news/news/2018/5/2/39ab85ed-fa59-434e-bbea-96502dcb2387.jpg)布置 18 组长圆花坛和座椅。近水侧压低种植高度，行道树靠仓库。北端止于 Z = 3490 米，南端止于 [870468702 花桥](https://www.openstreetmap.org/way/870468702)北侧坡脚，保留原桥面和两端坡度。

南段 `dongjiaduSouthQuay` 沿 [870468703 滨江步道](https://www.openstreetmap.org/way/870468703) 从花桥南侧延伸到多稼路以南，按[会馆码头街附近](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107127/219547)、[北侧](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107126/219547)、[中段](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107128/219546)和[南端](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107129/219546)航片辨认四处月牙形棚。支架分列接入通道两侧，棚顶曲率、座椅、灯具和绿化为近似。护岸在 (202.4, 4719)、步道在 (188.5, 4720.1)、外马路底板在 (169.5, 4719) 接半淞园。两段都保留原始路面与水域，街口底板铺至对侧路缘下方。步行带宽 6.4 米，栏杆原点以上高 1.29 米。

## 近景复核

步行路线在黄浦江场景 X、Z 平面上标注，Y 为镜头高度。通行以建筑首层实体为准，水面、街道和现有行走碰撞规则由主体场景管理。

| 位置 | 镜头 X、Y、Z | 目标 X、Y、Z | 垂直视角 | 建议步行路径 X、Z |
| --- | --- | --- | ---: | --- |
| 老码头石库门 | 232.56, 1.2, 3533.4 | 203.9, 4.07, 3542.55 | 33.3° | (230.6, 3528) → (232.56, 3533.4) → (236.05, 3543.3) |
| 老码头外马路门楼 | 251.11, 1.2, 3505.23 | 240.77, 4.87, 3509.88 | 66° | (251.11, 3505.23) → (227.98, 3515.58) |
| 老码头 10B | 163.711, 1.215, 3597.16 | 192.41, 3.745, 3589.47 | 34° | (163.711, 3597.16) → (178.8, 3591.9) → (187.2, 3601.7) → (217.6, 3592.6) → (243.9, 3585.475) |
| 老码头北楼外梯 | 210.239, 1.222, 3511.788 | 195.333, 5.395, 3515.575 | 51° | (210.239, 3511.788) → (195.333, 3515.575) → (193.462, 3516.05) → (193.164, 3514.876) |
| 北楼二层门廊 | 195.332, 5.9, 3515.575 | 193.035, 5.701, 3514.369 | 61° | 上一条路线的最后两段 |
| 老码头广场俯瞰 | 306.2, 62.17, 3504.11 | 216.322, 2.056, 3572.814 | 42° | 空中机位 |
| 复兴三库滨江通廊 | 387.3, 1.2, 3730.8 | 369.81, 5.84, 3748 | 55.1° | (384.3, 3741.5) → (357.7, 3750.2) → (339.61, 3756.12) |
| 复兴三库穿行 | 384.3, 1.2, 3741.5 | 357.7, 2.1, 3750.2 | 37° | 同上 |
| 外马路 574 号 | 327.36, 1.28, 3719.17 | 312.55, 8.77, 3706.15 | 64° | 仓库东南角 |
| 木行码头街入口 | 327.75, 1.17, 3752.57 | 307, 1.83, 3759.75 | 63° | 木花箱与石牌 |
| 竹行码头街入口 | 344.42, 1.17, 3804.81 | 315.46, 1.27, 3807.02 | 56° | (343.07, 3804.14) → (321.29, 3806.05) → (298.21, 3809.65) → (271.96, 3810.85) |
| 中山南路 699 号 | 326.48, 1.24, 4045.95 | 340.22, 3.19, 4039.55 | 47° | 公义码头街北侧 |
| 人保大厦门廊 | 277, 1.24, 4001 | 252.76, 3.57, 4012.8 | 30° | (271.4, 3998.2) → (277, 4016) |
| 外滩潮方内街 | 271, 1.2, 4099 | 224.7, 5.72, 4092 | 35° | (262, 4099) → (225, 4099) → (203, 4098) |
| 外马路伦达入口 | 355.6, 1.2, 4376.7 | 329.73, 3.79, 4368.06 | 28° | (374.8, 4341.7) → (364.7, 4360.2) → (355.6, 4376.7) → (347.7, 4393.8) → (343.7, 4412.9) → (339.5, 4422.8) |
| 谷泰旋转门 | 201.5, 1.2, 4390.7 | 211.35, 2.73, 4398.6 | 39° | (213.8, 4380.6) → (201.5, 4390.7) → (189.7, 4402.2) |
| 谷泰东裙房和坡道 | 305.2, 1.32, 4428.36 | 278.24, 8.03, 4418.67 | 50° | 沿东侧坡道中心线向西北上坡 |
| 谷泰东侧石阶 | 312.66, 1.21, 4427.26 | 289.61, 3.24, 4422.51 | 52° | (308.67, 4436.68) → (304.69, 4432.11) → (283.07, 4416.98) |
| 伦达石象 | 338.11, 1.54, 4362.77 | 334.76, 1.52, 4365.12 | 33° | (287.7, 4477.45) → (312.09, 4422.05) → (318.61, 4407.27) → (351.11, 4339.17) → (364.48, 4308.03) |
| 外滩九里铁门 | 19.35, 1.244, 3519.83 | 22.4, 3.2, 3543.1 | 44° | 沿左右两个门洞中线向南 |
| 外滩九里池畔 | 12.3, 2.41, 3557.4 | 23.1, 1.12, 3578 | 44° | 由门洞向南至池边 |
| 九里临江面 | 467, 56, 3634 | 32, 45, 3587 | 25.5° | 空中机位 |
| 海琪园北门 | 38.178, 1.267, 3379.933 | 20.971, 1.818, 3387.543 | 51° | (30.806, 3382.709) → (12.156, 3390.953) → (12.351, 3393.057) |
| 海琪园车库 | 28, 1.3, 3393 | 29, 2, 3403.119 | 56° | (27.145, 3392.74) → (27.145, 3410.834) |
| 海琪园南门 | 5, 1.211, 3525.015 | 1.01, 3.67, 3491.143 | 47° | (1.021, 3516) → (1.021, 3482.33) → (12.351, 3415.82) → (12.351, 3393.057) |
| 海琪园西廊 | -14.953, 6.468, 3470.55 | -33.741, 6.34, 3470.74 | 46° | 高台向西沿 Z = 3470.65，经过木廊 |
| 一中心小学高台 | -112.51, 6.22, 3466.938 | -112.93, 7.68, 3485.217 | 55° | 看台和连廊 |
| 一中心小学校门 | -77.248, 1.289, 3470.637 | -84.212, 1.651, 3485.728 | 49° | (-81.452, 3471.298) → (-92.468, 3474.587) |
| 一中心小学操场 | -108, 8.51, 3546.23 | -109, 10.761, 3501 | 44° | 架空层 (-135.328, 3502.933) → (-86.374, 3500.809) |
| 申江新苑北门 | -190.817, 1.261, 3444.097 | -184.019, 1.419, 3458.412 | 42° | (-186.523, 3456.482) → (-183.718, 3462.536) → (-180.166, 3470.443) → (-177.459, 3474.81) → (-177.94, 3498.012) → (-176.671, 3516.277) → (-176.263, 3534.431) → (-176.057, 3548.006) |
| 申江新苑西廊 | -219.273, 1.299, 3497.742 | -190.358, 8.431, 3498.19 | 55° | (-208.553, 3499.122) → (-202.004, 3498.781) → (-180.812, 3498.06) → (-177.944, 3498.901) |
| 上海滩花园南排 | -357.43, 4.365, 3668.935 | -359.443, 33.312, 3620.52 | 72° | 紫霞路向北 |
| 上海滩花园中庭 | -280.841, 39.85, 3618.754 | -282.241, 13.072, 3581.145 | 44° | 看中庭低楼和屋顶小院 |
| 上海滩花园低楼南门 | -293.819, 3.488, 3656.315 | -305.554, 8.737, 3631.861 | 54° | 沙场路向西北 |
| 上海滩花园球场 | -259, 1.26, 3597.624 | -244.631, 1.046, 3599.645 | 62° | 西侧北入口 |
| 上海滩花园北门 | -381.627, 1.177, 3506.807 | -384.221, 1.998, 3523.284 | 52° | 对街看钟亭和车库 |
| 上海滩花园北门钟亭 | -375.077, 1.177, 3516.711 | -375.786, 2.144, 3524.693 | 46° | 向南看岗亭与偏门 |
| 上海滩花园滑梯 | -431.352, 1.231, 3574.257 | -443.811, 1.497, 3571.575 | 48° | 东岸向西看小亭和滑梯 |
| 上海滩花园池畔 | -422.262, 1.17, 3558.893 | -434.433, 1.21, 3565.028 | 49° | 看池壁、棕榈和花池 |
| 上海滩花园登亭 | -445.057, 1.187, 3562.363 | -446.757, 1.522, 3569.337 | 48° | 自北向南看西南亭台阶 |
| 上海滩花园鸟雕 | -388.691, 1.378, 3576.627 | -392.867, 1.665, 3573.59 | 43° | 看鸟翼斜纹和后掠冠羽 |
| 上海滩花园下沉庭院 | -388.218, 1.464, 3568.764 | -397.404, .998, 3566.674 | 54° | 看石柱和环形草带 |
| 上海滩花园双滑道 | -394.05, 1.195, 3567.882 | -390.21, 1.338, 3562.239 | 54° | 向东北看台阶和滑道 |
| 外滩壹号院北面 | -372, 1.26, 3787 | -375, 14.85, 3811 | 61° | 双核心筒、凹阳台、齿饰 |
| 外滩壹号汇转角 | -470, 1.12, 3855 | -455, 2.73, 3833 | 65° | 喷泉、沿街门头和坡道 |
| 小南门站 1 号口 | -433.57, 1.18, 3850.76 | -433.23, 2.65, 3834.89 | 41° | 对照实拍核站口和雨棚 |
| 外滩兰庭如意街西门 | -233.73, 1.13, 3416.62 | -243.37, 1.9, 3422.22 | 66° | 地址牌、两侧墙灯和通廊 |
| 外滩兰庭东区水院 | -203.49, 1.19, 3392.67 | -215.58, 1.39, 3393.93 | 61° | 树岛、石质池岸、柱廊 |
| 外滩兰庭白渡路 | -197.11, 64, 3498.93 | -237.37, 1.74, 3420.31 | 73° | 绿化屋顶、两侧入园口和四栋塔楼 |
| 中复大楼与裙房 | -423, 2, 3384 | -390, 21, 3427 | 64° | 西北侧看通信塔、酒店招牌 |
| 中复大楼东门 | -357, 1.1, 3433 | -365, 1.8, 3434 | 71° | 伸缩门、钢楼梯和门柱 |
| 悦来小区 | -380, 1.2, 3508 | -389, 9, 3495 | 70° | 南面阶梯窗和白渡路店面 |
| 悦来街内院 | -386, 1.2, 3467.2 | -410, 4.1, 3460 | 69° | 住宅入口、停车区和内院 |
| 福鑫大楼 | -301.68, 8.72, 3539.97 | -285.85, 7.43, 3528.78 | 59° | 西侧拱窗 |
| 福鑫大楼南排 | -240.17, 10.553, 3578.992 | -240.164, 10.748, 3552.426 | 57° | 朝北看七层折窗 |
| 福鑫大楼东院 | -210.443, 1.17, 3525.879 | -249.772, 3.717, 3527.717 | 65° | 外郎家桥街向西 |
| 白渡路 258 弄 | -295.775, 1.17, 3503.989 | -293.326, .737, 3512.116 | 45° | 白渡路南沿 |
| 黄浦湾一期 | 183.182, 17.813, 3794.782 | 46.119, 40.26, 3743.834 | 49° | 中山南路上方 |
| 黄浦湾西面 | -267.427, 19.113, 3857.18 | -167.213, 35.33, 3813.51 | 57° | 王家嘴角街西侧空中 |
| 七号楼椭圆门廊 | 127.213, 1.219, 3884.287 | 124.967, 4.285, 3867.172 | 47° | (131.412, 3885.260) → (121.533, 3848.567) → (128.82, 3843.027) |
| 沈宅 | -35.1, 1.22, 3839 | -38.925, 4.433, 3827 | 58° | (-134, 3823) → (-57, 3829) → (-40, 3835) → (-10, 3839) |
| 陆宅 | -93.05, 1.22, 3797 | -95.12, 5.62, 3783 | 57° | (-134, 3785.507) → (-102, 3786.046) → (-73.8, 3785.095) → (-29.314, 3784.721) → (-6.482, 3784.282) |
| 黄浦湾南门 | -13.213, 1.252, 3893.36 | -29.812, 2.411, 3884.06 | 34° | (-47, 3894) → (-48, 3885) → (-48, 3876) → (-46, 3866) → (-43, 3862.8) → (-43, 3847) → (-43, 3836) → (-38.525, 3832) |
| 门内倒影池 | -31.241, 1.217, 3876.211 | -37.614, 3.16, 3833.12 | 41° | 在门内东西向穿越，沿照壁北面约 3 米 |
| 黄浦湾池岸 | 115.36, 1.93, 3754.72 | 96.7, 2.945, 3783.68 | 43° | 水上空中机位。另经 (130.6, 3799.1) → (78.717, 3780.511) 过桥 |
| 尚文中学东立面 | -8.18, 1.221, 3692.46 | -30.87, 9.725, 3707.67 | 48° | 花衣街 |
| 运动场 | -59.138, 16.37, 3781.13 | -81.162, 8.517, 3726.44 | 51° | 校园南侧空中 |
| 教学楼外廊 | -34.322, 1.153, 3716.585 | -83.39, 1.458, 3722.77 | 67° | (-31.227, 3716.169) → (-136.475, 3728.775) |
| 王家嘴角街斜角楼 | -206.4, 1.364, 3691.28 | -192.57, 8.461, 3703.522 | 56° | (-204, 3684.6) → (-199.71, 3705.1) → (-199.89, 3711.2) → (-198.321, 3725.78) → (-199.348, 3748.4) → (-199.42, 3757.31) |
| 会馆码头街南楼 | 319.2, 1.3, 4453.9 | 282.3, 9.81, 4456.68 | 44° | (339.5, 4422.8) → (329.7, 4438.8) → (319.2, 4453.9) |
| 赖义码头街弧棚 | 382.4, 2.4, 4356.2 | 368, 2.2, 4339.34 | 53° | 见外马路伦达入口 |
| 五库花坛 | 391.6, 1.17, 3739 | 414.1, 1.9, 3783.6 | 54° | 沿 781769196 及横向坡道 257425045 |
| 伦达、谷泰和南浦大桥北岸 | 525, 68, 4401 | 277, 34, 4384 | 36° | 空中机位 |

[复兴一库北端步行带](https://www.openstreetmap.org/way/257425041)和外滩潮方西北楼南端的上空挑出部分最低标高分别为 4.36 和 5.14 米，均相对于各组原点。与底图中心线比较时扣除路宽的一半，跳过低于 0.135 米的铺装、弧棚和上述挑出部分，检测首层三角面与机动车道边缘、人行带边缘的最小水平距离分别约为 0.30 和 0.34 米。该检查只涵盖表中的模型和底图道路线，完整游戏中的通行情况需要另行核对。

[通行范围](../../../core/packages/client/app/%5Blang%5D/space/space-shanghai-banks31-dongjiadu-plan.ts)跟随宿主模型激活，复兴五库中部保留 7.98 米宽通行带，老码头入口保留约 6.42 米，另开放一库北端和潮方西北楼檐下。侧墙与天花板仍限制摄影机，车辆沿用原建筑边界。片区内以 `ShanghaiTerrain.walk` 按不超过 0.18 米分步，复兴三库 47 米全线 262 步和外马路门楼 25.3 米全线 141 步均能走通。未激活宿主时，原建筑分别阻挡其中 170 和 70 个采样点。

北段外线 501.4 米 2,797 步、内线 541.1 米 3,012 步、两段横向坡道和南段 457.1 米 2,556 步、四条弧棚下横向通路均走通。谷泰东侧沿弧上坡 14.7 米 88 步可到入口，两侧石墙阻挡行人。上述结果使用原始道路与地块裁片及实际行走计算，完整客户端渲染和手动游玩另行复核。

老码头南侧三条步道各按中心线和左右偏移 1.936 米复核。中心线分别为 146.1、91.2、61.3 米。10B 经过南巷至外马路一侧 87.9 米 490 步，北楼外梯左中右三线各 15.4 米，往返各 86 步。登顶后向右至二层入口约 3.1 米 18 步可通行，向西或向南越过铁栏的尝试被挡。外滩九里两处门洞均可穿行，泳池和门洞间立柱阻挡行人。

黄浦湾门廊直至七号楼 47.2 米、陆宅前巷 127.5 米、沈宅前 125.5 米、学校南侧 200.1 米四线局部通行。门房、柱子和沈宅封闭正门阻挡行人。南园东楼上方 21 米的相机射线原被旧楼截断，修改后无阻。七号楼 63 米处原能穿楼，改用建模高度后被截住。

东园水体避开跨池木桥、折角栈道与西端木台。两段栈道按中线和左右各偏 1.103 米复核。南门西侧绕过雨棚至沈宅 65.4 米，园中另取 20 条铺装路中心线，合计约 1,907 米，逐段使用实际地形计算 10,744 步。核对树池、门柱、石墙、栏边、座椅与沿线净空。上述结果来自局部几何和碰撞检查。 南门倒影池采用四边钢框，水面下方至底板净距 0.214 米。

教学楼外廊按中线及两侧各 0.446 米偏移复核。每线长 106 米，旧壳体阻挡全部 589 步，激活地块后均通行。操场四条跑道逐圈实算，累计约 833 米。校门入口、三片球场中线及南侧巷道可走，砖墙、柱子、球架和门房仍阻挡行人。 王家嘴角街沿街步行带 73.3 米和两楼间的通道 91.2 米均可通过。

复兴地块 19 条铺装路中心线合计约 2,623.4 米，计算 14,615 步。另核查前七条巷道距路缘内退 0.922 米的左右偏移线，合计约 1,741.2 米和 9,708 步。按沿线行人半径 0.31 米扫掠首层三角面，未遇遮挡。

海琪园南北楼梯各 32 级。由南门穿过高台向北走约 123.9 米，690 步无阻。七段高台步路合计 436.9 米，2,442 步。外圈步道中心线 559.3 米，连同入户路及各段左右偏移线共约 2,336.2 米，13,027 步。上层与地面按各自高度复查行人净空，岗亭、阶梯侧栏、花坛和木廊边座能阻挡行人。车库左右两道可分别走 18.1 米和 15.4 米。

一中心小学南楼架空层按三条平行线从西到东各走 49 米。旧壳体分别阻挡 242、240、239 步，启用新建筑后每条 273 步均通。西侧连廊下三条各 21.4 米。跑道四圈约 137.2、131.9、126.7、121.4 米，共 2,976 步。外围人行道一圈约 335.5 米，1,867 步。以行人高度和半径复核校门台阶、坡段、两侧柱边净空。

申江新苑 8 段路中心线约 642.9 米。连同每段距两侧步道边缘 0.573 米处的路线共约 1,928.6 米，检查 10,763 步。北门外走到毛家园路约 94.6 米，529 步。复核时把低树移至绿带和院内树池，加大了收拢后的伸缩门与行人间距。

上海滩花园 8 座高楼、1 座低楼共 10 处门厅。每处沿中线及左右各一条路线走到门前，分别检验平台高度、两根门柱和雨篷净空。初检覆盖高楼 24 段各 4.85 米，低楼 6 段各 6.19 米。

南侧低楼正反两侧门廊共 6 段各 7.19 米。网球场自北边线走到西侧，穿出北入口再由南入口返回，经南半场绕到球网西头后回到北半场，共 82 米、460 步。两处入口各查中线及两边 0.675 米处的间隙，另查围网、网柱、池缘与附楼门廊。修正了小水池的拦截高度，使矮石沿下的水面可以阻止行人进入。

中复大楼与悦来小区 5 组共 89,599 面。两栋主楼各 15,385、25,721 面，酒店和东门 20,200 面，两端低楼及商铺 11,355 面，街坊庭院 16,938 面。道路净空筛选后共 19 株树。局部步行由中华路经两楼内院通到悦来街 96.9 米，沿白渡路商铺 95.7 米，绕复兴东路至东门 89.8 米，从东门步行入口到门廊 12.0 米，合计 1,654 步。另将 41 段路径以半径 0.31 米对照五组几何检查，均可穿行。核对后将中华路雨棚收短，南端距车道约 1.42 米。

外滩兰庭 12 组共 205,274 面，每组 5,226 至 26,180 面、8 至 12 种材质。116 株乔木均通过近路净距检查。塔楼、门廊和大堂按净高分开登记可通行区与实体，另为树干和六座水池留出障碍轮廓。原底图与天际线均未发现两区内旧树和水系。排除路面与路缘铺地后，近地构件至车道下限 1.13 米。局部步行检查 11 条路线共约 733.2 米、4,089 步，含悦来街穿两区至豆市街、从白渡路经过两侧院门及两处连廊、如意街两侧和各住宅门前。再以半径 0.31 米沿 28 条线段扫过全部 12 组，未触及人物高度内的构件。

外滩壹号院和壹号汇共 9 组、204,499 面，每组 13,622 至 28,874 面。商业楼前共 33 株乔木，两栋楼之间保留一条东西向通道。逐组投影检查未触及周边原建筑。10 条路线含商业楼东西两侧、街角喷泉、楼间坡道、小南门站进出平台、次入口和王家码头路一侧的坡道，共 556.9 米、3,120 步。坡道前一盏灯的灯杆距路线只有 0.304 米，东移 2.44 米后对全部九组重查，沿 179 段扫过半径 0.31 米的人物空间未发生碰撞。

上海滩花园 55 段步道中线约 2,760.7 米，连同距边各 0.522 米的线路共约 8,282 米、46,298 步。沿会所北面后移一株低枝乔木约 0.38 米。另核对池边 4 段往返路线，单程合计约 99.3 米，登亭抬升 1.392 米。按台阶交界处缩短取样间距至 0.046 米复核角色净空。池内抽查 3,256 个点，均由水面边界阻挡。

下沉庭院五段往返路线单程合计约 103.8 米，补查草坪曲线小径约 55 米。池畔、广场和草坪线路一并计入，角色近身范围与 13 组模型共复核 861 段。第 39 轮北门昼夜实机发现车库侧墙与顶板共面，已收回顶板，另外调亮表盘，门柱改用分层石料，网球场仅水平面使用球场地面材质。

福鑫大楼两座塔楼、连接楼和七层长楼共 5 个门厅。每处从约 6.71 米外沿中线与左右 0.783 米各走 5.82 米至雨篷下，15 条线路合计 495 步。西塔和连接楼的接触面不另生成墙体，连接处底层保留原有退界。

福鑫大楼 14 段路中线约 590.5 米。连同距两边各 0.485 米的路线共约 1,771.2 米、9,872 步。另从外郎家桥街经两排楼之间绕到西侧，再到连接楼门前，共 164.2 米、915 步。复核了 14 株树、11 盏灯和单车棚立柱与通行带的距离。

94 组常显建筑及岸线共 1,443,054 个三角面。另有四组近景沿用宿主地块，不重复登记建筑占地。老码头在 139 米内显示门环、石雕、夜间窗灯和水池两边的静态喷泉水柱，额外 4,184 面。三库在 162 米内显示窗台、阳台门、花箱和通廊内的钢梁与灯具，额外 3,560 面。伦达在 119 米内增加石象等 2,880 面，外滩九里在 105 米内增加铁门细节等 3,544 面。按邻楼原有上下标高裁切，排除低位地坪后检查三角面的投影与组外建筑底图轮廓的间距。此处未计算邻楼另加的立面装饰。
