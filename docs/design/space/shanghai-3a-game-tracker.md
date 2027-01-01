# 上海 3A 级开放城市跟踪

状态：`ACTIVE`

更新时间：2026-12-30

## 黄浦江开放城市的第一个交付目标

在 MacBook Pro 上，从地图进入黄浦江两岸任一已接入地点，连续自由探索 15 分钟，能换乘、入水、上岸、进室内、跨区和恢复存档。晴天与雨夜都应看得清、听得见，移动时不出现卡死、穿模或突然跳层。网页和独立版各自通过后，才完成本阶段。

<!-- shanghai-progress:start -->
[打开交互看板](../../../design/space/progress/index.html)　[查看地理分区](../../../design/space/progress/index.html#places)　[查看待修复项](../../../design/space/progress/index.html#work?state=fix)

2027-01-01 10:00（北京时间）　7c 测试版，分区用本机开发版复测，日常版尚未更新。7 个功能板块，38 项本轮验收。黄色表示已有功能或模型，等待本轮实测验收。绿色只覆盖写明的测试范围。

| 板块 | 🟢 已验收 | 🟡 待验收 | 🔵 进行中 | 🔴 待修复 |
| --- | ---: | ---: | ---: | ---: |
| [步行与水陆切换](../../../design/space/progress/index.html#work/move) | 6 | 0 | 0 | 0 |
| [驾驶与路网](../../../design/space/progress/index.html#work/drive) | 3 | 3 | 1 | 1 |
| [性能与稳定性](../../../design/space/progress/index.html#work/speed) | 0 | 3 | 0 | 2 |
| [城市建筑与资源](../../../design/space/progress/index.html#work/world) | 2 | 1 | 3 | 0 |
| [地图、存档与探索](../../../design/space/progress/index.html#work/entry) | 1 | 2 | 1 | 1 |
| [光照、水面与天气](../../../design/space/progress/index.html#work/light) | 3 | 0 | 1 | 0 |
| [车流与声音](../../../design/space/progress/index.html#work/traffic) | 3 | 0 | 1 | 0 |
| **本轮合计** | 18 | 9 | 7 | 4 |

地图上的 24 个区块独立统计。🟢 已验收 11 个，🟡 待验收 0 个，🔵 进行中 13 个，🔴 待修复 0 个。进入地点只验证了入口，不能据此认定整区已验收。

| 地图区块 | 当前状态 | 验收范围或待办 |
| --- | --- | --- |
| [北外滩](../../../design/space/progress/index.html#places/northBund) | 🔵 进行中 | 修整平台底部和临水接缝，核对夜间远景密度。 |
| [白玉兰广场](../../../design/space/progress/index.html#places/magnolia) | 🟢 已验收 | 白玉兰主塔日夜外观、顶层轮廓和南入口。北外滩码头另计。 |
| [外滩](../../../design/space/progress/index.html#places/bund) | 🔵 进行中 | 复核申报馆门窗、黄浦体育馆百叶和人行道视线。 |
| [陆家嘴](../../../design/space/progress/index.html#places/lujiazui) | 🔵 进行中 | 核对入口投光、幕墙高光和三座塔楼的远近切换。 |
| [浦东滨江](../../../design/space/progress/index.html#places/pudongRiverfront) | 🟢 已验收 | 东昌路、富城路、拾步街与陆家嘴环路的车流，晴天和雨夜驾驶，亲水平台入水、返岸与右移。 |
| [豫园](../../../design/space/progress/index.html#places/yuGarden) | 🟢 已验收 | 网页地图入口、昼夜水面与步行。另用 7c 独立运行时测试豫园分区跨进程读档，未测整城。 |
| [静安寺](../../../design/space/progress/index.html#places/jingan) | 🟢 已验收 | 山门入口、金顶屋檐、昼夜照明与步行落点。 |
| [十六铺](../../../design/space/progress/index.html#places/shiliupu) | 🔵 进行中 | 从聚奎街西口沿店面实走，再核对后排屋顶和支弄交界。丹凤阁和起凤旧址待补。 |
| [董家渡](../../../design/space/progress/index.html#places/dongjiadu) | 🔵 进行中 | 实走改过的小南门站下行台阶，核对院落、幼儿园外墙和沿街净空。地下站厅未开放。 |
| [半淞园](../../../design/space/progress/index.html#places/bansongyuan) | 🔵 进行中 | 复核长廊与亲水平台通行，核对沿街旧厂房外墙。 |
| [江南船坞](../../../design/space/progress/index.html#places/jiangnan) | 🔵 进行中 | 在网页从打浦路走到江滨路。上层连桥目前仅供远观，天幕和部分屋面按参考图估算。 |
| [老白渡](../../../design/space/progress/index.html#places/laobaidu) | 🔵 进行中 | 从塘桥新路北门实走茂兴院落，复查沿街低层立面和仁恒骑楼转角净空。 |
| [塘桥滨江](../../../design/space/progress/index.html#places/tangqiao) | 🔵 进行中 | 核对后院两座配楼的楼高和入口，实走小路。 |
| [南码头](../../../design/space/progress/index.html#places/nanmatou) | 🔵 进行中 | 按最新坡道复走桥上和桥下，确认三条车道不再受阻。轻量回退仍使用旧坡。 |
| [华滨家园](../../../design/space/progress/index.html#places/huabin) | 🔵 进行中 | 实走中恒苑北门和龙瑞路内院，复查桥西岸空地、停车带与小区窗带。罗城路以西还有简化住宅。 |
| [世博园区](../../../design/space/progress/index.html#places/expo) | 🟢 已验收 | 展馆门前、柱廊、卢浦大桥日夜远景，不含周边楼群。 |
| [后滩公园](../../../design/space/progress/index.html#places/houtan) | 🟢 已验收 | 内塘木平台、柳岸、南侧草坡和望江驿中廊、侧坡。 |
| [前滩](../../../design/space/progress/index.html#places/qiantan) | 🟢 已验收 | T5 自动画质下的四段运动、T3 高度依据和三个角度、晶耀前滩日夜实拍。 |
| [龙华机场](../../../design/space/progress/index.html#places/xuhuiAirfield) | 🟢 已验收 | 龙华机场三个车位步行碰撞、侧向绕行和相邻落点。 |
| [浦西滨江](../../../design/space/progress/index.html#places/puxiRiverfront) | 🔵 进行中 | 沿岸连续走一遍，确认栏杆、路缘、出水后的回岸动作。 |
| [油罐艺术中心](../../../design/space/progress/index.html#places/xuhuiTanks) | 🟢 已验收 | 花径上下层、近墙旧存档、相邻停车位。已深陷墙内的旧档仍需按 R 回到路面。 |
| [阿里巴巴滨江园区](../../../design/space/progress/index.html#places/alibaba) | 🔵 进行中 | 复测独立版进楼、室内声与园区对岸夜景。房间尺寸为视频估算。 |
| [西岸梦中心](../../../design/space/progress/index.html#places/westBundDream) | 🟢 已验收 | 从地图进入江畔，切换一号楼、四号楼和夜景。步道往返另以三种帧率复测。 |
| [西岸传媒港](../../../design/space/progress/index.html#places/westBundMediaPort) | 🟢 已验收 | 地图进入台阶、三处街道交界、黄昏幕墙和夜间全景。 |
<!-- shanghai-progress:end -->

## MacBook Pro 交付进度

[黄浦江中段与华滨家园建模记录](../../../design/space/references/banks31.md)汇总八个新增分区的取形依据、取景键、增量工程和实测要求。当前进度以上方看板同步的分区记录为准。

主要功能已实现，正在对照实机修复和验收。整城网页和本地独立测试包的验收基线为 7c。下列视角更新在本地开发网页，尚未打进独立包。日常入口未替换。全文复选框包含历史对照及同项复验，不能据此推算完成百分比。

| 本轮验收 | 已在本机确认 | 仍需解决或核验 |
| --- | --- | --- |
| 场景和打包 | 本地版与网页使用同源资源，1,229 个分片、18,948 个网格已核对。独立包签名通过 | 完成实玩后复核最终入口 |
| 地图和存档 | 中文和英文网页在故障重试、刷新、历史后退时都能回到 406 | 独立版地图连续切站旧批次停在第 9 处，尚不能确认整条路线 |
| 漫游和驾驶 | 网页六个落点、骑车过坎、四次贴墙制动和八条入水返岸路线通过。分区复测修正花径跳层、停车位碰撞、上岸后右移穿栏与拾步街路口 | 6R 镜头突切和独立版输入仍待修复或复验。深陷墙内的旧档需按 R 回到路面 |
| 画面 | 三种照明共 18 张 U9 原图已复拍。前滩 T5 四段运动通过，陆家嘴环路雨夜横纹已消除 | T5 推进时细节略软。其余沿岸机位与整城日夜、天气对照仍待复核 |
| 性能 | 已有两端短时实测和失败回执 | 雨夜步行与驾驶、两端连续有效移动 15 分钟及内存稳定性仍需实测通过 |
| 声音 | 独立版 7c 诊断中完整验证 17 个声源，含中断片段共观察到 18 个 | 凑齐 21 个声源的有效播放证据，检查换乘时声音正常释放 |

其他设备暂缓，见下方「其他设备及历史对照」。地点验收见「12 月 30 日 MacBook Pro 分区复验」，整城与独立版记录见「上海网页和独立版 7c」。

## 目标

把魔方空间的上海黄浦江项目发展成可长期游玩的大型开放城市。目标体验参考大型城市探索游戏和飞行模拟器，重点是自由漫游、真实地标、稳定性能、连续的交通与环境声音，以及可持续扩展的城市分区。

本文件是当前执行入口。完成的 Agent 任务只保留为证据，不继续自动扩展。后续工作集中在本文件列出的未完成系统。

## 平台优先级和待办

2026-12-29 按维护者要求，本轮仅验收 MacBook Pro。网页和独立 Mac 版分别记录。勾选须有对应实测证据，早期版本的结果只作对照。其他平台保留待办。

### MacBook Pro 本轮复验

本机证据根目录为 `.local-data/space/mac-20261229/`。同一份上海工程 `872599bfcfc3` 导出 GLB `00ae2030c5f1`，有 1,229 个近景分片。本轮按实际运行时版本分别验收。独立版的可见性、雨夜和连续移动时长单独核算。

在这台 Mac 上打开 `reports/status/index.html` 查看阶段进度、29 秒短片与原图。打开 `reports/gallery/index.html` 可拖动对比实拍图，`reports/gallery/updates/index.html` 可点播原声录像。当前网页批次为 `7ca75b4f7d1d`，使用本机审批 `48f0a8bb48b6`。以下记录中，未标新版的批次目录指 `reviews/routes/scene-5fc3251d6964-e82bbb9d1d/evidence/`。此前拍摄的画面和测试单独标明版本。

#### 1 月 1 日黄浦江中段与华滨家园

本次只更新 MacBook Pro 本地网页和同源 Blender 增量工程。分区从 16 个扩到 24 个。新增区域沿用原有地图和机位，保留蓝色，按记录逐段验收。

- 第 42 轮从地图进入并用键盘实走 11 条路线，合计约 1,399 米。平福路桥头修正后，步行、自行车、赛车和拖拉机的双向地形及碰撞采样共 60,176 处，无受阻点。采样与键盘实走分别计数。
- 第 43 轮工程重开核对 765 组、636 个原建筑轮廓、9,907 个对象。组内含楼、道路和绿化。完整增量层约 1,065 万三角面，按距离加载。近景保留原模型，密集立面的远景减少细窄构件。中华路从地图进入后实走约 93 米，未触发受阻。仅核对小南门站入口及台阶画面，地下站厅未开放。
- 本地首批资源共 157,222,861 字节，含主城、增量远景、共享贴图和清单。距 150 MiB 上限只剩 63,539 字节。再扩建前先给远景分区加载腾出空间，核对实际清单和首批传输量，复测远近景切换与连续移动。不能据此判定性能验收通过。

#### 12 月 30 日 MacBook Pro 分区复验

本轮在本地开发网页中加载 7c 同源街区分片，用 M5 Max 和 Chromium 的 Metal 渲染器复测。只加载相应地点附近的资源。绿色覆盖上表列出的机位、路线与操作，整城连续 15 分钟和独立版仍单独验收。每区的核对记录保存在本机证据根目录的 `reviews/district30/<分区 ID>.json`，含实拍图、操作结果和适用范围。旧版失败记录保留供对照。

- [x] 油罐艺术中心。花径从空中切回步行，上下层第一步分别保持在 −0.73 米与 2.80 米，原先 3.53 米的跳层未再出现。复核了贴墙旧档与刷新。见 `west/README.md`。
- [x] 龙华机场。三个车位正向均拦停，侧移可以绕行。另在 30、60、120 Hz 下检查碰撞。见 `west/check-04.json`。
- [x] 浦东滨江。富都平台上岸后连续右移受栏杆阻挡，仍能起跳越栏再入水。露头时倒影跟随视角。拾步街晴天、雨夜驾驶分别行驶 24.69、24.51 米，复查了路缝和雨夜交界线。六盏灯逐色复拍，车流控制器在八条停止线前完整停走 16 次，36 次越线均为绿灯。见 `field/rail01/verdict.json`、`water/field.md`、`seams/README.md` 和 `shibu/result.json`。
- [x] 前滩。T5 晴天自动画质下，横转和推拉往返各 11 对相邻帧。窗格亮度起伏分别降低约 25% 和 19%，推进时保留约 89% 对比度。T3 继续采用规划许可的 75.8 米，与另一设计剖面相差 9.9 米，竣工高度待核实。见 `moire/README.md` 和 `qiantan.json`。
- [x] 静安寺山门与台阶、白玉兰广场楼冠与南入口、豫园九曲桥、后滩公园木平台与坡道、世博园区展馆与桥景、西岸传媒港台阶与路缘、西岸梦中心江畔与楼体分别验收。各区日夜画面和行走范围见上表对应链接。豫园另用 7c 独立运行时复核跨进程读档。

#### 上海网页和独立版 7c

本版证据以 `reviews/routes/scene-7ca75b4f7d1d-5101674829-rt-48f0a8bb48b6/evidence/` 为根。7b 的独立版记录只作比较。20 组改动包括驾驶输入、路面照明、车流、岸边动作、碰撞和进入公司时的加载。逐项复验后再勾选。

- [x] 核对本机安装的场景。1,260 个资源、18,948 个网格均通过原件比对，碰撞来源中只有 `space-bund-walk.ts` 变更。零个新模型，3,120 条已有楼高估计未改。见 `reviews/crystal-flow/post-7b/run-KjJLA3ra/candidate/verify-vKiHCcBI/`。本次核对未新增换出，最低保守余量 24.11 GiB。
- [x] 车流路网保留原 4,517 条，再补东昌路西向四段和富城路北向两段，接回拾步街。原来固定总数的断言漏掉新支路，已增加六段的顺序、入口、出口和截短位置核对。见 `qa/systems17.log`、`qa/systems18.log` 和 `reviews/city/dongchang/traffic/7b/r8/test20/`。路网数据通过不代表运动连续性或路口停车已通过。

- [x] 7c 独立包签名 `ce9791f5c5a5`，2,964 份离线文件，`reviews/package/post-7c/baseline.json`。此项只核对打包和签名。
- [x] 中文和英文网页各测七次切换。通过一次索引故障后重试、首进 406、刷新、前滩及后退等检查。两种语言的三次 406 均加载 400 个网格，雨天 17:45 保持，额外的公司上海版模型及描述文件均零请求。见 `reviews/keyboard/office7c/office-v2-offline-7ca75b4f7d1d-{wnWxvp,QptIO0}/checked.json`。
- [x] 西岸 N27、N329、N330、N331、N293、N367 六点由无人机切步行并前进。N329 平移约 0.20 米、高度修正 0.319 米，前进 1.246 米未被挡住。见 `reviews/collision/landing-live-7ca75b4f7d1d-lc03-edge/`。邻近的其他落点仍需修复。
- [x] 山东中路骑车过坎，前进与倒退单帧俯仰峰值由 4.808° 降到 0.873°、0.878°，没有反复摆动。台湾路台阶和步行往返均复拍，见 `reviews/comfort/curb02-independent.json`。车把和地面投影仍有轻微位移。
- [x] 6R 和 U9 正向、反向接触墙体后继续踩踏板，四次均无多余位移、无自动重新挂挡，换向后能驶离。见本版 `reviews/driving/pedalhold01/`。
- [x] 对比晴日、晴夜和雨夜的六个 U9 机位。雨天外摄前挡反光更明显，驾驶席仪表和中控共 57,029 个像素在各自光照下均与旧图相同。见 `reviews/shade/u9x/sd06-review.md`。无人机横向净空对照另见 `reviews/wetrender/wet-road/retake/check02/pair.json`，有车等候导致后续停车对照超时，整组不计通过。

7b 雨夜复查见 `app/rain-qGK0cG/`。按实际移动样本，自行车 32.86 FPS、P95 39 毫秒，步行 31.66 FPS、55 毫秒，汽车 29.90 FPS、40 毫秒。后两项未过，原回执保留。独立版音频已有完整证据 12 / 21，含中止前片段共观察到 17 / 21。骑行未刹停时请求下车的脚本失败，见 `reviews/sonic/sea/coast7-partial.json`。

- [x] 网页白天八条入水、转身和返岸路线，3,587 帧连续，越栏时鞋底净空 7.48 厘米，落地后稳定至少 823 毫秒。见 `reviews/water/rail7b20w01/summary.json` 和本机证据根下的 `reviews/swim-camera/rail7b20w01.md`。出水时仍有一帧沿用水下倒影，画面单独待修。

- [x] 网页 7c 按住方向键换乘和松键，首次采集未记录组件触发的点击目标，保留失败。复测记录完整，见本批 `reviews/controls/steer7c02/result.json`。独立版和反向接管另验。
- [x] 六段上岸姿态 616 帧和 36 张原图已复核，见本机 `reviews/marina/grip/post-7b/swrt01-review.md`。通过范围截至落地站稳，右移穿过相邻栏杆单列待修。
- [x] 独立版 7c 岸线诊断的 17 个声源通过，1,315 行原始事件与回执一致。见 `app/sonic-7mgi6f/check-LIbvvE/acceptance.json`。另测摩托高转速后切入公司时宿主 15 秒无响应，见 `app/sonic4-bXJiwN/check-iXIcE7/`。该段不计通过，这些记录只验证内部音频信号。
- 前滩画质对照已留图，东昌码头计时期间系统换出计数从 7,540,148 升到 7,553,628，守卫停止该轮，后读数 7,568,058。见 `qa/runs/fx7c02.jsonl`。本机开发服务也在此时生成新页面，不能据此判断换出的进程。保留中断原始证据，不以整体通过计。

#### 12 月 29 日 7b 实测

7b 网页记录在 `reviews/routes/scene-37b5fdae59a8-bbc1470392/evidence/`。Mac 测试包签名摘要前缀为 `9c042da259ef`。两份候选使用同一场景编号，第一次因山东中路一栋楼已有独立楼高记录而撤回。已保留该楼原状。复核 3,120 条保护记录后，采用审批 `bca6f882e5e7` 对应的 124 份源码和 1 份支持文件，1,229 个分片均有预算并通过校验。测试包尚未替换日常入口。

- [x] 山东中路和台湾路白天复拍 U9 的 6 个驾驶舱机位和 7 个车外机位。21 个地面测点中，台湾路 8 点的车道和补面没有重叠。静止机位不能证明转弯或刹车正常。见 `reviews/shade/u9x/sd04-independent.md` 和 `reviews/comfort/taiwan-layer-7b.json`。
- [x] 陆家嘴 3 个方向的信号灯在白天、雨夜各拍红、黄、绿三种状态，18 张图均仅亮对应灯色。见 `reviews/fresh/signal-day-K5uQLN/` 和 `reviews/fresh/signal-rain-lnCrg8/`。车辆停车位置另核。
- [x] 网页从东昌路桥下跟拍同一位骑手，两个桥面机位之间前进 3.26 米，车轮与桥面最大间隙 1.43 毫米以内。见 `reviews/ocean/dongchang-av-uXEDnv/`。12.5 秒带声录制中，出现两次约 0.36 秒的停顿，第一次早于夜景点击，流畅性暂未通过。
- [x] 会议中心同段护栏的 4 次跳入和 4 次自动跨入均能回游上岸。第一步 3.24 至 6.49 厘米，攀岸越栏净空至少 7.48 厘米。见新版目录下 `reviews/water/rail6r01/`。另有转存画面时的长帧、手掌侧立和贴水反射尖角，分别复查。

- [x] 独立版分五次启动，四个公共步行点均读回原位置。小地图在东昌桥下和桥上能展开、缩放、平移、收起并返回原位。旧检查误把切天气的两张图计入九张地图。按事件和图片逐一复核，结束时的版本检查在退出后约 45 秒补做。见 `reviews/atlas/7b/`。
- [x] 在同源 Mac 诊断副本里完成 U9、6R、Cybercab 三款车进车库、拆装、装回、返回座舱。保存 33 张实拍，6R 六个活塞已复位。见 `reviews/showroom/release-look7b/`。松开方向键后同帧回正仍会残留转角，需另验。
- [x] 网页从索引故障恢复后切入 X5、刷新、后退，雨天 17:45 和 406 机位保持。三次各复核 400 个网格、三张图。首次多请求一份约 19 MB 的模型，待修。见 `reviews/keyboard/office7b/office7web/`。
- [x] 油罐花径八次越绳到对侧，349 个空中物理步，落地后持续按 W 的 290 步均有中心支撑。N329 从 70 米无人机转步行仍可能落进挡墙，未通过。见 `reviews/collision/lc02-review.md`。
- [x] 东方体育中心南侧白天和夜间各走 12.53 米，各取 345 帧。原图 16 张，复核 32 次草地绘制，树根阴影已出现。见 `reviews/crystal/oriental-sports-south/grass/ground-r7/`。

**尚未通过的实测**

- Mac 中文地图连续进入 9 / 16 处。第十处前系统换出增加 14,288 页，守卫已经中止，停机后累计增加 28,512 页（445.5 MiB）。同一页面的前九处各有 1,229 片，不足以认定重复载入上海，也无法把全机换出归因给单个进程。保留 `qa/runs/native7atlas.jsonl`，不续跑该批。后续独立检查把启动与运行最低余量分别提高到 36 和 21 GiB。
- 河湾日间、黄昏、夜景在 7b 原生诊断中未复现中央光团。T5 横转和拉近在 1440 × 900 的自动档为 1.26491 倍，未触发当前滤波。独立 1472 × 920 诊断在 1.25 倍触发，但运动保留的细线对比仍不足。分开保留 `reviews/native/post-r6/job-AewbHJ/` 和 `reviews/native/post-7b/wide-nhg2LP/`。不把不同分辨率当成同条件前后对照。
- 山东中路骑车过坎俯仰单帧变化 4.81°。拖拉机顶墙后有 13 次重新前进、10 次重新倒挡，制动本身有效。晴、雨夜 12 张图中 U9 侧窗和路面偏暗。见 `reviews/comfort/curb01.md`、`reviews/driving/pedal-post7.md` 及 `reviews/shade/u9x/sd05-review.md`。

#### 入口、存档与异常恢复

- [x] Mac 网页在上海首次读取索引失败后重试，依次验证进入 X5 办公室、刷新办公室、预览前滩、后退回 406、切回上海和刷新上海。三次 406 画面均核过房间模型、物件坐标、机位和连续三张截图。从操作到看见第一张有效实拍分别不超过 2.03、1.56、1.69 秒。旧测试在模型就绪前误取两张加载画面，已剔除。见 `reviews/atlas-recovery/office-v2-offline-a46bd2c2a2fc-C7yzWK/index-offline/`。
- [x] 在 `a46bd2c2a2fc` 复验前滩 E12 首次返回 503 后的恢复。刷新只重取失败分片 128,563 字节，切换版本、再次刷新均有 27 份模型与贴图命中本机缓存。每轮仍读取 266,793 字节元数据。见 `reviews/atlas-recovery/cache-ground-a46bd2c2a2fc-hvE7QC/`。
- [x] 在 `96ee55d56235` 检查同页后退缓存、切后台、退出地图和地图切站。326 次键盘与模拟手柄组合采样均未残留上一段油门。恢复后松开再按 W 或 RT 可重新起步。见 `reviews/controls/19-brief.md`。实体手柄没有参与。

- [x] `5fc3251d6964` 的 Mac 诊断宿主使用应用自带场景，完成中文 16 站、英文 3 站、独立返城 1 站。另用 5 个进程核对 4 处步行存档的退出、重开和恢复。见 `reviews/atlas/r6/webkit-r6-lGlhwT/results.json`。
- [x] 在同一版网页分别触发 WebGL 自动恢复、主动点击恢复，复查按住 Control 与离开页面后旧视角控制器是否继续响应。两条路径都没有残留键盘监听，恢复后可步行和转向。这不证明整城内存立即释放。见 `reviews/stream/live5fc3/audit/orbit-results.md`。

#### 仍在排查的性能问题

同一签名来源的两轮诊断分开保留。第二轮使用实际 Mac 上的独立测试副本，保持 1440 × 900 和 2 倍屏幕像素比。提前准备东昌路渡口会看到的幕墙后，首访最慢一次绘制提交在白天从 56 降到 26 毫秒，雨夜从 63 降到 30 毫秒。首屏分别为 5.655、5.647 秒。雨夜最大相邻动画帧间隔从 99 增至 108 毫秒，不能据此认定全程流畅。GPU 计时不可用。详见 `reviews/timing/variants/evidence/round2-{day,rain}.json`。

同站刷新后保留第二个网页静置 60 秒。15 秒时仍有约 2,068 MiB，30 秒时降至约 1,314 MiB，60 秒时持平。文档计数从 7 回到 1。见 `reviews/fps/reload-idle-hotel01/summary.json`。这次没有强制回收。快速连续刷新仍需单独检查。

独立 Mac 测试包 `7c8a3fcd01cb` 的座舱测试在第一次 U9 检查前失去响应。另一次巡游短测保存了 27 张截图，首屏 11.046 秒，超过 7.5 秒目标。持续输入 67.46 秒，44.73 FPS，P95 为 36 毫秒。包含场景切换的整段 34.10 FPS，P95 为 57 毫秒，最长间隔 1.949 秒。短测不计入 15 分钟长测。见 `app/check-Ow8FRh/result.json` 与 `reviews/wetrender/startup-context.md`。

网页连续多次整页刷新后，首次触发画质保护时仍在 `bundRiverHotel`，比抵达下一站早 417 毫秒。后续系统换出增加，已停止该轮。独立双文档探针复现约 807 MiB 的堆和外部缓冲增长。仅在诊断副本里主动回收一次，释放约 945 MiB，纹理数、近景驻留和分辨率不变。游戏未加入强制回收，未调高保护阈值。见 `reviews/stream/dispose/README.md` 及 `reviews/fps/reload-gc-hotel01/summary.json`。

#### 前滩与临江步道

- [x] 在本轮网页版从东昌路渡口桥下切换无人机，跟拍连续骑行的同一位骑手。站在桥下时，桥体遮住车轮、躯干和头部。在桥面上方两次取景，骑手前进 3.47 米，车轮与桥面的最大间隙为 0.79 毫米。见 `reviews/ocean/dongchang-page-N1cEzQ/` 的第 9569、13029、13846 帧。首次采集开了减少动态效果，交通被冻结，已剔除。
- [x] 在同版网页完成会议中心的 8 条入水路线及 8 次回游攀岸。原地松键后入水的首步为 3.22 至 7.07 厘米，回岸时鞋底比扶手至少高 7.48 厘米。批次目录下 `reviews/water/rail-natural02/` 记录无画面读回时的逐帧运动。此前 `rail-natural01` 在接触帧同步编码截图，6 次首步超过 12 厘米，原始失败保留。改为异步截图后，`rail-natural03` 的 8 次往返也都成功，首步为 3.24 至 7.07 厘米。但抓住岸边时，33 个接触帧均未让双手同框，镜头仍需复拍。
- [x] 在 `a46bd2c2a2fc` 实走油罐花径两段绳栏。2 倍步速下按 W 后，分别在第 0、1、2、4 个有效运动帧起跳。原来 4 组受阻，调整起跳和收膝后 8 组都越过，留存 32 张图。见 `reviews/collision/rope-timing-a46bd2c2a2fc-timingAfter02/`。
- [x] 在同批网页复拍东方体育中心南侧草地的 27 株树。日夜共 16 张图，另有两段各 12.53 米的步行。见 `reviews/crystal/oriental-sports-south/after-3ulzJg/`。本次检查树冠和树干能否随相机稳定显示，草地明暗另验。
- [x] 复查上海国际会议中心贴岸视角。11 项网页检查通过，修正近距离的灯带眩光、黑边和上岸后树冠发灰。见 `reviews/routes/scene-a46bd2c2a2fc-7f3f311f4b/evidence/reviews/swim-camera/gaze-05/`。手掌抓握和鞋底过栏另验。

- [x] 在 `5fc3251d6964` 实测油罐花径近景迟到、落坡和越绳后的连续行动。29 次共 6,165 帧，8 次越绳最小净空 5.89 厘米，落地后 291 步持续向前。N27 刚开始贴墙的两步被拒，少走 18.68 毫米，另行修复。见 `reviews/collision/lc01-motion.md`。
- [x] 从 Mac 测试包进入陆家嘴和油罐花径。实际检查地图切回街景、贴岸、空中切步行、落位修正和继续移动，共 11 张截图，首屏 5.889 秒。见 `reviews/atlas/r6/job-jVqpBW/check-3QwYAz/`。

#### 车辆仪表和驾驶视角

- [x] 在 `5fc3251d6964` 网页测试 U9 与 6R 的转头、放大、回正、停车和驶出。共 6 组，见批次目录的 `reviews/driving/cabinmf2/`。车外后视镜与街角碰撞另查。
- [x] Mac 独立测试副本实际采集游泳、上岸、车辆、试车与暂停前后的音频。1,065 行监测中，未发现城市和试车声音重叠。6 次离开活跃状态后，170 至 201 毫秒内记录到音频挂起。见 `app/sonic-bnbs0d/check-rw4YAd/`。数据取自音频总线，未用麦克风测量扬声器。

- [x] Mac 网页实测山东中路的 U9 加速、滑行和刹停。286 个有效采样，峰值 93.75 km/h。减速经过 90.5 km/h 时，主仪表、副屏和底部读数同步从 91 变为 90。见 `reviews/driving/speed-a46bd2c2a2fc-rpm02.json`。此前短路线受阻时最高只到 58.64 km/h，该轮未通过。
- [x] 独立版诊断副本完成三车座舱、放大、暂停、恢复、拆件与返回。30 项操作、27 张截图和 629 个采样均已复核。6R 活塞通过节点和三角面计数确认移除，原外部机位被机罩遮挡。见 `reviews/showroom/cockpit2-review/README.md`。新仪表同步与控件避让仍需复验签名包。

- [x] 在 Mac 诊断副本复查 Cybercab、U9、6R 的座舱、松键、暂停恢复和拆件。32 项操作、29 张图。12 个 K 键事件由测试程序发给网页视图。未覆盖实体键盘和显式装回。Cybercab 的地图右下角仍被倍率条遮挡，6R 放大后副屏部分出框。见 `reviews/showroom/cut2-review/README.md`。

#### 跨区切换与地面细节

- [x] 复验晶耀前滩三塔地坪和江耀路。574 处地坪相对导出网格最大偏差 0.068 毫米，3,102 处道路标高不变。网页实走 1,667 帧，三处门前各抬升 46 厘米。数值反映模型内部的一致性，未现场测量。见 `reviews/crystal-heights/forecourt/README.md`、`reviews/city/forecourt/qa01/README.md`。
- [x] 网页实测三塔树木近远景切换。110 米、457 米的两个焦距与 1,157 米各采昼夜画面。8 帧均提交三株主干，最远处投影仅 0.44 至 0.52 像素。见 `reviews/crystal/tree-proof/run-X1hCtY`。
- [x] 索引从 `0f818c666b94` 切到 `96ee55d56235`，1,260 个对象没变。人为让 E12 返回一次 503，整页刷新只重取该块。升级和再访均有 27 份模型或纹理命中磁盘缓存，仍读取索引及导出说明。见 `reviews/atlas-recovery/cache-index-96ee55d56235-DPkzp5/run.json`。
- [x] 在 `96ee55d56235` 通过 30 个网页到达检查和 19 项无人机复查。展览中心沿墙走落的 6 组实走共核对 645 个绘制时刻。按住 W 落地后 350 毫秒，1 倍和 2 倍分别前进 0.612 和 1.223 米。见 `arrival-public-after-Lr5PM1/report.json`、`reviews/collision/paving-96ee55d56235-wall01/web-capture01-audit.json`、`reviews/ocean/wall-observed.md`。
- [x] 会议中心正向入水、游泳、攀岸三阶段各做刷新和返回。6 次恢复均通过。另有 12 项键盘与模拟手柄切换通过。记录在 `reviews/routes/scene-96ee55d56235-ba3da1cfa3/evidence/reviews/` 下的 `water/rim-save01` 和 `controls/controls2`。模拟输入未验证实体手柄。

#### 远景、光照和性能

- [x] 在 Mac 诊断副本复核黄浦江高空 6 张拟合画面和星扬门口 3 张图。原截图光斑附近 471 个接近纯白的像素在 6 次复拍中均未出现。晴夜入口玻璃横带亮度差从 53.52 降至 0.75。原截图时间和视角不完整，白天玻璃和近水面分别复验。见 `reviews/keyboard/post-r6/original.json`。
- [x] 在网页从长焦退回广角，复查晶耀前滩楼影。在 457 米外以 14° 观看时，三株树合计从 204 个三角面恢复至 810 个。退到 36° 后回到 204 个，三栋楼各保留 3 次代理投影绘制。8 张昼夜截图均核对原机位，排除了不投影的外玻璃。见 `reviews/crystal/crown-lod/compare/result-run-1oC8Ka/`。
- [x] 复核晴日投影与入口玻璃。21 个取样框的 42 张首尾图与改进方案逐像素一致。T2 入口玻璃的运动高频残差均值由 1.686 降至 0.688，远桥和步行两组未见变化。见 `reviews/postfx/sun-districts/installed-review.md`。该结果只覆盖已测角度。
- [x] 对照五处天空和云层。四次采样近似会在楼顶边缘造成最大 17 级色差，已撤回。保留原九次滤波和三处与原帧逐像素相同的优化。见 `reviews/rain/sky6-2/checks.json` 的 `currentPass`、`requiredZero`。该报告也保留未采用的替代算法的失败结果。
- [x] 分开复核网页后退、前进的输入清理与主动接管。完整 Chromium 145 在本地可缓存的独立版页面上两次都恢复同一个文档。前四帧和 300 毫秒后均无残留按键。浏览器未自动聚焦，点击一次画布后空格制动，W 再次起步。见 `reviews/controls/17-resume-confirmed.json`。不代表开发服务器或原生窗口一定命中浏览器缓存。

独立版 `d27f275e0e71` 的第一次诊断首屏为 31.43 秒，随后触发无绘制保护。第二次首屏为 5.63 秒。雨夜三段各测 18 秒，实际运动帧的骑车、步行、开车分别为 31.91、33.43、30.61 FPS，P95 为 42、49、40 毫秒。切到晴夜外白渡桥时仍出现 4.716 秒间隔，整轮未通过，不能代替完整巡游。见 `reviews/wetrender/wet8-review.md`。两轮使用更新前的天空滤波，后续签名包需要独立复核。

### 早期 MacBook Pro 对照

本轮实测文件保存在本机 `.local-data/space/mac-20261229/`。城市版本 `202b286bca36`，源 GLB `ba0e9a621bc6`，Blender 导出时记录的工程哈希 `0ffbd8b275ef`。完整哈希见 `manifest-verified/receipt.json`。

- [x] 空缓存从北外滩进入，切到陆家嘴后返回。普通窗口 5.17 秒可操作、持续输入 47.6 FPS、帧间隔 P95 为 33.4 毫秒、JS 与外部缓冲区峰值 1,547 MiB。Retina 分别为 5.07 秒、34.8 FPS、50.0 毫秒和 1,547 MiB。该往返样本未重复传输分片。切入陆家嘴后的短窗口分别为 26.78 和 25.31 FPS，单列于持续输入之外。原始记录见 `profile6/space-performance.json`。之前两次 Retina 测得 50.1 和 50.0 毫秒，见 `profile4` 和 `profile5`。50 毫秒是验收上限，重负载下仍有掉帧风险。
- [x] 修复碰撞索引建立后无法登记新通道和铺装的问题。在新版城市复走芒果广场 C 栋、前滩友城公园和西岸 45 级楼梯，确认行人可通行、车和无人机被结构挡停，回到路面后能继续行进。7 组共 39 个检查点。两轮从起点到末次检查点分别记录 5,176 帧和 5,012 帧。见 `vehicles/collision1226/summary.json` 和 `vehicles/collision1226/ground4/result.json`。
- 网页旧轮总用时 911.89 秒，含换景和暂停，不能据此确认有效移动满 15 分钟。21 段含步行、自行车、摩托车、三款汽车、无人机、轮船，另有跳水、游泳和攀岸。42,725 帧，持续操作 50.7 FPS、P95 为 33.4 毫秒，JS 堆峰值 2,154 MiB。308 次系统采样无新增换出。混音在半音量、静音和恢复时依次有信号、归零和恢复。见 `web-long2/stats.json` 和 `web-long2/free.json`。首换 U9 时曾间隔 1.58 秒，记录保留。
- 独立 Mac 版旧轮在非激活 WebKit 诊断窗口运行 942.05 秒。观察到 35,934 次绘制，全程 38.15 FPS，P95 为 46 毫秒。七种模式共 22 段，持续输入 881.49 秒，39.45 FPS，P95 为 43 毫秒。宿主和同组 WebKit 进程合计 RSS 峰值 12,790 MiB，476 次采样无新增换出，1,921 次 WebGL 检查均无错误。雨夜合计 29.92 FPS，P95 为 52 毫秒，未达标。见 `app/game-SP78k0` 和 `reviews/native/review.json`。
- [x] Mac 网页 Retina 平移、缩放和静止画面复核。15 个机位的晴天、黄昏、夜景、雨夜、晨雾共 75 张原图均为 3472 × 2266。北外滩、外滩、沿江码头、丽晶、油罐等 8 个机位各做一次往返平移和缩放。16 段共 1,615 帧，全部回到原机位并恢复 2 倍分辨率。见 `stills1/audit.json`、`motion2/audit.json` 与 `gesture2/metrics.json`。
- [x] 复验建筑高度和对应模型。16,409 条轮廓中，342 条有地图标高，1,527 条依楼层推算，3,120 条改用 2020 年遥感估计，11,420 条仍为默认高度。本轮现场测量和新照片复核均为零。逐条记录见 `buildings/post-apply/buildings.json`，缺证原因见同目录 `unresolved.json`。

### MacBook Pro 实测记录

- 在同版分片核对自行车、摩托车、Cybercab、U9 Xtreme 和 6R 185。车辆、导览与模拟手柄共 70 个检查点，2,247 帧，51 张图。数据见 `vehicles/city-summary.json`。手柄通过浏览器 Gamepad 接口模拟。
- 在网页分别跑完 U9 的干湿 12 公里直道。干地约在 8,896 米开始减速，以 68.25 km/h 过线，最终停在 12,035.04 米。修正 6R 制动时车轮惯量对轮胎抓地上限的重复影响后，湿地 50 km/h 空载、加挂 900 kg 分别用 20.866、20.878 米停车。数据见 `vehicles/track-summary.json`。这是仿真结果。
- 新版城市 1,226 个分片均有对应的近远景、碰撞和音频声明。1,257 个对象通过逐个校验。总计 63,538,038 个原始三角面，其中 2,053,630 个改为按距离载入。报告见 `manifest-verified/fields.json`、`buildings/geometry-compare.json` 与 `buildings/repartition.json`。
- 油罐花径实测从步行导览接管后前后左右移动，方向键和拖动改变视线。正常步态在 1.60 米内的上下和侧向合成偏移峰值约 30 毫米，稳定镜头在 1.64 米内附加起伏为零。在芒果广场和滨江分别试过开启穿行、经过墙体和水面、关闭穿行后按 R 回到路面并继续走。见 `walk-ui3/gait.json` 和 `walk-ui3/audit.json`。
- 不按空格连续走出两处落差。花径低阶高 0.390 米，腾空 296.8 毫秒，落地后再走 2.96 米。高平台从实景中的可站立面起步，按 W 走出 5.191 米高差，腾空 1,032.3 毫秒，落地后再走 2.59 米。两次都没有开启自由穿行，均按重力下落。修复了松键后极小的滑动速度误触受阻提示。见 `edge-cross2/summary.json`、`high-cross4/summary.json` 和 `walk-ui3/audit.json`。
- 只在移动时跳过被 3、4 号油罐钢壁完全挡住的远景，分别排除门、窗、近处倒影与阴影更新。日夜共 34 组 2880 × 1800 对照，直接读回渲染缓冲区，开关前后 RGB 最大差为零。花径机位绘制调用从 1,987 降到 1,439，三角面从 3,697,928 降到 2,964,564。见 `cull2/summary.json`。
- Mac 网页 16 段移动画面中有 1,376 帧处于自适应分辨率。每帧读取画面两处 160 × 112 像素区域，每 8 × 8 像素一组，逐帧比较亮度。各段块平均绝对变化的 P95 最高为 2.85 级，满量程 255。见 `motion2/audit.json` 和 `motion2/lines.json`。该项含像素回读，只用于检查闪烁，帧率另测。采样覆盖有限，未证明任意机位都无摩尔纹。
- 在相同 Mac WebKit 诊断脚本中反复进入步行 20 次。旧版每次重建索引，新版复用了 19 次。切换中位耗时由 270 降至 87.5 毫秒。首尾各三个 WebContent 常驻内存样本的中位数之差由 1,934 降至 315 MiB。两次差值包括垃圾回收等影响，不作为内存泄漏的证明。详见 `qa/walk-memory.json`。
- 合并浸水广场地面倒影的可见范围与着色范围。13 个视角分别看昼夜，26 组渲染缓冲区对照的 RGB 差异为零。见 `filmcheck1/summary.json`。
- 在丽晶入口连续换车 4 次。旧地址曾额外触发 4 次返回入口。让场景等待网页路由确认后，同样的操作没有多余跳转。原始事件见 `switch-car2/trace.json` 和 `switch-car3/trace.json` 的 `urls`。
- 在北外滩和油罐花径完成 11 步暂停、调画质、拍照和存档回读。暂停时组合按键无位移。刷新后位置误差为零，保留 17:45、晴天、中等画质、两处足迹和 2880 × 1800 照片。继续行走 1.98 米。见 `journal2/result.json`。

### MacBook Pro 补查

- 从上海丽晶入口的 U9 切到「我的公司」，刷新后仍在办公室 406，窗边工位和休息区可切换。再进上海、重新打开公司和从 `?company=406` 直达均完成。见 `office1/result.json` 和 `office1/states.json`。
- 同一网页中拆装 Cybercab、摩托车、上海之星和安东尼斯。四个模型分别有 28、6、65、53 个分组，各实拆一组并装回。关闭检查时均保留原车船、相机位置、朝向和视角。见 `showroom5/summary.json` 和 `showroom5/states.json`。
- 一侧 Shift 松开而另一侧仍按住时维持快跑。模拟手柄暂停后分别用 K、菜单键、Esc 恢复，输入焦点均回到画布。上海之星同时按 W 和 S 能停车，保留转舵。见 `keyinput1/result.json`。
- 油罐花径同一起点按 W 走下高台。保留树干及粗枝的碰撞，只让人拨过封闭且收细的枝梢。两次各有 56 个腾空帧，水平移动由 1.192 增至 2.263 米，停顿从 485 毫秒降至零。新旧索引各与独立投影比对 401,568 个采样位置，均无错位。见 `reviews/collision/web-comparison.json` 和 `reviews/collision/grid-check.json`。
- 远眺时根据建筑和模型包围盒的净距调整近裁剪面，减少国华金融中心幕墙的斜切断纹。六个机位各看昼夜，白玉兰窗边和丽晶入口四次近景对照的 RGB 差为零。见 `depth1/checks.json`。
- 乍浦路桥的远景简化将两段灯带误连成面。只剔除跨越灯带的宽三角面，保留细长灯带。外白渡桥码头取景，暖白、蓝、红、雨夜四次原异常区域的亮蓝像素从 44、53、52、50 降至零，蓝色主桁架取样区没有改变。见 `reviews/postfx/07-bridge-after.json`。

- 在同一条高台路线落地后，继续按 W 踩上 23.95 厘米高的路缘石再进入车道。逐帧核对到鞋底有 5 帧位于石面，沿边侧滑从 24 帧降为零。见 `reviews/collision/web-curb/curb-proof.json`。
- 修复车型资源异步就绪时打断地点搜索。方向键、输入、暂停及焦点回收通过网页复验。141 次按键事件进入浏览器，输入法合成边界通过 CDP 模拟。见 `focus2/result.json` 与 `reviews/keyboard/focus-evidence.md`。
- 修复打开车库后继续巡航和表盘残留旧车速。52 项检查通过，包括保持 W、模拟扳机、巡航进入车库后停车，车内显示 0 km/h 与 P 挡。暂停末次轮询后踩住扳机或同序号重连，均须先松开再起步。24 项模拟手柄检查通过，失焦用页面事件模拟。见 `hold-gauges1/result.json` 和 `pad-restore2/result.json`。
- 正面靠岸时自动看向可抓住的岸沿，上岸后回正视角。白天 681 帧、夜间 731 帧的游泳样本中，未测到双手触墙，往返与船舶相关的 22 项检查通过。贴墙快速转身另外验收。见 `water/aqua8/water-final.json` 与 `water/quay-turn-01/camera-turn.json`。
- 本机 Chromium 实测 10 种漫游状态的双声道输出、暂停和恢复。后续 447 个换乘采样点未发现城市和试车场同时输出，最大采样间隔为 2.36 秒，无法排除瞬间混音重叠。车库停车改动前的结果保存在 `sonic-live2/sonic.json` 与 `sonic-handoff1/handoff.json`。

### 其他设备及历史对照

- [x] 同机评估独立 Mac 版「魔方空间」。本机 CubeRoot.app 0.1.5 的桌面宿主使用 Tauri 和 WebKit。沿用正式上海资产的复核副本在窗口前置但不抢用户输入的条件下进入 Ready，约 32 秒可用，45.6 FPS，中位帧间隔 19 ms，P95 27 ms，最大帧间隔 466 ms，WebGL error 为 0。原生 Metal 未做同画面对照，因此不把这组数据解释成 Metal 结论。完整记录在 `.local-data/space/mac-compare-visible.95865/measure.json`，已安装的 CubeRoot.app 保持不变。后续两次复核桥接脚本未回传 `window.__world`，没有覆盖这组有效数据，失败记录见 `.local-data/space/phase1-20261228/198-mac-bench-retry/`。
- [ ] 苹果移动 App 后续再核对入口、渲染和操作。Mac 网页结果不能代替 App 验收。
- [ ] 暂缓安卓和其他移动设备适配。Z Flip8 和 Z Fold8 API 36 安卓模拟器曾发生 GPU 进程重启、操作栏正常但城市白屏。分层加载实验把准备阶段堆内存从约 1.5 GB 降到 780 MB 左右，部分截图恢复，重复打开仍会失败。实验参数未用于正式资源。恢复工作后分别检查冷启动、缓存重访、旋转和跨区切换，交叉核对实际屏幕、画布、WebGL 错误、帧时间及内存，再单独测真机。本地记录在 `.local-data/space/phase1-20261228/` 下的 `43-portableflip`、`46-detailfold`、`48-mperf`、`51-pixels`、`deferred-android`。
- [ ] 独立触屏设备后续再验。电脑上的合成触控输入只用于交互回归。

## 当前基线

- Blender 源工程位于 MacBook Pro 内置盘 `design/space/scenes/shanghai.blend`。
- Blender 是制作、审图和保存源文件的格式。
- GLB 是网页运行时格式，Three.js 通过 GLTFLoader 加载。
- 上海已经有外滩、北外滩、陆家嘴、浦西滨江、徐汇滨江、前滩和后滩等正式或同源资产。
- 已接入步行、自行车、摩托车、汽车、轮船、无人机、游泳、跳跃、天气、水面与空间音频。
- 通过本地 Atlas 地图或上海机位链接进入场景。生产站点另行部署，本次未发布。

## 3A 目标分层

### P0 世界加载和性能

- [x] 统一城市分区清单，明确每个区块的源文件、GLB、LOD、碰撞和音频依赖。`core/packages/client/public/assets/space/shanghai-stream/index.json` 的 1,229 个分片均已核对 GLB、远近 LOD、`ShanghaiTerrain-v1` 碰撞和按需音频依赖。批次目录下 `buildings/coverage.json` 无缺项。
- [x] 生产环境默认启用经过验证的 streaming 资源。生产构建会校验 source、lineage、预算、哈希和文件大小后自动注入 `NEXT_PUBLIC_SPACE_STREAMING=1`，开发环境仍可显式关闭。
- [x] 为每个区块定义首屏预算、三角面预算、纹理预算、内存预算和目标帧率。已逐一核对本轮 1,229 个分片的远近三角面数、传输与解码字节数。预算见批次目录下 `buildings/budgets.json`。设备帧率与内存峰值另做实测。
- [x] 接入 Meshopt、KTX2/Basis、实例化和远景分段裁剪。Meshopt 和 Basis 的压缩校验见分片脚本与 `basis/stream-integration-check.json`，船舶使用 `InstancedMesh`。完整 GPU 遮挡剔除仍未承诺。
- [x] 建立电脑端性能基线。最新启动、帧率与内存见 `.local-data/space/mac-20261229/profile6/space-performance.md`，保留旧版 `.local-data/space/phase1-20261228/178-profile/space-performance.md` 作对照。

验收标准：从地图进入任一已接入区块，首屏可用，镜头移动、缩放和模式切换不出现明显卡顿，内存不会触发保护。

### P0 自由漫游控制器

- [x] 本地开发网页分项实测。骑车、摩托车和无人机分别选择跟随或第一人称（POV）。在中英文界面验证了行进中按 V 或点选切换、切换模式和刷新后各自恢复、模拟遮挡退让与恢复，以及调速时保留本标签页的视角。丽晶门前的[六张对照图](../../../design/space/progress/index.html#work/pov)来自局部模型。记录在 `.local-data/space/mac-20261229/reports/pov-views.md`。
- [ ] 在完整城市和 Mac 独立版复验三种视角。用实体手柄 Y 来回切换，检查雨棚、隧道、桥下和高空的连续构图、遮挡恢复与仪表可读性。无人机用键盘 B 俯瞰，C 或手柄 RB 平视。模拟输入不代替实体手柄验收。

- [x] 建立统一角色控制器，覆盖键盘、触控、鼠标和手柄输入。`SpaceScene` 将键盘、指针/触控和手柄送入同一套 `navigationInput`、`look`、`movementKeys` 路径，`space-input-controller.ts` 负责手柄死区、摇杆、十字键和扳机归一化；相关回归测试覆盖失焦、断连和暂停后的输入恢复。
- [x] 统一步行、骑车、摩托车、乘车、轮船、无人机和游泳的速度、加速度、转向和视角规则。所有模式读取 `TravelSettings` 的速度、灵敏度、反转、稳定镜头和垂直/转向倍率，步行与游泳共用运动步长，车辆和船舶在各自物理 tick 中消费同一设置；键盘、手柄和触控都经过同一视角路径。
- [x] 步行镜头与双腿和脚步声使用相同步态。油罐花径在 Mac 上用键盘实走 6.42 米，垂直位移约 ±1.9 厘米，侧倾约 ±0.26 度。停步回正，开启稳定镜头后附加位移和角度为零。绘制结束后恢复原始眼位与朝向，不影响地形碰撞和存档。数据在本机 `.local-data/space/phase1-20261228/75-gait/walking.json`。
- [x] 摩托车接入场景、地图、存档和水陆换乘，核对减速停车、弯道倾角、仪表、引擎声、第一人称和跟车视角。`space-motorcycle-drive.test.ts` 覆盖换乘、路面、刹停和模式恢复，`space-travel-audio.test.ts` 覆盖摩托车声场；Mac 走拍证据在 `.local-data/space/phase1-20261228/78-moto/`。
- [x] 在 MacBook Pro 实测坡面、台阶、按空格跳跃和直接走出落差，另测入水、游泳、出水、上下船和模式切换。在会议中心滨水花境游回岸墙时，从分片复核 738 帧，眼睛与躯干距岸墙最近均为 0.255 米。长测三次停船后均回到步行。见 `water/integrated3/quay-clearance.json`、`ship-ui1/states.json` 与 `web-long2/free.json`。
- [x] 建立城市碰撞索引和安全回退点。按区域索引并在几何版本变化时失效。对照 401,568 个采样点的三角面数量、顺序与校验值，均与原结果一致。边界实走与 R 回到路面已通过。历史跨区记录含暂停和转场，有效移动 15 分钟另验。见 `qa/walk-memory.json`、`walk-ui3/audit.json` 和 `web-long2/gates.json`。未逐栋试走。
- [x] 统一普通上海环绕镜头的碰撞回退。`SpaceScene` 记录上一个已接受的镜头位置，调用 `ShanghaiTerrain.cameraFraction` 扫描建筑立面和桥体，遇到实体时撤回被阻挡的位移并同步环绕目标；相关回归测试已通过。全地图连续游玩仍由上一项验收。
- [x] 统一近裁剪面和水下视效。水下画面按眼睛深度、视线方向和昼夜调整透光，修复眼睛已没入江中仍显示干燥地面和蓝天的问题。Mac 网页白天和夜间各从滨江跳水、游回、攀上岸。入水时近裁剪面从 0.026 米收紧至 0.024 米，出水后恢复原值。白天固定取样区的蓝天占比从旧画面的 100% 降到 0%，浮出水面后再次可见。见 `optics.json`、`optics1/summary.json`、`optics-night/summary.json` 与 `water/integrated3/water-audit.json`。

验收标准：从任一安全起点出发，连续游玩 15 分钟可自由改变方向和模式，不需要依赖预设路线，也不会因为高度差或边界卡住。

### P0 城市资源合并

- [x] 把已完成的独立增量按 footprint 去重后登记到唯一的城市 manifest。批次目录下 `manifest-verified/receipt.json` 记录 1,229 个分片、881 个 footprint 和 1,260 个对象。
- [x] 只保留一个正式来源，避免同一建筑同时加载 base、overlay 和 fallback。清单 1,229 个分片均来自 `blender-v1/shanghai.glb`，运行时只在 Meshopt 首选失败时回退到原始 base。增量层当前为空。
- [x] 逐项标记高度、照片和几何依据。按[楼高核对方法](../../../design/space/references/shanghai-height-estimates-20261229.md)复查输入、正式 GLB 和分片，3,120 条目标轮廓全部匹配，13,289 条未改。独立比对 18,898 个网格，只有 57 个预定批次发生几何变化。15,357 条可直接量取导出模型，1,049 条只能量取整组边界，3 条零高轮廓没有独立壳体。模型尺寸不能替代现场尺寸。
- [x] 为正式 Blender、导出 GLB、分片索引和网页加载结果建立版本号与哈希关联。`manifest-verified/receipt.json` 保留 source、Blender、manifest、index 的 SHA-256 和 revision。

验收标准：每个建筑能追溯到唯一源和唯一运行时资源，地图、网页和 Blender 的位置一致。

### P1 交通和环境模拟

- [x] 建立道路交通、船舶航线、行人和自行车的低密度 AI。`space-shanghai-traffic.ts` 使用分车道道路轨迹、信号灯、公交停站、跟车避障和低密度实例化车辆，`space-shanghai-pedestrian-bike-ai.ts` 提供低密度行人与自行车；`space_traffic.test.ts` 已覆盖轨迹、红绿灯、车辆避障和行人激活。
- [x] 处理红绿灯、车道、路口、避障、靠岸、停靠和换乘。道路交通使用 `space-shanghai-traffic-junctions.ts` 的路口信号和车道连接，车辆与玩家车体共享阻挡检测，船舶使用泊位和减速后换乘状态；交通测试覆盖红灯、间距和阻挡。
- [x] 让车辆和船舶声音跟随速度、距离、遮挡和天气变化。`space_travel_audio.test.ts` 的 8 个测试覆盖交通速度、墙体遮挡、距离、天气、车辆和船舶。
- [x] 让风、水、桥下回声、脚步和城市底噪按空间区域混合。旅行音频测试覆盖桥下反射、入水和办公室音频，静音恢复也已验证。

验收标准：步行、骑车、乘车和轮船模式都有连续的空间化声音，移动速度和声音变化符合运动状态。

### P1 光照、水和天气

- [x] 统一太阳、天空、雾、雨、湿面、积水、水波和建筑倒影的状态来源。`weatherProfile()` 是 19 种天气的唯一参数解释，`SpaceWeather`、城市雾、路面湿度、河面 shader、反射亮度和旅行音频都读取同一份 profile；`195-weather-audit/summary.json` 的 19 种天气边界审计为 0 个异常。跨系统逐帧视觉审图仍保留在下一项的设备级验收中。
- [ ] 修复地图和场景中的异常高亮、重复光晕、摩尔纹和过曝斑点。水面 shader 的距离衰减、foam 上限和亮度压缩已有防回归断言，Metal ANGLE 1280×720 审图未见孤立白斑、重复平行亮带或该尺度下明显摩尔纹。审图记录在 `.local-data/space/phase1-20261228/199-visual-audit/`，原生 Mac 设备级清晰度仍单独追踪。
- [x] 建立白天、黄昏、夜景、雨天和雾天的固定审图机位。固定机位目录为 `space-shanghai-cameras.json`，本机审图证据覆盖 `.local-data/space/phase1-20261228/174-weather/`、`60-rail/`、`175-waibaidu/` 和 `177-ali/` 的日间、黄昏、夜景、湿地、雨天与雾天画面。
- [x] 控制发光材质和水面反射的强度，避免夜景灯带整齐复制到水面。`space-shanghai-river-lighting.ts` 对夜景发光和倒影做亮度压缩、空间渐变和断带处理，`space-shanghai-wave-shader.ts` 对水面反射、glint 和 foam 做距离及亮度上限；上海光照测试与水声/反射测试已覆盖。

验收标准：同一机位切换天气和时间时，光照连续，水面没有孤立高亮或不合理的重复倒影。

### P1 地图和游戏入口

- [x] 解决 Atlas 图钉重叠，支持聚合、按区块缩放和键盘/触控选择。Atlas 总览使用稳定偏移，缩放后恢复真实位置，重叠分区按最近 focus 判定。
- [x] 修正图钉点击后错误跳转默认机位的问题。Atlas 目的地使用对应 sceneId 和相机 anchor。
- [x] 地图与真实场景使用同一 sceneId、坐标和版本清单。Atlas 目的地测试与已验证 manifest 共同核对了 sceneId、坐标和 revision。
- [x] 公开页面不显示内部 Agent 路径，只显示用户能理解的区域状态。Atlas 图例和区域状态已移除内部路径。

验收标准：用户从地图选择任一分区后，进入正确的场景、机位和探索模式。

### P2 游戏系统

- [x] 加入加载、暂停、设置、音量、画质、控制方式和恢复位置。`SpacePage.tsx`、`SpaceWeather.tsx`、`TravelSpeed.tsx` 和 `space-save.ts` 已接入加载状态、K/手柄暂停、声音和画质、每模式控制、恢复位置与安全回退。
- [x] 保存玩家位置、模式、天气、时间和已发现的地标。`space-save.ts` 以版本化 session 保存位置、交通工具、天气、时间、声音、画质和控制偏好，`ShanghaiJournal.tsx` 与 `space-shanghai-landmarks-journal.ts` 保存足迹和发现。
- [x] 加入可选的观光点、路线、地标交互和拍照记录。`ShanghaiJournal.tsx` 提供路线、足迹、地标跳转和相册，照片使用本机预览存储，原图走下载，不随网页分发。
- [x] 统一错误恢复，加载失败时回退到最近安全区块。`space_scene_recovery` 聚焦测试覆盖加载失败、最近安全位置和重新进入。

验收标准：用户刷新页面或重新进入后，可以恢复上次游玩状态，资源失败不会卡死页面。

## 当前工作顺序

1. 先修世界加载、Atlas 分区跳转和资源 manifest。
2. 再统一自由漫游控制器和碰撞系统。
3. 再做交通、音频、天气和水面的一致性。
4. 最后扩充建筑细节、地标互动和观光内容。

建筑数量不再作为唯一进度指标。每一轮必须同时改善可玩性、性能和可验证性。

## 2026-12-27 本轮已完成

- [x] Atlas 图钉总览使用稳定偏移，放大后恢复真实位置。
- [x] Atlas 点击使用对应 `sceneId`，不再回退到 Regent 默认机位。
- [x] `atlasRegionAt` 对重叠分区按最近 focus 判定，图例不再显示内部 Agent 路径。
- [x] Streaming manifest 增加 Blender、GLB、LOD、碰撞和音频依赖的 provenance，并加入 tile 与 mesh 去重校验。
- [x] 本地开发优先读取同源分区，`NEXT_PUBLIC_SPACE_STREAMING=0` 可关闭。生产构建仅在该值为 `1` 时启用分区。实际加载量取决于机位和缓存。
- [x] 上海地形漫游限制无坡面的大高度差，补齐 `passThrough` 下的跳跃和入水边界处理。
- [x] 远距离水面 sunGlint 增加衰减，降低 UnrealBloom 形成孤立白斑的风险。

本轮验证包括文档检查、streaming 脚本语法检查、manifest plan、Atlas 反查、地形和跳跃抽查。

## 2026-12-28 本机验收

- [x] 车辆模块完成一轮物理和交互复核。仰望 U9 Xtreme 采用 503.17 km/h 单向量产车纪录作为干地校准目标，约翰迪尔 6R 185 使用 50 km/h 规格和 900 kg 可拆后配重。两车均支持驾驶、倒车、刹停、拆解、零件选择、颜色切换和独立试车场。绕桩计时已覆盖倒车起表、过线刹停、圆角碰撞和撞锥声像，真实操作截图保存在 `.local-data/space/phase1-20261228/182-slalom/` 和 `183-slalom/`。
- [x] 车辆状态已接入夜景路面投光。丽晶门前和油罐花径的精细路面材质均能接收近光、刹车灯和倒车灯，开关灯同机位证据在 `.local-data/space/phase1-20261228/190-head/` 和 `191-head/`。这部分采用本地着色器投光，不新增全局阴影灯。
- [x] 独立 Mac 版已按当前源码重新打包到 `.local-data/space/mac/魔方空间.app`，签名和 Info.plist 校验通过，包含 3,488 个资源文件和 7,435 个 bundle 模块，容量约 2.6 GB。使用说明见[Mac 本地版](../../../design/space/mac/README.md)。本次源码指纹为 `b1a0229b37c6`，旧快照保存在 `.local-data/space/mac/previous-20261228T230901Z/`，没有修改已安装的 CubeRoot.app。
- [x] 修正高分屏移动镜头的自动清晰度下限。自动档在 Retina 设备上保留至少 1.25x travel target，只有明确的低画质或内存保护分支才继续降级，避免建筑窗格、栏杆和远景在移动时被压成 1x。独立 Mac 自动档复核的 DPR 为 `2` 到 `1.2649`，约 31 秒可用，47.7 FPS，P95 27 ms，记录在 `.local-data/space/mac-compare-visible-auto.3298/measure.json`。
- [x] 普通上海环绕镜头增加连续镜头碰撞回退。`SpaceScene` 记录上一个已接受的镜头位置，调用 `ShanghaiTerrain.cameraFraction` 扫描建筑立面和桥体，遇到实体时只撤回被阻挡的位移并同步环绕目标。自由步行、车辆、轮船和无人机路径保持原有碰撞逻辑。`space_shanghai_visibility.test.ts`、`space_scene_interactions.test.ts` 和 `space_scene_recovery.test.ts` 共 18 个相关用例通过，完整地图碰撞覆盖仍保留在待办中。
- [x] 重新审计上海分片的碰撞和回退依赖。1,208 个分片全部带 Blender 来源、GLB、远近 LOD、`ShanghaiTerrain-v1` 碰撞契约和按需音频，缺失项为 `0`。另外从 16,409 个建筑中按固定步长抽取 1,263 个运行时机位，`cameraFraction` 全部返回有限值，其中 54 个正确检测到立面阻挡。审计结果及 index/terrain SHA-256 保存在 `.local-data/space/phase1-20261228/194-collision-audit/summary.json`，抽样结果在同目录 `runtime-sample.json`。这项证明资源清单完整，不能替代全地图连续游玩验收。
- [x] 完成无头浏览器的首屏图形复核。Chrome headless 默认无 GPU 时正确进入“3D 画面暂不可用”回退页，启用 Metal ANGLE 后可以渲染正式上海城市流和 HUD。截图及参数记录在 `.local-data/space/phase1-20261228/196-headless-review/`，由于虚拟时间下仍停在准备层，不把它计作 Ready 或帧率验收。
- [x] 为水面异常高亮增加防回归断言。`space_shanghai_wave_shader.test.ts` 固定检查远景 sun glint 距离衰减、foam footprint 过滤、近场波动和输出亮度压缩，和上海光照测试合计 57 个用例通过。它保护现有 shader 约束，异常高亮的全场景视觉复核仍保留在 P1 待办中。
- [x] 先做建筑证据分布审计，防止把 OSM 推导高度写成 1:1。当前 16,409 个建筑中，1,527 个高度来自楼层、342 个来自明确高度、14,540 个属于 fallback，1,386 个有名称。明细保存在 `.local-data/space/phase1-20261228/197-evidence-audit/summary.json`，逐建筑照片和 Blender 实测标记仍待补齐。
- [x] 复核天气参数的单一解释来源。19 种天气均由 `space-weather-conditions.ts` 生成同一份云量、降水、风、雾、湿度、积雪和雷暴状态，液态降水与路面湿度边界均通过审计。报告保存在 `.local-data/space/phase1-20261228/195-weather-audit/summary.json`。太阳、天空、湿面和倒影的跨系统状态机仍保留在 P1 待办中，尚未宣称全链路完成。
- [ ] 车辆的跨设备手柄、触屏、长时间内存和水陆换乘仍未完成全量验收。车辆参数和材质部分来自公开规格与本地推导，不能当作原厂 CAD 或同条件实车测试。
- [x] [X5 栋 406](../../../design/space/README.md#阿里巴巴滨江园区-x5-栋-406-和-407) 可从上海或城市加载失败页直接进入。分别验证上海资源返回 503 后切换公司，以及从 X 区艺岛切换、保存和刷新。办公室、工位和四个公共区机位共用正式工程。
- [x] 公司走拍长 67.44 秒。网页和 Blender 核对了 271 个姿态。使用无头 Chromium 和 Metal 操作进度、速度、重播和转步行。离线 4K 样片以 25 帧每秒逐帧输出，共 1686 帧，全部可解码。实时播放数据只在 1280 × 720 采集。
- [x] 芒果广场 C 栋按[设计方照片与图纸](https://www.gooood.cn/shanghai-mangoohub-china-by-benoy.htm)细化架空体量、幕墙、内街与橱窗。仅在核对原地块后开放行人通路，保留核心筒、花坛和车辆阻挡。前滩友城公园步道、跑道和亭内木台用渲染几何的同一组坐标与标高，替换占用步道的旧树冠。新增细节由网页加载，未回写上海总工程。
- [x] 补拍阿里园区、西岸、前滩、外滩、北外滩和浦东机位。样片与机位截图仅保存在本地 `.local-data/space/x5-406/review/`。客户端类型检查与六组相关用例通过。
- [x] 406 走拍和工位近景已补入 48 kHz 双声道环境音，室内路线按脚步落点配音。样片、原图和交互入口集中在本机 `.local-data/space/x5-406/review/index.html`。原始视频和录音不随网页分发。
- [x] [西岸传媒港、梦中心和前滩友城公园](../../../design/space/README.md#徐汇滨江和油罐艺术中心)新增 18 个区块，已从上海正式工程导出到本地网页。保留旧场景的艺术中心和油罐细节。核对了 18,898 个网格，分片由 1,190 组增加至 1,208 组。压缩首批资源含清单和纹理共 145,054,847 字节，不含靠近后加载的细节。
- [x] 正式分片在无头 Chromium 上复看 12 个画面，含滨江阶梯同机位日夜对照。关闭穿行模式验证逸扉入口、庭院和连廊的双向通行与墙体阻挡。截图见本机 `.local-data/space/x5-406/review/WestBund.jpg`。
- [ ] 跨设备复验触控、长时间内存和各主要机位的雨夜表现。补测室内尺寸，核对被遮挡的陈设和北岸远景。
- [x] 新打包 Mac 版的隐藏 WebKit benchmark 的超时根因已确认。窗口使用 `orderBack` 时 WebKit 不持续绘制，窗口前置的同源复核副本已成功进入 Ready 并生成 `measure.json`。隐藏窗口的失败日志仍保留在 `.local-data/space/mac-compare.jG0J6A7T/`，不作为性能数据。
- [x] 修正 Mac WebKit benchmark 的复核桥接并取得新的有效测量。临时复核窗口改为前置激活后，正式上海资源首帧就绪 `6151 ms`，`47.265 FPS`，P50 `19 ms`，P95 `30 ms`，P99 `33 ms`，最大帧间隔 `46 ms`，Apple GPU，WebGL error `0`。证据在 `.local-data/space/mac-compare-visible.91490/measure.json`，临时脚本已恢复，不改变已安装 CubeRoot.app。
- [x] 将近裁剪面和水下视效修复重新打包进 Mac 本地版。`.local-data/space/mac/魔方空间.app` 最新快照为 `.local-data/space/mac/previous-20261229T015227Z/`，World 资源 3,484 个，`codesign --verify --deep --strict` 与 `Info.plist` 校验通过。
- [x] 本轮空间回归共运行 20 个 `space_*.test.ts` 文件、187 个用例，全部通过。测试环境对 Canvas 只给出既有 jsdom 提示，没有把它当成 GPU 验收。

## 证据和限制

- 本轮验证范围限于本地客户端和指定场景，未覆盖线上服务与所有设备。
- 部分远景、高度、灯光和植物仍属于照片对照估算，需要在审图时明确标注。
- 独立 Agent 产物未自动等于正式场景合入。接入前必须去重、核对坐标、记录来源并验证性能。
- 不自动提交、推送或发布。正式 Blender 文件只在 Pro 内置盘编辑和导出。
- 2026-12-29 的 iPhone Use 状态检查确认当前设备未连接，未强行启动手机服务或把合成触控结果冒充真机验收。苹果移动 App、独立触屏、车辆跨设备和雨夜跨设备条目因此继续保持未完成。

## 完成定义

当以下条件全部满足时，上海项目才可以称为 3A 级目标的第一阶段完成。

- 地图能稳定进入所有已接入分区。
- 角色能自由步行、骑自行车和摩托车、乘车、乘船、游泳和操控无人机。
- 建筑、道路、桥梁、水面、天气和声音在同一套坐标与版本清单下运行。
- 本轮分区加载和内存预算在 Mac 网页上验证。跨设备完成度按独立待办验收。
- 关键机位白天、黄昏、夜景、雨天均通过审图。
- 重大穿模、卡死、错误跳转和异常高亮均有回归记录。
