# 模拟器拟真魔方的参考资料与资源来源

2026-12-16 核对。全项目型号、版本和进度见[魔方发展史与旗舰模拟器跟踪](wca-history-and-flagships.md)。下文原先的 45 种配置与 31 种标准三阶逐件对照作为早期记录保留。

在 `/sim` 的「外观与操作 → 渲染」选择 **cuberoot.js**。在「魔方调校 → 型号」选择「魔方根 CubeRoot」，再从「版本」选择「简洁模型」「自选亮面 UV」或「自选磨砂面」。实物型号的面片、拼壳、贴纸、印刷和表面处理跟随所选原厂版本，无法单独覆盖。厂方另附贴纸时，可在「附送贴纸」中切换。调高「拆解程度」可以对照零件，超出画面时点「完整显示」。入口见 [SimAppearancePanel.tsx](../../core/packages/client/app/%5Blang%5D/sim/SimAppearancePanel.tsx)，支持范围以 [supportsSpeedCube](../../core/packages/puzzle-render-core/src/engine/define.ts) 和 [simCaps.ts](../../core/packages/client/app/%5Blang%5D/sim/simCaps.ts) 为准。

## 跨项目原厂套装（2026-12-16）

从[体验馆跟踪](sim-hardware-experience.md)核对范围和待查项。各版的装箱出处在[厂商与系列清单](../../core/packages/client/lib/wca-hardware/kits/)中分开列出，具体包装清单与开发证据在本机 `.local-data/cube-mechanics/flagship-experience/index.html`。系列参考图用于辨认包装设计和机构，不能单独证明某一版带某个配件。专利查证沿用下文和资料库的结构索引。

