# 上海地标 Blender 细节档案

2026-09-08。编辑源为 `design/space/scenes/shanghai.blend`，保留地理位置、所有运行根节点、已有独立楼体、招牌和海关钟表。制作脚本 `../scripts/refine_shanghai_landmarks.py` 是一次性增量作者工具；已有本批修订标记时拒绝重新生成。日常继续编辑 `.blend`，再运行 `cd core && pnpm space:batch --asset shanghai`。

## 2026-12-19 陆家嘴核心区

空间中的 X 向东，Y 向上，Z 向南，单位为米。地图按 [OpenStreetMap](https://www.openstreetmap.org/copyright) 建筑与道路顶点定位。建筑局部 Y 从街面算起，场景街面约为 −0.65。每一组新构件只接替指定的地图轮廓。垂直幕墙上的楼层、设备、开间、标牌、入口标高和灯具在没有详图时由照片比例估计。玻璃反射从周围建筑平面和高度分层计算，媒体图案独立绘制，现场照片只参与校对。完整来源列在网页的「本页来源与建模说明」。

| 对象 | 建模依据与边界 |
| --- | --- |
| 东方明珠 | [上海市土木工程学会](https://www.cnssce.org/50/201308/1220.html)给出三根直筒直径 9 m、三根斜撑直径 7 m 和三个主球体直径 50、45、14 m。按[设计访谈](https://www.cnssce.org/38/202010/2537.html)还原七组横梁，参考[仰视实拍](https://commons.wikimedia.org/wiki/File:2010_Oriental_Pearl_Tower,_Shanghai_01.jpg)制作三角幕墙、下球圆窗、折线连廊、上球分层及天线。这批位置调整以原场景塔心为基准。 |
| 震旦国际大楼和博物馆 | 金色弧面与两个退台侧翼共用地块原点，停机坪参照[约 179.8 m 的顶部标高](https://bkso.baidu.com/item/%E9%9C%87%E6%97%A6%E5%9B%BD%E9%99%85%E5%A4%A7%E6%A5%BC/0)。[弧面灯幕](https://redhotmedia.com.cn/outdoor_info_67060.html)按展开宽 57 m、高 63 m 控制，沿曲面保留窗框。[博物馆](https://www.auroramuseum.cn/zh/about-us)单独建模，幕墙、层间通廊、平台和出入口均有进深。 |
| 花旗集团大厦 | 180 m 主楼与沿街银行的外轮廓分开。13、27 层参考[工程资料](https://yajuyun.com/cms/2024/08/09/5450/)，暗色设备层与屋顶格栅分段。[改造项目](https://www.joywayled.cn/news/374.html)用于区分西侧灯幕与屋顶灯光。西南面灯幕采用 43.2 × 139.6 m 的[媒体规格](https://zfcg.changzhou.gov.cn/upfiles/fromtuisong/20230423/20230423161408_1475.pdf#page=2)，各单位标牌按实景朝向布置。 |
| 未来资产大厦 | [楼高 180 m](https://www.skyscrapercenter.com/building/mirae-asset-tower/2345)，四个外鼓立面按地块拟合为圆角方形，每圈 104 开间。用[施工方的说明](https://www.zjszzs.com/product/641.html?productCateId=83)区分波形玻璃底座、23 m 檐线和竖向构件。屋顶机组位置来自俯视关系。 |
| 浦东香格里拉 | [浦江楼](https://www.skydb.net/building/86931529/pudong-shangri-la-hotel/)按浅色墙身、深窗和铜色坡屋顶分组。紫金楼按[施工方说明](https://www.linkedin.com/posts/wah-heng-glass-and-aluminium-group_were-incredibly-proud-to-have-played-a-key-activity-7296900728667656192-O8dz)建幕墙锯齿、V 形玻璃和斜冠。根据[酒店会议场地尺寸](https://www.shangri-la.com/shanghai/pudongshangrila/meetings-events/event-spaces/)与[楼层导览](https://sitecore-cd.shangri-la.com/-/media/Shangri-La/shanghai_pudongshangrila/MSR/Service-Directory.pdf#page=2)布置宴会厅、落客区、露台和泳池，车道、窗位和屋顶球场为视觉拟合。 |
| 国金中心 | [Pelli Clarke & Partners](https://pcparch.com/work/shanghai-ifc)公布北塔 260 m、南塔 250 m。[结构论文](https://global.ctbuh.org/resources/papers/download/973-case-study-shanghai-ifc.pdf#page=5)用于区分酒店与办公区的开间。分别建折面、设备带、屋顶检修设施和 FLAIR 露台。商场中庭、巨型斜柱、屋顶花园和国金汇按[俯视与街景](https://www.skyscrapercenter.com/complex/167)校对，平层商铺对应历史参考。 |
| 苹果浦东店 | 按[结构工程方资料](https://www.eocengineers.com/projects/apple-pudong-109/)与[下沉庭院照片](https://megaconstrucciones.net/images/rascacielos/foto3/shanghai-international-finance-center-22.jpg)布置玻璃圆筒、通高肋和旋梯。地面单独开孔，沿台阶下降能看到下层门厅。水面、阔叶树阵和两侧通道依据地图及照片估算。 |
| 正大广场 | [设计方](https://www.jerde.com/projects/8354/super-brand-mall)所示临江金色圆弧和东门入口分别用照片校准。主体檐口约 49.94 m，西侧两层圆弧半径约 32.79 和 34.94 m。东门按[侧视](https://note.com/kei_natsui/n/nf491862d4e8f)及[正视](https://www.iok2u.com/images/1-Rain/Tour/tw_china/20240921/p/IMG_1251.webp)区分主梯下到街面、左侧扶梯到三楼。屋顶平台包含退台、室外座席、护栏、设备和检修走道。 |
| 富城路三角绿地 | [工程介绍](https://www.safehoo.com/Essay/Build/202107/5646181.shtml)确定地上一层和地下空间的关系。地图 relation/6651434 保留中庭原洞，南端另开过街阶梯口。屋顶步道与商场西面二层的桥面 Y 约 4.35。沿街店名按地图 POI 定位，店铺经营状态会变化。 |
| 明珠环 | [工程文献](https://www.cnssce.org/32/201301/1596.html)给出直径 117.5 m、总宽 9.7 m。内外半径 53.9、63.6 m，桥面 Y 为 6.10。按[合龙报道](https://news.sina.cn/sa/2010-01-07/detail-ikmyaawa2462485.d.html)保留步行净宽，按[花廊照片](https://sghexport.shobserver.com/html/baijiahao/2025/01/23/1502509.html)处理喇叭形桥墩、圆角包板、玻璃和上下挂花。桥心与环岛花坛中心相距约 14 m。按[2026 年绿化方案](https://www.pudong.gov.cn/zwgk/14482.gkml_ywl_lhlygl/2026/69/352786.html)和[设计访谈](https://finance.sina.com.cn/jjxw/2026-10-01/doc-inittqyc6515133.shtml)重建石库门、五组牡丹和卷草花带。交通标线为航拍估计。 |
| 东方浮庭与世纪连廊 | 按[上盖资料](https://www.chinametro.net/index.php?aid=24738&id=539&m=mobilenewscon)保留桥下通道、上层商铺及绿化平台。东侧按[公开工程介绍](https://cpc.people.com.cn/n/2013/0227/c87228-20611388.html)还原约 9 m 宽的连廊、三处落地梯和电梯。地图轴线约 537.5 m，对照[公布长度约 543 m](https://www.shanghai.gov.cn/nw15343/20250106/5664fd06ca3d41f791e4dc09fb5644e8.html)。入口与国金、环球和览海地块共边，地铁 1 至 7 号口外观按公开资料和道路关系估计。 |
| 丰和路广场 | 按[材料项目页](https://thermory.com/case-studies/disney-store-shanghai/)制作弧形改性木墙、玻璃店面和灯光橱窗。参考[照明照片](https://www.targetti.com/en/Projects/Disney-flagship-store-Shanghai)和[业主资料](https://thewaltdisneycompany.com/news/new-clock-tower-debuts-at-shanghai-disney-store-plaza/)建 18 m 四面钟楼、齿轮、铜色弧顶与球形饰件。八根指针在网页跟随场景时间，Blender 静止姿态为 09:00。室内货架为示意布置。 |
| 浦东海关与万向大厦 | [海关](https://www.skydb.net/building/949055734/shanghai-pudong-customs-building/)按 137.3 m 控制屋顶，保留圆塔、36 道竖肋、弧形翼楼和门廊。万向大厦按[设计方](https://www.gmp.de/en/projects/524/wanxiang-plaza-office-building)的 79 m 高度、浅色石框和 10 × 8 的立面开间处理，细分钢构和窗内照明。 |
| 浦东美术馆 | 按[建筑摄影](https://www.gooood.cn/museum-of-art-pudong-map-by-ateliers-jean-nouvel.htm)处理石材外墙、两层镜厅、挑檐、西侧花园与东向窗景。临江玻璃参考[北玻](https://tempering.northglass.com/newsInfo/174.html)给出的 3 × 12 m 和 3 × 6 m 规格。实景图 015 用于校对室内平视构图。镜厅的现场内容和展陈会变化，网页使用自行绘制的底图。 |
| 风塔与亲水平台 | [隧道风塔](https://news.sina.cn/2018-04-10/detail-ifyuwqez7876131.d.html?wm=3049_0015)分别按 57 和 49 m 控制。参照[富都段高程](https://www.thepaper.cn/newsDetail_forward_24477026)、[滨江改造](https://www.caapai.com/ljz-pic/)和[咖啡亭照片](https://my.trip.com/moments/detail/shanghai-2-142693007?locale=en-MY)区分临水层、半地下商铺和上层栈道。工程高程减 3.95 m 映射至原有江面系统，树冠、座椅、店内设施和细部形状由照片估计。 |
| 上海国际会议中心 | [设计院](https://www.ziad.cn/product/13.html)给出 40 m 主楼和直径 50、38 m 的玻璃球。按主办方[一层](https://bravodam.csmc-cloud.com/shicc-prd/%E9%85%92%E5%BA%97%E6%95%B4%E7%AB%99/cn_floor01.pdf)、[三层](https://bravodam.csmc-cloud.com/shicc-prd/%E9%85%92%E5%BA%97%E6%95%B4%E7%AB%99/cn_floor03.pdf)和[七层](https://bravodam.csmc-cloud.com/shicc-prd/%E9%85%92%E5%BA%97%E6%95%B4%E7%AB%99/cn_floor07.pdf)校对临江十个拱窗、客房分间和三个入口。按[西球特写](https://news.sina.com.cn/o/2017-10-13/doc-ifymvece1822783.shtml)处理两处城市标志。球面色块从现有 Natural Earth 数据做分片采样，按材质分组，属于建筑装饰。球心标高、涂层转角、庭院与[酒店门廊](https://www.kkday.com/zh-cn/product/525917)细部为估计。 |
| 东方明珠游船码头 | 按[致正建筑的平面和实景](https://www.gooood.cn/waiting-lounge-of-oriental-pearl-cruise-dock-by-atelier-z.htm)还原候船厅。三片折板在庭院各有一个落地点，圆形服务台上方设九道同心天花。旧海鸥舫地下部位保留两处出入口及覆土轮廓。两个登船桥按各自轴线接浮码头，蓝色透光板与六跨棚参考[照明方案](https://sdj.alighting.com/Design/show/3855.html)。地形、灌木和灯杆位置由图像估算。 |
| 上海之星 | [海事试航通告](https://js.msa.gov.cn/art/2024/4/16/art_290_1494350.html)列明船长 49.90 m、宽 14 m、水面以上最高 15 m。以[启航活动](https://www.prnasia.com/story/462650-1.shtml)的[侧视图](https://mma.prnasia.com/media2/2518376/image_825504_7589515.jpg?p=publish)为主，结合[市文旅局照片](https://whlyj.sh.gov.cn/yshd/20240909/abef649a19ee49b5b5be8e3d99282d92.html)重画贯通舷窗、廊座和顶层栏杆。泊位、船内桌椅和灯光为场景布置，独立于江上航行的船组。 |
| 北岸步桥与驿站 | [汇之桥](https://www.gooood.cn/pedestrian-bridge-over-shanghai-taitong-ferry-station-china-scenic-architecture-office.htm)按分支 4 m、汇合后 6 m 的桥面跨越泰同栈，桥下安排渡口和小庭院。以[望江驿](https://www.archiposition.com/items/20190220050306)、[望江亭](https://www.archiposition.com/items/20210813032732)和[船厂滨江](https://www.credaward.com/project/178528/)的施工照片、平面与地块边界控制木屋面、挑檐、红色桁架、泊位和接驳楼梯。步桥坡度、栏板、灯杆、行道树和岸堤细部为估算。 |
| 汤臣一品 | 据[开发商](https://hk.tomson-group.com/product/6/)与[铝窗承建商照片](https://sea.aluk.com/en/projects/tomson-riviera)区分两排住宅。保持 A、D 的偏心弧形露台及相反出挑，B、C 分别取各自平面和朝向。临江两塔按 40 层、檐口 136.7 m、顶 142 m，内排按 44 层、檐口 150.4 m、顶 153 m。最高值取自开发商，分栋檐高和屋顶断面是估计。标准层约 3.3 m，顶部复式与露台单列。|
| 汤臣一品庭院 | 对照[2011 年报第 9 页](https://www.tomson.com.hk/file/financial_report/eng/E_AR_2011.pdf#page=9)、[水院](https://www.tomson.com.hk/file/financial_report/eng/E_00258_AR_2018.pdf#page=8)和[露台](https://www.hkexnews.hk/listedco/listconews/sehk/2020/0428/2020042801528.pdf#page=8)，按放射玻璃顶、地面拼花、门廊、浅池、过桥和庭园分层。穹顶分格、雕塑、家具、植物及住宅开灯分布均为视觉近似。|
| 由隆花园 | [浦东历史建筑介绍](https://m.thepaper.cn/newsDetail_forward_11380471)与[致正建筑项目照片](https://www.gooood.cn/dongchang-elevated-passage-by-atelier-z.htm)支持保留卵石外墙、砖券、高低红瓦面、老虎窗及烟囱。面向栈桥的二层按照片布置六扇方窗和爬山虎，其他开口按资料估计。两层临江餐厅与老宅分开处理。[控规图第二页](https://ghzyj.sh.gov.cn/cmsres/b0/b0f181bd11a041e9862b77b5f41d5746/9e53f3140df09a31edba7540a965446c.pdf#page=2)的 X0-3 配套房只补低屋面轮廓，文保建筑在 X0-4。|
| 东昌栈桥和轮渡站 | [设计团队](https://www.gooood.cn/dongchang-elevated-passage-by-atelier-z.htm)与[工程资料](https://journals.viserdata.com/index.php/ec/article/viewFile/219/209#page=2)说明北引桥螺旋、富都平台、会所、站前天井和南段分叉。北坡展开约 99.4 m，主桥约 241.5 m。银灰铝方通带浅绿色侧面，木扶手低于顶端。车道圆钉、跑步道实线、Y 形桥墩、桥下停车按站位布置。跨径外的渐变宽度、坡底衔接、站房层高和屋面机组按照片估计，车位及停放数量不代表运营容量。|
| 浦之星 | [改造后开业报道](https://www.xinlvxing.com.cn/news/20250227/6275.shtml)中四层趸船的南端服务面设两行发光字。依地图主甲板约 95.3 × 26.8 m 及三座登船桥定位，分别画出船体、玻璃餐厅、露台、楼板冷色边带、岸侧门廊和包间光源。各层退台和船舶吃水按可见轮廓估计。|
| 诺莱仕游艇会 | 按[项目介绍](https://shanghai.lps-china.com/zh-hans/partners/noahs-yacht-club-2/)和[城市侧照片](https://i.ifeng.com/c/7ydCKOn7f6G)重建六层会所。保留南端深色玻璃、外旋梯、白色电梯塔、门廊顶水平字、北端圆亭和露台。80 m 泊区按九个泊位排布，指形浮桥、五艘静态船、系泊缆和设备形状为推定。水位为模型基准，未模拟实际潮汐或实时船位。|
| 上海中心外墙和结构 | 参照[Gensler 的幕墙设计过程](https://www.gensler.com/uploads/document/242/file/Shanghai_Tower_Facade_Design_Process_11_10_2011.pdf)、[《建筑学报》剖面及照片](https://jzgc.cug.edu.cn/__local/7/6D/A0/764840E256932AD409277D03B0D_5EE12AC5_5027D5.pdf?e=.pdf)和[结构工程说明](https://constructsteel.org/wp-content/uploads/2024/11/SF2-101-ml-c.pdf)。以 45 至 605 m 的基准区间校正 120° 旋转和收分。144 处环向采样和实际楼层标高分开，局部有双层高单元，内层玻璃、环梁、吊杆、设备层桁架和六道伸臂另建。轮廓沿公开平面拟合，桁架连接、杆径和明暗分配为估算。 |
| 上海中心高区 | 对照[业主空中大堂资料](https://www.shanghaitower.com/skylobby.html)、[118 层](https://www.shanghaitower.com/news_1/7.html)、[126 层](https://www.shanghaitower.com/news_2/34.html)、[塔冠研究](https://ishmii.org/wp-content/uploads/2015/04/MS05-08.pdf#page=2)和[擦窗设备图](https://www.manntech.com/wp-content/uploads/2017/08/Manntech-Shanghai-Tower-Case-Study.pdf)。还原分区花园、观光层望远镜、阻尼器与上海慧眼、内冠平台、双轨和斜切外唇。三条风口内的 270 个叶轮模块按报道总数布置，位置与形状近似。设备与艺术装置均静止，室内仅建可见部分。 |
| 上海中心裙房与下沉广场 | 依据[建筑师裙房项目](https://www.gensler.com/projects/shanghai-tower-retail-podium)、[首层图](https://cdn.ca.emap.com/wp-content/uploads/sites/12/2015/11/Shanghai-tower-drawings_44601687.pdf)、[SWA 景观图](https://swacdn.s3.amazonaws.com/1/f03e04fd_shanghaitower.pdf)、[幕墙工法](https://www.sohu.com/a/149497207_222758)和[酒店实景](https://toto.com.cn/cn/resource/pdf/project/113.pdf#page=2)。按 131 条纵剖线生成金色卷边，保留西侧 13 跨弧面、中庭索网、五层草坪、酒店和办公落客口、北入口、百叶冷却站、二级采光井、两组双扶梯和弧桥。地下公共街只做临井入口。标高、扶梯与雨棚以照片及底图配准，未取得竣工测量。 |
| 中粮海景壹号 | 在[规资总图](https://ghzyj.sh.gov.cn/cmsres/b0/b0f181bd11a041e9862b77b5f41d5746/9e53f3140df09a31edba7540a965446c.pdf#page=2)、[Aedas 项目集](https://ukbusinessinchina.com/sites/default/files/companyPdf/2020/09/06/23245d84e2a006cf72e7a0326875465f.pdf#page=120)、[年报近景](https://www.hkexnews.hk/listedco/listconews/sehk/2015/0429/ltn20150429525_c.pdf#page=46)和[江面对照](https://www.hkexnews.hk/listedco/listconews/sehk/2014/0918/ltn20140918799.pdf#page=34)间定位四栋楼。西楼改成北移的弧形立面和退层弧冠，东、南各有高低翼。架空花园含两座会所、环形水院、连廊、挑篷。幕墙分格、亮灯比例、花园步线和树位有推定。 |
| 盛大金磐 | [设总图册收录](https://m.dcbbs.com/p-191663.html)与[建筑学报三向照片](https://jzgc.cug.edu.cn/__local/7/6D/A0/764840E256932AD409277D03B0D_5EE12AC5_5027D5.pdf?e=.pdf#page=1)配合地图校正南翼进深、两条凹槽、圆厅和屋面。三栋楼估计最高点依次为西北 130.54 米、南 139.73 米、东北 122.51 米。两侧上翻的金属盘和北端竖环是三处独立构件。楼层带不等于登记层数，筒拱基座、庭院和会所细部为推测。 |
| 中银大厦与交银金融大厦 | [日建设计](https://www.nikken.co.jp/en/projects/office/bank_of_china_tower_shanghai.html)与[上海院](https://www.siadr.com/projectdetails/5d9efb43e4d1cc023747fd7d/)记录中银 226.1 m、下方上梭。V 形肩部使用对应角点的斜向过渡。交银按[高层建筑数据库](https://www.skyscrapercenter.com/building/bocom-financial-towers/718)及[浦东滨江灯光资料](https://www.pudong.gov.cn/019009006/20260420/825244/406b85223ef7446ba4132c6a68a9dc01.pdf#page=16)绘制南北错高斜冠与中间玻璃厅。桁架节距和幕墙反射按照片估算。 |
| 上海双辉大厦与招商银行大厦 | 依[双辉竣工专辑](https://www.building.hk/comprofile/Riviera_BJ5.pdf#page=9)校正镜向腰线、分层凹面、石材条和双谷坡顶。按[中建钢构工程记录](https://ccsic.cscec.com/xwzx31/gskx31/201305/2712236.html)将招行主楼拉至 208 m，主连桥净跨 57 m，桥底 28.5 m。上部约 22 m 为空架和屏风，另有低位花园连桥，檐口曲率按两端控制高度内插。 |
| 富士康大厦与星展银行大厦 | 依据[幕墙制造商](https://josef-gartner.permasteelisagroup.com/project/shanghai-foxconn-plaza/)的水平三角截面，富士康的 20 道层带各做两片逐层收放的 V 形折面、中央竖槽与内侧玻璃，双层间距 0.30 至 0.60 m。星展依[浦东沿江资料](https://www.pudong.gov.cn/019009006/20260420/825244/406b85223ef7446ba4132c6a68a9dc01.pdf#page=13)处理转角和幕墙。缺乏现状依据的旧广告字从略。 |
| 滨江酒店和中国金融信息中心 | [凯宾斯基](https://www.kempinski.com/en/grand-kempinski-hotel-shanghai/press-room/kempinski-hotels-opens-grand-kempinski-hotel-shanghai)按[原剖面](https://fs.duifene.com/res/r2/u6620344/%E5%BB%BA%E7%AD%91%E8%AE%BE%E8%AE%A1%E8%B5%84%E6%96%99%E9%9B%86%E7%AC%AC5%E5%88%86%E5%86%8C%281%29_ceb748c972e1bdd53524.pdf#page=132)复原 T 形平面、127.64 m 顶标高、弧面落客厅。文华东方依[设计团队画册](https://arquitectonica.com/brochures/134210275-Arquitectonica-Hospitality.pdf#page=22)复原两幢弧形翼楼。中国金融信息中心屋架、斜向网格与红色字标按实景估计。 |
| 上海海洋水族馆和东方明珠公园 | 由[施工报道](https://news.sina.com.cn/c/259190.html?from=wap)、[俯拍](https://sist.sathyabama.ac.in/sist_naac/documents/1.3.4/b.arch-arch-batchno-18.pdf#page=14)与[入口](https://www.vnsgu.ac.in/iqac/naac/c1/c13/c134/files/1tWMamNyI46xHgVdRz0CkcnN5ceIaXwj4.pdf#page=21)校准主尖角 43.03 m、副楼 17 m、圆井、鱼群和四根缠带柱。明珠公园以[2026 年 6 月资料](https://www.pudong.gov.cn/bdbg/20260604/827683/9a2e3b59a1d24fb7b5d466407ee710b6.pdf#page=10)及原地图为基准，保留旧房、池塘、小桥、地面及施工界面。旧房的实际腾退进度未逐栋核实。 |
| 中心绿地与街角 | 按[回翔绿洲](https://sghexport.shobserver.com/html/baijiahao/2024/05/02/1312637.html)及[犇腾](https://sghexport.shobserver.com/html/baijiahao/2020/11/07/293417.html)实景表现扭面、飞鸟、牛群和基础。雕塑是近似构形。按[陈氏旧宅](https://www.shanghaimuseum.net/resource/museum_files/resource_files/20150521/b4d46165-dbee-49f4-83b1-e7639018f6be.pdf#page=87)处理坡顶、院口和玻璃顶，园路与周边楼前铺装采用道路数据约束。 |
| 仁恒滨江园与财富海景花园 | 对照[仁恒招股资料](https://links.sgx.com/FileOpen/Yanlord_%20Gatefold%20_%20Tip%20in%28150606%29.ashx?App=IPO&FileID=3360#page=3)，保留分期朝向和高层连拱。财富海景五栋按可辨楼层、圆弧阳台与冠顶分组，顶部高度有约 4 至 7 m 误差。商飞总部按 19 层与转角弧窗建模。 |
| 财富广场与滨江灯标 | 结合[设计院](https://www.siadr.com/projectdetails/5faccb6c72f5dd02d6df0c73/)、[2007 年报](https://www.hkexnews.hk/listedco/listconews/sehk/2008/0429/ltn20080429559.pdf#page=42)与[中报](https://www1.hkexnews.hk/listedco/listconews/sehk/2007/0928/ltn20070928325.pdf#page=37)。玻璃、桁架与台阶按分段照片近似，灯标估高 18.65 m。 |
| 滨江凯旋门 | [建筑师](https://www.wongtung.com/cn/shanghai-arch-2/)与[规划公示](https://ghzyj.sh.gov.cn/qtgs/20220222/2006fdd8b5d7485e8744a55c11da7306.html)校准三排高层、联排和会所。可见连廊与转向按各段建，背立面与户内不确定。 |
| 银行塔楼 | [东亚银行](https://farrells.com/project-details/bea-financial-tower)三处斜面空中花园，[太平金融](https://commons.wikimedia.org/wiki/File%3ATaiping_Financial_Tower_20251126.jpg)分角与双面标，按主冠 208 m 取值，另有 216 m 口径。[东方汇经](https://www.hgesch.de/project/x3-2-shanghai/)上宽下窄，[上海银行](https://www.tangeweb.com/works/works_no-137/)双塔冠与前后两种入口。[平安](https://k.sina.cn/article_7063781970_p1a508c25200100st8n.html?from=travel)按高处实景校正穹顶下的两重退台与短面橙色字。标识为近似造型。 |
| 城市远景及外环大桥 | [Geofabrik 上海分区](https://download.geofabrik.de/asia/china/shanghai/index.html) 2026-12-18T21:21:19Z 的 OpenStreetMap 数据按 ODbL 衍生。保留黄浦江精模范围及原地块，补中间缺口与高层视域内陆地、水面、岸线、楼群、路网和绿地。39,873 是裁切后建筑片段数。杨浦大桥采用双塔双索面，主跨 602 m。徐浦大桥按[设计方](https://www.sucdri.com/case/casedetails-160.html)的 590 m 主跨和 A 形塔布置。局部引桥坡度、远处层数和立面均有推定。 |
| 滨江东北段 | 汇亚大厦、黄金置地大厦、时代金融中心、碧玉蓝天、港务大厦和浦发银行分别建模。港务大厦采用拆除前外形。船厂展厅按[OMA 项目说明](https://www.gooood.cn/shanghai-lujiazui-harbour-city-exhibition-centre-by-oma.htm)做挑出船台的玻璃钢桁架。调整绿地、坡道和水族馆入口，保留已有信息中心主体并校正顶部。 |
| 仁恒与财富海景配套 | 财富海景会所的弧面用 40 跨分段，外半径取 31.81 m。仁恒补水榭、烧烤区、两处球场、喷泉与泳池。会所屋面材料及内侧分隔依照片和场地估计。 |
| 环球金融中心 | 由[业主楼层图](https://swfc-shanghai.com/pdf/swfc_project_brochure_cn.pdf#page=11)取 57.95 m 的主楼方形，保留百层观景桥的原轴向与内装。两侧圆弧通过照片截面拟合，梯形下边位于 436.2 m，上边位于 478.5 m，宽度分别约 47.72 和 60.34 m。97 层按 2.4 m 榀距复原玻璃廊。顶槽压边、设备基座和轨距参考[高空测风示意](https://html.rhhz.net/dzdczz/html/58603.htm)，深度为估算。裙房按[会议中心平面](https://www.swfc-shanghai.com/pdf/swfc_forum-spec_cn.pdf#page=2)留出约 510 平方米屋顶花园，补石材、环形金属墙、玻璃厅和二层连桥门廊。 |
| 金茂大厦 | 保留原入口基座至 12.12 m。依据[幕墙承建方](https://www.permasteelisagroup.com/historic-project/jin-mao-tower/)的材料与钢杆尺度、[酒店平剖面和照片](https://www.usmodernist.org/AR/AR-2000-01.pdf#page=80)以及高区实景做 13 段外墙、四道菱形退台、内桅与错转 45 度的两组翼片。酒店中庭按 10.88 m 半径放样，28 圈弧廊与西北侧镜面电梯相接。外侧玻璃步道采用约 60 × 1.2 m 的候选走线。酒店房门、灯带、天窗、扶梯和商场连桥折点为推定。 |
| 陆家嘴北部办公群 | 逐栋处理工银大厦、中国人寿金融中心、民生银行、华夏银行、瑞明大厦和大华银行。工银与国寿分别放样，裙楼连通处、玻璃切角、入口雨棚和大字分开建模。局部幕墙及夜间轮廓参照[奥雅纳照明项目集](https://www.arup.com/globalassets/downloads/insights/p/lighting-brochure-2021-version.pdf#page=49)，幕墙模数、背立面和设备区仍含估算。 |
| 望江驿、杨家渡与滨江大厦 | 7、8、9 号驿站参考[滨江公共空间规划材料](https://ghzyj.sh.gov.cn/nw2268/20231024/622160002ba441838de69a362343078f.html)，保留扇形屋顶、木条墙及外廊。杨家渡的引桥、售票房、旧仓房与烟囱按地块和旧照推断。滨江大厦依据[临街立面](https://www.quanhuaoffice.com/images/pdq/binjiang01.jpg)和[上海粮食业沿革](https://paper.xinmin.cn/html/xmwb/2025-07-17/16/216226.html)处理两翼和良友集团屋顶字。旧构筑物的现状、坐标和窗距仍需实地确认。 |
| 煤仓、煤廊与艺仓美术馆 | 参照[结构设计方剖面及实景](https://www.and-structure.com/ch/project-31)保留八只煤斗、楼板开洞、沿江外廊及两处接桥，原步道中心线在阶梯平台处改为三维路径。柳园白色雕塑和照明参照[滨江景观照明](https://www.archina.com/index.php?a=show&g=works&id=6096&m=index)。廊道局部标高、植栽、雕塑切面及室内处理为近似。 |
| 世茂滨江花园 | 按[设计院资料](https://www.siadr.com/projectdetails/5fad066572f5dd02d6df0c75/)和[七栋逐楼数据](https://www.skyscrapercenter.com/complex/470)将 8、1、2、3、5、6、7 号楼分别落在浦明路东侧。1、3、6 号临江侧中段内凹，另外四栋中段外凸。[业主园内仰拍](https://www.hkexnews.hk/listedco/listconews/sehk/2007/0404/00813/ewp102.pdf#page=1)与[泳池一侧实景](https://www.hkexnews.hk/listedco/listconews/sehk/2008/0429/ltn20080429424.pdf#page=34)用于转角玻璃、挑板、浅色窗套、翼端圆孔和架空冠部。仅 8、1 号有同步照片反投影校准。其余五栋顶部套用同组比例，屋面风机、首层柱网、背面门窗和避难层位置为视觉推估。 |
| 世茂南北庭院 | [世茂服务](https://www.shimaofuwu.com/index/index/ourserverpropertydetail/id/53.html)提及六类主题园林。按地块辨识北侧泳池及弧形会所、天鹅湖、东侧小水池、运动场和开敞草地。沿七栋首层接入园路，重排八块绿地上的树木，保留原水面轮廓。棕榈、花篱、迷宫图案和活动馆高度属于估算。 |
| 东方明珠夜景 | 参考[上海发布的粉色亮灯实景](https://finance.sina.com.cn/jjxw/2021-03-08/doc-ikknscsh9510593.shtml)。上球点阵、分段灯带、连廊、塔身和天线单独设定色调和发光强度。用静态配色表达一种亮灯效果，现场配光及节目时序未测量。 |

### 地块与步道数据

手工细化的建筑以网页模块 `space-shanghai-lujiazui.ts` 中的地块组和 Blender 同名集合对应。步道、站口和低层商铺的 `space-shanghai-*-plan.json` 用本地米制截面和构件表表示。地面轮廓按 XZ 成对排列，桥面和栏杆按 XYZ 记录，平台顶标高与板厚分开。对应实现为 `space-shanghai-civic.ts` 和 `space-shanghai-walkway.ts`。这些文件同时保留网页生成场景所需几何，正式 Blender 工程的后续编辑在已保存对象上进行。重导出无需重新生成城市。

## 三件套实拍与结构对照

| 建筑 | 实际查看的资料 | 本批用途与边界 |
| --- | --- | --- |
| 金茂 | [幕墙承建方 Permasteelisa](https://www.permasteelisagroup.com/historic-project/jin-mao-tower/) 的塔冠、幕墙及俯拍；详见[已有档案](jin-mao.md) | 保留此前 88 层、十二段退台、四翼冠部、实体竖肋和 420.5 m 桅杆；纳入三塔同场复核，不覆盖已制作细部 |
| 环球金融中心 | [KPF 项目](https://www.kpf.com/project/shanghai-world-financial-center) 的城市远景及结构立面图 | 两弧收分、梯形贯通开口；补四面实体竖框、楼层横框和开口上下内衬。结构立面图不是照片；4.4 m 框格节距不等于每层实测层高，开口尺寸仍为既有估计 |
| 上海中心 | [Gensler 项目照片](https://www.gensler.com/projects/shanghai-tower) 的豫园远景及三塔仰拍；既有[幕墙设计研究](https://www.gensler.com/uploads/document/242/file/Shanghai_Tower_Facade_Design_Process_11_10_2011.pdf) | 保持圆角三角形、120° 扭转与斜冠轮廓，补银色横竖细框、冠部内层玻璃与退入支撑。设计阶段收分参数、内层尺寸和支撑布置不等于竣工测绘；尚无完整内塔楼层模型 |

本地实际查看文件在 `.tmp/png/space-landmarks/`：`swfc-full.webp` 为实拍，`swfc-top.webp` 为结构立面图，`shanghai-tower.jpg` 为仰拍，`shanghai-tower-distance.jpg` 为竣工远景。图片只供参考，不打包进运行资源。浅银蓝玻璃、低强度银色接缝取代过强的蓝光/金色螺旋视觉；夜间亮度仍须网页实际渲染复核。

## 外滩逐栋对照登记

本批查看了原照片联系表 `core/.tmp/png/bund-reference-sheet-{1,9,19}.png`，并单独查看 `core/.tmp/png/bund-extra-{1,2,33}.jpg`。联系表中上海总会内景不能用于外立面、33 号半岛酒店照片不能用于领事馆，均用正确的补充实拍替代。来源 URL、品牌时代限制统一在网页 `credits_data.json` 中，下面只记检查对象。

| 编号 | 建筑 | 照片区分点 / 后续精确核对重点 |
| --- | --- | --- |
| 1 | 亚细亚大楼 | 第二批完成阁楼与入口；第三批重做正面三开间凹廊、成对柱、弧形铁栏阳台与下部石栏阳台。侧后立面、转角衔接及实测窗轴仍待核对 |
| 2 | 上海总会 | 第二批完成山花与入口；第三批补双亭、柱廊后墙和坡屋面；第四批按实拍改为五组三联顶层拱窗、五组后墙成对窗，修正檐口与暖色石柱。窗距仍为估计，浮雕、后部屋面实测形状与侧后立面待校正 |
| 3 | 有利大楼 | 转角灯笼塔、拱窗、浅灰石材 |
| 5 | 日清大楼 | 端部屋顶亭、成组壁柱、米色墙面 |
| 6 | 通商银行 | 四层不同窗型、山墙、细柱；本批保留既有独立窗框和店招，不冒充重新完成此楼 |
| 7 | 大北电报公司 | 双端圆顶亭、密集窗轴、上层山花 |
| 9 | 招商局 | 红砖、白色线脚和开敞廊柱 |
| 14 | 交通银行 | 装饰艺术式竖向肋条、阶梯顶 |
| 15.1 | 公共服务中心 | 使用已建成文汇大楼外观；不把设计竞赛效果图当竣工图 |
| 15 | 华俄道胜银行 | 低层古典柱式、连续栏杆、屋面 |
| 16 | 台湾银行 | 米白柱式、金属窗框与顶部栏杆 |
| 17 | 字林西报 / 友邦 | 深浅石材分区、双屋顶亭、入口柱；现有网页分区着色键保留 |
| 18 | 麦加利银行 | 中央阁楼、山花、拱窗、暖石材 |
| 19 | 汇中饭店 / 和平饭店南楼 | 红砖与浅色窗套、圆角、双塔亭 |
| 20 | 和平饭店北楼 | 绿色铜顶、石材、已制作中英文招牌 |
| 23 | 中国银行 | 高层竖框、中式屋顶和低层侧翼 |
| 24 | 横滨正金银行 | 灰色石材、四柱、顶层柱廊 |
| 26 | 扬子水火保险 | 双坡顶阁楼、侧翼、竖向窗列 |
| 27 | 怡和洋行 | 六柱、中央山花、绿色下窗与既有店招 |
| 28 | 格林邮船 | 逐层升高的中央阁楼、半圆窗、壁柱 |
| 29 | 东方汇理银行 | 三层古典立面和中央山花 |
| 33 | 英国领事馆 | 两层 L 形主楼、棕色坡屋顶、烟囱和绿色窗框；本批修正屋顶色相 |
| 13 | 江海关 | 钟塔、四面表盘、立面层次；钟针运行绑定保留 |
| 12 | 汇丰大楼 | 宽柱廊、中央穹顶、石材与已有银行招牌 |

增量材质处理覆盖以上 24 栋、58 个石材网格。22 栋合计 696 处玻璃开口提取了实际几何边界，按边界裁切新增竖横窗档，避免穿过拱顶墙面；6 号及和平饭店沿用已有独立窗框，未计入这 696 处。玻璃反射与粗糙度分开设置；石材加入原创建模用法线和粗糙度微表面。微表面是可重复生成的程序纹理，**不是现场扫描**；没有添加未经核实的店招、立面浮雕或租户信息。

## 复核方法与精度边界

先渲染未改动的 24 栋总览，再生成候选而不保存；检查三塔、外滩整体与重点近景后保存带 `.blend1` 备份的源工程。预览临时复制模型，不更改源楼栋位置；预览舞台和灯光不保存、不导出。Cycles 使用 CPU、14 线程、低优先级。

日景用于材质与几何对照；夜景使用临时暖色投光和有限窗内发光，石材不整面自发光。Blender 预览不能运行网页的逐窗与城市灯光 shader，不能代替网页 GPU 夜景验收。当前资料还不足以证明每栋的背面、平面、柱头雕刻、楼层尺寸或灯位达到测绘 1:1；电影级、游戏级城市画质仍是未通过项。

## 已保存版本与检查图

本批修订 `shanghai-landmarks-20260908` 已保存到 89,189,206 字节的上海工程，前版保留为 `.blend1`；导出 GLB 为 284,405,844 字节，SHA-256 为 `91a20e8ae808d25f706fc02ef2f87539857b1d1141a3323b3e273f10adae9f37`。保留 542 个原有唯一对象 ID，新增 27 个细部网格，不包含审图舞台与灯光。

- [三塔日景](../../../.tmp/png/space-landmarks/refined-day-towers.png)：第二轮修正上海中心横向轴转换后的旋转方向，让新框格贴合已有扭转外皮。内部拟合误差用于确认新旧模型衔接，不能当作建筑实测精度。
- [24 栋日景总览](../../../.tmp/png/space-landmarks/refined-day-bund.png)：用于逐栋比较屋面、立面与窗格；模型移到临时检查舞台，未改变城市中的实际位置。
- [汇丰夜间近景](../../../.tmp/png/space-landmarks/refined-night-12-bund.png)：修正首次构图与穹顶欠曝后重渲染，使用检查用投光；不是网页夜景或现场灯位复原。

上述临时图片不入 Git。导出后实际资源加载、两侧开口射线、石材贴图/UV、时钟、船与交通绑定检查通过，完整数值和剩余项见[迁移跟踪](../../../docs/design/space/history/space-blender-log-2026-09-to-11.md#2026-09-08-三件套与外滩-24-栋-blender-细部)。

## 第二批：亚细亚与上海总会屋顶和入口

2026-09-08，再次打开 [Asisbiz 亚细亚大楼实拍](https://www.asisbiz.com/China/1-Zhongshan-Rd.html)和[上海总会实拍](https://www.asisbiz.com/China/2-Zhongshan-Rd.html)，逐张查看本地 `core/.tmp/png/bund-extra-1.jpg` 与 `bund-extra-2.jpg`。增量工具为 `../scripts/refine_bund_entrances.py`；未指定 `--apply` 时只生成候选，已有修订标记时拒绝重复修改。正式源保存后用 `--review-saved` 渲染，不把临时检查舞台写回工程。

- 亚细亚：移除错误三角屋顶，重做两处平顶阁楼、真实半圆窗洞、窗格和端部凹曲线；入口增加四根成对柱、柱头卷涡及弧形门廊。阁楼顶局部高度 34.46 m，连同原基座导出包围盒高 35.11 m；这些是当前模型数值，并非现场测量。
- 上海总会：补两端三角山花与简化花饰、中央女儿墙；入口上方三开间墙体重新开出两个圆窗和中央拱门，增加坡面金属玻璃雨棚、梁格、拉杆与托架。雨棚宽 15.92 m、向外范围约 3.85 m、侧坡高差 0.75 m，均按照片估算；原双亭位置与高度保留。
- 旧网格副本保留在隐藏且不导出的 ARCHIVE 集合，569 个原有稳定对象 ID 全部保留，新增 8 个网格。石材与玻璃复用已有材质合同和本地纹理。模型尺寸、雕饰和柱式仍有简化，照片拍摄时期不能证明当前现状。

三轮实际近景检查：第一轮发现圆窗被原墙面堵住、与旧拱窗重叠；第二轮按平面切分重建入口墙体，修复一侧雨棚面朝向，同时发现切分范围误伤相邻窗；第三轮缩窄切分范围，两个圆窗及左右相邻窗都完整，再保存并复查日夜图。

- [保存后亚细亚日景](../../../.tmp/png/space-bund12/final-day-1-bund.png)
- [上海总会第三轮日景](../../../.tmp/png/space-bund12/round3-day-2-bund.png)
- [保存后上海总会夜间检查](../../../.tmp/png/space-bund12/final-night-2-bund.png)

夜间图使用检查灯光，不能作为现场配光或网页光照验收。新圆窗、阁楼窗、山花、相邻窗和雨棚两侧共 11 条实际导出射线检查通过。当前源工程 93,515,600 字节，GLB 285,677,784 字节，修订为 `bund-entrances-20260908`；完整哈希和验证范围见[迁移跟踪](../../../docs/design/space/history/space-blender-log-2026-09-to-11.md#2026-09-08-亚细亚与上海总会屋顶入口)。

## 第三批：亚细亚凹廊与上海总会双亭

2026-09-09，再次查阅并逐张对照 [Asisbiz 亚细亚实拍](https://www.asisbiz.com/China/1-Zhongshan-Rd.html)与[上海总会实拍](https://www.asisbiz.com/China/2-Zhongshan-Rd.html)。使用同一组本地原图 `core/.tmp/png/bund-extra-{1,2}.jpg`，不是生成概念图。来源已列在网页“来源与致谢”；本批没有引入新的第三方代码或运行图片。照片拍摄时间不能据此确定，模型不代表当下租户与现状。

增量作者工具 `../scripts/refine_bund_galleries.py` 读取已保存的入口精修版本，默认仅生成候选，`--apply` 才保存。保存前核对源文件没有被其他编辑器修改；已有本批标记则拒绝覆盖。复用现有网格、材质与导出工具，隐藏 ARCHIVE 保留被修改网格；日常编辑仍以 `.blend` 为准。

- 亚细亚：上部三开间后退墙面、8 根成对柱、6 处弧形铁栏阳台；下部三开间三层共 9 处石栏阳台和 3 处真实拱廊。25 扇新窗中的 15 扇在本楼，玻璃面相对正面坐标后退约 2.75 m；这是一组照片比例估算，不能当作测绘深度。保留上批阁楼、半圆窗和入口，侧后立面本批未重建。
- 上海总会：六根浅暖石柱，独立后墙、10 扇窗和弧形窗楣；玻璃面后退约 1.85 m。双亭各有四面可穿透拱洞、角柱、石栏、浅色穹顶及顶饰，局部总高保持 28.645 m。坡屋面覆盖现有楼体深度，后部形状是估计；柱头仅简化卷涡，顶部窗列、山花浮雕仍需准确重建。
- 实际三轮纠错：首轮亚细亚只有上部凹廊，下部仍是旧平窗网格；第二轮补石栏阳台后发现切口边缘有半截旧窗，第三轮按端翼边界清除并复核。总会首轮柱色偏白、屋面仍是平板；第二轮分离暖石柱材质并增加坡面，发现屋面仅覆盖 38 m 而原楼体约 55.6 m 深；第三轮覆盖完整原屋面并校正朝上法线。

日景采用前批同一临时检查相机；所有检查舞台、灯光均不保存、不导出。以下图片存于本机，未进入 Git：

- [亚细亚第三轮日景](../../../.tmp/png/space-bund-details/round3-day-1-bund.png)
- [上海总会第三轮日景](../../../.tmp/png/space-bund-details/round3-day-2-bund.png)
- [保存后亚细亚夜间检查](../../../.tmp/png/space-bund-details/final-night-1-bund.png)
- [保存后上海总会夜间检查](../../../.tmp/png/space-bund-details/final-night-2-bund.png)

修订 `bund-galleries-20260909` 已保存；本批 1:1、现场灯位和电影级画质仍未通过。导出数值、射线检查及网页验证边界见[迁移跟踪](../../../docs/design/space/history/space-blender-log-2026-09-to-11.md#2026-09-09-凹廊与双亭增量精修)。

## 第四批：上海总会窗组与檐口

2026-09-09，继续对照 [Asisbiz 上海总会实拍](https://www.asisbiz.com/China/2-Zhongshan-Rd.html)及本机原图 `core/.tmp/png/bund-extra-2.jpg`。可辨认的窗组关系用于建模：五组三联顶层小拱窗、两端大拱窗、柱廊后墙五组成对窄窗。六根巨柱调整为偏暖浅褐石材；既有双亭、山花、入口及玻璃雨棚保留。照片没有作为网页贴图使用，网页中英文来源条目已同步本批参考用途。

`refine_bund_windows.py` 仅对已有工程增量修改，复用既有材质、开洞与归档工具。15 扇小拱窗、2 扇大拱窗和 10 扇矩形窗均使用独立玻璃、实体窗套和镂空墙面；拱肩填实、窗洞后退。窗宽、窗距和凹入深度是照片比例估计，尚无测绘依据。细檐口齿饰重做为连续的小构件，未添加未经核实的花饰与文字。

三轮实际渲染与复核：第一轮确认窗组关系，但两端残留旧大齿饰；第二轮侧视暴露出转角补面与墙皮共面、檐口背面脱离墙皮；第三轮按原几何范围清除剩余齿饰，把补面移至墙皮背后并衔接檐口。以下候选日景与保存后的夜间检查图均已逐张查看：

- [第三轮正面日景](../../../.tmp/png/space-bund-windows/round3-day-bund.png)
- [第三轮侧面日景](../../../.tmp/png/space-bund-windows/round3-day-oblique.png)
- [保存后夜间结构检查](../../../.tmp/png/space-bund-windows/final-night-bund.png)

夜间图采用临时检查投光，配光仍偏平、玻璃反射过亮，不能当成现场灯位复原或网页最终夜景。侧面窗列、屋顶老虎窗与瓦片、花饰雕刻、转角旧线脚仍需精修。修订 `bund-windows-20260909` 已保存到源工程；原 586 个具名稳定 ID 全部保留，新增 4 个网格。完整导出与验证数值见[迁移跟踪](../../../docs/design/space/space-blender-tracker.md)。1:1 和电影级仍未通过。

## 第五批：汇丰柱廊、江海关铜饰与和平饭店铜顶

2026-09-09，打开并逐张查看以下档案实拍。照片用于辨认构造、色彩和招牌，没有用生成概念图替代实物依据；档案拍摄时间未知，不能据此确定当前租户、招牌和灯光现状。

| 楼栋 | 实拍来源与本轮辨认的构造 |
| --- | --- |
| 外滩 12 汇丰大楼 | [Asisbiz 图集](https://www.asisbiz.com/China/12-Zhongshan-Rd.html)，查看图集中的 `built-1923-01.jpg`：六根凹槽巨柱、柱头叶饰、三处入口拱门、黑底金字银行招牌、分层石材墙面。此轮曾误读为等距，2026-09-10 按清晰正面实拍纠正为两组内侧成对柱列 |
| 外滩 13 江海关 | [Asisbiz 图集](https://www.asisbiz.com/China/13-Zhongshan-Rd.html)，查看 `built-1927-01.jpg`：铜色窗间板的多重边框与花饰、檐下方格和竖向饰条、钟下投光灯；同时确认现模型窗轴和入口形状仍有错误 |
| 外滩 20 和平饭店 | [Asisbiz 图集](https://www.asisbiz.com/China/20-Zhongshan-Rd.html)，对照已下载的 `core/.tmp/png/bund-ref-20-0.jpg`：灰绿色截顶铜屋面、平行接缝、红铜包边、独立顶亭及基部浮雕 |

网页“来源与致谢”增加三栋中英文条目、照片用途和查阅日期。没有引入外部代码；新增石材色差、分缝法线和铜板色差均为本地原创程序纹理，随 GLB 资源发布，不依赖上述网站运行。石材每块约 1 × 0.5 m、接缝约 9 mm 是照片比例估计，不能当成实测尺寸或扫描贴图。三栋主墙使用米制 UV、独立颜色和法线图，粗糙度复用原石材图。

- 汇丰：此历史批次曾误将六柱改为等距，后续按 2021 年正面实拍纠正。替换原光滑圆柱与凸起装饰条；每柱 24 道实体凹槽，增加柱脚、连续柱头芯、两层共 96 片简化叶饰、30 处窗下框饰及托石。保留现有“上海浦东发展银行”入口招牌，补 8 盏外墙投光灯外形和 3 盏招牌灯。柱头与穹顶雕塑仍简化，窗轴和完整立面仍需校准。
- 江海关：12 块铜色窗间板改为三重边框、中央花饰和下部珠饰；增加 42 组檐下方格及竖饰、14 盏投光灯外形。四面钟表保留时间绑定。实拍有七条主窗轴、矩形入口和三列钟楼百叶，当前相应部位尚未纠正，不能标为立面复刻完成。
- 和平饭店：替换通顶尖锥为截顶铜屋面与独立顶亭，260 条平行咬口在斜脊处收口；补红铜边缘、四面简化盾饰和卷纹、16 盏灯具。保留 77 m 的现有模型高度和已有和平饭店招牌。后侧浮雕重复是估计，正面浮雕也未逐线复原；上部拱窗、退台、全楼窗组与顶亭比例仍待校准。

三轮历史操作：首轮汇丰内柱沿用旧成对布局、和平饭店屋顶浮雕过平；第二轮误改为等距六柱（2026-09-10 已确认此判断错误），补铜顶浮雕层次和纹理，并检查三栋全部日夜近景。汇丰旧柱的凸条及叶饰属于另一块石材网格，第二轮移动柱子后悬在半空；第三轮同时切除两块旧网格中的残留，并连接新柱头芯，重渲染确认后保存。保存时保留 590 个原有具名稳定 ID，新增 13 个网格；旧几何在不导出的 ARCHIVE 内保留，源工程前版在 `.blend1`。

以下图均已实际查看，汇丰第二轮有残留的图不作为最终结果：

- [汇丰第三轮日间近景](../../../.tmp/png/bund-hero-details/round3-12-day-close.png)与[保存后的夜间近景](../../../.tmp/png/bund-hero-details/saved-12-night-close.png)
- [江海关日间近景](../../../.tmp/png/bund-hero-details/round2-13-day-close.png)与[夜间近景](../../../.tmp/png/bund-hero-details/round2-13-night-close.png)
- [和平饭店铜顶日景](../../../.tmp/png/bund-hero-details/round2-20-day-close.png)与[夜间近景](../../../.tmp/png/bund-hero-details/round2-20-night-close.png)

夜间图使用临时检查投光，灯光和舞台不保存、不导出。新增灯具只有外壳和发光灯面，网页仍用既有共享外墙灯光；未做现场灯位和光度测量。和平饭店铜顶仍欠曝，汇丰柱材偏白，部分玻璃偏亮；这些明确为未通过项。源工程已保存 `bund-hero-details-20260909` 修订并导出，53 处实际 GLB 细部射线通过，凹槽实测模型深度约 0.05794 m；这验证导出结构，没有证明建筑测绘 1:1、网页最终夜景或电影级画质。完整数值见[迁移跟踪](../../../docs/design/space/space-blender-tracker.md)。

## 第六批：江海关窗带与和平饭店上部立面

2026-09-09，继续逐张对照 [Asisbiz 江海关实拍](https://www.asisbiz.com/China/13-Zhongshan-Rd.html)中的 `built-1927-01.jpg` 与[和平饭店实拍](https://www.asisbiz.com/China/20-Zhongshan-Rd.html)的本地原图 `core/.tmp/png/bund-ref-20-0.jpg`。照片用于辨认正立面构造；拍摄年份未确定，不能证明当前招牌或灯光现状。中英文网页来源说明已更新，未引入第三方代码、运行图片或新贴图，沿用本地程序材质。

- 江海关：把错误的四条窗轴改为七条主窗带、四层共 28 扇主窗、21 块铜色窗间饰板；下部改为五处矩形入口、四根实体凹槽石柱与七扇夹层窗。主窗玻璃相对新墙面后退 0.55 m，入口后退 0.99 m；均为照片比例估算。檐下花饰补连续石质背板，钟楼临江面改为三列有真实深度的交叉格栅。既有时钟及灯具绑定保留；侧面和较低处的旧百叶、屋顶侧亭未在本批重建。
- 和平饭店：上部两层各三组三联窗、两侧退台各三扇窗，共 24 扇成组窗；补五扇顶层窗、中央拱窗、铁栏、实体窗套、齿饰和退台连接面。中央阳台为带 11 组简化饰纹的实心栏板。铜顶、既有招牌和原建筑高度保留；全高度窗组、侧后立面和逐线浮雕仍未完成。

实际三轮迭代：首轮发现和平饭店新立面与原体块之间露出黑色缺口，阳台误用了镂空栏杆，装饰偏粗、偏白；第二轮对照照片改为实心雕饰栏板，收细饰纹、调整暖石色并补顶底及转角连接；第三轮延长肩部墙面、加深侧返面，补江海关檐下背板，保存后检查五张日夜近景。脚本只增量编辑现有工程，被修改网格保留非导出归档；603 个原有具名稳定 ID 全部保留，新增 8 个网格。

- [江海关保存后日景](../../../.tmp/png/bund-frontages/saved-round3-13-day-close.png)与[夜间结构检查](../../../.tmp/png/bund-frontages/saved-round3-13-night-close.png)
- [和平饭店保存后日景](../../../.tmp/png/bund-frontages/saved-round3-20-day-close.png)与[夜间结构检查](../../../.tmp/png/bund-frontages/saved-round3-20-night-close.png)
- [江海关钟下格栅](../../../.tmp/png/bund-frontages/saved-round3-tower-13-day-close.png)

上述图片均已实际查看；临时 Cycles 检查灯光不保存、不导出。夜间玻璃反射仍过亮、铜顶仍欠曝，不能据此宣称现场配光完成。新立面 85 条实际 GLB 射线及更新后的铜饰/柱槽/铜顶 71 条检查通过，严格检查首次命中的材质、位置和凹入深度。尺寸与装饰仍属照片估计，1:1、网页 GPU 画质及电影级验收未通过；资源数值见[迁移跟踪](../../../docs/design/space/space-blender-tracker.md)。

## 第七批：和平饭店临江窗带与底层拱窗

2026-09-09，继续对照[和平饭店实拍图集](https://www.asisbiz.com/China/20-Zhongshan-Rd.html)及已下载的原图 `core/.tmp/png/bund-ref-20-0.jpg`，重建中央临江面的中下部窗带。照片拍摄年份未确定，细部尺寸、颜色和花格比例仍是照片估算；没有引入第三方代码或把实拍当运行贴图。网页中英文“来源与致谢”已补本轮用途和查阅日期。

- 中下部七层，每层三组三联窗，共 63 扇有实体窗洞和窗套的窗；玻璃相对墙面后退 0.55 m。增加 63 块竖向窗间饰板、细铜框和连续窄石条，沿用本地石材颜色与法线贴图及米制 UV。
- 底层保留既有入口灯牌、雨棚与门，清除雨棚上方的旧版小窗；两侧重建大拱窗、弧形窗套、四道同心花格及每扇 11 根径向金属条。底层玻璃后退 0.60 m。拱窗上方补连续浅方格饰纹。
- 保留铜顶、上部窗组、退台、招牌及其他楼栋。侧后立面、真正浮雕轮廓、现场灯位和可靠测绘尺寸仍待完善；不能标为全楼 1:1 完成。

实际三轮候选与保存后复核：首轮发现上下窗带之间有黑缝，入口上方残留旧小窗，窗间板偏短；第二轮拉长饰板、收细边框、清理旧窗，并切除上下墙面交接处共面的封口盒；第三轮进一步清除上部侧返面和顶部封口与墙皮的重叠，重新接合，日夜图中的黑色矩形边线已消除。原有 611 个具名稳定 ID 全保留，新增 4 个网格；改动前网格保留非导出 ARCHIVE，保存生成前版 `.blend1`。

保存后的以下检查图已实际查看：

- [整栋日景](../../../.tmp/png/bund-peace-facade/saved-20-day.png)
- [入口拱窗与招牌](../../../.tmp/png/bund-peace-facade/saved-entrance-20-day-close.png)
- [夜间窗带结构检查](../../../.tmp/png/bund-peace-facade/saved-20-night-close.png)

夜间图采用临时检查投光，舞台与灯光不保存、不导出；部分玻璃偏亮、铜顶照明偏暗，配光尚非现场复原。这些图不能替代网页 GPU 灯光验收。源工程修订为 `peace-riverfront-20260909`，导出和实际 GLB 检查见[迁移跟踪](../../../docs/design/space/space-blender-tracker.md)。

## 第八批：江海关屋顶侧亭与钟楼基座

2026-09-10，逐张复核本地存档实拍 `.tmp/png/bund-hero-details/13-Zhongshan-Rd-Shanghai-Customs-House-The-Bund-Huangpu-District-Shanghai-China-built-1927-01.jpg`，原来源为 [Asisbiz 江海关图集](https://www.asisbiz.com/China/13-Zhongshan-Rd.html)。本轮网页访问超时，依据为已下载的实拍，照片拍摄年份未知；查阅日期不代表拍摄日期。中英文网页来源说明已同步，没有引入第三方代码或新运行纹理。

- 两处临江屋顶侧亭改为单拱门、窄壁柱与柱头、三角山花、小铁栏阳台，配连续转角檐线及齿饰；保留原亭体深处与后侧。两扇拱门有真实洞口、后退 0.60 m 的玻璃和独立窗套。
- 露台改为五扇低窗、步行平台和连续铁栏；钟楼基座清除两扇错误的正面百叶，恢复石材面，增加两侧墩柱、九组矩形饰框和小托石。四面时钟、原灯具及楼栋地理变换保留。
- 三轮候选均实际渲染查看：第一轮独立檐条在转角露出黑缝；第二轮换成连续倒角轮廓、校正侧面法线并填实山花斜檐；第三轮延长后返面与旧亭体连接。深处旧檐口交接仍有暗缝，未声称全屋顶接缝已消除。

保存后的[日间近景](../../../.tmp/png/bund-next/saved-13-day-close.png)、[整栋日景](../../../.tmp/png/bund-next/saved-wide-13-day.png)及[夜间结构检查](../../../.tmp/png/bund-next/saved-13-night-close.png)均已查看。夜间钟楼基座有生硬横向阴影，局部玻璃反射和深处屋顶连接仍需打磨；临时检查配光不等于现场照明。钟面刻度、侧后立面、准确石雕及可靠测绘尺寸尚未校准，当前仍是照片估算，1:1 和电影级未通过。

修订 `customs-roof-20260910` 已保存；37 条新结构射线与此前全部建筑细部检查通过，验证部件、洞口和深度的导出一致性，不证明测绘精度。源工程恢复、导出大小和检查证据见[迁移跟踪](../../../docs/design/space/space-blender-tracker.md)。

## 第九批：汇丰六柱间距纠错

2026-09-10，查看 [ScareCriterion12 的正面实拍](https://commons.wikimedia.org/wiki/File:上海外滩汇丰银行大楼2021.jpg)，拍摄于 2021-06-20 06:50:02，CC BY-SA 4.0。5132 × 3277 原图保存为 `.tmp/png/space-parallel-20260910/hsbc/hsbc-front-2021.jpg`，只用于几何对照，未作为运行纹理。中英文网页来源已登记作者、日期、许可与用途。

照片明确显示两组内侧成对柱列，五段柱间距为宽、窄、宽、窄、宽。第五批将六柱误改为等距的判断已撤销；本轮保留两根外柱轴线，将内四柱的轴线从 `[-7.62, -2.54, 2.54, 7.62]` 调整为 `[-6.0, -3.4, 3.4, 6.0]` m。六轴完整值为 `[-12.7, -6.0, -3.4, 3.4, 6.0, 12.7]` m，相邻间距为 `6.7 / 2.6 / 6.8 / 2.6 / 6.7` m。此值是沿用原外柱跨度后的照片比例估计；原图为广角照片，未做正射校正，不是测绘坐标。

另查看 [1920 年正立面方案图](https://commons.wikimedia.org/wiki/File:HSBC_Building,_Shanghai,_elevation.png)：图上明确写有拟建方案，穹顶和退台与实拍竣工状态不同，本轮未将其作为已建尺寸依据。

`refine_hsbc_columns.py` 增量编辑当前工程，同步移动柱身、柱脚、柱头与叶饰，未重跑全楼生成器。两个网格共移动 41,696 个顶点；两根外柱、30 处窗饰的 4,320 个顶点以及全部材质 UV、拓扑、材质槽和原对象变换保持。保留 11,877 个导出对象的身份，八角鼓座原有 14 处首命中检查通过。原网格留在非导出 ARCHIVE，保存前的完整副本为 `shanghai-before-paired-columns.blend`，修订为 `hsbc-paired-columns-20260910`。

- [候选日间柱廊](../../../.tmp/png/space-parallel-20260910/hsbc/columns-candidate-02-12-day-close.png)：三组窗带重新露出，柱头和柱脚同步对齐。
- [保存后夜间结构检查](../../../.tmp/png/space-parallel-20260910/hsbc/columns-saved-12-night-close.png)：临时 Cycles 检查灯光，未保存和导出为现场照明。

这两图已打开查看；柱头叶饰仍简化，石材偏白、完整窗轴及招牌字形仍需对照，穹顶雕塑、旗杆和侧后立面也未完成。此轮仅纠正有明确照片证据的柱列关系，不代表全楼 1:1 或电影级通过。实际网页和导出证据继续记入[迁移跟踪](../../../docs/design/space/space-blender-tracker.md)。
