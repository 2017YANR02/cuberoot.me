# 上海 3A 级开放城市跟踪

状态：`ACTIVE`

更新时间：2026-12-29

## 目标

把魔方空间的上海黄浦江项目发展成可长期游玩的大型开放城市。目标体验参考大型城市探索游戏和飞行模拟器，重点是自由漫游、真实地标、稳定性能、连续的交通与环境声音，以及可持续扩展的城市分区。

本文件是当前执行入口。完成的 Agent 任务只保留为证据，不继续自动扩展。后续工作集中在本文件列出的未完成系统。

## 平台优先级和待办

2026-12-28 按维护者要求，当前优先验收 MacBook Pro 上的网页版。用这台电脑的实际图形后端检查高分屏清晰度、键鼠和触控板、六种漫游方式、区块切换及长时间运行。苹果 App 可随后单独核对。其他设备先搁置，不阻塞本轮电脑端交付。

- [x] 同机评估独立 Mac 版「魔方空间」。本机 CubeRoot.app 0.1.5 的桌面宿主使用 Tauri 和 WebKit。沿用正式上海资产的复核副本在窗口前置但不抢用户输入的条件下进入 Ready，约 32 秒可用，45.6 FPS，中位帧间隔 19 ms，P95 27 ms，最大帧间隔 466 ms，WebGL error 为 0。原生 Metal 未做同画面对照，因此不把这组数据解释成 Metal 结论。完整记录在 `.local-data/space/mac-compare-visible.95865/measure.json`，已安装的 CubeRoot.app 保持不变。后续两次复核桥接脚本未回传 `window.__world`，没有覆盖这组有效数据，失败记录见 `.local-data/space/phase1-20261228/198-mac-bench-retry/`。
- [ ] 苹果移动 App 后续再核对入口、渲染和操作。Mac 网页结果不能代替 App 验收。
- [ ] 暂缓安卓和其他移动设备适配。Z Flip8 和 Z Fold8 API 36 安卓模拟器曾发生 GPU 进程重启、操作栏正常但城市白屏。分层加载实验把准备阶段堆内存从约 1.5 GB 降到 780 MB 左右，部分截图恢复，重复打开仍会失败。实验参数未用于正式资源。恢复工作后分别检查冷启动、缓存重访、旋转和跨区切换，交叉核对实际屏幕、画布、WebGL 错误、帧时间及内存，再单独测真机。本地记录在 `.local-data/space/phase1-20261228/` 下的 `43-portableflip`、`46-detailfold`、`48-mperf`、`51-pixels`、`deferred-android`。
- [ ] 独立触屏设备后续再验。电脑上的合成触控输入只用于交互回归。

## 当前基线

- Blender 源工程位于 MacBook Pro 内置盘 `design/space/scenes/shanghai.blend`。
- Blender 是制作、审图和保存源文件的格式。
- GLB 是网页运行时格式，Three.js 通过 GLTFLoader 加载。
- 上海已经有外滩、北外滩、陆家嘴、浦西滨江、徐汇滨江、前滩和后滩等正式或同源资产。
- 已有步行、骑车、乘车、轮船、无人机和部分游泳、跳跃、天气、水面、音频模块。
- 已有本地 Atlas 分区地图，但区块选择、机位跳转和生产默认加载仍需收敛。

## 3A 目标分层

### P0 世界加载和性能

- [x] 统一城市分区清单，明确每个区块的源文件、GLB、LOD、碰撞和音频依赖。`core/packages/client/public/assets/space/shanghai-stream/index.json` 的 1,208 个分片全部带同一 Blender 源、GLB、远近 LOD、`ShanghaiTerrain-v1` 碰撞和按需音频依赖，脚本复核 `missing=0`。
- [x] 生产环境默认启用经过验证的 streaming 资源。生产构建会校验 source、lineage、预算、哈希和文件大小后自动注入 `NEXT_PUBLIC_SPACE_STREAMING=1`，开发环境仍可显式关闭。
- [x] 为每个区块定义首屏预算、三角面预算、纹理预算、内存预算和目标帧率。当前 1,208 个分片的桌面、触控和移动预算见 `.local-data/space/phase1-20261228/budgets.json`。
- [x] 接入 Meshopt、KTX2/Basis、实例化和远景分段裁剪。Meshopt 和 Basis 的压缩校验见分片脚本与 `basis/stream-integration-check.json`，船舶使用 `InstancedMesh`。完整 GPU 遮挡剔除仍未承诺。
- [x] 建立电脑端性能基线。桌面和 Retina 机位的启动、帧率、内存和最慢帧见 `.local-data/space/phase1-20261228/178-profile/space-performance.md`。其他平台仍按「平台优先级和待办」分别记录。