- [奇艺](https://www.qiyitoys.net/sys-pd/230.html)飓风 V4 AI 分开记录 QY31004 [充电座](https://www.thecubicle.com/products/x-man-tornado-v4-ai-3x3-uv-with-charging-base)和 QY31005 [蓄电盒](https://www.thecubicle.com/products/x-man-tornado-v4-ai-3x3-uv-with-charging-case)。风华版单列透明窗与并排托位。旧版 `uv` 链接继续指向蓄电盒。
- [GAN251 M 系列手册第 8 页](https://rubik.bg/img/gan-251-m-booklet-en.pdf#page=8)核对散件。常规版和十周年礼盒分别建档。GAN460 M V2 SP 不以旧款外盒说明补纸质手册。
- [MGC2 Beta 全定位版](https://store.maru.tw/index.php?route=product/product&product_id=3179)照片见透明袋中的橙红色无磁隐藏棱脚组，未从重叠的照片推算枚数。[基础磁力版](https://store.maru.tw/index.php?route=product/product&product_id=3178)不沿用这袋备件。
- VIN 四阶 V2 依[基础配置实物](https://store.maru.tw/index.php?route=product/product&product_id=3329)、[另一款封签](https://store.maru.tw/index.php?route=product/product&product_id=3330)与 [Apex 清单](https://store.maru.tw/index.php?route=product/product&product_id=3373)分别建档。黑色收纳袋、红黑商品卡、说明书、扁柄工具逐件查看。单独挂环只列入有记录的 Apex。
- [日本 tribox 的 ESTAR Square-1 实拍与说明](https://select.tribox.com/products/esc-estar-square-1-m-maglev-uv-coated)确认黑顶版随附两枚翻切增磁片、一字螺丝刀和 L 形扳手。黑顶版可调翻切磁力，独立于上下层。黑顶与黄顶的物品清单分开，磁片安装位置和增幅为估计。
- X-Man Galaxy V2 的黑、白底凹面及黑底磁力凹面版本，按日本 tribox 旧商品号 2264、2301 的清单只列预贴纸的本体。磁力版注明圆孔抽出。旧商品地址已失效，检索摘要、日期和适用版本见本机 `flagship-experience/shapes/details/tribox-galaxy.json`，另用同系列图核对五边形开窗。

## GAN16 Maglev 实物与包装核对（2026-12-16）

仅覆盖 `333-gan16` 下的五个版本。实物原图、手册、页面记录、校验值及取舍见本机 `.local-data/cube-mechanics/gan16-experience/research/index.html` 和 `sources.json`。网页只展示重新编写的双语档案和出处链接，不加载本机档案。

| 版本 | 可核实的实物特征与装箱差别 | 页面标价与收录记录 |
| --- | --- | --- |
| MAX UV | [原厂资料册第 11 页](https://rubik.bg/img/gan-16-maglev-max-uv-booklet-en.pdf#page=11)与[实物套装](https://strefa-kostek.pl/34523/gan-16-maglev-max-uv-3x3.jpg)显示深色星云横盒、白色斜切翻盖收纳盒、黑袋、身份卡、调校工具、开盖器与说明书。[Cuboss](https://cuboss.com/shop/gan-16-maglev-max-uv-3x3/)说明备用角磁棒藏在魔方下方，两排各八根。 | [GAN US$84.99](https://www.gancube.com/products/gan16-maglev-max-speed-cube)，[TheCubicle 收录 2025-08-10](https://www.thecubicle.com/products/gan16-maglev-max-uv-3x3) |
| 标准 UV | [标准版实拍](https://strefa-kostek.pl/35556/gan-16-maglev-uv-3x3.jpg)可见同系列外盒、黑袋、蓝绿棒与白色工具。与 MAX 的主要区别是少了中心与棱脚之间的 48 颗定位磁铁。 | [GAN US$69.99](https://www.gancube.com/products/gan16-maglev-3x3-speed-cube)，[TheCubicle 收录 2025-10-16](https://www.thecubicle.com/products/gan16-maglev-uv-3x3) |
| MAX-L UV | [ZiiCube 实拍](https://www.ziicube.com/image/cube/Gan/16/GAN-16-32.jpg)显示白色斜切翻盖、白色纸托及两组小盒。[小丸号](https://store.maru.tw/index.php?route=product/product&product_id=3318)确认备用角磁棒改用独立印章形盒，清单包含身份卡、调校工具、开盖器、说明书及收纳盒，未确证黑袋。原厂 57 mm、68 g，[tribox 样品](https://store.tribox.com/products/detail.php?product_id=4296) 68.3 g，小丸号 68.6 g。 | [TheCubicle US$84.99，收录 2026-03-21](https://www.thecubicle.com/products/gan16-maglev-maxl-uv-3x3) |
| MAX 奇钰 AMYTH | [GAN 冬季限定](https://www.gancube.com/products/maglev-cube-winter-edition)与[小丸号实物](https://store.maru.tw/index.php?route=product/product&product_id=3243)可核对紫黑竖盒、紫色收纳盒、紫带黑袋、白紫备用角磁棒、工具及两套贴纸。原装透紫带闪，主题图案为可选膜。原厂[系列介绍](https://www.gancube.com/blogs/gan_news/gan16-maglev-max-winter-limited-edition-amyth)说明沿用 MAX 结构。 | GAN US$89.99，[TheCubicle 收录 2025-12-12](https://www.thecubicle.com/products/gan16-maglev-max-3x3-amyth-le) |
| MAX 珍希 AQUALIS | [GAN 夏季限定](https://www.gancube.com/products/aqualis-gan16-maglev-max-2026-summer-limited-edition)与[小丸号实物](https://store.maru.tw/index.php?route=product/product&product_id=3381)可核对白银粉竖盒、贝壳图案、透粉收纳盒、粉带灰袋、粉系两组备用角磁棒、身份卡、海报卡、工具及两套贴纸。 | GAN US$89.99，[TheCubicle 收录 2026-07-01](https://www.thecubicle.com/products/gan16-maglev-max-3x3-aqualis-summer-le) |

- 价格是 2026-12-16 对应页面的美元标价，可能随地区、库存、促销变化。TheCubicle 的 Added 表示商家收录日期，未据此推断全球上市日。限定版 66.3 g 来自小丸号，40° 参考 [AMYTH 商家](https://www.fyft.de/gan16-maglev-max-3x3-amyth--le/)及 [AQUALIS 商家](https://cubuzzle.com/products/gan16-maglev-max-summer-limited-edition-speedcube-aqualis)。
- [GAN 对照表](https://www.gancube.com/cdn/shop/files/GAN16_73e4c93e-f3bb-4bbd-8a65-2603e3450fa6.webp?v=1775036906&width=1445)列标准版 76 磁，[早期资料册第 12 页](https://rubik.bg/img/gan-16-maglev-max-uv-booklet-en.pdf#page=12)列 88 磁。档案分别列出定位磁铁与 12 枚悬浮磁环。MAX 系列为 124 加 12，标准版为 76 加 12。移除棱脚斥力棒后，档案另计当前数目，重量仍为出厂记录。归位角是静止下的定位范围，受润滑与调校影响。
- [GAN 调校手册](https://cdn.shopify.com/s/files/1/0703/2389/6537/files/GAN16_Maglev_MAX_User_Manual.pdf?v=1788147054)列内圈 6 档轴距、外圈 12 档弹力、3 种角磁棒，共 216 种组合。标准配色蓝弱、白中、绿强。两款限定仅按图记录备用棒颜色，未由色深推断强弱。[CN219579845U](https://patents.google.com/patent/CN219579845U/zh)仅作中心调节结构参照，未据此断言零售型号的专利归属。
- 对照[立夏的雪开箱实拍](https://www.bilibili.com/video/BV1mnhJzbEyF/)的 MAX 外盒、横卡、配件盒、四爪开盖器与斜切收纳盒。抽帧片段与时间范围见本机 `gan16-experience/reference/sources.json`。另有 [MackeeCube 章节索引](https://mackeecube.com/en/videos/78-gan16-maglev-max-unboxing-review)标注 09:06 开箱，仅核对了章节文字。
- [原厂单品装箱单](https://www.gancube.com/products/gan16-maglev-max-speed-cube?variant=49091150053593)与组合销售项分开记录。随盒调校组件可拆看四爪开盖器、保护底壳与四口调试扳手。一份双面折页含还原教程入口，未另计一本书。备用磁棒按双排各八根展示。两款限定版各有一张身份卡和一张海报卡，普通贴纸和主题膜分别为一套六张。奇钰的活动数字权益未计入实物。依据和待核项目见本机 `gan16-experience/research/contents/contents-audit.md`。
- 本机 `gan16-experience/index.html` 并列展示五版照片与内置浏览器截图。重绘标签、折页图解和主题印刷，省略单件序列号与防伪码。内托隐藏面、非 MAX 版摆位、盒体厚度、开合节奏、声音和材质参数按现有证据估算。原厂尺寸、标价、商家记录与模拟器数值各有标记。开箱几何检查和单件取景检查分别在 `pack-study/checks/` 和 `validation/`，验收范围见[体验馆跟踪](sim-hardware-experience.md)。

## 分件核对与材质

- [孤鸿 Pro+ 54 mm 弹簧](https://strefa-kostek.pl/35201/dayan-guhong-pro-magnetic-54mm.jpg)与[磁悬浮](https://strefa-kostek.pl/35200/dayan-guhong-pro-maglev-54mm.jpg)的角块、棱块均可见贯通侧壁的拼色，脚座为本色塑料。参考[独立磁悬浮上座照片](https://i.redd.it/8gnc8aoxmzyh1.jpeg)、[实物拆装讨论](https://www.reddit.com/r/Cubers/comments/1xl0xu3/help_with_taking_out_magnet_in_dayan_guhong_pro_m/)和[拆解视频](https://www.bilibili.com/video/BV184xKzJEsr/?t=240)区分透明粉色盘、四颗小磁与单枚下环。每颗圆磁半径按盘半径约 16% 估算，安装中心距约 78%。[展翅 V5 手册第 5 页](https://rubik.bg/img/dayan-zhanchi-v5-m-booklet-en.pdf#page=5)可核对悬浮磁体和独立盖轴磁体。
- 裕鑫黄龙 V2 的[绒面](https://strefa-kostek.pl/32790/yuxin-huanglong-3x3-v2-maglev-ball-core.jpg)和 [UV](https://strefa-kostek.pl/32785/yuxin-huanglong-3x3-v2-maglev-ball-core-uv.jpg)均用乳白角壳与拼色棱壳。棱块表面的黑圈和圆磁、角脚的透明黄套、橙色中心盘与黄座在[同系列拆件照](https://www.ziicube.com/HuangLong-333-V2)能交叉核对。独立角块可拆下贴片，棱块保持拼接。表面涂层独立于分件方式。
- 奇艺 M Pro V3 [旗舰](https://strefa-kostek.pl/37839/qiyi-m-pro-3x3-v3-flagship.jpg)和[先锋](https://strefa-kostek.pl/37843/qiyi-m-pro-3x3-v3-pioneer-uv.jpg)的透明轴臂用自然光实物颜色。[斩浪 V2](https://strefa-kostek.pl/36205/haitun-waverider-v2-3x3-pioneer.jpg)和[傲龙 V5 AI](https://strefa-kostek.pl/37875/moyu-aolong-v5-ai-3x3-m-uv.jpg)侧磁隐藏在带弧纹的内壁下方。[威龙 V11 AI 指示复原版](https://strefa-kostek.pl/37900/weilong-v11-ai-guided-recovery-edition.jpg)的白面无色，指示光、彩色透光壳和调节盘分开渲染。
- 轴架、球壳、磁座与接触壳分别取色。可对照[超级威龙 V2 AI 拆件](https://www.ziicube.com/Super-WeiLong-V2-Ai)的分色轴架与[斩浪 V2](https://speedcubeshop.com/products/waverider-v2-3x3-standard-magnetic-20-magnet-ball-core)的紫色轴架。未见实物的内部颜色不作确定结论。
- 以单件为单位核对 `bare=1`。只揭开能独立拆下的塑料贴片或贴纸，中心盖另用开盖控制。仅凭免贴纸的商品说明无法判定内侧是否随外片分色，证据不足时保留待核标记。模拟色与透光度受采光和拍摄条件影响。

## 本机离线资料库

在本机打开 `.local-data/cube-mechanics/wca/index.html` 查看项目、资料、型号和复核记录。各系列原始资料与实物对照分别在 `three/`、`layers/` 与 `shapes/`。补证、样本与证据冲突保留在 `supplement/`，转动和拨轮的试听记录在 `validation/audio/`。核对来源时区分原厂规格、评测样品、同系列依据和按照片估计的数据。最新版本以 `wca/catalog.json` 与模拟器目录为准，早期批次的资料保留当时数据。

`validation/shapes/index.html` 把异形和魔表的 96 个版本逐一对应到参考图、整机、拆件与可操作模型。单独查看的部件按实际转轴居中。装回时恢复面层和组件姿态。圣手魔表 V2 核对正背齿轮、嵌入式指针与成对磁柱，奇艺八面体核对三角嵌片和底壳，磁力版为 24 对角块与中心磁位，无磁版不装。分件尺寸沿用图片估算，未做实物公差测量。

从项目根目录打开 `.local-data/cube-mechanics/index.html`，按型号查原件、专利附图、评测片段和渲染对照。原有 15 款的目录及缺失项见[归档说明](../../core/packages/puzzle-render-core/docs/legacy-sources.md)。31 种标准三阶配置的逐件对照与试听入口是 `flagships/index.html`。傲龙 V6 的来源、规格和估算分别见库内 `aolong-v6/sources.json` 与 `aolong-v6/settings.json`。在资料库根目录运行 `shasum -a 256 -c SHA256SUMS` 校验整个快照。

本页和模型源码可随仓库管理。第三方原件和视听资料只留本机，目录受 Git 忽略。移机需单独复制整份资料库。新增模型时同步更新本页、离线入口、型号下的来源清单和总校验值。已知缺失保留原链接与恢复情况，注明同族专利和补查图片的区别。

## 按模型查找

点击项目名称，查看专利图号、产品图和建模取舍。尺寸单位为 mm，指复原状态下的**模型参数**。普通正方体给出边长，其他形状注明测量方向。三阶镜面和标准三阶 FTO 各计一款，二阶镜面、二阶及四阶八面体不在本表内。

| 项目 | 主要实物参照 | 模型尺度 | 零件实现 |
| --- | --- | --- | --- |
| [二阶](#二阶) | GAN251 M 系列 | 51 | [speedCube2.ts](../../core/packages/puzzle-render-core/src/engine/nxn/speedCube2.ts) |
| [三阶](#三阶) | GAN16 Maglev MAX | 56 | [外壳与卡脚](../../core/packages/puzzle-render-core/src/engine/nxn/speedCubeGeometry.ts)、[磁悬浮调节组件](../../core/packages/puzzle-render-core/src/engine/nxn/gan16.ts) |
| [三阶傲龙 V6](#三阶傲龙-v6) | 魔域 AoLong V6 20 磁球轴磁悬浮版 | 55.5 | [球轴与中心](../../core/packages/puzzle-render-core/src/engine/nxn/aolong.ts)、[角棱脚](../../core/packages/puzzle-render-core/src/engine/nxn/aolongFeet.ts) |
| [三阶 GAN17](#三阶-gan17) | GAN17 MagDrive | 56 | [球轴](../../core/packages/puzzle-render-core/src/engine/nxn/gan17Ball.ts)、[三层磁路](../../core/packages/puzzle-render-core/src/engine/nxn/gan17.ts) |
| [三阶威龙 V11](#三阶威龙-v11) | 魔域标准、限定与改装、SE、SE CF、PiCube、AI 共 23 种配置 | 55.5 | [版本表](../../core/packages/puzzle-render-core/src/engine/nxn/weiLongVersions.ts)、[中心](../../core/packages/puzzle-render-core/src/engine/nxn/weilong.ts)、[球轴](../../core/packages/puzzle-render-core/src/engine/nxn/weilongCore.ts)、[角棱脚](../../core/packages/puzzle-render-core/src/engine/nxn/weilongFeet.ts) |
| [三阶 MFG G3](#三阶-mfg-g3) | 奇艺大轴、小轴 | 55.5 | [球轴](../../core/packages/puzzle-render-core/src/engine/nxn/mfgCore.ts)、[双调](../../core/packages/puzzle-render-core/src/engine/nxn/mfgCenter.ts)、[磁棒和卡脚](../../core/packages/puzzle-render-core/src/engine/nxn/mfgFeet.ts) |
| [智能三阶](#智能三阶) | GAN16 ui Maglev MAX | 56 | [感应球芯和磁路](../../core/packages/puzzle-render-core/src/engine/nxn/gan16ui.ts) |
| [智能三阶](#智能三阶) | 魔域超级傲龙 AI 19 周年版 | 55.5 | [弹簧和磁悬浮](../../core/packages/puzzle-render-core/src/engine/nxn/superAolong.ts) |
| [智能三阶](#智能三阶) | 奇艺 X-Man 飓风 V4 AI | 55.5 | [星盘与角块联动](../../core/packages/puzzle-render-core/src/engine/nxn/tornado.ts) |
| [四阶](#四阶) | GAN460 M V2 | 60 | [speedCube4.ts](../../core/packages/puzzle-render-core/src/engine/nxn/speedCube4.ts) |
| [五阶](#五阶) | GAN562 M | 62 | [speedBig.ts](../../core/packages/puzzle-render-core/src/engine/nxn/speedBig.ts) |
| [六阶](#六阶) | 魔域傲世 AoShi V4 | 61.5 | [speedBig.ts](../../core/packages/puzzle-render-core/src/engine/nxn/speedBig.ts) |
| [七阶](#七阶) | 魔域傲赋 AoFu V5 | 62 | [speedBig.ts](../../core/packages/puzzle-render-core/src/engine/nxn/speedBig.ts) |
| [八阶](#八阶) | 点盛 Galaxy 8M 球轴版 | 68 | [speedTracks.ts](../../core/packages/puzzle-render-core/src/engine/nxn/speedTracks.ts) |
| [九阶](#九阶) | 点盛 Galaxy 9M 球轴版 | 73 | [speedTracks.ts](../../core/packages/puzzle-render-core/src/engine/nxn/speedTracks.ts) |
| [三阶镜面](#三阶镜面) | GAN Mirror M v2 全向球轴版 | 56，偏心外壳 | [speedMirrorGeometry.ts](../../core/packages/puzzle-render-core/src/engine/mirror/speedMirrorGeometry.ts) |
| [金字塔](#金字塔) | GAN Pyraminx M Enhanced | 内切球半径约 20 | [speedPyra.ts](../../core/packages/puzzle-render-core/src/engine/pyra/speedPyra.ts) |
| [斜转](#斜转) | GAN Skewb M | 56 | [speedSkewb.ts](../../core/packages/puzzle-render-core/src/engine/skewb/speedSkewb.ts) |
| [五魔方](#五魔方) | GAN Megaminx Maglev | 两相对面间距 70 | [speedMega.ts](../../core/packages/puzzle-render-core/src/engine/mega/speedMega.ts) |
| [SQ-1](#sq-1) | 永骏 MGC SQ-1，YJ8109 | 54 × 54 × 56 | [speedSq1.ts](../../core/packages/puzzle-render-core/src/engine/sq1/speedSq1.ts) |
| [魔表](#魔表) | 奇艺黑白磁力魔表 | 主壳半径 50，表心距 28 | [speedClock.ts](../../core/packages/puzzle-render-core/src/engine/clock/speedClock.ts) |
| [三阶 FTO](#三阶-fto) | 点盛 Galaxy FTO Magnetic | 正八面体边长 68 | [speedFto.ts](../../core/packages/puzzle-render-core/src/engine/fto/speedFto.ts)、[speedFtoCore.ts](../../core/packages/puzzle-render-core/src/engine/fto/speedFtoCore.ts) |

## 如何使用这些来源

- **结构依据**来自源码注释列明的专利、型号和拆解文章。图号按专利附图编号，页码按 PDF 从 1 起算。专利说明零件关系。一个模型可能同时参考不同厂商和代际的资料，不能由此认定某款量产产品使用了列出的专利。
- **原图**或**原册**表示复核时链接文件与开发期留存件的 SHA-256 一致，见[原始文件校验值](#原始文件校验值)。商品页用于查型号和图集，标为**补查**的资料用于交叉核对。部分散图未留下载地址，文中保留能辨认它们的图题和特征。
- **模型参数**以当前代码为准。图中可见的轨道、卡脚、磁座与色壳提供形状依据。未标尺寸的圆角、壁厚、螺纹、间隙、磁杯深度和光泽均按视觉效果拟合。模型展示转动和拆解关系。三阶手拧用经验曲线近似磁吸和摩擦，未逐颗求解磁场或材料形变。

## 手拧与自动归位

[转层响应](../../core/packages/puzzle-render-core/src/engine/turnFeel.ts)将每步角度、磁力回正范围、正逆容错和惯性分开。优先使用有出处的版本角度，再按磁棒、棱脚、轴距、预紧、转层和传动结构估算。磁悬浮用于支承中心。没有定位磁铁的版本不产生磁吸。外层的回正角不能直接套给内层。五魔每档 72°，斜转、金字塔和 FTO 每档 120°，SQ1 上下层每档 30°、中层翻切 180°，魔表每格 30°。

- [正阶拖动](../../core/packages/puzzle-render-core/src/engine/nxn/controller.ts)用当前偏角与指针位移的和判断最近的对齐位。手指减速停住时，磁性件能继续趋近目标。松手用抬起事件的实际坐标。零度回正不记步，跨过 90° 少许会反向吸回。正阶的 ±12° 松手辅助包含约 2° 的采样余量。其余转角按单步的 1/12、最大 8° 提供输入余量。无磁五魔 ±6°，无磁 FTO ±8°，Volt V2 中层磁力版的无磁上下层 ±2.5°，仍须先验证切线合法。松手辅助不提高标称磁力或容错。
- 开启「半转停」后，吸附区外的偏角可以保留。同一层再次拨动从未完成的偏角接着算。已记步的层在回弹时被再次按下，指针从新档位起算，残余角只用于画面过渡。按住 Shift 可检查指定角度。公式进度条的逐帧定位独立保留。另查固定终点时的延迟网址写入，以免触发整段重放。
- 以半步为分界，向左或向右的目标分别按实际距离求出。处在严格的半步位置并开启「半转停」时可以停住。声称有 45° 回正的三阶在分界线两侧都能吸向较近一档，不能统一把范围截在 43.2°。较弱的型号仍有自己的回正区间。
- 先按标称角度适用的配置确定基准，核查强档是否提前碰到上限。以龙卷风 V5 先锋版为例，角磁 9 档时，棱磁 1 档与 7 档的模拟外层回正分别约为 40.3° 和 43.2°。同样拨到约 48.5° 后松手，前者停在中途，后者吸到 90°。这是网页操作对照，未据此推定厂商实测值。大雁展翅 V5 更换白色盖轴件移除 24 枚定位磁铁，六组悬浮机构保留。VIN3 转动角块配重改变动态响应，不额外增加回正角度。
- 见本机 `wca/validation/alignment/index.html`。检查模型实际装载的参数、内置浏览器截图和分层手势记录。正阶沿三个转轴，分别从各层的实际中线投射触点，逐层检查连续两段拖动、反向和取消。程序检查模型的落位、记步和解锁，不能代替实物力矩测量。异形的转层、金字塔尖角和 SQ1 翻切按各自磁路检查。

## 二至九阶

[`speedDimensions`](../../core/packages/puzzle-render-core/src/engine/nxn/speedMold.ts) 统一定义尺寸。`half` 为边长的一半，`cut` 为中心至最外层切面的距离。外层宽为 `half - cut`，三阶及以上的单个内层宽为 `2 × cut / (阶数 - 2)`。这些是切面间距，成品色盖还需扣去缝隙和倒角。

### 内外层交接

2026-12-16 核对。二至九阶实物渲染共用[层位和接触方向](../../core/packages/puzzle-render-core/src/engine/nxn/sliceContact.ts)与[连续过渡](../../core/packages/puzzle-render-core/src/engine/nxn/cornerCut.ts)。单内层两侧都有接缝，两个内层相交时最多检查四处。按主动侧判断正逆，另一侧的相邻层随接触让位。宽层按整组最内侧的切面计算。平行层可同时归位，垂直转层需通过所有尚未归位的层。只有完成的转动才记步。

- [威龙 V11 测评](https://www.youtube.com/watch?v=0uwf02X2y_4&t=215s)和本机 `turn-inspection/IMG_2625/` 用于复核顶层向左偏、右列向上推的手势。标准版 4/4 档在这个方向沿用约 35° 的边界。不同资料对正逆的称呼有差异，复查时要记录实际转向和距最近对齐位的偏角。这组数据只适用于外层。
- [初代 GAN460 M](https://www.gancube.cn/GAN460M/) 公布内层相交为正向 22°、逆向 15°，用作四阶参考。[GAN562 M 容错图](https://www.ziicube.com/image/cube/Gan/562M/GAN-562M-29.jpg)分别列出外层 42°/22°、图示双层 36°/20°、内外交接 20°/12°。单条内层保守地参照最后一组。其他四至七阶结合层宽、轴距和预紧估算，八、九阶使用按阶数折算的通用参数。三阶中层也采用估值，单独计算磁力回正。
- 开启「半转停」，按住 Shift 拖动第一层，先松鼠标再松 Shift，接着往两个方向分别推垂直层。按住 Alt（Mac 上按 Option）拖内层可连同外层一起转。关闭「半转停」时，在第一层自动回正途中接下一手。各阶复核见[手势测试](../../core/packages/client/tests/sim_nxn_layer_contact.test.ts)和本机 `turn-inspection/slice-cut/index.html`。

### 二阶

- [GAN251 V2](https://www.gancube.com/products/gan251-v2-2x2-puzzle-cube) 为无磁版。[厂方容错图](https://cdn.shopify.com/s/files/1/0703/2389/6537/files/gancube-251v2-6.gif?v=1747119367)的正向 60° 和逆向 30° 用作较松档的容错上限。0.6 mm 档按 54° 和 26° 估算。两档磁力回正角均为零。
- **外观与调节**　开发期图中可辨认 GAN251 M Leap 的角、棱、轴磁位和 GES v3 调节结构。补查 [GAN251 M 系列图集](https://www.gancube.com/products/gan251-m-flagship-2x2-magnetic-cube-series)时，可对照[磁位爆炸图](https://www.gancube.com/cdn/shop/files/251mpro-1_193682b9-7213-4809-9bb0-b93ae8e0c77b.jpg?v=1765263449)与[调节座细节](https://www.gancube.com/cdn/shop/files/gancube-251m-pro-2.jpg?v=1765174497)。这两张图能核对结构，开发期散图的原始下载地址未保留。
- **内部**　[魔域 CN221846022U](https://patents.google.com/patent/CN221846022U/zh) 图 5 是源码标明的参考，图 1–4、6–9 分别展示角块、球轴和中心。模型在 8 个外露角块内安排 12 个隐藏导块、6 个调节座和指向角块的球轴磁位。隐藏件截面按可转动空间拟合。

### 三阶

- **量产版**　[GAN 产品页](https://www.gancube.com/products/gan16-maglev-max-speed-cube)和[英文资料册](https://rubik.bg/img/gan-16-maglev-max-uv-booklet-en.pdf)第 3–4、5–7、8–9、12 页分别展示三层磁路、蜂窝面与三道轨道、调节件和规格。按图册的 28＋48＋48 个磁位及 12 个磁环布置。
- **实物对照**　[tribox 角块双视角](https://storage.googleapis.com/tribox/product_image/2025/08/GAN16%20MAX/1800GAN16-Maglev-MAX-UV-Coated_corner.jpg)用于核对薄盖、内侧切口、长颈和角脚卷边。[小丸號的 MAX 与普通版对照](https://store.maru.tw/index.php?product_id=3167&route=product%2Fproduct)中，取[原图](https://imgur.com/Tt87Rsf)左侧 MAX 版核对棱棒和棱脚双磁位。[拆件照片](https://i.ebayimg.com/images/g/BPoAAeSwjlJprfiA/s-l1200.jpg)可见中心扣、起伏的裙边和部分轴心。开盖刻度参考 [tribox 的 MAX 对照图](https://storage.googleapis.com/tribox/product_image/2025/10/1800GAN16-compare.webp)，磁力棒参考 [Kewbz 的替换棒实拍](https://kewbz.co.uk/cdn/shop/files/GAN16MaxMaglevStalks.jpg?v=1773606940&width=768)。[拆装演示 2 分 35 秒](https://www.youtube.com/watch?v=aHERJMt1Txw&t=155s)可见轴心磁座的正面反光，[9 分 58 秒](https://www.youtube.com/watch?v=aHERJMt1Txw&t=598s)可见角脚轮廓与中心块开盖后的侧窗。裸轴及双磁环的完整形状参考图册与专利，树脂的透光效果由着色器近似。
- **调校**　[官网说明书入口](https://www.gancube.com/pages/manual-download)中的 [GAN16 Maglev MAX 英文说明书](https://cdn.shopify.com/s/files/1/0703/2389/6537/files/GAN16_Maglev_MAX_User_Manual.pdf?v=1788147054)列出 6 档轴距、12 档弹力和蓝弱、白中、绿强 3 组角轴磁力棒。内圈三组 1–6，外圈 1–12，顺时针每次各进 20°、30°。角棒先旋转 60° 再抽出。图册第 9 页还标明棱脚斥力棒可拆。216 种组合未计入这项装卸。
- **中心与轴心**　淦源的 [CN219579845U](https://patents.google.com/patent/CN219579845U/zh) 图 1、3–8、11 展示独立调节及指示结构，[CN214512655U](https://patents.google.com/patent/CN214512655U/zh) 图 1 展示双磁环。[CN220989608U](https://patents.google.com/patent/CN220989608U/zh) 图 6–9 展示变距盘、磁环和轴端，图 10–11 展示棱角件。[CN217724543U](https://patents.google.com/patent/CN217724543U/zh) 图 1–3 展示六向轴臂与八个磁座。按权利要求 3、4 的连接关系，模型从每个磁座向相邻三根轴臂延伸加强筋，并在座内加定位凸台。专利用于核对机构和装配关系，具体档位与外观以量产说明书和实拍为准。
- **实现边界**　[调校面板](../../core/packages/client/app/%5Blang%5D/sim/MaglevControls.tsx)统一调整六个中心、八根角棒或十二根棱棒。「查看零件」复用整机网格，可单独旋转观察。外壳以 56 mm 为基准，轴距改变装配间隙。角脚沿体对角线布置细颈，三瓣薄托盘带贯通开口。三条弧形轨道位于棱脚。内部尺寸、拆解行程与[手拧阻力和回正模型](../../core/packages/puzzle-render-core/src/engine/nxn/maglev.ts)为视觉和交互估算。本站起始轴距 3、弹力 6，说明书只明确标注白棒为默认配置。公式和键盘播放按原时间轴执行。
- **回正**　[GAN16 系列册第 12 页](https://rubik.bg/img/gan-16-maglev-max-uv-booklet-en.pdf#page=12)标出 MAX 为 30° 至 40°，标准版为 30° 至 35°。MAX 默认设置下蓝、白、绿棒在模型中的参考值为 30°、35°、40°。逐档插值、吸入过程及停指响应时间均为估算。
- **正逆容错**　[MCubes 的商品说明](https://themcubes.com/shop/mcubes-gan16-maglev-max-uv-3x3-cube-magnetic/)给出正向 55°、逆向 30°。模拟器把这对角度用作最松档的参考上限，其他档位按轴距和弹力估算，缺少逐档实测。角轴磁力和棱脚斥力会改变起转、惯性和回正表现。「半转停」允许将一层留在偏角上，再试拧相邻层。
- **转动声**　[实机评测录音](https://www.youtube.com/watch?v=EAQOSw3D0-E&t=69s)中 69–79 秒和 293–308 秒的转动片段用于估算频带与衰减。分别比较慢拧、快拧的 800 Hz 至 11 kHz 相对频谱，以及碰撞峰值前 24 毫秒至后 75 毫秒的包络，调整滑轨摩擦、落位冲击和尾音。[网页音效](../../core/packages/client/app/%5Blang%5D/sim/turnSound.ts)随转角、速度和调校参数实时合成滑动与归位声。录音未打包进应用，缺少同一台实物在各档位的对照录音。

### 三阶傲龙 V6

三阶拟真渲染下，从「魔方调校」的「型号」选择「魔域 傲龙 V6」。链接用 `renderer=speed` 和 `hardware=333-aolong-v6`，其中 20 磁球轴磁悬浮魔衣版用 `edition=20m`，纳米肤感版用 `edition=20m-nano`。

- **版本与参数**　[产品图册](https://globalcube.store/product/moyu-aolong-v6-3x3-magnetic-cube-carbon-fiber-core/)图 08、14、18、19、21 分别核对磁路、调节栈、角块、龙鳞与储油槽、五版规格。使用图 21 的 55.5 mm 和 67 g。[小丸號](https://store.maru.tw/index.php?product_id=3438&route=product%2Fproduct)标注 55.6 mm、67 g 和固定磁力。三阶共用 56 单位外廓，傲龙每单位按 55.5/56 mm 换算。球壳半径 9.15 单位，磁面距轴心 9.67 单位，两者按照片估算。
- **结构与实物**　[拆件实拍](https://store.maru.tw/image/cache/catalog/Cube_Moyu/3x3/moyu_3x3_aolong_V6_20corem_malgev_UV_3-1100x1100.jpg)用于确认乳白塑料、橙盘、绿色弹力仓、蓝角磁座和绿棱磁座。[评测拆解](https://www.youtube.com/watch?v=AthFMd02_Gw&t=122s)约 122、126、171–175 秒用于核对长腰和棱脚双耳。[版本对比](https://dailypuzzles.com.au/products/moyu-aolong-v6-3x3)核对角棱侧磁 48 颗、球轴 20 颗、角棱脚共 20 颗、六组反向磁环 12 枚，合计 100。未开放更换磁力棒或拆除斥力棒。
- **双调**　[CN220276263U](https://patents.google.com/patent/CN220276263U/zh)权利要求 1、PDF 第 6 页实施例 1 第 0048、0053–0054 段及图 1–4 描述壳体、罗盘、弹力仓和限位盖。顺时针联动调轴距，逆时针单调弹力。[威龙 V10 说明书](https://www.rubik.bg/img/moyu-weilong-wrm-v10-booklet-en.pdf#page=3)仅供同厂同类机构对照。未取得傲龙 V6 的独立说明书。轴距和弹力各 8 档有产品图佐证。每档 22.5°、档位由松到紧、两圈联动方式、初始 4/4、每档 0.06 和 0.084 单位升程为模拟设定，未获厂家逐档确认。
- **相关专利**　[CN116850572B](https://patents.google.com/patent/CN116850572B/zh)图 2–3 用于核对轴臂与壳体的关系。[CN117065315B](https://patents.google.com/patent/CN117065315B/zh)图 1 用于理解角块内伸部和磁座。两者涉及的调磁结构未作为本款量产配置。
- **动态与声音**　[齿盘联动](../../core/packages/puzzle-render-core/src/engine/nxn/maglevMechanism.ts)、[回弹与容错](../../core/packages/puzzle-render-core/src/engine/nxn/maglev.ts)和[声音](../../core/packages/client/app/%5Blang%5D/sim/turnSound.ts)均按型号分开。[转动声参考](https://www.youtube.com/watch?v=AthFMd02_Gw&t=273s)取 273.17–278.27 秒，片中有背景音乐。模型合成摩擦与落位声。磁力、衰减、角度和频带均为近似。

### 三阶 GAN17

[GAN17 产品页](https://www.gancube.com/products/gan17-magdrive-3x3-speed-cube)和[厂商说明书](https://www.gancube.com/pages/manual-download)用于核对 17.5 mm 球轴、角棱磁座、96 颗中继磁铁、外圈磁路和 12 枚磁环。按产品标注总计 196 枚。轴距 6 档、弹力 12 档。蓝、白、绿三种角磁棒分别对应弱、中、强，旋转 60° 解锁，棱磁棒可拆。中心盘和 GAN16 的共用部分见 [gan16.ts](../../core/packages/puzzle-render-core/src/engine/nxn/gan16.ts)。同族机构可查 [CN219579844U](https://patents.google.com/patent/CN219579844U/zh) 和 [CN219579845U](https://patents.google.com/patent/CN219579845U/zh)。原件和出处存于 `gan17/`。

### 三阶威龙 V11

在「魔方调校」选择「魔域 威龙 V11」，再选「版本」。分享链接用 `hardware=weilong-v11` 和 [版本表](../../core/packages/puzzle-render-core/src/engine/nxn/weiLongVersions.ts)中的 `edition` 值。按出厂表面、内件、轴心、弹性件、磁路和智能硬件区分。独立商家的润滑、贴标和销售套装不另计。

| 分组 | 版本和实物依据 |
| --- | --- |
| 标准 4 种 | [说明书](https://rubik.bg/img/moyu-weilong-v11-booklet-en.pdf#page=12)和[实物拆解](https://www.ziicube.com/WeiLong-V11)核对普通磁力磨砂和魔衣、8 磁球轴弹簧魔衣、20 磁球轴磁悬浮魔衣。普通磁力版保留侧磁，使用无轴磁的十字轴。 |
| 限定与改装 5 种 | [奇乐透蓝](https://globalcube.store/product/moyu-cube-v11-transparent-blue-core-magnetic-version-limited-edition-of-500/)、[18 周年](https://maplecubeshop.com/product/moyu-weilong-v11-3x3-18th-anniversary-edition/)、[SX 蓝曜拆解](https://www.youtube.com/watch?v=JxeQ0XZf3Bo&t=265s)、Ferrocore V2 [磨砂](https://www.thecubicle.com/products/moyu-weilong-ferrocore-v2-3x3)和[魔衣](https://www.thecubicle.com/products/moyu-weilong-ferrocore-v2-3x3-uv-coated)。蓝曜的表面处理按基础款估算。Ferrocore 用独立红色球芯和十字螺丝，隐藏螺纹按照片估算。 |
| SE 和 SE CF 共 5 种 | [两代拆解](https://mackeecube.com/en/videos/142-carbon-fiber-but-the-same-weight-moyu-weilong-v11-se-cf-unboxing-teardown-and-we)区分轴材和深色内件。两代各有 20 磁磁悬浮版和普通磁力版，[SE CF 普通磁力](https://globalcube.store/product/moyu-cube-weilong-v11-se-cf-3x3-magnetic-version/)分磨砂和魔衣。 |
| PiCube 6 种 | [浅蓝四款实物](https://www.youtube.com/watch?v=kQSElXYLPDQ&t=1583s)为 8 磁球轴，弹簧和磁悬浮各分带棱斥和不带棱斥。四款使用 3/3 预设，另见[厂商演示](https://www.youtube.com/watch?v=KAxpKx_IQ-Q&t=34s)。[浅粉款](https://www.cubenationshop.com/product/picube-weilong-v11-se-20m-ball-core-spring-edge-repulsion-uv-pink-internal)为 20 磁球轴带棱斥，分弹簧和磁悬浮。 |
| AI 3 种 | [普通与 18 周年实物](https://www.ziicube.com/WeiLong-11-Ai)、[指示复原版讲解](https://www.youtube.com/watch?v=twYfsBROJAQ&t=85s)。[电子芯和触点](../../core/packages/puzzle-render-core/src/engine/nxn/weilongSmart.ts)与[灯序](../../core/packages/puzzle-render-core/src/engine/nxn/weilongGuide.ts)分开建模。指示复原依赖本地公式和转动历史，用灯光提示方向、剩余半圈、错误与完成。 |

- **中心机构**　[CN220276263U 图 1–4](https://patents.google.com/patent/CN220276263U/zh)中的 111/211、212/321 两组啮合面用于[斜齿和升程](../../core/packages/puzzle-render-core/src/engine/nxn/moyuCam.ts)。[8 磁实拍](https://www.ziicube.com/image/cube/MoYu/333-WeiLong-V11/WeiLong-V11-17.jpg)核对薄数字盘、内筒、锁盖与弹簧。轴距、弹力各 8 档，顺时针联动调轴距，逆时针单调弹力。除浅蓝 PiCube 外，Ferrocore 预设 3/3，其他预设 4/4，未逐件核对出厂值。数字盘厚度、齿高和弹簧形变均为拟合。
- **卡脚和球芯**　[CN117065315B 图 1、2、7、8](https://patents.google.com/patent/CN117065315B/zh)辅助确认角脚和磁座，[CN223127212U](https://patents.google.com/patent/CN223127212U/zh)供球轴结构对照。对照量产件后，威龙 V11 保留固定磁力。不同配置的轴磁与棱斥随版本切换。
- **本机记录**　`weilong-v11/` 收录图册、版本表、零件实拍和网格检查。`weilong-v11-core/`、`weilong-v11-ferro/`、`weilong-v11-ai/` 分别存轴心、螺丝球轴和智能版证据。共用照片、同系列参考、出厂值与推断在对照页和各分卷分开标注。

### 三阶 MFG G3

[奇艺发布说明](https://www.qiyitoys.net/sys-nd/57.html)和[细雾面资料](https://qiyitoys.net/sys-pd/293.html)区分大、小球轴。两款均为轴距 6 档、弹力 6 档，可独立换三种角轴磁棒和三种棱轴磁棒。以 [CN209696259U](https://patents.google.com/patent/CN209696259U/zh)、[CN215136788U](https://patents.google.com/patent/CN215136788U/zh) 和 [CN220824460U](https://patents.google.com/patent/CN220824460U/zh) 对照定位、轴心和角块磁路。齿盘高度和阻力差按图估算。分卷为 `mfg-g3/`。

### 智能三阶

- [GAN16 ui Maglev MAX](https://www.gancube.com/products/gan16-ui-maglev-max) 产品图 20 标注 124 枚磁体。六面盖各有四个孔，轴距 6 档、弹力 12 档，使用固定磁路。分卷为 `gan16-ui/`。
- [超级傲龙 AI 19 周年](https://globalcube.store/product/moyu-3x3-cube-super-aolong-ai-19th-anniversary-edition/) 图 7、8、11、12、15、16 对照智能版。轴距、弹力、角磁力各 8 档，磁悬浮可换弹簧。分卷为 `super-aolong-ai/`。
- [奇艺 X-Man 飓风 V4 AI](https://www.qiyitoys.net/sys-pd/230.html) 图 13–16、23–26、28–29 用于对照星盘、触点和调节结构。轴距、弹力、角磁力各 5 档，角块三个侧磁座联动。分卷为 `tornado-v4-ai/`。
- [感应球芯与充电座](../../core/packages/puzzle-render-core/src/engine/nxn/smartCore.ts)参考实拍和 [CN111939551B](https://patents.google.com/patent/CN111939551B/zh)、[CN113624116B](https://patents.google.com/patent/CN113624116B/zh) 等专利。芯片、电池、布线、灯罩和折射按可见结构近似。智能型号用于本地模拟，未连接真机蓝牙、陀螺仪或充电电路。

### 三阶共用交互与对照

[魔域 CN117065315B](https://patents.google.com/patent/CN117065315B/zh) 图 3–8 和段落 0064–0069 用于核对导柱、活动盘、导套、加强筋及配合齿。量产件可见的结构和颜色以同版本拆装图为准。专利中的压簧未核实量产款式，模型没有模拟该弹簧逐档压缩。导套与斜齿间距、GAN 磁棒装拆及卡脚转动检查见本机 `wca/validation/detail/index.html`。离散采样不能证明连续路径上处处无干涉。

「查看零件」中的「调节组件」沿用整机的实际网格，可用「拆解程度」拉开各层。直接在[调节盘](../../core/packages/client/app/%5Blang%5D/sim/MaglevControls.tsx)上点击或拖动，也可聚焦后用方向键逐档调节。[转盘动画](../../core/packages/client/app/%5Blang%5D/sim/maglevDials.ts)、[机构运动](../../core/packages/puzzle-render-core/src/engine/nxn/maglevMechanism.ts)与[过档声](../../core/packages/client/app/%5Blang%5D/sim/detentSound.ts)共用同一组调校状态。[手感曲线](../../core/packages/puzzle-render-core/src/engine/nxn/maglev.ts)和[转动音色](../../core/packages/client/app/%5Blang%5D/sim/turnTimbre.ts)依据型号和档位变化。「转动声」同时控制转层声和调节声。Logo 可选「跟随型号」，来源见[品牌资源](../../core/packages/client/public/images/brands/SOURCES.md)。

`flagships/index.html` 按型号与部位切换原件、渲染、网页截图和试听。`flagships/listening.md` 记录切片方法、声源对应和局限。两款 SE CF 普通磁力版借用 SE 普通磁力录音。摩擦、碰撞、齿声和回弹为浏览器实时合成，未在同一环境实测每版每档。

### 四阶

- **原图**　[GAN460 M V2](https://www.gancube.com/products/gan460-m-v2-4x4-speedcube) 的[分层拆解](https://www.gancube.com/cdn/shop/files/gancube-460-m-v2-1.jpg?v=1765174902)、[树形隐藏棱、双层角脚和层宽](https://www.gancube.com/cdn/shop/files/gancube-460-m-v2-2.jpg?v=1765174907)、[磁仓分布](https://www.gancube.com/cdn/shop/files/gancube-460-m-v2-4.jpg?v=1765174906) 展示装配顺序、层宽和透明磁座。模型采用图中标注的外层宽 15.6、内层宽 14.4。各版本的磁铁总数可能不同。
- **内部**　[TWM394175U](https://patents.google.com/patent/TWM394175U/en) 图 5–6、13–18 展示隐藏棱及中层装配。[CN218900788U](https://patents.google.com/patent/CN218900788U/zh) 图 2–3 对比移除隐藏棱前后，图 4–8 展示磁力壳和棱块。模型中 12 个独立导件各托住两块翼棱，中心滑脚围绕调节轴运动。

### 五阶

- **外形**　[GAN562 M 产品页](https://www.gancube.com/products/gan562-m-5x5-speed-cube) 可对照加宽外层、双层结构和磁仓。原图见 [Cubelelo 球轴与蜂窝接触面](https://www.cubelelo.com/cdn/shop/files/14_4ec37113-3420-4667-b963-cd670bc93dab_1200x.png?v=1717060041)、[Cubuzzle 双层结构、加宽外层和中心卡脚](https://cubuzzle.com/cdn/shop/files/9_cbf1c546-bd3a-4591-b895-6b842a733053.jpg?v=1723893650)。模型外层宽 13.6，内层宽 11.6，两者按正视图估算。
- **内部**　[CN203916045U](https://patents.google.com/patent/CN203916045U/zh) 图 2–4 可看拆装层次，图 5 可看角块双钩。`corner` 与 `runner` 将角脚和各层中心滑脚分开，正中棱以深卡脚定位，固定中心盖可单独抬起。

### 六阶

- **外形**　[魔域傲世 V4 产品页](https://www.moyucube.com/Advanced-Series-Level-4-7/MoYu-Culture-Aoshi-V4.html) 与 [TheCubicle 三轨磁定位原图](https://www.thecubicle.com/cdn/shop/files/1759982175gkG.png?v=1764977733&width=800) 可对照轴座与磁仓。模型外层约 13.15，内层约 8.8。商品所称的「三轨」描述磁铁的排布。
- **内部**　[CN201370957Y](https://patents.google.com/patent/CN201370957Y/zh) 图 1–3 为分层拆解，图 4–5 为零件和总装，可看十字轴、大小卡钩及隐藏中层。`bigGuide` 在两块内翼下方布置独立导件，`wing` 对内外翼使用不同的承托面。

### 七阶

- **外形**　[魔域傲赋 V5 产品页](https://www.moyucube.com/Advanced-Series-Level-4-7/MoYu-AoFu-V5.html) 可对照整机。原图见 [CuberKart 外形与尺寸](https://cuberkart.com/cdn/shop/files/GW1588-PZ-MY8330-V5-7X7-ST-MAG_9.jpg?v=1767171662)、[六孔轴、反向轨道与对称卡脚](https://cuberkart.com/cdn/shop/files/GW1588-PZ-MY8330-V5-7X7-ST-MAG_8.jpg?v=1767171662)，另有 [TheCubicle 三轨版结构图](https://www.thecubicle.com/cdn/shop/files/17541048135I8.jpg?v=1759157405&width=800)。模型外层约 12.75，内层约 7.3。五至七阶散图未全部保留原下载地址。
- **内部**　[CN201524400U](https://patents.google.com/patent/CN201524400U/zh) 图 1–6、8 展示同心球面的凹凸轨道，图 9 展示部件。`runner` 按中心块所在行列调整脚长、挡肩与反钩，`fixedCenter` 保留中心螺钉及压环。

五至七阶另有一组共用依据。[`speedBig.ts`](../../core/packages/puzzle-render-core/src/engine/nxn/speedBig.ts) 列出 [IL171549A](https://patents.google.com/patent/IL171549A/xx)。补查其[同族 WO2004103497A1](https://patents.google.com/patent/WO2004103497A1/en) 图 5.9 起及 6a、6b 组，可对照奇数阶分层装配与偶数阶隐藏中层、轴架的区别。

### 八阶

- **外形与球轴**　[tribox Galaxy 8×8×8 M BC](https://store.tribox.com/products/detail.php?product_id=3721) 标约 68，补查 [MasterCubeStore 球轴版](https://mastercubestore.com/8x8-cubes/2745-diansheng-galaxy-8x8-m-ball-core-stickerless-primary-core-6954256108963.html) 的尺寸相符。原图见 [Atoutcubes 正视宣传图](https://www.atoutcubes.com/71022-thickbox_default/diansheng-galaxy-8x8-magnetique-ball-core.jpg) 和 [SpeedCubeShop 彩色磁座与接触纹](https://speedcubeshop.com/cdn/shop/files/DianSheng-Galaxy-8x8-Magnetic-Ball-Core-7.jpg?v=1743652771)，可从[商品图库](https://speedcubeshop.com/products/diansheng-galaxy-8x8-magnetic-ball-core)找回。外层约 12.75，内层约 7.08。
- **内部**　[CN214808371U](https://patents.google.com/patent/CN214808371U/zh) 图 2 为外层俯视，图 3 为中心轴，图 4–6 为三层内件，图 7 为中棱主体。`trackPlates` 与 `trackKey` 分别生成嵌套承托片和 12 个隐藏导件，角棱磁座按封闭式布局处理。

### 九阶

- **外形与球轴**　[tribox Galaxy 9×9×9 M BC](https://store.tribox.com/products/detail.php?product_id=3722) 标约 73，补查 [Cuboss 球轴版](https://cuboss.com/shop/diansheng-galaxy-9x9-m/) 的尺寸相符。原图见 [SpeedCubeShop 正视与包装](https://speedcubeshop.com/cdn/shop/files/diansheng-galaxy-9x9-magnetic-ball-core-stickerless-black-internals.jpg?v=1771619399) 和 [TheCubicle 棋盘格实拍](https://www.thecubicle.com/cdn/shop/files/DianSheng_20Galaxy_209x9_20M_20_Ball-Core.jpg?v=1705091815&width=800)，另见[球轴版图库](https://speedcubeshop.com/products/diansheng-galaxy-9x9-magnetic-ball-core)。外层约 12.7，内层约 6.8。
- **内部**　[CN214808370U](https://patents.google.com/patent/CN214808370U/en) 图 4 为中心轴拆解，图 5–9 为四个内层及外层，图 10 为八分之一装配，图 11–14 为中棱和角块。`trackWing`、`trackCenter`、`trackCorner` 分别处理翼棱、中心滑脚和角脚。正中棱外露，固定中心盖可抬起。

八、九阶均由 [speedTracks.ts](../../core/packages/puzzle-render-core/src/engine/nxn/speedTracks.ts) 将承托关系简化为三组嵌套轨道。[speedBig.ts](../../core/packages/puzzle-render-core/src/engine/nxn/speedBig.ts) 负责轴和球核。外层加宽比例按正视图拟合，球轴与彩色套筒参考 Galaxy M BC 商品图，专利只用于核对装配关系。

## 镜面与其他项目

### 三阶镜面

- **结构**　[GAN 全向球轴文章](https://www.gancube.com/blogs/gan_news/gan-mirror-m-meet-the-new-mirror-cube-and-minions-edition) 和[磁核爆炸原图](https://cdn.shopify.com/s/files/1/0703/2389/6537/files/TR-1080-1080-1.jpg?v=1796372835) 标出直径 17.5 的球核、48 枚棱角磁铁。[GAN Mirror M v2 产品页](https://www.gancube.com/products/gan-mirror-m-3x3-advanced-speed-cube) 的磁位说明与 [Cubelelo 球轴 UV 版](https://www.cubelelo.com/collections/shop-by-brands/products/gan-mirror-v2-m-uv-magnetic-ball-core) 一致。模型的 `magnetBall`、`foot`、`contacts` 对应 20 个球核磁位、12 个棱脚磁位和 48 个棱角接触磁位。
- **形变与配色**　[mirrorGeometry.ts](../../core/packages/puzzle-render-core/src/engine/mirror/mirrorGeometry.ts) 沿 X、Y、Z 轴分别偏移整条边长的 5%、15%、10%。[speedMirror.ts](../../core/packages/puzzle-render-core/src/engine/mirror/speedMirror.ts) 沿用这些转轴和六种外壳深度。默认金色 `#E3B23C`、金属拉丝纹理、黑色接触面和紫色调节环由本站设定。偏心量沿用模拟器的几何参数。

### 金字塔

- **原图**　[GAN Pyraminx M](https://www.gancube.com/products/pyraminx-m-minx-cube) 可对照[标准版与增强版](https://www.gancube.com/cdn/shop/files/gancube-pyraminx-m-1.jpg?v=1765173962)、[磁位分布](https://www.gancube.com/cdn/shop/files/gancube-pyraminx-m-2.jpg?v=1765173964)和 [GES 调节件](https://www.gancube.com/cdn/shop/files/gancube-pyraminx-m-3.jpg?v=1765173966)。模型选用增强版的三组磁位布局。增强版实物的三组磁铁分别为 24、12、24 枚，共 60 枚。
- **结构**　[CN114681896B](https://patents.google.com/patent/CN114681896B/zh) 图 1–9 可看四向轴、顶角、中心与六棱的卡接、剖面和磁位。模型分别生成尖块、轴块、六个带孔棱脚、弹簧和调节座。两道切面沿用 [pyraGeometry.ts](../../core/packages/puzzle-render-core/src/engine/pyra/pyraGeometry.ts)，外廓与弹簧尺寸为估值。

### 斜转

- **原图**　[GAN Skewb M](https://www.gancube.com/products/gan-skewb-m-magnetic-cube) 的 [GES Pro](https://www.gancube.com/cdn/shop/files/gancube-skewb-m2.jpg?v=1765173978)、[两种版本](https://www.gancube.com/cdn/shop/files/gancube-skewb-m3.jpg?v=1765173983)和[磁力系统](https://www.gancube.com/cdn/shop/files/gancube-skewb-m4.jpg?v=1765173980) 可区分轴磁与中心接触磁位。增强版在 8 枚轴磁基础上增加 24 枚。补查 [ZiiCube 规格](https://www.ziicube.com/GAN-Skewb-M) 可核对边长。
- **结构**　[CN221889156U](https://patents.google.com/patent/CN221889156U/zh) 图 1–10 展示球轴、4 个轴角、4 个浮动角、6 个中心和弧形滑舌。[CN111450518A](https://patents.google.com/patent/CN111450518A/zh) 图 2–7 可看异形卡扣及内外角轴磁。模型分别构造两组角块以及中心滑面、储油凹槽和磁座，滑舌厚度与运行间隙为估值。

### 五魔方

- **外形与调节**　开发期散图留有「Omnidirectional Core Positioning 4.0」和「Ball-Type Magnetic Core」等图题，原始下载地址未保留。补查 [GAN Megaminx Maglev 图库](https://www.gancube.com/products/megaminx-maglev-minx-cube)可对照[角轴磁与棱磁](https://www.gancube.com/cdn/shop/files/3_ce9d8efc-b571-4820-a830-2f2858b3676d.jpg?v=1765173921)、[磁环和球轴](https://www.gancube.com/cdn/shop/files/2_e4179df1-a4b8-44ae-ac5a-38e7a63176e5.jpg?v=1765263449)、[GES v2](https://www.gancube.com/cdn/shop/files/4_22d8e7c2-51a1-4bbf-b257-d06c62e41d07.jpg?v=1765173925)。[ZiiCube 规格](https://www.ziicube.com/GAN-Megaminx-V2)列出 82 × 82 × 70，模型取 70 作为相对两面间距。
- **结构**　[CN220558523U](https://patents.google.com/patent/CN220558523U/zh) 图 2、6、10、15–16 依次对照总装、球轴、中心调节和角棱分解。[CN109568928A](https://patents.google.com/patent/CN109568928A/zh) 图 10–13、18–20 补充角棱磁件位置。模型沿 [megaGeometry.ts](../../core/packages/puzzle-render-core/src/engine/mega/megaGeometry.ts) 的切面布置 12 个中心、30 条棱和 20 个角，分别生成可抬起的中心盖、成对磁环、球形滑脚和棱角磁仓。

### SQ-1

- **尺寸取舍**　[永骏 YJ8109 产品页](https://www.youngjoecube.com/square-1/mgc-sq-1) 的规格表列 56 × 56 × 56 和无磁，详情图标注不同。模型采用同页有明确尺寸箭头的[外形原图](https://c14.hongcdn.com/uploads-yj/2411/24111305544779917-!j.webp)和[中层原图](https://c14.hongcdn.com/uploads-yj/2411/24111305545543146-!j.webp)，宽深各 54，高 56，中层高 18。磁位参考 [28 枚磁铁原图](https://c14.hongcdn.com/uploads-yj/2411/24111305543318150-!j.webp)。
- **结构**　[US5193809A](https://patents.google.com/patent/US5193809A/en) 图 10–16 用于理解 30° 小块、60° 大块与 180° 翻转，切面和旋转轴见 [sq1Geometry.ts](../../core/packages/puzzle-render-core/src/engine/sq1/sq1Geometry.ts)。现代磁位、调节螺钉、承托筋与防飞件另参照永骏[开盖原图](https://c14.hongcdn.com/uploads-yj/2411/24111305550199518-!j.webp)、[轨道原图](https://c14.hongcdn.com/uploads-yj/2411/24111305553660341-!j.webp)和[防飞棱原图](https://c14.hongcdn.com/uploads-yj/2411/24111305554805128-!j.webp)。轨道曲线与盖片厚度按这些视图拟合。

### 魔表

- **传动关系**　[EP0322085A1](https://patents.google.com/patent/EP0322085A1/en) 图 1、4–7 展示双面各 9 根指针、四角贯通轮、五对分体轮和 4 个按压换挡轮。专利正文给出主轮 12 齿、选择轮 8 齿。`wheel` 对应齿形，角轮每转 1°，选择轮反向转 1.5°。指针和按钮位置由 [clockBoard.ts](../../core/packages/puzzle-render-core/src/engine/clock/clockBoard.ts) 驱动。
- **现代外观**　源码指定奇艺黑白磁力魔表。补查 [TheQiYi 商品图](https://theqiyi.com/qiyi-magnetic-clock-puzzle-chuanshi.html)及[拆盖图解](https://theqiyi.com/blog/how-to-lube-qiyi-clock.html)，可对照透明罩、镶嵌刻度、圆角拨轮、四枚螺钉和内部轮组。[SpeedCube.pl](https://speedcube.pl/gry-i-ukladanki/2689-qiyi-magnetic-clock-6948154220476.html) 列 100 × 100 × 17。模型的壳半径、表心距、罩面起伏和按钮轴向位置 ±2.03 均按外观估算。现代磁定位与早期专利的弹簧限位应分开看，模型没有逐颗模拟定位磁铁或齿面接触。

### 三阶 FTO

- **实物**　[Yuji Yoshida 的点盛 FTO 拆解记录](https://note.com/yuji812/n/n2e81d68dfb94)中的三张原图可逐件对照[三角中心](https://assets.st-note.com/img/1717389237924-Uizj67WBp9.jpg)、[四色角](https://assets.st-note.com/img/1717389237328-sKNrUKl50Y.jpg)与[棱块](https://assets.st-note.com/img/1717389237388-9gcHhBtKPu.jpg)。中心 3 处、角块 4 处磁位可见。作者未拆开棱盖，棱块 4 枚是推断。补查两家商品页，[tribox 初代 Galaxy FTO Magnetic](https://store.tribox.com/products/detail.php?product_id=3760) 标注**边长约 68**，[小丸號初代磁力版](https://store.maru.tw/index.php?route=product/product&product_id=2920) 标注边长约 67、高 56。模型采用 68 作为正八面体边长。
- **结构**　[点盛 CN222623629U](https://patents.google.com/patent/CN222623629U/zh) 图 3、6–10 展示实轴螺钉锁片、虚轴磁性浮动导件、中心与棱脚的配合。`ftoHub` 和 `ftoLock` 按四实轴、四虚轴分组，双层导环、棱脚曲率和磁杯尺寸为估值。模型沿用 [ftoGeometry.ts](../../core/packages/puzzle-render-core/src/engine/fto/ftoGeometry.ts) 的严格三等分切面和面转规则。

复核时，tribox 的三条产品链接有时返回 HTTP 400。尺寸可对照各款旁边的补查页面，FTO 需注意不同商家的测量差异。

## 模型、材质和第三方资源

这 15 款的默认拟真模型由 TypeScript 在运行时生成几何体，使用 Three.js 和 GLSL 绘制。上文的专利附图、商品图、资料册和玩家实拍只供人工对照。拟真代码没有加载这些图片，也没有导入厂商 CAD、扫描网格、商品贴图或摄影棚 HDRI。

| 要查的效果 | 实现与数据来源 |
| --- | --- |
| 壳体圆角、接缝、切面与磁座 | [speedMold.ts](../../core/packages/puzzle-render-core/src/engine/nxn/speedMold.ts) 从截面和顶点生成网格并标记材质。[speedShell.ts](../../core/packages/puzzle-render-core/src/engine/speedShell.ts) 为金字塔和 FTO 切分多色曲面。彩色外壳、接触面、钢件和树脂等名称表示渲染分区，实物用料需查具体版本。 |
| 亮面 UV、磨砂、蜂窝与拉丝 | [speedCubeMaterial.ts](../../core/packages/puzzle-render-core/src/engine/nxn/speedCubeMaterial.ts) 的 `radiance` 计算虚拟灯光反射，`gloss` 控制粗糙度和高光强度，`cells` 生成蜂窝纹，`MIRROR_FILM` 生成镜面魔方的细纹与闪点。这里的 UV 指外观选项。魔表由 [`paint`](../../core/packages/puzzle-render-core/src/engine/clock/speedClock.ts) 单独绘制透明罩和嵌件。 |
| 颜色与可转动零件 | 标准色来自 [cube-colors.ts](../../core/packages/puzzle-render-core/src/support/cube-colors.ts)。[speedCube.ts](../../core/packages/puzzle-render-core/src/engine/nxn/speedCube.ts) 和 [speedAssembly.ts](../../core/packages/puzzle-render-core/src/engine/speedAssembly.ts) 复用各拼图的颜色、转轴和当前状态。高阶使用的 `BodyTexture` 存储零件变换及邻居索引，数据由本站生成。 |
| 拆解与取景 | 拆解沿每个零件的方向移动，并单独抬起可拆盖。保持零件尺寸，用户点「完整显示」后按 [`speedCubeExtent`](../../core/packages/puzzle-render-core/src/engine/nxn/speedCube.ts) 计算取景。拆解距离为展示参数。 |
| 引擎代码与许可 | [cuberoot.js 第三方声明](../../core/packages/cuberoot-js/THIRD_PARTY_NOTICES.md) 登记了三阶基础代码的 [huazhechen/cuber 上游版本](https://github.com/huazhechen/cuber/tree/3750b892691c4d7582fc13c857c3b79542bba4af)、Three.js 和 cubing.js 等依赖。[渲染包清单](../../core/packages/puzzle-render-core/package.json) 列出实际依赖。上游代码许可与外部图片的使用权限须分别核对。 |

本登记仅收录外部资料链接和文件校验值，未将第三方图册或图片打包进项目。若在宣传片、网页或安装包中直接使用原图，需另行核实该文件的授权、署名和再分发条件。本表的范围限于拟真模型，不含用户自选图片、实拍视频和配乐。

## 原始文件校验值

<details>
<summary>展开查看 29 张图片、1 份资料册和 1 份说明书的 SHA-256</summary>

以下校验值对应正文中的原图与原册。网站更换图片尺寸、编码或版本都会改变校验值，更新记录前请比对图中内容。

```text
84b2cd42c1fd130ae76911d67a6072d8b635d5633167641efc33ed08fb5f0e2a  三阶 GAN16 资料册
790ef1fe8b385e34e4c9d5b726c53622b48f657f2df5c429c4fedd55746d6694  三阶 GAN16 Maglev MAX 英文说明书
09eb4120772b158bb004227ebf9260712a7808561d956926c8df73e799560481  四阶 分层拆解
20063fdbeeef78ba2eeb929bc5efc68b871469c488eff562b3abb285f8479c67  四阶 隐藏棱与层宽
3901fb2096b770565b0e6a7456ea449f12bfea6d521afb199e88f1f3aa41c0c9  四阶 磁仓
78426b3660a83b01caef4511082ae2968aadecbc171edcce6582e43c8b5e9f61  五阶 球轴与蜂窝面
25fe703edf9c13be218f9212ac2680656c6d3a0db88303f10af7c6a4bdecf56d  五阶 双层与中心脚
e1bcc08b1ffaa07e88c1d6ab1329b4eaa0cf1ad7ec79e04ae1a10f7e3e019aa6  六阶 三轨磁定位
49b0f312dd88bf74039a9eb8d3c0a2d535556fe230496f1d98038d4b685c633a  七阶 外形与尺寸
a28aa12bce8b81c71769b06784bc0e1ff49d4994c322312308865afcf89605db  七阶 六孔轴与反向轨道
080b30ae1a6ae2af93bdc79a9a090d61dd0b4347f2618a23ebbbce562a7d477c  七阶 三轨总览
b4b8c49a7d99bd77b5f1ae09f658121e99ffbdde0687c3592f882817633efaeb  八阶 正视宣传图
d793059bf346e8742d6790a96714c5a5f624f260a5cb2b4db514f31365415cd0  八阶 彩色磁座
deed012fe00ddb37a0cea835916a77dce1734a0b32fbb98e3957c3e20a59cc57  九阶 外形与包装
e76da3828b392dc15d69580c1e35a09209a46e9abaf3fd02b888d30ae88ab383  九阶 棋盘格实拍
5af19acf026afc56de2797eccbb27bbe44558845e2ee15475a89711f3dff7931  三阶镜面 球轴爆炸图
f680c986797a59b3093f4ece9257aa36383f554ea015dd9ea04944e5881b61b0  金字塔 版本
ffd7abca0dffef96a0bbd7fe9f651e47c91d8182e1d038127560e229dd21f805  金字塔 磁位
1d4939455c2224fca47edfd28c8859c22449d3463fb8da874ce463fe875ed219  金字塔 GES
dbd675193d5c99f70bb87847f19820ecf4b97db3dc2effadc93f1ff456379a7f  斜转 GES Pro
86d10482459399fb8fa82d38a5177d1e84d9374924516b99dd48e83f566849e6  斜转 版本
12f1a91be7a124cda2cddd596658f742017646a7b8877f3b6af4865f137aca34  斜转 磁位
591ca8e012cac64d285cce24e709700e3ac17a7837b8dfeeea2e96f5510056df  SQ-1 外形尺寸
cbc2feb708d90b3ddc80fb61ebd17b3269270791721a6e994f629c5052f1f694  SQ-1 中层
30089eacbf4d2e4a184cb57a7c8fbfa62f35c1a7cf5caa9dbe28d9420045a937  SQ-1 磁位
cfd9eaf0a9b555880b3e3f5221dfe8c49d80f76ef48adb870fecfc4f1418d3b5  SQ-1 开盖
241a59d00b4a6e92c5af7fe3c6b962e293b3e35b729f9fb4dcfadcb39d5d3692  SQ-1 轨道
825ca052418788a815adf4225cb9ef19528d918402c2b02b754e1414a52da47a  SQ-1 防飞棱
8420b53e3557e4e5ddb8ba2fb67a42845d0fbd9b0e5035eb622d28c8fc30e363  FTO 三角中心
f4bec2b456c9ef15a152d5b9821508b8c034e798feb7742dd2b71669282ffe0c  FTO 四色角
92996b0009eac8b5181bf5290bb91480df19b805ec1a6bb30449e7104b8bec45  FTO 棱块
```

</details>

## 追溯与维护

| 首次接入或改动 | 本地 Git 提交 |
| --- | --- |
| 三阶拟真材质与拆解 | `c7df72b88e` |
| 二阶、四阶和运动中的隐藏件 | `f65922ee09` |
| 五至七阶、金字塔、斜转 | `1ca5cb3fe6` |
| 五魔方、SQ-1、魔表及保持零件尺寸的拆解 | `f3d1c5b1ef` |
| 三阶 FTO 与四色角 | `9120fb2982` |
| 八阶、九阶和三阶镜面 | `4892e1c8d9` |
| cuberoot.js 下的三种外观 | `4876e93b40` |

新增模型或更换结构时，同步更新顶部索引和对应条目。记录型号与版本、发布者或作者、稳定页面、图号或页码、所对应的零件、可证实的尺寸与估算项、源码位置和核对日期。原图直链失效时，优先按专利公开号、型号和图题找回。若实际引入外部文件，再登记仓库路径、原始链接、校验值、修改内容及许可依据。
