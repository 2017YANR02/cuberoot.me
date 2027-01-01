# 老白渡与塘桥滨江建筑依据

本页记录 `space-shanghai-banks31-laobaidu.ts` 及同前缀子模块的建筑判断。它们沿用 `ShanghaiSite` 和 `/space` 的上海城市坐标，供浦东增量工程接入。街区位置依底图，形体、材料和层数依所列资料，尺寸未现场实测。实景照片只用于观察，不随模型分发。

## 坐标与旧楼

底图为 `core/packages/client/public/assets/space/shanghai-v1/huangpu.json`，采集日期 2026-09-07，来源为 [OpenStreetMap contributors，ODbL 1.0](https://www.openstreetmap.org/copyright)。原点经纬度 121.4991、31.2534，单位米，X 向东、Z 向南。下表中心四舍五入，供找楼使用。按底图轮廓和各栋斜边定朝向。`ways` 只登记替代的建筑轮廓，不含道路、绿地和水面。

| 站点键 | 底图 way | 约 X、Z | 识别及取值 |
| --- | --- | --- | --- |
| laobaiduPolyNorth | 1429697388 | 818、3480 | 保利 One56 北塔，采用本地底图 3D-GloBFP 估高 75.6 米 |
| laobaiduPolySouth | 1429697389 | 850、3558 | 保利 One56 南塔，与北塔等高，附东门、景墙和楼间斜角庭院 |
| laobaiduPolyRiver | 1429697409 至 1429697417 | 792、3553 | 五座宽楼、四座窄楼交替，屋面约 11.9 米和 8.6 米 |
| laobaiduTailongGarden | 1429697423，依赖 relation/19600212 | 829、3691 | 泰隆银行西南阶梯花园，内侧挡墙约 3.7 米，另补原楼南面字牌和裙房花架 |
| laobaiduNcb | 1429697392 | 943、3756 | 南商大厦，主楼 90 米，裙房 22 米 |
| laobaiduShimao52 | 1429697262 | 1093、3076 | 浦城路 680 号滨江世茂 52+，两座四层商楼，南厅弧形玻璃顶约 18 米 |
| laobaiduLanxin | 1356107953 | 1095、2814 | 张杨路 400 号兰馨悦立方，临街入口约 14 米、后部影院约 20 米、屋顶广告牌顶约 23.5 米 |
| laobaiduJi | 1429697251 | 1307、3134 | 潍坊西路 73 号全季酒店主楼，6 层约 26.1 米，东南折角含 85 号潍坊邮政所 |
| laobaiduPucheng01 | 1429697283 | 1041、2941 | 浦城小区西北排 1 至 3 号，6 层，附浦城路西门和门卫室 |
| laobaiduPucheng04 | 1429697284 | 1052、2970 | 浦城小区西中排 4 至 6 号，6 层 |
| laobaiduPucheng07 | 1429697285 | 1064、2998 | 浦城小区西南排 7 至 9 号，6 层 |
| laobaiduZhendong | 1429734814、1429734815、1429734816 | 1355、3268 | 振东大楼，底图别名爱建大楼，20 层约 64 米，附西院折角二层楼和南侧单层长屋 |
| laobaiduPumingSchool | 1429734854 | 1341、3494 | 浦东南路 1570 弄 25 号浦明附小，主楼 3 层约 12 米，低翼约 4 米，附跑道和开放校门 |
| laobaiduBaifuda | 1429734879 | 1418、3587 | 浦东南路 1650 弄 1 号百富达公寓，主楼 21 层约 62.2 米，附开放东门和岗亭 |
| laobaiduBaifuda02 | 1429734860 | 1362、3597 | 百富达北排 2 至 5 号，6 层平改坡，屋脊约 20.9 米 |
| laobaiduBaifuda06 | 1429734861 | 1375、3633 | 百富达南排 6 至 9 号，6 层平改坡，屋脊约 20.9 米 |
| laobaiduWeifangCare | 1429734880 | 1431、3614 | 浦东南路 1658 号潍坊新村街道综合为老服务中心，三层约 12.6 米，另有屋面设备 |
| laobaiduQianshen | 1198910515 | 1048、3220 | 潍坊西路 1 弄 15 号，浅深会所，弧廊檐口约 12.5 米，连屋顶字架约 18 米 |
| laobaiduLantingNorth | 1429734822、1429734826 | 1202、3416 | 滨江兰庭 1 号，架空首层之上 22 层，西侧三层裙楼 |
| laobaiduLantingSouth | 1429734823、1429734824 | 1232、3475 | 滨江兰庭 2 号和 3 号，共用一座南楼，西侧裙楼及玻璃圆厅 |
| laobaiduLantingCourt | 1429734825 | 1263、3483 | 东侧配楼及浦城路 786 弄西门、花架、水池和棕榈树 |
| laobaiduZhangOffice | 189577224 | 920、3988 | 张家浜发电厂旧办公楼和医务室，二层红砖房，檐口约 8.9 米，主脊约 14.3 米 |
| laobaiduZhangRain | 1429938686 | 1011、3983 | 浦明路 992 号新张家浜雨水泵站外观，三段屋顶约 6.8 米、11.6 米和 13.4 米 |
| laobaiduJingchengSouth | 1429938720 | 1281、4003 | 京城大厦南楼 28 层，屋面约 81.1 米，西侧花园和车库棚 |
| laobaiduJingchengNorth | 1429938721 | 1277、3959 | 北楼裙房以上 8 层住宅，屋面约 36.7 米，附西南门卫室 |
| laobaiduJingchengJi | 1429938722 | 1299、3968 | 3 号楼临浦城路的全季酒店，三层裙房约 13.2 米 |
| laobaiduPunanFuel | 1429938671 | 1418、3942 | 浦东南路 1864 号爱使浦南加油站，八角罩棚下缘约 6.3 米，四座加油岛 |
| laobaiduPudongHotel | 1429938675 | 1389、3994 | 浦东南路 1888 号浦东大酒店，主楼 20 层，辅楼 5 层，最高金属挑檐约 80.4 米 |
| laobaiduZhangWorkshop | 1429938676 | 1361、3989 | 浦东大酒店西侧浅蓝顶长屋，双排开窗和卷闸入口，主脊约 10.44 米 |
| laobaiduZhangCorner | 1429938677 | 1331、4008 | 张家浜路与浦城路街角蓝顶小楼，估高约 9.51 米 |
| laobaiduZhangSheds | 依赖 1429938676、1429938677 | 1350、4016 | 两处底图仓库之间的三座低屋，前蓝后红，屋脊约 7 至 8.45 米 |
| laobaiduZhangRed | 1429938726 | 1379、3949 | 罩棚西侧树下红瓦低楼，屋脊约 9.88 米 |
| laobaiduYanlordBase | 369549528 | 996、4633 | 仁恒广场北侧四层裙房，圆角连窗、玻璃转门和主入口 |
| laobaiduYanlordNW、NE | 依赖 369549528 | 974、4635 与 1019、4633 | 北侧两幢高楼，连机房估高 63.4 和 78 米 |
| laobaiduYanlordSW、SE | 1005505116、1005505117 | 945、4702 与 987、4709 | 微山路侧两幢弧窗高楼，连机房估高 60.4 和 64.9 米 |
| laobaiduYanlordSquare、Gate | 依赖 369549528、1005505116、1005505117 | 983、4670 | 仁恒广场中庭、车位、树阵、围墙和东侧门厅 |
| laobaiduMaoxing1、2 | 369549375、369549376 | 1112、4512 与 1090、4553 | 塘桥新路 182 弄茂兴大厦，灰色阳台、空调架及石材门廊，估高 61 和 59 米 |
| laobaiduMaoxingCourt | 依赖 369549375、369549376 | 1097、4532 | 北侧值班室、两楼间车位、院墙及树列 |
| laobaiduPudian03、11 | 1429938710、1429938709 | 1140、3872 与 1136、3903 | 浦电路 29 弄 3–8 号和 11–14 号，两排六层住宅 |
| laobaiduPudian15、19、23 | 1429938704、1429938708、1429938705 | 1098、3933 至 1106、3961 | 15–18、19–22 和 23–26 号，六层住宅，西侧两幢为直板楼 |
| laobaiduPudian28、32 | 1429938707、1429938706 | 1152、3974 与 1157、4001 | 28–31 和 32–35 号，六层住宅，平面随车道转折 |
| laobaiduPudianCourtyard | 依赖 1429938705、1429938706，不退役其他轮廓 | 1107、3997 | 浦明路桥东北角红顶低楼、蓝色雨棚和树院 |
| laobaiduXinmiao | 1429938695 | 1082、3880 | 浦电路 29 弄 9 号新苗幼儿园，估三层，含屋顶楼梯间约 15.34 米 |
| laobaiduPudianYellow | 依赖 1429938695、1429938704 | 1085、3910 | 幼儿园南侧黄楼，主楼约七层，东北侧有外露楼梯和双坡屋顶 |
| laobaiduPudianClub | 依赖 1429938707、1429938708 | 1153、3953 | 浦电路 29 弄 27 号张家浜居民活动室，院落东端单层，北面两层低楼 |
| laobaiduNavale | 1429938715 | 1195、3977 | 张家浜路 27 号嘉盈峰，连体基座 8 层，底图原估高 12 米 |
| laobaiduNavaleSouth、North | 依赖 1429938715 | 1203、3992 与 1210、3950 | 南翼 16 层、北翼 13 层，含屋顶格栅约 52.4 和 43 米 |
| laobaiduNavaleCourt | 依赖 1429938715 | 1236、4016 | 南侧斜拱入口、院内车道两侧弧线铺装及西花园 |
| tangqiaoJiahua | 369549492、369549460、369549516 | 967、4079 | 家化滨江苑，三段轮廓连成弧形高层，33 层，阳台顶板约 97.7 米 |
| tangqiaoJiahuaClub | 369549504 | 1044、4105 | 家化滨江苑会所，门前圆厅外半径约 12.1 米，两层玻璃和上部白框 |
| tangqiaoWharfWest | 无，依赖 1286966442 | 1139、4118 | 滨江壹十八北排西端，17 层，含浦明路西门 |
| tangqiaoWharfNorthWest | 1286966442 | 1203、4146 | 北排西侧宽楼，18 层 |
| tangqiaoWharfNorth | 1286966443 | 1265、4142 | 北排正中，17 层，南门对水轴 |
| tangqiaoWharfNorthEast | 1286966445 | 1328、4130 | 北排东侧宽楼，18 层 |
| tangqiaoWharfEast | 1286966444 | 1396、4124 | 北排东端，17 层 |
| tangqiaoWharfClub | 无，依赖 1286966440、1286966443、1286966445 | 1296、4182 | 四柱门廊会所、两翼和两处倒影池 |
| tangqiaoWharfCourtWest | 1286966441 | 1232、4232 | 中排西座，18 层 |
| tangqiaoWharfCourtEast | 1286966440 | 1300、4232 | 中排东座，18 层 |
| tangqiaoWharfGarden | 无，依赖 1286966437、1286966438、1286966440、1286966441 | 1265、4277 | 南北向水渠、成排乔木、圆形喷泉和弧形石栏 |
| tangqiaoWharfSouthWest | 1286966437 | 1216、4321 | 南排西座，17 层 |
| tangqiaoWharfSouthEast | 1286966438、1286966439 | 1291、4321 | 南排东座，合并底图中的左右两半，17 层 |
| tangqiaoXiangyuanWest | 369549479 | 932、4150 | 香园西区北排西楼，约 51.4 米 |
| tangqiaoXiangyuanMiddle | 369549469 | 993、4161 | 香园西区北排中楼，约 51.2 米 |
| tangqiaoXiangyuanEast | 369549461 | 1048、4163 | 香园西区北排东楼，约 51.4 米 |
| tangqiaoXiangyuanCourt | 369549488 | 1021、4213 | 香园西区靠大门高层，约 48 米 |
| tangqiaoXiangyuanGate | 369549440 | 1020、4256 | 香园西区北多层，约 21.9 米，附大门和花坛 |
| tangqiaoXiangyuanSouth | 369549388 | 1027、4294 | 香园西区南多层，约 19.8 米 |
| tangqiaoGuoxinNorth | 369549397 | 911、4227 | 国信世纪海景北座，住宅，约 100 米 |
| tangqiaoGuoxinMiddle | 369549486 | 966、4310 | 国信世纪海景中座，住宅，约 100 米 |
| tangqiaoGuoxinSouth | 369549413 | 987、4369 | 国信世纪海景南座，办公，约 100 米，另含沿塘桥新路的独立裙房 |
| tangqiaoPier | 989307254 | 796、4321 | 塘桥渡口，首层售票与客流通道，上方三层站房向江边退台 |
| tangqiaoPierHouse | 无，依赖 989307254 | 783、4329 | 渡口南侧四层红砖楼，三列独窗朝东，临江侧有凸出的连窗，屋脊约 16.4 米 |
| tangqiaoHub | 无，依赖 979459682 | 842、4377 | 塘桥新路公交枢纽站，N1 底层北面，含候车雨棚、站牌和绿带 |
| tangqiaoLujiazuiBureau | 369549436 | 869、4331 | 塘桥新路 87 号，主楼六层檐口约 22.5 米，屋顶钢架 25.6 米，西翼三层弧窗约 12.8 米 |
| tangqiaoBureauEast | 369549449 | 900、4345 | 87 号东侧独立小楼，按四层约 15.7 米、屋面机房约 18.3 米估计 |
| tangqiaoBureauTerrace | 1005505118 | 866、4289 | 87 号后院西楼，两层石墙和退入的玻璃房，露台约 7.1 米，东端机房屋顶约 10.5 米 |
| tangqiaoBureauAnnex | 1005505119 | 912、4313 | 87 号后院东楼，保留原折角平面，暂按三层约 12 米 |
| tangqiaoN1 | 979459682 | 850、4398 | 8 层，40 米，东北端六阶收进 |
| tangqiaoN2 | 911102969 | 814、4447 | 8 层，40 米，横向长楼 |
| tangqiaoN3 | 1005462273 | 789、4493 | 8 层，40 米，西南角收进 |
| tangqiaoN5 | 1005462274 | 858、4517 | 8 层，40 米，东侧收进。底图名 N4，园区总图与分栋图均为 N5 |
| tangqiaoS1 | 1005462275 | 762、4552 | 10 层，49 米，南侧入口广场沿纵轴看向主塔 |
| tangqiaoS2 | 1005462276 | 711、4596 | 7 层，35.5 米 |
| tangqiaoS3 | 1005462277 | 761、4640 | 17 层，约 80.5 米，估算依据见下文 |
| tangqiaoMT | 1005462278、1005505087 | 843、4621 和 824、4659 | 主楼 21 层，100 米。南侧同名轮廓依航拍做约 12 米低楼 |
| pumingWind | 1005505089、1005505090 | 798、4770 和 771、4797 | 万得大厦主楼 80 米，南北两座裙房各五层，约 24 米 |
| tangqiaoCosco | 1005505091、1005505092 | 714、4693 和 693、4729 | 中远海运大厦主楼 18 层，80 米，另有屋顶字架。向南为四层裙房 |

核对旧版 `shanghai-resource-manifest-20261227.json` 和 12 月 29 日建筑清单时，以上 97 个底图轮廓均未归属其他精模。MT 主楼在旧清单中为 `verified-boundary`，其他 96 个为 `verified-shell`。这些信息供排重，不作为当前导出文件的面索引。

## 张杨路 400 号

[文汇报](https://www.whb.cn/zhuzhan/jujiao/20151215/45402_3.html)记录了兰馨电影院的改建和影院、话剧厅等功能。[上海市文旅局名录](https://whlyj.sh.gov.cn/jyjc/20250924/65721fbdbbf0423fa4fdec4a7c86e1c6.html)确认演出场所和门牌。[上海师范大学现场照片](https://yscm.shnu.edu.cn/_upload/article/images/f8/77/5461b4ed4ba6a1a1f10c2007a09a/e397defe-602c-49f7-9a8e-124ddb494dab.jpg)用于校对北立面的灰色竖板、红字、细窗、木栏、电子屏、玻璃门和台阶。[办公场所相册](https://www.officezy.com/index.php/office/327/lanxinyuelifang)可见带红伞、木桌和绿植的沿街露台。屋顶框架保留，旧广告换为原创的胶片图形和影院名称。电子屏显示影院名称，不使用旧场次、招商电话或促销文字。

3D-GloBFP 第 2435 格的 618502 条估高约 23.5 米，中心与底图偏离约 7.2 米，只作为最高点量级。对照[卫星图](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer)和正面照片，北面门厅按 14 米、后部深色大顶按约 20 米、广告牌顶按约 23.5 米建模。两侧窗墙、设备箱和后门为估计，未改动 1429697300、1429697301 两条支路和矩形碰撞边界。与东侧支路边缘的地面净距最小约 0.63 米。

## 潍坊西路 1 弄 15 号

[携程店铺资料](https://you.ctrip.com/sight/shanghai2/1684351.html)和[城市吧位置](https://ditu.city8.com/sh/leisure/8db61y794w2xb85660)确认浅深上海世茂滨江店在浦城路与潍坊西路交叉口。[晚间门面实拍](https://dimg04.c-ctrip.com/images/0100v12000tzwcgqf89FB_W_640_10000.jpg)显示两层通高的弧形石廊、每侧六跨半圆拱、中央突出的门厅、金属拱棚和独立屋顶字架。

底图前沿六点拟合出半径约 46.25 米、展开长约 60.96 米的凹弧。将沿弧等距布置的柱位、檐口和门前地坪依透视试投影到实拍，同一组地面尺寸给出约 12 到 13 米的侧翼檐口。按 12.5 米建侧翼，中央山花约 15 米，含字架约 18 米。3D-GloBFP 第 2435 格的 618053 条估高 25.2 米，无法同时吻合照片中的弧廊宽高比，未用于拉伸楼体。因只有单张正面实景，高度和进深仍为估计值。

把[卫星图](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer)中可见的平屋顶和中部圆顶作为位置参考，按底图定边界。设备间、风机、背窗、树位和暖光强度近似。保留西侧 1198910514 原楼。弧廊、花坛、门前台阶和门厅碰撞随站点启用。前廊最突出的地面构件与 1429734781 车道边缘净距约 1.64 米。

## 潍坊西路 73 号和 85 号

[华住酒店页](https://m.huazhu.com/Hotel/Detail/2001264)和[携程资料](https://hotels.ctrip.com/hotels/690633.html)定位全季上海陆家嘴浦东南路酒店。[上海市商务委表格第 6716 项](https://sww.sh.gov.cn/cmsres/ae/ae6658e3f1e646d5b6b5ac8c248309cc/6c5492862a5bd2d562a54410489fd0f2.pdf#page=142)将 1 幢的酒店范围列为 1 至 6 层，与[东南角照片](https://dimg04.c-ctrip.com/images/0205g120008eenwch9177.jpg)、[西侧夜照](https://dimg04.c-ctrip.com/images/0206c120008eenvklBE87.jpg)和[西侧日照](https://dimg04.c-ctrip.com/images/0222412000bf26kku1439.jpg)层数一致。用底图东南面五个转角和对应照片的屋面线、街面线，按竖向校正后的针孔相机模型估计。视高在 1.1 到 2 米间变动时，屋面高度约 26.1 到 26.3 米。取约 26.1 米并单做机房、天线。3D-GloBFP 第 2435 格的 618083 条估高 38.8 米，在同一轮廓和相机下不能吻合楼层比例。

南面按三排 16 扇客房窗和顶层 8 组双窗处理，转角做楼梯间通高玻璃、竖排店名和端墙深色百叶。[酒店入口实拍](https://dimg04.c-ctrip.com/images/0204m120008eenvkz996C.jpg)可见铜框旋转门、通透右窗、前台和黑石檐口。折角底层邮政所的地址由[中国邮政装修公告](https://www.chinapost.com.cn/cn/report/2207/14448-1.htm)和[商务委网点表](https://sww.sh.gov.cn/cmsres/21/21aa472d5a334aab93bab83e782f21fb/96f875de3f646c7528e78e31adaca402.pdf#page=122)核对。背面窗数、屋顶设备方位、商铺木格栅、信箱、灯具数量和柜台布局按比例近似。未给其他分幢附加酒店名。西北角与 1429697258 支路地面最小净距约 0.50 米。

## 浦城路 580 弄

[浦东新区地段表](https://www.shanghai.gov.cn/pdxqywjy/20250507/79de2fd60f4a42099fad4acc7aa78922.html)给出小区和弄号。[房天下楼栋图](https://m.fang.com/xiaoqu/strategy/sh/1210789470.html)西侧三排对应底图 1429697283 至 1429697285。各排有三个门号，按自西向东递增排布，排内顺序为推定。[住宅楼层资料](https://zu.fang.com/sh/chuzu/8_1020293153_1.htm)与[楼盘资料](https://www.sohu.com/a/941104511_120636038)支持多层六层住宅。三排取相同约 2.97 米层距，女儿墙顶约 19 米，出屋面楼梯间顶约 20.4 米。北排先前取 12 米默认值。

[实景相册](https://m.fang.com/xiaoqu/sh/1210789470/0.html)可见西门金字、岗亭、2 号单元门、圆窗间的排水管、弧檐、窗笼和封阳台。[Esri World Imagery](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer)用于校核平顶、楼间停放带和近浦城路树列。树木、车位、空调与晾衣架按观察到的分布近似配置。[2021 年修缮报道](https://news.sina.com.cn/zx/2021-12-14/doc-ikyamrmy8954752.shtml)提到屋面工程，照片年代早于该批整修，墙色和设备位置未作现状复测。大门柱、开启的铁门和门卫室仅随首排启用，树干碰撞跟随各自楼排。门梁底部世界坐标 Y 约 5.16 米，1429697295 支路保持贯通。

## 浦东南路 1466 弄 1 号

[浦东新区住宅修缮项目表](https://www.pudong.gov.cn/zwgk/cxjsgl-wfjdzdgz/2024/358/335304/3c6fb9dda4594de299f43a9e8cc82115.pdf#page=1)载明振东大楼建于 1992 年，20 层，190 户。[市政府招生地段表](https://www.shanghai.gov.cn/pdxqywjy/20241014/3c3e0ad8ba2145daad68261b647f463f.html)用名相同。底图和[房源页](https://m.xflapp.com/ershoufang/sh-7643409117600809023.html)用爱建大楼。两名指向同一门牌，按[北面入口照片](https://imgwcs2.soufunimg.com/viewimage/house/2019_12/09/7ab640db-71b3-4821-a75c-f5a7b64cf778/1400x1050.jpg)做振东大楼红字、门牌、双菱窗墙、公告栏和钢管扶手。左端[酒店导向牌](https://imgwcs2.soufunimg.com/viewimage/house/2019_12/09/ed963b0e-fcf6-4aa7-86b9-142181e9f2ed/1400x1050.jpg)指向[同弄 30 号汉庭](https://m.huazhu.com/Hotel/Detail/2001221)。

按[链家南立面实照](https://image1.ljcdn.com/hdic-resblock/bd4ac9ac-656b-4a99-b86f-2d4b59cf228f.jpg)两侧 19 排空调罩、五排封闭阳台和底层窗笼划分。一层约 4.23 米，上部每层约 2.95 米，屋面约 60.2 米，计机房顶盖约 64 米，与本地 3D-GloBFP 第 2435 格 617933 条估高相符。[实景与户型相册](https://m.fang.com/xiaoqu/sh/1210767694/0.html)补充转角阳台、弧形空调罩、健身区和西楼外梯。西楼取两层约 8.5 米，南侧长屋据南向照片下边缘及航片按低屋处理，具体用途、窗格、植被和屋顶设备为推定。[修缮文件](https://sh-gov-open-doc.oss-cn-shanghai.aliyuncs.com/1108QZ/2364c0cd-f231-4df8-bf0e-1a32f91bc047.pdf#page=42)记录后续屋面改造，未把改造前的色彩当作竣工验收依据。

## 浦东南路 1570 弄 25 号

[上海市 2026 招生公示](https://www.shanghai.gov.cn/pdxqywjy/20260427/7e837b029a3a42e2a3fdc8ec2644990a.html)与 [OSM 校址边界](https://www.openstreetmap.org/way/1429734856)核对为上海市浦明师范学校附属小学潍坊校区滨江办学点。[学校物业合同第 1 页](https://jpg.zfcg.sh.gov.cn/sh-gov-open-doc/1035IC/3099e2fa-af6c-48d9-a91d-f65166dce6fa.pdf#page=1)记载总建筑面积 3079.20 平方米，绿地 560 平方米。1429734854 含主楼和低翼，合计占地约 1019 平方米。3D-GloBFP 2435 格 617944 的 30.1 米与现场层数不符。原址[早期介绍](https://edu.sina.com.cn/ischool/2017-02-08/doc-ifyafcyx7137065.shtml?from=wap)曾称四层，[同址实地探访](https://www.shangnaxue.net/a/1320907450297114625)明确三层，[东端实拍](https://www.teacherhorizons.com/static/mediav2/schools/3615/images/519758_main.jpg)可数三层，背景弧形阳台、楼群与北侧底图吻合。取东立面相间的赭黄色带、深色窗、浅色实柱、沿南墙的花箱和北侧单层配房。[浦东改扩建项目资料](https://www.pudong.gov.cn/zwgk/czxx-czjysjxgl/2025/21/336400/933120846c32401bba97672cfc469379.pdf#page=24)记录了后续装修，现有涂装是否仍保留原貌未确认。未沿用原幼儿园的屋顶字。

按 [Esri World Imagery](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer)对照操场红色橡胶场地、中央绿色椭圆、东侧绿带与灰黑屋面，沿 1429734853 敷设跑道。沿用底城绿地，`parkSeeds` 前 5000 处无树落在场内。跑道内分道线、校门牌匾造型、空调和北侧车位等属比例估计。南门对准 1429734878 尽端，另留东口。西侧围墙及铺地按 1429734840 斜向收边。

## 浦东南路 1650 弄和 1658 号

[房天下楼栋图](https://m.fang.com/xiaoqu/strategy/sh/1210008790.html)和[我爱我家小区问答](https://sh.5i5j.com/xq-question/26597/)均将 1 号塔楼与 2 至 9 号六层板楼分开。[太平洋房屋房源](https://www.taiwu.com/ershoufang/TWS2026102100102.html)记录高层住宅总楼层 21 层。采用首层约 3.64 米、标准层约 2.93 米，屋面约 62.2 米。3D-GloBFP 617809 估高仅 46.3 米，未将这一估计直接用于高层。按[中原地产 2021 年照片](https://sh.centanet.com/xiaoqu/xq-peaswwwrps/)的[南面窗列](https://img0sh.centanet.com/agency/2021/6/25/759d255482024b008133e8ae7f3e0c12_800x560_w.jpg)、[小区东门](https://img0sh.centanet.com/agency/2021/6/25/384e3fc596644129bd6191104a2de1b9_800x560_w.jpg)和[房天下相册](https://m.fang.com/xiaoqu/sh/1210008790/0.html)重建粉陶砖外墙、退台、井道顶棚、门柱球灯、弧形花台和岗亭。屋顶设备、岗亭投影、植物和入户门位置按图估算，门杆保持抬起，支路 1429734882 不落柱。

西侧两排按[浦东新区多层住宅加装电梯调研第 24 处](https://www.pudong.gov.cn/016002005/20231215/771772/fab507c0ee3243d781ae94e5af0d8ebd.pdf#page=74)核定 2 至 9 号各 6 层，门厅和 4 至 6 层外挑，楼梯间设半层窗。调研记录的 7.4 米与 4.3 米两条支路宽度用于区分南北两排，未改道路。[楼号图](https://m.fang.com/xiaoqu/strategy/sh/1210008790.html)和[北侧实景](https://img3.soufunimg.com/viewimage/agents/2013_11/23/M04/09/10/wKgFr1KQd8uIXy7sAAJI1fwKvfQAAOKegNtwFkAAkjt193/1400x1050.jpg)用于辨识双坡门头、红色收边和防护格栅。[Esri World Imagery](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer)用于比对两排蓝色屋顶与南侧绿带。屋脊、老虎窗、空调外机、灌木等按比例布置，未假定外置电梯已经建成。

南侧 1429734880 占地约 583 平方米。[地块盘活报道](https://m.shzx.org/web/info/15-45517-0.html)给出它与百富达相邻、总面积 1791.81 平方米、三层和独立小院。[人民网开业报道](https://sh.people.com.cn/n2/2021/0808/c134768-34857599.html)和[上海市民政局实景](https://mzj.sh.gov.cn/2022bsmz/20220211/d89a0f019a9947058742779c8814f572.html)核对为潍坊新村街道综合为老服务中心。[文汇报门前照片](https://wenhui.whb.cn/u/cms/www/202201/02012001b88e.jpg)可见双坡道、两段红色台阶、石材檐口和花箱。外墙小字选用市民政局记录的服务名称，未逐字复刻。侧窗、机房和后门依轮廓与街面比例估计。东侧前坪和车位在浦东南路西缘内侧。该站点独立启用，门前构件不会随 1 号塔楼单独出现。

## 浦城路 786 弄

[乐居资料](https://house.leju.com/sh/3076/xinxi/)记载两栋 23 层高楼、首层架空和中央水景。[齐家楼盘资料](https://www.jia.com/zxq/shanghai/lp-18574/xqcs/)记载两幢 22 层、V 形布局和 5 米架空层。[房天下楼栋图](https://m.fang.com/xiaoqu/strategy/sh/1210075060.html)分三个编号。把图上标点对到底图，1 号在较短的北楼，2、3 号共用斜向的南楼。按首层净空约 5 米、上部 22 层各约 2.82 米处理，屋面高约 67 米。楼层高度按比例估计。

[小区实拍](https://m.fang.com/xiaoqu/sh/1210075060/0.html)中的[门前景石和棕榈](https://img1.soufunimg.com/viewimage/agents/2009_07/23/sh/project/1248335489156_000/1400x1050.jpg)、[架空层和花架](https://img3.soufunimg.com/viewimage/agents/2013_12/23/M01/0B/7A/wKgFr1K3Iz2IBLOpAALbMCFpjsIAAR7wwEwueYAAttI877/1400x1050.jpg)用于判断构件比例。绿玻璃电梯厅、圆角阳台、裙楼圆筒和金属环按相册近似。景石采用分层石面和红色字，门内设两排树池、花架和喷水池。屋顶小机房、东配楼两层、花坛边界、树位及灯具均为估计。

架空层只保留电梯厅、端部圆柱和结构柱碰撞。东配楼端部的两个角原本深入 1429734840 路缘最多 0.68 米。把这两个角沿配楼墙面向西收约 1.46 米，模型和碰撞共用修正，保留道路中心线及路宽。东楼构件最小净距约 0.50 米。入口主路、两楼架空层、廊架和两侧支路共七条折线分别核对，净距最小约 1.21 米，出现在穿过廊架前往北楼的路线。

## 老白渡

[保利物业项目页](https://www.polywuye.com/Product/serviceinfo/1/250)记载浦明路 868 弄的地址和 SOM 设计团队。[浦东新区公开表格第 166 项](https://www.pudong.gov.cn/zwgk/ysqzzdgk-wfjd/2023/144/310648/2499f69b4ed3471bae27d07f600a826c.pdf#page=16)给出 E18 单元 1-8 地块。依据[保利 One56 相册](https://sh.lizihang.com/loupan/597384.html)中的楼栋分布图、东门照片和立面实景，将南侧既有泰隆银行大厦 `relation/19600212` 与两座北侧塔楼、九座沿江低楼分开。保留泰隆银行原模型和雨棚。

两座塔楼的底图轮廓均约 19.9 米乘 51.6 米。东侧用淡色通高石柱，两端阳台隔层开敞，西侧为横向玻璃和金属檐带。依据[沿街实景](https://www.officezj.com/loupanshow/296)和楼栋分布图中两座屋顶格架的差异调整开间、梁间距。两塔按首层加上部 20 层估计，层数、阳台深度、屋面设备、灯光未经现场测量。东门的两座小门房避开车道，航拍中的斜角网格面在模型中与地面齐平。

沿江九座低楼的地上层数取楼盘资料所列 2 至 3 层。[独栋资料](https://sh.lizihang.com/esf/989661.html)可见两层实例。较宽五座按三层、较窄四座按两层近似，按各栋朝向做屋顶天窗、格架和西侧露台。底图最南一座窄楼 1429697414 的东北角进入 1429697418 道路边缘，四座窄楼沿长轴将入口侧收进 1.74 米，沿江一侧保持原位。地下空间不建模。

[gmp 建筑师的总图、平面、剖面与日夜照片](https://www.gooood.cn/hna-plaza-the-high-rise-office-tower-shanghai-by-gmp.htm?lang=en_US)给出原上海海航大厦的高度、朝江的低翼、主楼中部玻璃缝、空中露台及半层间距的灯带。以 `[858.5,3747.8]` 为局部原点，按北墙向量 `[95.6,-26.6]` 定位。两翼之间建玻璃中庭及逐层连桥，南门前保留雨棚下客位。裙房花园、水池、屋顶设备和幕墙肋距取图像近似，前坪景观水面沿原有斜向人行道和环路分开。[南商总行搬迁公告](https://www.ncbchina.cn/website/html/announcement-in_187.html)核对浦明路 898 号，[楼名照片](https://www.officezj.com/news/87558)核对改名后的红字。朝江侧字位沿用建筑师旧照所示位置。

[滨江世茂 52+ 开业报道](https://m.winshang.com/news651235.html)将商业裙房定在浦城路 680 号。底图名为滨江世贸 52+，造型和字牌依开业报道及[商业平面与实景图集](https://www.sohu.com/a/315782556_120059752)。两座四层商楼分列在[北门扶梯与两层连廊](https://5b0988e595225.cdn.sohucs.com/images/20190522/9080fba3130f47beb78aaa6ba97f91ff.jpeg)两侧。参照[南入口](https://5b0988e595225.cdn.sohucs.com/images/20190522/d427086ac52541c8b86d88ffc1868316.jpeg)和[中庭天窗](https://5b0988e595225.cdn.sohucs.com/images/20190522/877aec2555964d74bc22fc4d0e526973.jpeg)重建南侧玻璃弧面和网格顶，三楼和屋顶花园两道桥依照 `pudongShimao` 既有办公楼第 3、4 层标高拟合。保留 1429697263 和公共道路，两处连廊均不在路面落柱。北通道随商业模型启用，单独计算两楼与外扶梯的占地，楼梯和屋面未设置可达楼层。立面分格、屋面设备、绿化、橱窗陈设和导视位置为估计，未照搬当年的商户名录。

## 泰隆银行西南角

[新闻晨报南向照片](https://static.zhoudaosh.com/files/himages/2022/20220422/dc147f485f53215371f504a9984ba518.jpg)能看到折线挡墙、花池乔木、庭院桌椅、通透花架和楼顶南面字牌。[保利 One56 的报道](https://www.nbd.com.cn/articles/2022-11-18/2558893.html)也提及下沉庭院。对照[卫星影像](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214243/439102)和底图的 13 个转角，保留 1429697423 的折线轮廓。原图给出的 12 米简模高度和遥感估高均不符合庭院用途。

以原银行西北角 `[882.9,3607]` 为原点，沿西墙 `[-37.1,95.8]` 定位。保留城市步行层，内侧花墙按照片的相对高度估计为 3.7 米，向东岸绿道分三层退台。外侧带灯草缝按现有车道的倾斜角渐宽，最窄处离车道边约 0.75 米。外摆座椅、植栽、铺地分缝和夜灯位置为推定，桌椅、花池和长凳设独立碰撞，南侧留通道。

[上海日报从艺仓美术馆方向拍摄的照片](https://obj.shine.cn/files/2025/06/11/742be2ba-d3cd-4d7d-a9c6-3da36f7a58e8_0.jpg)和[澎湃新闻从江对岸拍摄的照片](https://imagecloud.thepaper.cn/thepaper/image/318/540/985.jpg)分别可见南面与西面的字牌。沿用银行原有字形，补南向牌面和支架。两组发光字面单独保留，远层可移除细小金属侧边。花架止于裙房原有设备、天井与斜向种植槽之前。原西侧字牌、塔楼、室内和东门均保持不变。

## 张家浜口北岸

[上海市民政局《张家浜与张家浜发电厂》](https://mzj.sh.gov.cn/lnb-wsws/20220512/704b34d97a924f2386ca03758b5ed0f0.html)记载，浦明路桥西北、黄浦江和张家浜交接处河岸高台上的独立建筑曾是张家浜发电厂办公楼和医务室。该位置对应 [SOM 实景右下的红瓦楼](https://www.somchina.cn/wp-content/uploads/fly-images/77293/JWMarriott_013_jpg-1644465309-scaled-1366x767-c.jpg)，从[反向航拍](https://9170137.s21i.faiusr.com/2/5/ABUIABACGAAggc-SsAYogN-G0wEw6Ac48AU.jpg)也能看到它紧邻张家浜桥北堍。对照[屋顶影像](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214248/439103)和 OSM 六角点，保留约 20 米的南立面、约 11 米的西墙和东北伸出的侧翼。

采用实拍中可见的双山墙、三扇老虎窗、红砖外墙、双层外廊和白色柱列。按南北墙边及檐线在 SOM 照片中的比例估计檐高与屋脊，遥感小轮廓与楼体偏差较大，未用其高度定标。北门、背面窗数、拱券、落水管、灯位、栏杆和花池为推定。原实心轮廓仅在该站点启用时收进南面廊下，并独立保留三根柱子的碰撞。沿岸 1429938687 的铺装边至最近构件约 0.94 米。

[上观新闻走访报道](https://finance.sina.com.cn/jjxw/2026-08-09/doc-inimtpwf1744839.shtml)确认新张家浜雨水泵站位于浦明路 992 号。对照[酒店南侧航拍近景](https://9170137.s21i.faiusr.com/2/5/ABUIABACGAAggc-SsAYogN-G0wEw6Ac48AU.jpg)和[卫星影像](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214247/439105)，按 OSM 占地的 33.6 米、35.1 米两条边校准退台高度。保留白色折角楼体、两片绿化屋面、深色曲线步道、东侧两对玻璃天窗、南面双跑楼梯和西侧白色框架。东柱廊和西框架设独立柱身碰撞。东南角小楼参考卫星图及 3D-GloBFP 第 2435 格第 617547 条南端折线，沿街墙柱、窗格、门牌样式和停放车辆按比例推定。仅复原外观，未改动浦明路和既有 JW 万豪酒店。

## 浦电路 29 弄与浦明路桥东北角

[浦东新区行政区划批复](https://www.pudong.gov.cn/zwgk/qt-qzf/2022/310/264347.html)和[楼栋分布图](https://m.fang.com/xiaoqu/strategy/sh/1210418462.html)确认张家浜路北侧、浦明路东侧的地块。逐栋核对[潍坊新村街道住宅修缮项目表](https://www.pudong.gov.cn/zwgk/cxjsgl-wfjdzdgz/2023/88/308555/94e81d2ab5f34493821a9c697fd59660.xlsx)第 6–12 项，七幢均建于 1993 年，3–8 号一幢 72 户，其余每幢 48 户。按[上海浦东建筑设计研究院加梯调研](https://www.pudong.gov.cn/016002005/20231215/771772/fab507c0ee3243d781ae94e5af0d8ebd.pdf#page=68)第 68–69 页核对 30 个单元均为六层。3、4、11、19、28、32 号距路 4 米，根据东端约 2.2 米的回退和相邻单元距路 1.8 米，推定沿北立面由东向西编号。模型保留两种走向、北侧门厅、分户号牌、南阳台、防盗窗、晾衣架、落水管、山墙窄窗和每单元一个平顶屋面构筑物。

将 2023 年的[北面航拍](https://oss.gooood.cn/uploads/2023/10/018-k-wah-riverside-e18-residence-atelier-ping-jiang-eid-tianhua-architecture-design-aedas-960x768.jpg)、[巷道实景](https://oss.gooood.cn/uploads/2023/10/012-k-wah-riverside-e18-residence-atelier-ping-jiang-eid-tianhua-architecture-design-aedas-960x1280.jpg)、[南面阳台](https://oss.gooood.cn/uploads/2023/10/064-k-wah-riverside-e18-residence-atelier-ping-jiang-eid-tianhua-architecture-design-aedas-960x743.jpg)和[东侧俯视](https://oss.gooood.cn/uploads/2023/10/026-k-wah-riverside-e18-residence-atelier-ping-jiang-eid-tianhua-architecture-design-aedas-960x925.jpg)与[街道整修请示](https://www.pudong.gov.cn/zwgk/cxjsgl-wfjdzdgz/2023/88/308555.html)、[现有影像中的七幢屋顶](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107123/219553)交叉核对。旧照是蓝色坡屋面，卫星影像呈红色，模型采用暗红色。以约 2.89 米层高推算，檐口约 17.8 米，顶部约 20.9 米。不同楼层的住户布置、门牌色和晾衣架数量为近似。

从浦明路 992 号往东看，前方还有一处[树下红顶低屋](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214248/439106)。以东侧道路和张家浜路校准直角两翼、内凹门廊和蓝色小雨棚。用[嘉盈峰东侧航拍](https://oss.gooood.cn/uploads/2023/10/026-k-wah-riverside-e18-residence-atelier-ping-jiang-eid-tianhua-architecture-design-aedas-960x925.jpg)核对朝向和树冠分布。用途和门牌未证实，保留无字立面。楼高、栏杆、树木、车位和车种为估计。13 株树和 5 辆车归本组，未动底城道路、已有植被或动态交通。

[上海校讯中心的新苗幼儿园资料及园门照片](https://www.021school.cn/schools/14292)确认 9 号、校舍面积 1,158 平方米、弧形门棚、橙砖柱和紫色校名。[园区范围](https://www.openstreetmap.org/way/1429938694)和教学楼轮廓分开处理，沿东侧通道放铁艺校门。按面积与 432 平方米轮廓估三层，西端楼梯间顶估高 15.34 米，接近 3D-GloBFP 第 2435 格 617581 条的 15.5 米。[从嘉盈峰望向幼儿园的照片](https://oss.gooood.cn/uploads/2023/10/051-k-wah-riverside-e18-residence-atelier-ping-jiang-eid-tianhua-architecture-design-aedas-960x1440.jpg)可见黄紫条带、草坪屋顶、边缘花盆和弧形楼梯棚。靠街立面、窗分格、场地线和西侧树为近似。

幼儿园与 15 至 18 号之间的黄楼在[东南航拍](https://oss.gooood.cn/uploads/2023/10/026-k-wah-riverside-e18-residence-atelier-ping-jiang-eid-tianhua-architecture-design-aedas-960x925.jpg)与[卫星图](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214247/439106)均可辨认，当前 OSM 建筑底图缺失。采用下文同一 CC BY 4.0 许可的 3D-GloBFP 第 2435 格 617556、617577、617578 三条轮廓，对照南侧住宅校正位置。主屋顶约 20.9 米，局部机房顶约 23 米，北面双坡屋顶约 15.7 米，东面有一组露天折返钢梯。外墙橙黄分色与顶部白带按照片，楼层、窗数和屋面设备为估计。未核实业态或门牌，保持无字。

[张家浜居委会批复](https://www.shanghai.gov.cn/gwk/search/content/c9ef6f5f7d324192b93d3556f1bdbd07)和[街道为老服务清单第 59 项](https://www.pudong.gov.cn/zwgk/azt_sbxx/2025/51/337446.html)确认 27 号。院口中轴线以[照片里的绿色字牌、蓝棚和东端嘉盈峰](https://oss.gooood.cn/uploads/2023/10/033-k-wah-riverside-e18-residence-atelier-ping-jiang-eid-tianhua-architecture-design-aedas-960x1440.jpg)核准，门头依照片写“张家浜居民活动室”。由[卫星图](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214247/439107)核对 19 至 22 号与 28 至 31 号之间的三翼、垃圾房和停车位。依下文同一 CC BY 4.0 许可引用 3D-GloBFP 第 2435 格 617546、617552、617567 三条轮廓，校准每侧外墙。东端低楼按正面实景取单层，北侧主体估两层。五辆静态小汽车、五辆自行车、路灯、电缆弧垂和树冠按图像近似，院落与南侧住宅出入口分开。

## 张家浜路 27 号

[嘉华国际项目页](https://www.kwih.com/sc/mainland-china-properties/navale)确认嘉盈峰和门牌。[设计方的平面、立剖面、航拍及建成实景](https://www.gooood.cn/k-wah-riverside-e18-residence-by-atelier-ping-jiang-eid-arch-tianhua-architecture-design-ltd-aedas.htm)包括首层、十层、十三层三张平面及东、西立面。以张家浜沿街面约 41.37 米定比例，逐层还原白铝板连续收边、黄浦江一侧折向西南的玻璃窗、沿街双列凹阳台及朝内院逐层后退的露台。顶层深色围护与白色格栅单独计高。模型高度按图面比例估算，局部曲率、阴影缝、栏杆间距和屋面设施为近似。

南门依据[张家浜路街边实拍](https://img1.xinmin.cn/xmwb/2024-02-02/70202_p54.jpg)和设计方的[俯视照片](https://oss.gooood.cn/uploads/2023/10/034-k-wah-riverside-e18-residence-atelier-ping-jiang-eid-tianhua-architecture-design-aedas-960x719.jpg)定位。门楣下是底图现有的 `1429938716` 车道，两侧分别布置岗亭和斜拱。门臂抬起，标牌采用独立笔画。在不改动道路的前提下，院内车道两侧补弧线石带、入口短条铺面和 8 个矮桩。西花园补步道和北端彩色地坪，北侧公共绿地和原有树点保持原状。25 株院内树的大小和位置、南侧坡道顶盖与景墙分段为近似。

## 张家浜路 37 弄

[上海公拍档案](https://www.gpai.net/sf/itemArchives.do?Web_Item_ID=21931&v=1)给出 1 号楼共 28 层。[小区楼栋资料](https://m.fang.com/xiaoqu/strategy/sh/1210008699.html)及[东面实景](https://imgcdn.gpai.net/upload/courtfile/2019-1/201901140918536824.jpg)能区分南侧长楼和北侧短楼。用[南面弧窗](https://img1.soufunimg.com/viewimage/agents/2009_09/09/sh/project/1252487182832_000/800x600.jpg)、[侧墙转角](https://img1.soufunimg.com/viewimage/agents/2009_09/09/sh/project/1252487187330_000/800x600.jpg)和[北楼阳台](https://img1.soufunimg.com/viewimage/agents/2009_09/09/sh/project/1252487290266_000/800x600.jpg)校准南楼两道竖井、中央弧窗、转角晾衣架，以及北楼落在三层裙房上方的八层圆弧阳台。北楼下三层弧形阳台留出开敞栏杆，上五层封窗。车库的蓝色拱棚和植草斜坡依据[西侧车道照片](https://imgcdn.gpai.net/upload/courtfile/2019-1/201901140918599082.jpg)，住宅门口的门卫室、张家浜路 37 弄 1–5 号小牌和两辆自行车依据[门口照片](https://imgcdn.gpai.net/upload/courtfile/2019-1/201901140919079124.jpg)。

[华住酒店页](https://m.huazhu.com/Hotel/Detail/8916416)列出 3 号楼的一至三层，[携程介绍](https://m.ctrip.com/html5/hotel/hoteldetail/6799423.html)记载 2020 年开业。门口按[现状正立面](https://dimg04.c-ctrip.com/images/0206a12000cdhk60pEAC5.jpg)和[北角夜景](https://dimg04.c-ctrip.com/images/0222912000ftc28p2938F.jpg)复原雨棚、转门、客厅标志、外推窗、楼名和蓝白灯牌。三段楼体各以本地 OSM 独立轮廓校准，按共边扣除裙房与住宅重叠部分，三项都启用才联动替换碰撞。屋顶设备、绿化、门口铺装、室内可见柜台和五辆车的细部按比例推定。

## 浦东南路 1864 号

[上海公共交通卡站点表第 23 项](https://www.sptcc.com/etc.html)、[高德地点](https://www.amap.com/place/B00155DT1V)与[浦东新区科经委公示第 115 项](https://www.pudong.gov.cn/zwgk/qt-kjw/2025/342/348462.html)核对店名及位置。[卫星图](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214247/439111)可见蓝顶、斜边、东侧树列、南侧折角小楼与北侧低棚。罩棚边界取自 OSM [1429938671](https://www.openstreetmap.org/way/1429938671)。未找到本站正面近照，红黄檐口、白柱、编号牌及灯具参考[上海同品牌照片](https://obj.shine.cn/files/2019/06/21/0f67aa93-372c-4e94-a6fa-87bd10037835_0.jpg)及[杨思站内的照片](https://aos-comment.amap.com/B00153CCEF/comment/beb3d4b182c30a4fe6004fd887c249b2_2048_2048_80.jpg)。泵位、胶管、店面、车位和屋脊高度为估计，未给南北附属用房标注商户。

启用本组后才将原 12 米高的实心碰撞改为四座加油岛、南北低楼、西墙和两辆静态车的轮廓。支路 [1429938672](https://www.openstreetmap.org/way/1429938672) 沿用现有点位和 `layer=-1`，地面高程为 −0.64 米。沿 120.4 米中心线用 `ShanghaiTerrain.walk` 步行，原先在 [1410.40,3931.77] 处受阻，替换后可贯通。`ShanghaiTerrain.fits` 按段取样，每段至多 0.32 米，三种车各 390 个位置。Cybercab、U9X、牵引车在旧版分别有 79、81、83 个姿态受阻，启用后均为零。单独纳入这条负层支路检查时，排除地面以下和薄铺装，从全局 Y −0.562 至 5.1 米的构件距车道边线至少 1.14 米。

## 浦东南路 1888 号

[上海市文化和旅游局酒店资料](https://www.meet-in-shanghai.net/cn/hotels/pudong-hotel-shanghai-656711/)确认门牌、主楼 20 层与辅楼 5 层。[酒店相册](https://www.chinaholiday.com/big5/city_173/66923.html)的[南门近景](https://www.chinaholiday.com/Photos/66923/6548842.jpg)、[沿街角楼](https://www.chinaholiday.com/Photos/66923/6548841.jpg)、[深色塔楼](https://www.chinaholiday.com/Photos/66923/6548838.jpg)与[携程入口照片](https://dimg04.c-ctrip.com/images/0585u12000sno3tsx10DF_W_1280_853_R5_Q70.jpg)用于复原金字、横梁、雨棚、门灯、盆栽、竖肋和玻璃折角。OSM [1429938675](https://www.openstreetmap.org/way/1429938675) 的 14 个角点均保留，原楼高 12 米。按[卫星图西部](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214247/439110)和[东部](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214247/439111)将高楼放在南段，辅楼置于北侧，最高挑檐按 3D-GloBFP 第 2435 格 615416、615440 条估高 80.4 米，北侧楼梯间顶约 24.4 米。遥感轮廓与地面存在偏移，此处只取高度范围。背面窗格、天窗、外机和门廊尺寸为近似。

浦东南路绕到酒店南门的支路 [1429938679](https://www.openstreetmap.org/way/1429938679) 东面最窄，构件距 4 米车道边线至少 0.19 米。沿线步行可过，车辆须提前转向。用 `ShanghaiTerrain.fits` 在下面的 92.1 米圆弧路线每段至多 0.32 米取样，Cybercab、U9X 和牵引车各 311 个姿态通过。直接按底图直角折点 [1430.90,4004.51] 维持朝西姿态到达时，后两者各有一个姿态与墙相交。此处沿用原碰撞轮廓，未更改交通路径。

## 张家浜路与浦城路东南侧

[底图东侧仓库](https://www.openstreetmap.org/way/1429938676)、[街角小楼](https://www.openstreetmap.org/way/1429938677)、[北侧低楼](https://www.openstreetmap.org/way/1429938726)及[卫星图北段](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214247/439110)和[南段](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214248/439110)用于识别浅蓝长屋、街边深蓝短屋与后院红顶。3D-GloBFP 第 2435 格 615437、615413 和 615445 的估高约为 10.4、9.5、9.9 米。615410、615414、615415 条纠正偏移后补两处旧轮廓中间的三间屋，实心墙与通道一同检查。北侧两辆停车与树列按图定位。未能实证具体商户、外墙颜色或门牌，采用两层粉刷墙、瓦屋面或蓝色金属屋面，卷闸门、金属压条、雨棚及空调为近似。

## 茂兴路与微山路

[商业资料](https://shangban.cc/shanghai/buildings/ren-heng-guang-chang-2456)及[仁恒广场资料页](https://www.renhengguangchang.cn/)记载 1997 年落成、四幢高层、一处地面广场及地下车库。[西南街景](https://www.renhengguangchang.cn/images/0loupantu/1.jpg)、[转角窗和裙房](https://www.officezj.com/uploads/images/20220323/0379d15fde3bccb3b8ef7bdc31484e0a.jpg)、[转门和灯棚](https://www.renhengguangchang.cn/images/0loupantu/4.jpg)、[住宅入口](https://www.renhengguangchang.cn/images/0loupantu/3.jpg)和[停车广场](https://www.renhengguangchang.cn/images/0loupantu/2.jpg)用于校准粉红顶段、露天空调、弧窗、三道绿色带窗和金属转门。[房天下相册](https://www.fang.com/xiaoqu/sh-1210888562/)的[石墙标识](https://imgwcs2.soufunimg.com/viewimage/house/2019_07/26/63a26889-4c39-4807-b378-687b963d5e44/216x162.jpg)及[内院视线](https://imgwcs2.soufunimg.com/viewimage/house/2019_07/26/b14d854a-5656-4c70-a922-ac4cf11a8042/216x162.jpg)校准前墙和庭院。楼层资料可核对[20 层](https://shangban.cc/shanghai/buildings/ren-heng-guang-chang-2456)、[21 层](https://m.fang.com/esf/sh/8_1023806516.html)和[25 层](https://m.fang.com/esf/sh/8_1013680980.html)。

[底图北段](https://www.openstreetmap.org/way/369549528)为整块 12 米简模，按[卫星图南片](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107129/219552)与[北片](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107128/219552)保留裙房轮廓。上部按 3D-GloBFP 第 2435 格 614945、614962 条轮廓和高度加两塔，西北估 21 层、东北估 25 层。南侧[西楼](https://www.openstreetmap.org/way/1005505116)和[东楼](https://www.openstreetmap.org/way/1005505117)直接按底图 33 和 32 角点布置，结合 614942 条 60.3 米和 614941 条 64.8 米的估高，分别估 20 和 21 层。将楼层分配到各幢是推定，未给住宅标幢号。门卫、树位、花坛、五辆静态车及出入口位置为近似，围墙和花坛按对应地块载入情况单独启用碰撞。

## 塘桥新路 182 弄

[茂兴大厦](https://www.fang.com/xiaoqu/sh-1210002027/)与[小区资料](https://m.fang.com/xiaoqu/strategy/sh/1210002027.html)用于辨认北楼和南楼。[首层门廊](https://imgwcs2.soufunimg.com/viewimage/house/2019_06/25/1afe37f4-5f83-42d5-a4b6-387cb508a8b4/640x480.jpg)是棕色石材镂空方框和弧形白棚。[南立面](https://imgwcs2.soufunimg.com/viewimage/house/2019_06/25/0feb0394-90e0-4f2a-b039-c4a772675fab/640x480.jpg)和[侧墙](https://imgwcs2.soufunimg.com/viewimage/house/2019_06/25/3102481c-433f-4578-a267-d3f02a199265/640x480.jpg)可见灰色圆角阳台、白色窗间墙和外露空调机位。[北楼](https://www.openstreetmap.org/way/369549375)和[南楼](https://www.openstreetmap.org/way/369549376)沿用原 12 角平面。3D-GloBFP 第 2435 格 614994、614985 条估高约 61 与 58.7 米，[楼层资料](https://sh.zu.anjuke.com/fangyuan/4859122218770434)结合估高推定两幢均按 20 层。参考[街角低屋](https://imgwcs2.soufunimg.com/viewimage/house/2019_06/25/7d6e7ed6-446e-4e58-b23a-2b7c001ee5dd/216x162.jpg)及[卫星图](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214256/439106)安排北门、停车带和树池。值班室位置、树数、窗格分配和机房尺寸均为近似。西墙前不可直接横穿，沿茂兴路到围墙南端再折返门前。

## 张家浜南侧

依[浦东新区 2025 年地段表第 573 至 577 项](https://www.pudong.gov.cn/zwgk/ywjy-jyjzdgz/2025/105/340085.html)核对浦明路 1188 弄家化滨江苑、1228 弄香园、1288 弄国信世纪海景的顺序与门牌。

家化滨江苑底图由三块高 12 米的相邻轮廓组成。[楼盘全貌和东面竖排楼名](https://m.fang.com/xiaoqu/strategy/sh/1210023725.html)、[阳台与南侧庭院实景](https://w.sinyi.com.cn/neighborhood/detail?id=816)和[北侧照片](https://www.focus.cn/xf/sh-10362/)显示上部是连续长楼。沿三块南北边的相接处取中点，分别拟合两条曲线，南侧逐层挑出弧形阳台，北侧设外凸楼梯间，首层保留三块底图占地和三处门厅。[楼层资料](https://www.taiwu.com/zufang/TWZ2026120900455-1.html)为 33 层，按首层约 4.56 米、上部每层约 2.91 米估计，接近下文所列 3D-GloBFP 第 2435 格第 615133、615136 条的 97.53 与 97.17 米。窗距、顶层收口和设备层依据照片近似。

[楼栋相册](https://sh.jiwu.com/loupan/153150.html)可见两侧水池、银色钢架玻璃连廊、靠建筑侧钢栏及花园侧绳栏、白色屋顶格架和会所红色窗帘。会所矩形部分用原底图，圆厅用下文同一许可的 3D-GloBFP 第 2435 格第 615321 条外弧拟合，中心取 `[1044.2,4105.45]`。层数按入口照片，约 12.35 米，屋顶另有约 2.8 米白框。入口小岛、石头、限速牌和岗亭见[入口照片](https://pic.sinyi.com.cn:1443/Sinyi/AnyuanImg/2023-02-15/e2ac3980-b20a-4092-ae1b-4815b850c9ae.JPG)，构件位置和车道宽度为目测。会所键启用时才加入圆厅、岗亭和小岛的地面碰撞，路径及绿化保持独立。

香园西区又称雍江星座。[北侧塔楼](https://news.lianjia.com/sh/xiaoqu/5011000017300.html)可见两座高出屋顶的楼梯间、格架和两处封闭连廊。[沿街照片](https://m.fang.com/xiaoqu/strategy/sh/1210020194.html)和[小区实景相册](https://sh.jiwu.com/loupan/168621.html)用于比对南侧连续凸窗、两栋低楼的黑色阳台栏杆和三角门檐、双侧拱窗门亭及景石圆岛。高层采用[15 层实例](https://www.taiwu.com/zufang/TWZ2026120400768-1.html)，低楼采用[6 层实例](https://m.fang.com/esf/sh/3_432571975.html)。具体层高、窗格组合、入口位置及绿化为估计。六个轮廓维持本地底图位置，按下文 3D-GloBFP 第 2435 格第 615128、615286、615317、615294、615288、615254 条近似高度调节，天线另高约 1.5 米。两座门亭和石柱以及中央花坛随大门键单独启用碰撞。

[国信世纪海景项目资料](https://house.leju.com/sh/56574/xinxi/)给出三栋高约 100 米的短板楼、北两座住宅和南侧办公楼及沿街商业会所的布局。[建筑介绍](https://news.sina.com.cn/o/2011-04-15/151622299776.shtml)提及装饰艺术风格及 3.1 米层高。[从家化向南的照片](https://pic.sinyi.com.cn:1443/Sinyi/AnyuanImg/2023-02-13/95439c14-9476-4dce-8be8-6f1fda0d86a4.JPG)可见三座楼均向东逐段升高，屋面有蓝色围护。[项目相册](https://sh.lizihang.com/loupan/598282.html)可见三开窗组、浅色干挂石材、侧翼蓝玻璃、门厅上方吊杆雨棚、条状洗墙灯和方形水阶。在既有三块底图上各按两层基座、上部 26 至 28 层和屋面围护估计。保留各自原角度。未将底图估计的 12、75.9 或 31.5 米作为楼高。

南侧沿街裙房使用下文同一许可的 3D-GloBFP 第 2435 格第 615237 条，取四角 `[941,4384.5]`、`[945.2,4377.2]`、`[994.6,4405]`、`[990.4,4412.4]`，碰撞随南座启用。按[项目沿江效果图](https://image.lizihang.com/group1/M00/08/A8/rBAOJ1feb9mEYC4BAAAAAJlDH8M109.jpg.1500x1000.wbp.jpg)估算三层、约 12.45 米，未采用该条遥感估高 26.33 米。窗格、铺装、屋面花槽及具体店面数量均为近似，未标注商家。

[从塘桥新路 87 号向东北看](https://www.21boya.cn/dianping/images/upload/coverimg/202401/203785689565a79c3e1e2ec.jpg)能同时核对国信三栋塔的错位关系。朝江的短墙用完整的蓝玻璃面配两侧石材端柱。长立面按[庭院实景](https://image.lizihang.com/group1/M00/08/A8/rBAOJ1feb4WEbR_RAAAAANFuKFw578.jpg)加宽浅色主肋，保留主肋间较细的窗框。

## 九龙仓滨江壹十八

[浦东新区公开的浦明华庭边界](https://www.pudong.gov.cn/zwgk/ysqzzdgk-tqjd/2022/273/14630.html)确认浦明路 1199 弄在张家浜南岸、宁阳小区以北。[GOA 设计说明](https://www.goa.com.cn/project/the-e18-riverside)确认九幢 17 至 18 层住宅和一幢会所。对照[总平面、首层拼接图和入口实景](https://sh.focus.cn/zixun/d992c1fb7f5e4a10.html)及[竣工航拍](https://www.credaward.com/project/the-wharf-e18-riverside/)，从北到南为五座、两座、两座。OSM 则为四块、两块、三块。南排东楼合用两块的外角，补中间约 11.6 米宽的连接段。北排西端参考下文 3D-GloBFP 第 2435 格第 615320 条补一栋，西北角为 `[1125.6,4108.8]`，东南角为 `[1151.6,4127.3]`。

[幕墙顾问资料](https://www.forcitis.com/case/house/209)和[GOA 轴线实景](http://static.goa.com.cn/b5420e50848342f593bff98436a1631c.jpg)用于比对浅色花岗石、仿铜线脚、灰蓝窗和玻璃栏板。根据宽窄开间分设独立窗格、双层通高石框、门廊、低窗墙、栏板和屋面机房。逐楼层数及设备尺寸为估计，常规层高约 3.14 至 3.33 米，不直接采用底图的 12 米缺省高度。

会所位置按总平面估计，参考 3D-GloBFP 第 615301 条和四柱落客区照片校准。按地表做高约 7.8 米的会所、东侧回院、吊灯和窗外栏板，未开挖地下层。水池、树距、花坛和圆形喷泉尺度按照片近似，池水采用项目的天空与城市反射材质。会所及其柱脚、浦明路门房、缺失的住宅体量、水池、喷泉与石栏的地面轮廓跟随对应模型键启用，西门和会所中间保留通道。

## 塘桥渡口

[市交通委渡口图册第 20 页](https://jtw.sh.gov.cn/cmsres/66/66573fc27caa4cc68eadae8ae31ef022/97190933cfbf01996781aa5a6f304efa.pdf#page=20)用于核对塘董线位置。[乘船实拍中的塘桥渡口一节](https://www.gfrog.net/2019/06/take-shanghai-ferry-service/)可见入口右侧售票窗、左侧出口和收拢的金属门，上部是连续玻璃。临江侧两道露台、三幅蓝色遮阳篷和红绿标志相互错开。屋面按约 14 米估算，未照搬包含标志的 3D-GloBFP 估高。站名字库缺少的四个汉字按笔画绘制。横屏只呈现轮渡标识，不模拟实时班次。

底图建筑只框住站房南侧。站房北界和江边蓝棚的位置参考 3D-GloBFP 第 2435 格第 615093、615096、615100 条。保留塘桥新路 1040094391 的原地面和完整宽度，首层两侧站房、闸机、栏杆和信号灯随模型启用碰撞。拱棚跨过步行道，在水面边界内侧止步，没有延伸出可行走的浮码头。近地面按全局 Y 至 2.03 米单独复核，最小横向间距约 0.10 米，入站中线距闸机约 1.58 米。

站房旁独立红砖楼在 OSM 摘录中缺失。对照[从江上回望的照片](https://www.gfrog.net/2019/06/take-shanghai-ferry-service/)与[公交枢纽发车方向的照片](https://finance.sina.com.cn/jjxw/2021-05-29/doc-ikmyaawc8260429.shtml)，两端的弧形山墙对应同一栋楼，连窗与门廊的位置不同。主体取 3D-GloBFP 第 2435 格第 615089 条长约 26 米、宽约 12.7 米的轮廓。临江连窗、东侧小门厅和两坡间的屋顶折线依端面比例推估。两条长立面、树木和临水长凳据照片近似，未认定楼名、年代或使用单位。楼身及地面两处凸出部分随该栋启用碰撞。

### 公交枢纽

[文汇报启用报道](https://www.whb.cn/zhuzhan/cs/20210530/407114.html)说明塘桥新路枢纽位于渡口东南侧的陆家嘴滨江中心。[上海发布现场照片](https://finance.sina.com.cn/jjxw/2021-05-29/doc-ikmyaawc8260429.shtml)可见 1019 站牌、金属框雨棚、斜纹玻璃、栏杆和门前格栅。两处站牌采用启用时的 1019 路与浦卫线，信息牌只做示意，不表示实时运营。雨棚长度、站牌顺序及间距、绿带和长凳为估算。

旧 N1 轮廓北边压到 1155731225 车道东端。仅当 N1 和枢纽都启用时，碰撞墙随首层北面退后约 2.66 米，另加柱、座、门、站牌、信息板和短栏杆碰撞。盲道分支取相邻栏杆间隙的中点，地下通道 1155731227、1232975491 不改动。沿地面 1155731228、1155731225、1232975490 的 100.8 米折线，每段按行进方向、间隔不超过 0.32 米调用 `ShanghaiTerrain.fits`。Cybercab、U9X、拖拉机各取样 328 次。旧轮廓分别有 4、22、56 个采样点受阻，调整后均为 0。这是分段静态空间检查，未模拟动态转向、车辆交通和实际制动。

## 塘桥新路 87 号

[陆家嘴管理局办事地址](https://www.pudong.gov.cn/zwgk/zwgk_zfxxgkzn_kfqgwh_zmqljzglj_gkzn/2022/273/16289.html)与[时代周报到访记录](https://www.time-weekly.com/wap-article/34511)核对进门右侧的 3 号楼。[场馆页](https://www.21boya.cn/dianping/place/detail?id=5702)的[道路交叉口照片](https://www.21boya.cn/dianping/images/upload/coverimg/202401/203785689565a79c3e1e2ec.jpg)可见西侧三层弧窗、东侧六层长楼以及后方国信三栋塔楼。以三座塔楼的转角、三号楼檐口和字架顶角比对机位，采用 22.5 米檐口与接近 3 米的钢架。原简模 12 米只接近三层西翼。3D-GloBFP 第 2435 格第 615090、615091、615243 和 615244 条分别用于西端、主楼后缘和楼梯间的平面校准。保留主体 OSM 南北边界，按西翼实景向西补约 4.9 米，与门柱、花台和伸缩门一起按站点启用碰撞。屋顶文字以照片所摄时期为准，西侧入口小牌用可读的机构简称，未假定当前仍在原位。

东侧 369549449 用原矩形轮廓和 [Esri World Imagery](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer)可见的独立平屋面、设备带。街角照片右边能看到其顶部和部分开窗，四层、机房大小、北面门窗和设备数量为比例估计。沿街四株行道树、修剪绿篱、停放单车的位置参考同一张实拍。自行车以园南街区的静态车形为基础，补车篮、脚踏和轮辐。自行车不接入动态交通，保留现有路网和滨江绿道。

沿同一机位回看左下角，1005505118 的西南角在路边站牌上方，平台线与左侧塔楼底部的交点约高 7.1 米。按两层象牙白实墙、竖向窄窗、露台矮篱、细横栏杆和后退的深色玻璃房处理。3D-GloBFP 第 2435 格第 615102、615278 条的高度差异很大，按原来 23.8 米的体量也会遮住照片里能看到的塔楼。东侧 1005505119 的第 615245 条遥感轮廓伸到了南面独立小楼，交并比仅 0.236。东楼沿用底图的 12 米量级，背面门窗、楼层和设备为估计。

按[卫星图](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214252/439103)补两栋后楼之间的树列、停车位和长方形花池。第 615246 条只用于参考花池范围，池内树种、灯具和车挡为推定。[投资上海服务机构名录](https://www.investsh.org.cn/cn/investsh/tzdtsyxx/2025091116160851414571)列有 87 号 1 号楼西侧的办事地址，无法确认它对应哪栋后楼，因此没有加楼号。

后院花池边按航片留八个垂直车位，四辆静态车分散停入，另有一辆停在东配楼旁。车型、颜色和使用情况均为示意。复用江南组的车壳并增加后视镜、格栅和轮辐，碰撞与车身共用尺寸。远景用每辆 24 面的内壳保持轮廓，避免车窗和车头被简化掉后只剩孤立侧板。东侧树丛仅在东配楼启用后出现。

## 陆家嘴滨江中心

这里取塘桥新路、滨江大道、润江路、微山路与浦明路围合的 KPF 项目。[KPF 项目页](https://www.kpf.com/project/embankment-square)和[建筑师的沿江实景](https://e1.nmcdn.io/assets/kpf2024/wp-content/uploads/imported-files/2526_EmbankmentSquare_2-2160x1441.webp)可见八栋办公楼、铸铝竖片、不锈钢外框以及低楼屋顶露台。[中房网](https://www.fangchan.com/prefecture/112/2020-07-01/6683992821009289726.html)列出建筑、园林和灯光团队。沿江侧做深遮阳框，转角按相邻框架偏移线求交，避免退台处断开。近景入口参考[门厅照片](https://e1.nmcdn.io/assets/kpf2024/wp-content/uploads/imported-files/2526_EmbankmentSquare_4-2160x1441.webp)处理石柱、竖片、顶灯和玻璃门。标识仅表达照片所见时期，现有字库缺字处只做英文，不拼凑缺字或推断当前租户。

楼号采用[园区总图](https://www.21hu.cn/wp-content/uploads/2020/01/00b4370214d3a9335752d54e30dca76d.jpg)。高度优先参考[分栋参数和平面图](https://www.21hu.cn/property/%E9%99%86%E5%AE%B6%E5%98%B4%E6%BB%A8%E6%B1%9F%E4%B8%AD%E5%BF%83)和[主楼资料](https://www.biwuke.com/Loupan/loupanxxnei/642.html)。S2 使用该栋明列的 35.5 米，低于 KPF 概述中的 40 米下限。S3 页上同时写了 40 米与 17 层，和标准层层高、[KPF 航拍](https://e1.nmcdn.io/assets/kpf2024/wp-content/uploads/imported-files/2526_EmbankmentSquare_VideoPlaceholder-png.webp)中两座高楼的比例不符。按 17 层每层 4.5 米、顶部另留约 4 米估算 S3。高低区窗距、入口所在面、机房、风机数量、绿化和灯具间距按图像近似。地面轮廓内保留退台时，局部宽度随地图轮廓调整。

[SWA 景观资料](https://www.credaward.com/project/178549/)中的[轴线图](https://www.credaward.com/wp-content/uploads/application_project/104112/1.jpg)、[广场俯视](https://www.credaward.com/wp-content/uploads/application_project/104112/32.jpg)和[沿路视线](https://www.credaward.com/wp-content/uploads/application_project/104112/01.jpg)用于定位 S1、S2 间通道、条带铺装、台阶、玻璃栏杆和错列种植岛。现有城市地面连续，实际下沉庭院以地面台阶和平台近似，不开放地下层。N1 下穿道路 1155731227 的图层为 −1，地面三条出入路和润江路保持原位。

## 微山路以南

[上海市工商联启用报道](https://www.sfic.cn/hyxq/122/7352)确认万得大厦的主楼高度及两侧五层布局。[正立面与入口照片](https://www.wandedasha.cn/)用于比对红陶板、白石框、转角玻璃、铜框旋转门和门灯。主楼层数在不同招租页中不一致，模型按照片的六开间竖框、双层通高基座和上部约 16 排楼层分格。[独栋资料](https://www.lezubangong.com/news/891.html)列出 1480、1520 号两座裙房及首层 5.4 米、上部层高 4.5 米。南楼顶部斜向蓝色板列取自上文 KPF 航拍，设备、北楼屋顶和前坪分格属推定。

浦明路 1480 号北楼未在当前 OSM 摘录中成栋。参考 Yangzi Che 等人的 [3D-GloBFP part X](https://doi.org/10.6084/m9.figshare.28906499.v3) 第 2435 格第 615041 条单环，按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 使用。将 WGS84 投影到上海场景，取到 0.1 米，四角依次为 `[785.6,4712.2]`、`[818.7,4721.9]`、`[812.4,4744.0]`、`[779.3,4734.4]`。仅用该独立轮廓补北楼，主楼和南楼维持本地 OSM 轮廓。遥感估高不替代建筑方给出的高度。

[上海建工设计总院](https://scdri.scg.com.cn/scg_sheji_sybg/2021-06-07/Detail_165808.htm)给出原名中国海运大厦的建筑立面与中庭轴线。[中远海运竣工说明](https://www.sohu.com/a/295985073_672776)确认主楼 18 层、建筑高度 80 米，[施工单位记录](https://www.shjx.org.cn/userfiles/%E4%BC%9A%E5%88%8A2018%E5%B9%B4%E7%AC%AC1%E6%9C%9F.pdf#page=29)说明裙楼四层。[南侧实景](https://www.sohu.com/a/853710751_121107000)可见主楼连续弧面、顶层退进、上部金属架字、裙楼翘起的西端、沿玻璃收束的银白色水平肋和楔形开口。模型沿原轮廓圆角化，在裙房南侧逐段计算翘高与肋条汇聚位置。顶架字体、弧率、挑出量、设备箱、中庭雨棚和灯位属视觉估计。

## 局部核对范围

逐栋用项目材质、字库和底图生成网格，按导出前相同的 `mergeVertices` 容差 0.00001 米检查顶点、法线、UV 和三角形。还在独立场景查看日间与夜间构件。将地面以上至全局 Y 为 5.1 米的三角形连同地下基脚投影，对照地面道路线段及半宽。此检查不含动态车辆，也不验证每棵树的物理碰撞。

使用局部底图和 `ShanghaiTerrain.walk` 计算以下候选 X、Z 路线，每步不超过 0.37 米。适合后续实机复核。入口内侧、花坛和屋顶不作为通行路线。

| 位置 | 路线 X、Z |
| --- | --- |
| 浦东大酒店门前 92.1 米圆弧路线 | 1446.70、4005.80 → 1434.69、4004.76 → 1433.70、4004.83 → 1432.77、4005.15 → 1431.94、4005.70 → 1431.29、4006.45 → 1430.86、4007.34 → 1430.67、4008.32 → 1429.40、4026.00 → 1428.39、4029.50 → 1425.00、4032.40 → 1418.10、4033.30 → 1406.80、4033.10 → 1394.20、4029.20 → 1378.70、4022.80 |
| 浦东南路转至大酒店门廊前 | 1447.01、4005.82 → 1434.79、4004.86 → 1432.60、4036.46 → 1428.90、4041.70 → 1425.20、4041.20 → 1417.05、4036.64 → 1394.83、4029.45 → 1395.32、4021.52 |
| 浦东大酒店沿街自行车道 | 1437.08、3972.12 → 1434.80、4004.96 → 1432.51、4037.58 → 1432.00、4044.70 |
| 酒店北院和后勤入口 | 1436.85、3974.32 → 1409.69、3972.39 → 1408.66、3993.16 → 1400.22、3988.10 → 1400.94、3968.55 → 1394.37、3968.14 → 1388.84、3965.25 → 1386.76、3966.00 |
| 浦东南路穿过加油站至南出口 | 1452.49、3912.70 → 1441.30、3912.60 → 1413.80、3924.40 → 1411.70、3926.40 → 1410.60、3929.10 → 1408.60、3957.80 → 1410.50、3961.89 → 1414.50、3965.00 → 1437.49、3967.20 → 1449.50、3968.00 |
| 加油站树列内侧 | 1441.30、3912.60 → 1431.04、3917.11 → 1429.84、3932.04 → 1427.97、3960.24 → 1428.31、3966.48 → 1437.49、3967.20 |
| 由浦城路转张家浜路蓝顶屋前 | 1317.90、3977.70 → 1322.40、4001.60 → 1325.60、4023.20 → 1339.10、4024.30 → 1353.20、4028.10 → 1378.00、4037.80 |
| 西侧蓝门和金属格窗 | 1322.40、4001.60 → 1323.69、4010.28 → 1326.77、4008.03 → 1326.87、4006.46 |
| 街角至深蓝屋面下 | 1325.60、4023.20 → 1339.10、4024.30 → 1346.39、4026.28 → 1346.79、4021.70 |
| 夹院两列低屋间 | 1353.20、4028.10 → 1357.34、4022.52 → 1358.99、4017.49 → 1359.24、4010.39 → 1359.41、4005.16 |
| 沿北侧支路至红顶小楼 | 1308.90、3943.60 → 1361.80、3927.60 → 1371.40、3960.40 → 1380.19、3963.90 → 1386.76、3966.00 |
| 沿浦东大酒店西墙至后巷 | 1378.70、4022.80 → 1373.35、4017.26 → 1375.00、4000.37 → 1377.95、3980.04 → 1381.20、3965.25 → 1371.40、3960.40 |
| 茂兴路进中庭到仁恒广场东南楼 | 1054.90、4664.20 → 1047.58、4678.69 → 1032.39、4677.07 → 1029.99、4673.03 → 1016.61、4671.10 → 1004.03、4671.81 → 996.51、4679.68 → 987.86、4685.76 → 988.48、4692.02 |
| 茂兴路转北侧裙房转门前 | 1054.90、4664.20 → 1047.67、4678.15 → 1032.92、4675.30 → 1032.53、4670.55 → 1033.57、4665.57 → 1036.87、4661.54 → 1039.01、4644.98 → 1036.96、4644.79 |
| 微山路侧门绕花坛至西南楼 | 936.70、4738.60 → 969.53、4744.37 → 971.85、4735.36 → 972.73、4727.69 → 972.95、4723.12 → 964.18、4719.86 → 963.85、4706.30 → 965.31、4686.99 → 963.67、4678.20 → 948.75、4675.81 → 945.98、4685.87 |
| 沿微山路绕茂兴路至东北角 | 865.80、4724.90 → 873.30、4726.20 → 936.70、4738.60 → 1015.40、4752.10 → 1054.90、4664.20 → 1060.10、4633.40 |
| 沿浦明路经过仁恒广场 | 873.30、4726.20 → 880.70、4711.40 → 927.88、4623.19 → 951.29、4575.83 |
| 茂兴路沿东墙字牌进大院 | 1060.10、4633.40 → 1054.26、4639.52 → 1050.38、4650.77 → 1048.57、4662.39 → 1044.68、4675.87 → 1028.87、4676.21 → 1011.28、4675.60 → 995.41、4671.09 |
| 中庭沿北侧裙房绕到西面 | 995.46、4669.87 → 975.65、4665.72 → 963.07、4660.88 → 963.37、4656.85 → 948.14、4655.09 → 950.45、4632.75 → 952.28、4611.85 → 961.96、4603.77 |
| 塘桥新路北门至茂兴南楼门前 | 1142.51、4494.34 → 1135.74、4510.45 → 1127.79、4529.89 → 1121.34、4532.77 → 1117.04、4543.98 → 1095.57、4535.73 → 1093.06、4542.27 |
| 北门至茂兴北楼门前 | 1142.51、4494.34 → 1136.11、4509.39 → 1133.56、4509.69 → 1125.61、4505.98 → 1121.09、4502.46 → 1114.15、4499.32 → 1113.25、4501.46 |
| 茂兴路绕南楼外侧至中庭 | 1061.16、4481.81 → 1061.03、4516.14 → 1060.68、4544.09 → 1060.63、4566.59 → 1072.10、4563.58 → 1095.55、4573.39 → 1106.93、4572.23 → 1112.33、4558.02 → 1117.56、4544.18 → 1107.42、4539.79 → 1100.10、4537.67 |
| 茂兴路沿西墙南端至南楼门前 | 1061.41、4462.62 → 1060.28、4537.78 → 1067.86、4538.40 → 1069.85、4537.00 → 1071.80、4535.34 → 1081.80、4534.55 → 1090.12、4536.19 → 1093.51、4539.23 → 1092.44、4542.01 |
| 加油站两排柱间 | 1441.30、3912.60 → 1420.14、3921.42 → 1419.00、3927.34 → 1417.29、3957.25 → 1417.45、3965.19 → 1437.49、3967.20 |
| 北侧停车位到南侧小楼 | 1401.93、3919.84 → 1397.21、3921.76 → 1397.28、3928.32 → 1400.80、3935.97 → 1400.05、3949.09 → 1406.74、3949.27 → 1404.98、3955.53 |
| 沿停靠车辆外侧绕至南出口 | 1441.00、3912.21 → 1435.95、3918.73 → 1430.53、3926.06 → 1428.24、3935.37 → 1427.27、3951.33 → 1427.04、3964.96 → 1437.38、3967.19 |
| 由浦电路 29 弄穿过活动室前坪 | 1127.99、3968.06 → 1134.16、3966.38 → 1146.06、3963.26 → 1155.91、3961.70 → 1161.61、3960.99 → 1165.24、3960.35 |
| 沿车位绕到活动室字牌下 | 1127.99、3968.06 → 1134.16、3966.38 → 1146.06、3963.26 → 1155.91、3961.70 → 1156.32、3959.24 → 1154.80、3953.96 → 1154.77、3951.30 → 1159.74、3950.13 → 1160.92、3953.24 → 1161.50、3955.08 |
| 活动室楼后 | 1125.80、3944.51 → 1130.36、3943.18 → 1133.76、3942.16 → 1136.92、3940.18 → 1142.01、3939.72 → 1150.59、3937.38 → 1158.46、3935.82 → 1161.80、3935.93 |
| 活动室空车位和北廊下 | 1128.53、3964.41 → 1135.87、3964.22 → 1142.38、3962.80 → 1141.95、3959.70 → 1141.03、3955.88 → 1144.15、3954.24 → 1148.22、3952.46 → 1156.13、3950.80 |
| 沿 29 弄经过活动室入口 | 1121.05、3926.08 → 1129.50、3959.72 → 1127.97、3967.74 → 1133.49、3993.62 |
| 浦电路 29 弄车行道向南过幼儿园 | 1107.11、3870.33 → 1111.31、3887.03 → 1115.03、3902.07 → 1119.50、3919.61 → 1126.04、3945.75 |
| 浦电路 29 弄至新苗幼儿园门外 | 1101.51、3850.60 → 1107.03、3870.34 → 1108.94、3877.86 → 1106.54、3878.55 |
| 浦明路到黄楼西侧 | 1042.20、3891.40 → 1055.89、3908.30 → 1072.41、3953.95 |
| 黄楼南面至楼梯间 | 1066.57、3931.71 → 1073.34、3929.45 → 1095.44、3922.18 → 1105.47、3917.73 → 1110.44、3912.74 → 1104.78、3905.78 |
| 幼儿园与黄楼之间 | 1110.26、3890.57 → 1076.57、3902.04 → 1060.36、3906.86 |
| 嘉盈峰南门穿过车道至北侧 | 1240.80、4037.10 → 1240.75、4031.47 → 1240.50、4001.50 → 1239.00、3993.70 → 1234.50、3986.10 → 1227.80、3980.60 → 1223.00、3974.00 → 1221.00、3963.80 → 1221.40、3951.40 → 1219.80、3942.20 → 1216.10、3930.70 → 1187.40、3938.90 |
| 嘉盈峰南门至双层门厅 | 1240.80、4037.10 → 1240.26、4011.92 → 1240.50、4001.50 → 1239.00、3993.70 → 1234.50、3986.10 → 1227.80、3980.60 → 1224.11、3975.50 → 1218.23、3974.93 → 1203.83、3975.27 |
| 嘉盈峰北翼架空柱外侧 | 1221.00、3963.80 → 1214.44、3961.09 → 1211.65、3961.22 → 1208.07、3963.62 → 1204.49、3964.91 → 1201.96、3965.59 |
| 嘉盈峰沿张家浜路人行道 | 1181.15、4023.10 → 1239.43、4028.33 |
| 嘉盈峰西侧门至花园北口 | 1186.78、4031.86 → 1189.30、4003.77 → 1184.41、4002.23 → 1184.63、3997.95 → 1176.54、3957.72 → 1176.22、3951.53 → 1178.35、3947.95 → 1184.77、3941.58 |
| 嘉盈峰南门字牌 | 1223.44、4035.22 → 1224.79、4020.17 |
| 保利东门至南塔 | 917.50、3540.70 → 877.50、3538.60 → 867.31、3564.41 → 861.83、3562.28 |
| 保利沿江绿道 | 729.90、3465.70 → 757.40、3527.30 → 785.30、3591.60 → 790.10、3603.70 → 806.20、3654.10 |
| 保利低楼与双塔之间 | 从 774.50、3467.10 沿 1429697418 逆序走到 854.40、3597.20 |
| 世茂北门通道 | 1053.08、3069.77 → 1070.74、3062.26 → 1092.35、3053.06 → 1102.84、3048.60 |
| 世茂北侧扶梯前 | 1053.08、3069.77 → 1069.43、3062.82 → 1067.50、3058.25 |
| 世茂浦城路侧人行道 | 1048.06、3028.61 → 1089.60、3129.83 → 1092.98、3133.93 → 1098.03、3136.35 → 1104.12、3136.37 |
| 世茂橱窗前与绿化带 | 内侧 1068.16、3070.94 → 1085.51、3111.61，外侧 1048.47、3038.33 → 1088.14、3131.86 |
| 世茂南厅 | 1104.12、3136.37 → 1105.50、3132.75 → 1104.01、3129.31 |
| 世茂办公连廊下 | 1104.15、3136.34 → 1140.48、3120.51 |
| 南商大厦南门 | 905.42、3866.05 → 939.87、3794.39 → 952.99、3790.44 → 951.97、3786.77 |
| 南商大厦中庭 | 862.12、3780.22 → 915.50、3764.64 → 925.18、3798.69 → 939.87、3794.39 |
| 泰隆北侧服务路穿内院至南出口 | 873.10、3604.09 → 853.30、3657.59 → 855.76、3665.44 → 852.09、3679.78 → 843.09、3703.01 → 853.55、3707.06 → 847.68、3722.22 → 850.90、3742.10 |
| 泰隆北入口往东岸绿道方向 | 853.30、3657.59 → 848.99、3662.98 → 832.78、3657.70 → 830.66、3656.87 → 831.28、3653.65 → 824.42、3650.99 → 820.82、3650.06 → 809.86、3653.24 → 817.79、3675.89 |
| 泰隆内院桌椅间通道 | 853.30、3657.59 → 842.38、3661.97 → 838.00、3673.26 → 841.17、3679.56 → 840.60、3686.95 → 843.83、3688.96 → 841.42、3697.39 → 844.62、3699.06 |
| 泰隆花墙外侧 | 811.00、3657.08 → 831.81、3716.54 → 833.76、3718.09 → 847.68、3722.22 |
| 泰隆沿东岸绿道 | 806.20、3654.10 → 821.70、3703.20 |
| 家化入园双车道 | 北线 1076、4121.90 → 1032、4121.90，南线 1076、4134.20 → 1024、4134.20 |
| 家化会所至连廊 | 1032、4121.90 → 1025.40、4120.70 → 1019、4111.50 → 1018.49、4090.30 → 1013.63、4089.31 |
| 家化连廊西行 | 1013.63、4089.31 → 990.81、4085.41 → 978.51、4084.03 → 968.87、4084.49 → 960.52、4086.47 → 953.52、4089.55 → 944.74、4097.14 → 937.30、4105.45 |
| 滨江壹十八西门进园 | 1109.31、4179.5 → 1176.2、4179.5 → 1186.7、4177.06 → 1255.4、4177.06 |
| 倒影池北岸至会所 | 1255.4、4177.06 → 1255.4、4172.5 → 1275.4、4172.5 → 1275.4、4182.4 → 1292.6、4182.4 |
| 北排正中门前 | 1265.1、4172.5 → 1265.1、4156.51 |
| 倒影池南岸 | 1186.7、4187.74 → 1255.4、4187.74 → 1255.4、4192.7 → 1262.24、4192.7 |
| 水渠西侧至喷泉 | 1262.24、4192.7 → 1262.24、4262.8 → 1265.4、4265.1 → 1265.4、4270.44 |
| 喷泉内圈北侧 | 1221.9、4276.6 → 1259.43、4276.6 → 1260.98、4272.18 → 1265.4、4270.44 → 1269.81、4272.18 → 1271.41、4276.6 → 1312.4、4276.6 |
| 香园大门绕岛入园 | 1080.06、4234.42 → 1065.55、4231.54 → 1058.76、4227.21 → 1054.74、4226.41 → 1048.79、4228.14 → 1037.45、4233.78 → 1002.41、4225.52 |
| 香园中楼门前 | 973.93、4146.34 → 1013.07、4148.50 |
| 国信北座庭院 | 882.23、4230.50 → 924.31、4253.59 |
| 国信中座庭院 | 938.38、4312.72 → 978.59、4335.06 |
| 国信南座门厅与裙房之间 | 952.63、4372 → 1001.98、4398.45 |
| 塘桥新路沿街裙房 | 940.87、4386.32 → 989.01、4413.44 |
| 塘桥渡口沿中线至江边 | 819.60、4319.80 → 782.90、4298.80 → 760.33、4285.89 |
| 渡口南转滨江步道 | 782.90、4298.80 → 777.80、4309.10 → 762.00、4298.40 → 752.90、4308.60 |
| 站房售票窗 | 817.82、4318.78 → 809.12、4313.80 → 810.49、4309.85 |
| 红砖楼临江面至渡口南侧 | 753.83、4307.84 → 757.48、4312.51 → 769.50、4319.42 → 774.50、4313.48 |
| 红砖楼东门 | 805.93、4344.59 → 801.22、4336.93 → 800.79、4332.96 → 800.11、4332.57 |
| 公交枢纽平台 | 824.80、4368.03 → 862.91、4387.09 → 875.12、4393.74 |
| 公交枢纽西口至候车室 | 836.91、4369.18 → 834.97、4373.07 → 842.84、4377.03 → 842.54、4377.64 |
| 候车室正面至信息牌 | 843.93、4373.14 → 842.15、4376.69 → 858.85、4385.13 → 858.65、4385.55 |
| 公交枢纽东口至长凳 | 853.49、4378.18 → 851.81、4381.53 → 850.06、4380.82 |
| N2 东门 | 873.08、4477.35 → 848.83、4464.90 |
| S1、S2 间 | 713.92、4559.97 → 773.30、4591.01 |
| 润江路南侧 | 743.16、4501.88 → 837.99、4551.44 |
| 中庭西缘 | 806.17、4537.03 → 767.00、4611.98 |
| 万得大厦入口 | 837.92、4781.52 → 819.78、4776.29 |
| 万得大厦沿街前坪 | 841.16、4748.11 → 818.59、4826.32 |
| 中远海运中庭 | 647.36、4694.07 → 669.66、4700.97 → 681.63、4699.97 |
| 中远海运裙房外 | 648.86、4726.42 → 715.93、4746.50 |
| 兰庭入口南绕喷泉 | 1175.30、3458.90 → 1189.40、3455.60 → 1199.80、3458.60 → 1207.80、3452.20 → 1236.40、3443.40 → 1243.00、3432.50 |
| 兰庭喷泉北侧 | 1189.40、3455.60 → 1198.00、3449.20 → 1207.80、3452.20 |
| 兰庭南楼架空层 | 1218.31、3453.97 → 1221.13、3466.04 → 1226.55、3467.46 → 1238.94、3483.44 |
| 兰庭北楼架空层 | 1211.03、3446.43 → 1206.93、3428.90 → 1207.98、3425.97 → 1214.04、3399.10 |
| 兰庭花架中轴 | 1193.32、3443.74 → 1225.45、3436.22 |
| 兰庭外围支路 | 1160.50、3398.40 → 1193.20、3389.50 → 1243.40、3400.80 → 1267.60、3463.90 → 1239.30、3487.00 |
| 兰庭配楼东侧 | 1267.60、3463.90 → 1282.60、3494.70 |
| 浅深门前支路 | 1068.80、3241.00 → 1067.20、3233.40 → 1067.80、3224.50 → 1071.80、3216.20 → 1078.60、3208.60 → 1088.30、3203.30 → 1103.70、3196.00 |
| 浅深门前弧廊 | 1064.54、3248.79 → 1063.46、3243.87 → 1062.98、3238.85 → 1063.13、3233.81 → 1063.89、3228.82 → 1065.25、3223.97 → 1067.20、3219.32 → 1069.70、3214.94 → 1072.72、3210.90 → 1076.21、3207.26 → 1080.12、3204.07 |
| 浅深正门前 | 1082.14、3229.85 → 1065.07、3223.91 |
| 全季酒店至浦东南路转角 | 1279.40、3155.35 → 1347.55、3134.34 → 1337.62、3102.11 |
| 全季酒店旋转门前 | 1291.58、3161.45 → 1288.19、3150.46 |
| 潍坊邮政所转角 | 1335.61、3137.27 → 1333.30、3129.78 → 1343.78、3126.55 → 1338.85、3110.57 |
| 全季西北侧支路 | 1277.10、3162.00 → 1268.90、3134.70 → 1275.50、3124.80 → 1314.10、3112.60 |
| 浦城小区西门至东边界 | 999.30、2949.10 → 1066.50、2919.10 → 1161.30、2876.60 |
| 浦城小区南北支路 | 1066.50、2919.10 → 1099.00、2994.90 |
| 浦城小区首排以南 | 1009.32、2972.10 → 1076.58、2942.86 |
| 浦城小区中排以南 | 1021.60、2999.60 → 1088.58、2970.48 |
| 振东大楼北侧 1466 弄 | 1385.00、3233.10 → 1328.00、3259.90 → 1296.10、3273.20 → 1216.90、3299.50 |
| 振东大楼南侧支路 | 1397.20、3281.30 → 1375.80、3290.50 → 1328.00、3311.00 |
| 振东大楼东侧浦东南路 | 1385.00、3233.10 → 1397.20、3281.30 |
| 百富达东门支路 | 1459.30、3566.20 → 1395.60、3575.50 → 1393.20、3578.00 → 1392.70、3581.50 → 1400.50、3609.50 → 1345.90、3625.10 |
| 百富达北侧绕南院 | 1449.13、3567.73 → 1396.84、3575.33 → 1401.41、3606.76 → 1407.78、3609.37 → 1413.45、3634.26 → 1455.25、3628.33 |
| 百富达东门至岗亭 | 1449.54、3567.93 → 1439.83、3569.36 → 1436.47、3569.85 → 1435.84、3565.53 |
| 百富达一号楼门前 | 1422.32、3571.61 → 1422.93、3575.63 → 1404.33、3578.23 → 1398.07、3576.13 |
| 百富达 2 至 5 号门前 | 1392.93、3581.46 → 1386.84、3578.04 → 1332.25、3593.28 → 1321.25、3595.85 |
| 百富达 6 至 9 号门前 | 1400.47、3609.57 → 1397.01、3615.30 → 1343.67、3630.09 → 1334.97、3634.72 |
| 百富达北排向阳面 | 1337.54、3613.68 → 1397.15、3597.05 |
| 百富达南排向阳面 | 1342.51、3654.59 → 1345.53、3651.77 → 1407.73、3634.52 |
| 浦明附小西巷至南门 | 1282.60、3494.68 → 1289.69、3509.16 → 1302.60、3532.36 → 1362.55、3513.28 |
| 浦明附小西巷全段 | 1267.55、3463.88 → 1282.60、3494.68 → 1289.69、3509.16 → 1302.60、3532.36 → 1308.50、3542.81 → 1316.67、3563.76 |
| 浦明附小南门至教室 | 1361.88、3513.48 → 1361.51、3509.42 → 1359.74、3504.83 → 1306.58、3519.71 |
| 浦明附小东侧入口 | 1394.92、3475.34 → 1387.49、3477.53 → 1384.53、3482.88 → 1392.54、3511.72 → 1374.00、3517.09 → 1357.46、3495.50 → 1362.06、3511.09 |
| 浦明附小环形跑道 | 1380.59、3488.05 → 1385.75、3505.51 → 1385.85、3509.60 → 1383.90、3513.19 → 1380.42、3515.32 → 1376.34、3515.42 → 1372.75、3513.47 → 1370.62、3509.99 → 1365.45、3492.52 → 1365.35、3488.44 → 1367.30、3484.85 → 1370.79、3482.72 → 1374.87、3482.61 → 1378.46、3484.57 → 1380.59、3488.05 |
| 浦明附小北院 | 1389.97、3477.17 → 1385.41、3477.62 → 1381.92、3464.51 → 1301.51、3488.31 → 1292.42、3497.05 |
| 张家浜口滨水步道 | 877.86、3987.92 → 890.24、3988.49 → 892.47、3994.22 → 897.19、3999.42 → 904.22、4001.28 → 950.91、4006.81 |
| 旧办公楼西侧进廊 | 904.20、4001.29 → 912.88、4002.35 → 919.40、4003.00 → 919.30、3999.59 → 917.76、3995.61 |
| 旧办公楼外廊穿出 | 917.76、3995.61 → 919.86、3994.84 → 921.96、3994.11 → 924.52、4000.08 → 925.30、4003.78 → 940.59、4005.66 → 942.03、3996.80 |
| 旧办公楼北绕东侧 | 902.55、3989.42 → 911.50、3984.05 → 914.46、3977.66 → 923.96、3974.34 → 928.07、3974.98 → 932.89、3987.17 |
| 旧办公楼西转北门 | 904.20、4001.29 → 907.35、3997.60 → 903.46、3987.29 → 911.43、3982.87 → 912.64、3986.49 |
| 旧办公楼东侧花池 | 925.66、3996.77 → 931.28、3995.86 → 932.17、3995.65 → 925.82、3978.56 |
| 新张家浜外浦明路 | 1035.34、3943.49 → 1040.32、3961.05 → 1048.38、3989.53 → 1051.73、4002.24 → 1055.67、4015.36 |
| 新张家浜东侧柱廊 | 1049.87、3995.73 → 1042.00、3997.29 → 1036.01、3998.27 → 1028.93、3999.25 → 1025.70、3989.95 → 1019.66、3968.97 → 1025.69、3970.21 → 1031.31、3980.17 |
| 新张家浜西侧廊架 | 997.10、4012.30 → 996.67、4009.91 → 1001.45、4006.39 → 1000.16、4000.60 → 992.33、3972.19 → 991.72、3969.02 → 1027.54、3959.22 → 1029.46、3973.67 → 1035.08、3993.66 |
| 新张家浜南侧临河路 | 997.00、4012.34 → 1006.42、4014.86 → 1014.16、4011.80 → 1023.84、4007.10 → 1023.34、4001.97 → 1042.24、3997.40 → 1049.81、3995.77 |
| 从泵站向东绕至浦电路 29 弄 23 号 | 1049.61、3995.82 → 1078.89、3988.87 → 1072.95、3968.05 → 1069.84、3957.12 → 1081.09、3957.86 → 1108.16、3949.58 → 1117.39、3948.66 |
| 张家浜路进小区车道至 3 号 | 1140.90、4027.30 → 1127.99、3967.80 → 1129.50、3959.70 → 1107.10、3870.30 → 1163.50、3854.00 |
| 东南角 32 号单元门前 | 1140.90、4027.30 → 1133.31、3991.06 → 1144.98、3993.05 → 1167.67、3988.92 → 1167.72、3992.62 |
| 沿浦明路桥东北角转张家浜路 | 1042.31、3891.70 → 1055.90、3908.30 → 1083.40、4006.60 → 1087.49、4015.50 → 1092.80、4021.20 → 1099.20、4023.10 → 1139.20、4027.10 → 1140.90、4027.30 |
| 南侧 28 号单元门前 | 1127.99、3967.80 → 1138.13、3965.72 → 1160.59、3962.46 → 1162.54、3965.37 |
| 泵站原机位至红顶庭院蓝雨棚 | 1049.61、3995.82 → 1086.40、3986.82 → 1104.80、3982.10 → 1108.98、3999.53 |
| 院前通道至北侧居民楼 | 1080.36、3988.14 → 1085.24、3986.94 → 1129.86、3976.10 → 1128.02、3967.85 → 1129.50、3959.70 → 1107.10、3870.30 |
| 京城大厦西门绕车库至北侧 | 1261.87、4038.39 → 1249.72、3999.34 → 1264.88、3994.63 → 1251.64、3952.10 → 1303.41、3937.00 |
| 张家浜路转浦城路至全季酒店 | 1262.88、4037.96 → 1284.80、4033.11 → 1316.30、4024.90 → 1325.60、4023.20 → 1322.40、4001.60 → 1317.90、3977.70 → 1315.65、3968.99 → 1302.69、3973.02 |
| 全季酒店落客区外侧 | 1316.36、3995.29 → 1298.83、3938.95 |
| 京城大厦西门至住宅门厅 | 1260.42、4031.93 → 1250.20、3999.08 → 1271.36、3992.50 → 1272.34、3995.65 |
| 浦城路至酒店转门台阶前 | 1315.74、3968.96 → 1302.61、3973.05 |
| 塘桥新路 87 号西门至后院 | 832.66、4327.84 → 839.06、4320.82 → 843.23、4313.44 → 846.85、4308.86 → 860.75、4315.52 → 868.60、4321.79 |
| 塘桥新路 87 号沿树列内侧 | 825.28、4317.25 → 839.31、4325.21 → 851.76、4332.29 → 853.79、4332.27 → 884.27、4349.38 → 892.21、4353.84 → 903.92、4360.45 |
| 塘桥新路 87 号东楼与主楼间 | 881.67、4357.03 → 895.23、4333.67 → 890.10、4327.58 → 868.54、4319.57 → 847.52、4308.45 |
| 塘桥新路 87 号东楼北侧 | 905.48、4368.69 → 901.90、4359.93 → 913.61、4338.82 → 897.62、4330.58 → 895.58、4333.99 → 879.47、4325.21 |
| 塘桥新路 87 号两栋后楼之间 | 845.39、4307.38 → 856.81、4311.57 → 870.14、4318.98 → 877.89、4303.55 → 881.24、4288.95 → 885.08、4281.49 |
| 塘桥新路 87 号绕西侧露台 | 843.24、4310.68 → 844.18、4304.40 → 851.85、4290.58 → 859.61、4275.46 → 865.66、4267.72 → 871.46、4267.42 → 887.41、4274.34 |
| 塘桥新路 87 号绕后院花坛 | 851.97、4309.13 → 870.11、4318.91 → 895.81、4329.32 → 904.94、4312.26 → 888.99、4303.92 → 878.84、4301.90 → 869.18、4317.12 |
| 塘桥新路 87 号两处空车位 | 873.68、4319.81 → 879.90、4320.85 → 882.29、4316.29 → 879.89、4320.89 → 891.09、4326.85 → 893.35、4322.53 → 895.52、4323.49 → 902.23、4317.66 |
| 沿东岸绿道至 87 号门前 | 821.83、4323.02 → 826.39、4317.18 → 834.85、4318.79 → 840.25、4320.26 → 844.86、4318.72 |
| 为老服务中心前坪 | 1444.70、3623.28 → 1442.64、3592.01 → 1445.36、3591.44 → 1445.50、3596.69 → 1454.19、3598.29 → 1463.34、3598.13 |
| 为老服务中心南侧 | 1463.48、3617.87 → 1446.66、3618.93 → 1444.47、3620.66 → 1444.94、3628.24 → 1419.03、3630.07 |
| 振东大楼东侧绕南侧到西院 | 1370.13、3240.14 → 1388.08、3284.15 → 1337.87、3306.02 → 1332.97、3293.99 → 1331.68、3289.82 → 1326.43、3276.88 |
| 振东大楼门前扶手内侧 | 1345.11、3251.86 → 1348.31、3258.73 → 1357.96、3254.80 |
| 振东大楼西院健身区至楼后 | 1331.47、3257.39 → 1338.01、3273.46 → 1340.58、3280.18 → 1339.62、3282.37 → 1333.75、3284.54 → 1335.77、3289.71 → 1348.69、3284.56 → 1374.93、3274.97 |
| 兰馨影城西路和门前支路 | 1111.20、2771.70 → 1100.50、2776.40 → 1062.80、2793.60 → 1083.70、2841.00 |
| 兰馨影城东路 | 1100.50、2776.40 → 1123.30、2825.20 |
| 兰馨影城门前 | 1098.50、2778.59 → 1066.45、2793.27 |
| 兰馨影城后门 | 1126.36、2835.78 → 1092.18、2851.43 |