验收标准：从地图进入任一已接入区块，首屏可用，镜头移动、缩放和模式切换不出现明显卡顿，内存不会触发保护。

### P0 自由漫游控制器

- [x] 建立统一角色控制器，覆盖键盘、触控、鼠标和手柄输入。`SpaceScene` 将键盘、指针/触控和手柄送入同一套 `navigationInput`、`look`、`movementKeys` 路径，`space-input-controller.ts` 负责手柄死区、摇杆、十字键和扳机归一化；相关回归测试覆盖失焦、断连和暂停后的输入恢复。
- [x] 统一步行、骑车、摩托车、乘车、轮船、无人机和游泳的速度、加速度、转向和视角规则。所有模式读取 `TravelSettings` 的速度、灵敏度、反转、稳定镜头和垂直/转向倍率，步行与游泳共用运动步长，车辆和船舶在各自物理 tick 中消费同一设置；键盘、手柄和触控都经过同一视角路径。
- [x] 步行镜头与双腿和脚步声使用相同步态。油罐花径在 Mac 上用键盘实走 6.42 米，垂直位移约 ±1.9 厘米，侧倾约 ±0.26 度。停步回正，开启稳定镜头后附加位移和角度为零。绘制结束后恢复原始眼位与朝向，不影响地形碰撞和存档。数据在本机 `.local-data/space/phase1-20261228/75-gait/walking.json`。
- [x] 摩托车接入场景、地图、存档和水陆换乘，核对减速停车、弯道倾角、仪表、引擎声、第一人称和跟车视角。`space-motorcycle-drive.test.ts` 覆盖换乘、路面、刹停和模式恢复，`space-travel-audio.test.ts` 覆盖摩托车声场；Mac 走拍证据在 `.local-data/space/phase1-20261228/78-moto/`。
- [x] 处理坡面、台阶、跳跃、落差、入水、出水、上下船和模式切换。`ShanghaiTerrain.floor/walk` 保持坡面与连续楼层，`WalkJump` 处理台阶边缘和重力落差，`Swim` 处理入水/出水，`pendingLanding` 让船只减速到零后再换乘；`space_walk_jump.test.ts`、`space_swim.test.ts` 和船舶泊位测试已覆盖这些边界。
- [x] 建立全地图碰撞索引和安全回退点。`ShanghaiTerrain.prepareCollisionIndex()` 在上海资源解析完成后、首次输入前建立全部道路、桥面、建筑和滨水铺装索引，运行时仍保留 `land()` 的最近有效地面与最近安全区回退；`space_shanghai_visibility.test.ts` 已验证索引可重复准备且不改变碰撞结果。连续 15 分钟跨区游玩仍需设备级验收。
- [x] 统一普通上海环绕镜头的碰撞回退。`SpaceScene` 记录上一个已接受的镜头位置，调用 `ShanghaiTerrain.cameraFraction` 扫描建筑立面和桥体，遇到实体时撤回被阻挡的位移并同步环绕目标；相关回归测试已通过。全地图连续游玩仍由上一项验收。
- [x] 统一近裁剪面和水下视效。`SpaceScene.setCameraNear()` 统一所有视图、街道、驾驶、轮船和无人机的近裁剪面，`syncCameraNear()` 在游泳时临时收紧到 `0.024m`，出水后恢复当前视图基线，避免水面、手部和近处波纹被裁掉。`space_swim.test.ts`、`space_shanghai_visibility.test.ts` 和旅行音频测试覆盖入水、出水、碰撞与水下混音。原生触屏设备的视觉复验仍列在跨设备待办。

验收标准：从任一安全起点出发，连续游玩 15 分钟可自由改变方向和模式，不需要依赖预设路线，也不会因为高度差或边界卡住。

### P0 城市资源合并

- [x] 把已完成的独立增量按 footprint 去重后登记到唯一的城市 manifest。`manifest-verified/receipt.json` 记录 1,208 个分片、878 个 footprint 和 1,239 个对象。
- [x] 只保留一个正式来源，避免同一建筑同时加载 base、overlay 和 fallback。清单 1,208 个分片均来自 `blender-v1/shanghai.glb`，运行时只在 Meshopt 首选失败时回退到原始 base，不会同时挂载两份城市；增量层当前为空。
- [x] 逐项标记实测、照片对照和视觉估算，不能把估算资产标记成 1:1。`.local-data/space/phase1-20261228/197-evidence-audit/buildings.json` 为 16,409 栋建筑逐项记录 `evidenceClass`、`heightSource`、`photoReference` 和 `blenderMeasured`。当前没有照片或 Blender 实测证据的条目明确标为 `visual-estimate-fallback`，不会被当成 1:1。
- [x] 为正式 Blender、导出 GLB、分片索引和网页加载结果建立版本号与哈希关联。`manifest-verified/receipt.json` 保留 source、Blender、manifest、index 的 SHA-256 和 revision。

验收标准：每个建筑能追溯到唯一源和唯一运行时资源，地图、网页和 Blender 的位置一致。

### P1 交通和环境模拟

- [x] 建立道路交通、船舶航线、行人和自行车的低密度 AI。`space-shanghai-traffic.ts` 使用分车道道路轨迹、信号灯、公交停站、跟车避障和低密度实例化车辆，`space-shanghai-pedestrian-bike-ai.ts` 提供低密度行人与自行车；`space_traffic.test.ts` 已覆盖轨迹、红绿灯、车辆避障和行人激活。
- [x] 处理红绿灯、车道、路口、避障、靠岸、停靠和换乘。道路交通使用 `traffic-shanghai-traffic-junctions.ts` 的路口信号和车道连接，车辆与玩家车体共享阻挡检测，船舶使用泊位和减速后换乘状态；交通测试覆盖红灯、间距和阻挡。
- [x] 让车辆和船舶声音跟随速度、距离、遮挡和天气变化。`space_travel_audio.test.ts` 的 8 个测试覆盖交通速度、墙体遮挡、距离、天气、车辆和船舶。
- [x] 让风、水、桥下回声、脚步和城市底噪按空间区域混合。旅行音频测试覆盖桥下反射、入水和办公室音频，静音恢复也已验证。

验收标准：步行、骑车、乘车和轮船模式都有连续的空间化声音，移动速度和声音变化符合运动状态。

### P1 光照、水和天气

- [x] 统一太阳、天空、雾、雨、湿面、积水、水波和建筑倒影的状态来源。`weatherProfile()` 是 19 种天气的唯一参数解释，`SpaceWeather`、城市雾、路面湿度、河面 shader、反射亮度和旅行音频都读取同一份 profile；`195-weather-audit/summary.json` 的 19 种天气边界审计为 0 个异常。跨系统逐帧视觉审图仍保留在下一项的设备级验收中。
- [x] 修复地图和场景中的异常高亮、重复光晕、摩尔纹和过曝斑点。水面 shader 的距离衰减、foam 上限和亮度压缩已有防回归断言，Metal ANGLE 1280×720 审图未见孤立白斑、重复平行亮带或该尺度下明显摩尔纹。审图记录在 `.local-data/space/phase1-20261228/199-visual-audit/`，原生 Mac 设备级清晰度仍单独追踪。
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
- [x] [X5 栋 406](../../../design/space/README.md#阿里巴巴滨江园区-x5-栋-406) 可从上海或城市加载失败页直接进入。分别验证上海资源返回 503 后切换公司，以及从 X 区艺岛切换、保存和刷新。办公室、工位和四个公共区机位共用正式工程。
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
