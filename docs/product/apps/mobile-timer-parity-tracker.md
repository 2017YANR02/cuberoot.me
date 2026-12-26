# 五端 `/timer` 完全一致跟踪

状态：`ACTIVE — NOT COMPLETE`。详细逐批交付记录与历史证据表已归档至 [history/mobile-timer-parity-log-2026.md](history/mobile-timer-parity-log-2026.md)。

产品决定：仓库所有者要求 Android、iOS、HarmonyOS NEXT、Windows 和 macOS 的整个计时器与网站 `/timer` 保持完整 UI/UX 一致，且不得复制形成多端维护。`@cuberoot/app-ui` 是五端唯一 React 产品层；本文中早期“Mobile”证据行仍特指当时的 Android/iOS 快照，不自动升格为其他三端证据。

- **最新关键基线（2026-10 至 2026-11）**：
  - **2026-11-02**：Web/App 共用智能魔方「解法实时分析」开关（旧数据默认开启），共享设置与回归通过；未重打包或 GAN 16 UI 真机复验。
  - **2026-10-17**：共享设置 68 项中安装端真实接入 66 项，尚缺 `settings.smart-cube.fake-cube` 与 `settings.training.start-mode`。
  - **2026-10-14**：默认按打乱正文开始计时（`start`），保留设置中的复制 / 下一条 / 无操作；此决定取代 2026-09-12 的隐藏点击设置与禁止复制规则。

## 1. 本文回答什么

本文是网站与五端计时器一致性的唯一执行跟踪表，用来回答：

1. 哪一端是当前行为事实源。
2. 哪些能力已经由 Web 和五端共用同一实现，哪些只有某一平台证据。
3. 哪些界面只是看起来相似，实际仍是假控件或缺失功能。
4. 每一项需要哪些自动化与真机证据才能标记完成。

`docs/product/apps/mobile-app-roadmap.md` 继续负责整个 App 的发布路线；本文只负责 `/timer` 产品面。两者冲突时，计时器 UI/UX 一致性以本文为准，App 是否达到商店发布条件仍以总路线图为准。

`docs/product/apps/mobile-timer-zero-omission-audit.md` 是本文的对抗审计附录：保存 43 项、所有来源/配置、单人/多人/联机、设置/弹层/设备/异常状态的快照和自动化守卫设计。任何“完整复制”审核必须同时读该附录，不得只检查本文已知反例。

## 2. “完全一致”的验收定义

“完整”按零遗漏解释：网站 `/timer` 在任一可达状态中出现的每个可见内容、控件、菜单项、弹层、错误、空态、加载态及其操作结果，都必须进入本表并有真实实现。没有登记不等于不需要；高成本、暂缓或平台受限只能保持为明确未完成/阻塞项，不能静默删除、用静态文字代替、点击无响应、改开浏览器或仍宣称整体完成。

这里的“一项”不是页面标题或菜单入口，而是完整的笛卡尔积：`项目 × 人数模式 × 打乱来源 × 来源配置 × 计时阶段 × 数据状态 × 语言 × 主题 × 视口/输入方式`。例如二阶项目能出现在菜单里，只证明“目录入口”存在；若网站二阶支持真题而 App 禁用真题，或者网站有手动输入而 App 没有输入控件，二阶与来源 parity 都是不合格。任何一个可达组合缺失，整体 `/timer` 必须继续标记 `NOT COMPLETE`。

“尽可能复刻、代价过高可以算了”不得由实现者自行解释为删功能。只有仓库所有者在看到具体成本、替代方案和用户影响后明确批准，才能把单项标为“平台豁免”；未获明确批准一律是待完成，不是范围外。

以下各项必须同时一致，不能只凭一张相似截图验收：

- 信息架构：顶部控件、打乱来源、计时区、统计、设备入口、面板和弹层的顺序与层级一致。
- 控件集合：网站存在的人数、项目、来源、难度、解法、更多、设置等控件，App 不能用静态文字冒充。
- 交互结果：点击、长按、键盘、触摸、返回、刷新、切换项目/人数/来源后的状态迁移一致。
- 模式：`1～4 人`本地模式与`联机`模式均进入同一产品语义，不得在 App 内静默无响应或跳到浏览器代替完成。
- 数据与持久化：session、成绩、罚时、备注、设置、打乱来源和恢复行为遵守同一契约；平台存储 adapter 可以不同。
- 状态反馈：加载、空数据、离线、权限拒绝、连接中、已连接、计时中、DNF、`+2` 和错误状态一致。
- i18n、主题与可访问性：英文/简体中文、深浅主题、字号、焦点、TalkBack/VoiceOver 语义及触摸目标一致。
- 视觉：在相同内容视口下，字体、字号、间距、对齐、图标、颜色 token、断行、响应式断点和弹层位置一致。
- 可读与不遮挡：正文、按钮、打乱、统计、菜单和提示不得被系统状态栏、底部手势区、三栏底栏、软键盘、弹层或其他固定元素遮住；文字不得因裁切、低对比度、错误叠层或不可预期省略而看不清。
- 无溢出：任何支持视口和字号下都不得出现非设计内的横向滚动、控件越出屏幕、弹层被截断、长名称挤压相邻操作或点击区域落在可见视口外。允许滚动的长列表必须有明确滚动容器，并能触达首尾所有项目。
- 内容全量性：项目、来源、比赛、session、统计列、菜单和设置不得抽样验收；网站集合与 App 集合必须由自动化证明完全相等。
- 来源全量性：每个项目在网站可用的真题、随机、手动及其比赛/日期/轮次/组别/难度/案例配置，App 必须逐项相等；不能用“Mobile 当前 provider 支持多少”代替与网站做集合差分。
- 操作全量性：输入、清空、粘贴、提交、刷新、上一条/下一条、禁用原因、校验错误、恢复和持久化都属于功能，不能只比控件标签。
- 行为事实源自动盘点：验收清单必须从当前 Web `/timer` 的可达控件、菜单模型、配置 catalog、状态机与持久化契约生成或逐项差分；禁止由 Mobile 已实现内容反推范围，也禁止只挑常用项目、正常路径或截图可见区域抽样。
- 对抗性复核：每个产品面至少需要一条独立审查线主动寻找“网站可用、App 缺失/无响应/结果不同”的反例；实现者自测通过不能单独把项目标成完成。
- 跨端同源：任一平台的业务修复必须进入 `@cuberoot/app-ui`、`@cuberoot/timer-ui` 或运行时中性的 shared 契约；除权限、BLE transport、安全存储等明确平台边界外，不得新增宿主私有业务实现。

允许的平台差异只有：系统状态栏/导航条、安全区、系统权限面板、原生 BLE transport、系统安全存储、震动/保亮、窗口和系统分享/打印器。任何新增豁免必须写入本文并由目标平台证据证明是必需差异。

## 3. 单一实现边界

```text
core/packages/shared
  计时/统计/打乱/智能魔方协议/状态机/序列化等运行时中性逻辑
             ↑
core/packages/timer-ui
  Web + 五端真实共用的 React UI 与交互原语
             ↑
core/packages/app-ui
  五端唯一 React 产品组合与 capability contracts
             ↑
core/packages/client   core/apps/mobile   core/apps/desktop   core/apps/harmony
Next/Web transport     Capacitor adapters Tauri adapters      ArkTS/ArkWeb adapters
```

固定规则：

- 网站 `/timer` 的当前可见行为是迁移期间的产品事实源，但其 app 私有源码不是可复用 API。
- `app A -> app B` 源码依赖、宿主 deep import `core/packages/client`、复制 `SoloView`/`BattleView`/CSS 到宿主均禁止。
- 多端使用的产品 UI 留在 `@cuberoot/app-ui` 与 `@cuberoot/timer-ui`；稳定的纯逻辑提取到 `@cuberoot/shared` 公开 subpath。
- Next 路由、`nuqs`、SEO、Web Bluetooth 留在 client adapter；Capacitor、Tauri 和 Harmony 的权限、BLE 与安全存储留在各宿主 adapter。
- 不新建第二套账号、timer schema、BLE 协议、多人状态机或视觉 token。
- 不把远程 `/timer`、iframe、系统浏览器跳转或整站 WebView 当作 App 内功能完成证据。
- 不允许“先画出来以后再接”：没有真实事件和状态的元素不得呈现成可操作控件。

## 4. 当前诚实基线

本节是当前功能、共享层和平台证据的统一总账。详细可达 surface ID、43 项项目表、设置/弹层/设备逐项清单继续由 [mobile-timer-zero-omission-audit.md](./mobile-timer-zero-omission-audit.md) 保存；本节只维护当前状态，不复制第二份 43 项明细。

### 4.1 功能/共享层差分总账（2026-09-22）

“同视图”指 Web 与五端是否渲染同一棵产品级 React 视图，不是仅仅导入了同一个按钮、规则函数或 CSS。状态分为 `未开始`、`进行中`、`待真机`、`完成`；任一行未完成时，整体仍为 `NOT COMPLETE`。

| 稳定范围 | Web 当前事实 | `@cuberoot/shared` | `@cuberoot/timer-ui` | Web/App 同视图 | 五端 App 当前状态与主要差异 | 状态 / 下一迁移单元 |
| --- | --- | --- | --- | --- | --- | --- |
| `GAP-001` / `PAR-001/002/015/016` 人数、本地多人、联机 | `/timer` 有 1～4 人和联机五种完整模式；Web 仍使用 `BattleView` / `NetBattleView` | 计时状态机、本地 reducer、原子 round、联机 DTO/鉴权/计分已共享 | 人数、计时、布局、玩家、多人设置/历史及联机大厅/管理/历史已共享；完整宿主页面仍分别编排 | `否` | App 有真实 2/3/4 人和联机流程，但设置、历史、视频、多 BLE、高级房间状态和五平台交互未齐 | `进行中（P0）`；先提取 `LocalBattleView`，再提取 `NetBattleView` |
| `GAP-002` / `PAR-001/003/006` 壳、顶栏、解法 | Web 顶栏含人数、项目、来源、条件控件、解法、更多和设置 | 项目 catalog、能力门禁、222/pyra/skewb 与 333 分步解法核心已共享 | 人数/项目/来源/难度/小项目提示/More 等组件已共享 | `局部` | 333 顶栏完整面板和 Worker host、SQ1/Megaminx 提示及全部条件控件集合仍不等；单人页面编排仍分别存在 | `进行中（P0）`；提取共享单人壳和解法面板 host contract |
| `GAP-003` / `PAR-003/004` 43 项随机语义 | Web 三来源对 43 项均可达；42 项有生成语义，`custom` 为可计时空槽 | 43 项目录、42 项 provider、capability/source identity 已共享 | 项目选择、随机难度、按步数与状态组件已共享 | `局部` | App 已覆盖同一 42 项生成路径和 `custom` 空槽，但尚无完整 Web/App exact-set consumer guard、逐项目 invariant 和五平台矩阵 | `进行中（P0）`；落地 Guard A/B 与全部 43 项 fixture |
| `GAP-004` / `PAR-004/005` 真题来源 | Web 有比赛/日期、搜索、轮组、难度、步数、2×2 类型、最优、出处、进度与异常态 | WCA map、配置、cache identity、17 类状态和打卡规则已共享 | WCA config、难度、步数、出处、进度、重试 UI 已共享 | `局部` | App 已接主要配置；完整组合、真实断网恢复、长列表/键盘和五平台状态仍缺 | `进行中（P0）`；完成 `EventId × source × config` 笛卡尔积测试 |
| `GAP-005` / `PAR-004/008` 手动队列与打乱历史 | Web 是 opaque 多行队列，编辑即重置，顺序循环，左右只回看已显示历史，空槽可计时 | parser、queue、history occurrence 和 attempt snapshot 已共享 | 编辑器、历史前后导航、打乱状态/预览已共享 | `局部` | Android 已有队列/空态证据；进程重启、手指起停、横屏/大字及其余四端仍缺 | `待真机（P0）`；补齐同 fixture 的五端状态矩阵 |
| `GAP-006` / `PAR-009/010/011` session、历史、详情、复盘 | Web 有 session CRUD、筛选、成绩动作、对比、详情和完整复盘 | schema、迁移、统计、历史动作、标签、比较、复盘算法和反馈已共享 | session、成绩行、菜单、筛选/标签、对比、详情、预览、`ReconstructReport` / `SolveRecap` 已共享 | `大部分组件同源，整体历史工作区仍非同视图` | App 已可真实使用上述能力；完整统计入口、全状态视觉与五平台交互仍缺 | `进行中`；将 History/Stats 外壳继续收敛为共享工作区 |
| `GAP-007` / `PAR-009/011` 完整统计 | Web 还有成绩/图表/统计三栏、五图、period/case/跨分组/纪录对比 | 基础 stats、rolling、PB、标签等规则已共享 | 仅紧凑 `TimerStatsPanel` 与 rolling picker 已共享 | `否` | App 缺完整 `StatsModal`、五图、period/case/cross-session/records | `进行中（P0）`；提取完整 `TimerStatsWorkspace` |
| `GAP-008` / `PAR-012` 设置 | 注册表 66 ID，Web 当前消费 65（64 个生产 + 1 个开发态） | 契约、数据操作、排名及已迁移设置单源 | App 64 个当前可见且有真实 effect 的字段已接共享 UI | `局部` | 生产字段已接；fake-cube 开发字段未接，五端完整视觉/交互未验收 | `进行中（P0）` |
| `GAP-009` / `PAR-012` 更多菜单 | canonical registry 12 项 | action/可见/禁用/effect 单源 | More 与 replay 输入/完整报告 UI 已共享 | `局部` | App 已接真实 12/12；全部深层设备/交互矩阵未验收 | `进行中（P0）` |
| `GAP-010` / `PAR-014/015/016` 设备 | Web 有智能魔方、智能计时器、Stackmat 及各自设备流程；智能魔方状态/恢复区已改为共享弹层，Web 仅包环境检测、失败详情与 MAC 输入 | GAN v2/v3/v4、MoYu32、QiYi 协议、MoveClock/状态模型、跨端 `SmartCubeSessionController`、Solo 起表/录制/引导/停表 controller 与复盘 producer 已共享；其他 Web driver 仍需逐项核对 | 智能魔方状态/恢复弹层、扫描设备列表、实况魔方、姿态、自动预备设置已共享；统一设备中心已由 Web/App 消费；2026-10-05 Mobile/Desktop 已接入同源智能计时器/Stackmat 面板、控制层与宿主能力，硬件验收待补 | `智能魔方局部同视图` | Android 已能过滤已知魔方名称并完成当前真机扫描/连接/使用；Desktop 已接实时扫描列表、选择连接、GATT discovery 和多协议路由，Windows GAN v4 由所有者实测可用。App 现可显示设备名、信号、电量、协议、连接/还原状态，并共用重置、状态回读、陀螺仪校准、断开与关闭行为。其他 Desktop 型号、macOS、Harmony 和完整 BLE 压力矩阵未齐 | `进行中（P0）`；复用现有 `TimerDeviceCenter`，补齐智能计时器、Stackmat 和权限状态，平台只注入 transport/permission |
| `GAP-011` / `PAR-010/012/013` 特殊成绩、目标、轮次、分段 | Web 有手动成绩、FMC/MBLD、目标、每日目标、轮次模拟、CFOP/BLD 分段 | 手动成绩/FMC/MBLD 与分段 recorder 已共享 | 手动录入弹层、分段设置/状态已共享 | `局部` | App 已接录入、分段、目标/每日目标及 round/cutoff/time-limit；完整真机矩阵仍缺 | `进行中（P0）`；训练 9 字段均有共享实现与 App consumer，继续其他设置类别及设备矩阵 |
| `GAP-012` / `PAR-013/018/019/020/021` 输入、显示、可访问性、生命周期 | Web 有默认/自定义键位、八向轮盘、全屏、运行隐藏、完整中断和视觉状态 | timer machine、默认 keymap、pointer policy、轮盘动作、持久化 schema 已共享 | `TimingSurface`、`GestureWheel`、toast、overlay 原语已共享 | `局部` | App 已接默认/自定义键盘、触摸/撤销与运行隐藏全 UI；TalkBack/VoiceOver、后台/来电/权限中断及完整视觉矩阵未齐 | `进行中（P1）`；继续补 lifecycle contract，再跑跨端视觉/读屏矩阵 |

### 4.2 状态维度总账

下列维度必须组合验证，不能把每列各测一个样例后宣称整体完成。详细 fixture 值见零遗漏审计第 7 节。

| 维度 | 必须覆盖的当前集合 | 已有单一来源/守卫 | 未关闭条件 |
| --- | --- | --- | --- |
| 模式 | `1/2/3/4/net` | 人数 contract、本地 reducer、联机 contract | Battle/Net 同视图、全部模式设备交互 |
| 项目 | 43 个 `EventId` | shared catalog 与 source capability | 逐项目 UI/保存/统计/预览/设备 invariant |
| 来源与配置 | 真题/随机/手动及比赛、日期、轮组、难度、类型、步数、case | shared source/config/status contracts | Web/App exact-set 报告与完整异常组合 |
| 计时阶段 | idle/holding/ready/inspection/running/stopped，OK/+2/DNF/DNS | shared timer machine 与输入决策 | 全视口、系统中断、多人/设备组合 |
| 数据状态 | 首次空库、已有成绩、损坏/迁移、pending save、离线/cache、loading/empty/error/retry | shared codec/repository contracts | 升级、回滚、杀进程和五端持久化实证 |
| 内容状态 | 长打乱、长比赛/session/备注/玩家名，FMC/MBLD/relay/BLD/trainer | 审计 fixture 清单 | 全部 renderer、换行、滚动与可达性 |
| 语言与主题 | English/简体中文，light/dark/system | 共用 copy/部分 token | 动态切换、最长文案和主题视觉基线 |
| 视口与输入 | 320/360/390/412/768，横竖屏、小窗口，触摸/鼠标/键盘，100%/150%/200% 字号 | 部分 overflow/组件测试 | Web/App 成对截图、遮挡、焦点、TalkBack/VoiceOver |
| 弹层与系统区域 | 项目/来源/比赛/More/设置/成绩/统计/设备/房间，状态栏/安全区/底栏/软键盘 | 共用 overlay 原语和部分 Back contract | 每个弹层的首尾可达、焦点恢复和系统返回 |
| 平台能力 | BLE、权限、安全存储、打印/分享、保亮/震动、生命周期 | capability contracts | 五个平台分别完成真实 adapter 与设备/实体电脑证据 |

### 4.3 五端证据矩阵

源码共用、能构建、能安装、功能可交互、BLE 可用、可签名发布是六个不同层级，不得相互替代。

| 平台 | 同一 `@cuberoot/app-ui` | 原生构建 | 安装/启动 | Timer 交互 | BLE | 签名/发布 | 当前结论 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Android | 是 | Debug/Release 构建链已有证据；本次仅显示名称的 picker Java 编译通过 | OPPO 已多次安装启动 | 单人、部分弹层/设置/打印已有真机证据 | 2026-09-20 扫描/连接/使用由所有者确认；名称-only 列表尚未单独复验，型号级完整证据仍仅 GAN v4 | 正式上传密钥、商店轨道与完整发布矩阵未完成 | `进行中，五端中证据最完整` |
| iOS | 是，与 Android 同一 Capacitor 产品层 | Simulator/Xcode 构建已有证据 | Simulator 与 iPhone 12 Pro Max 有安装记录 | 仅部分布局、启动和旧版本交互 | 旧版本已连接 GAN，但新版停表/姿态与完整状态未复验 | Apple 4.8、正式签名/TestFlight/审核未完成 | `进行中` |
| HarmonyOS NEXT | 是 | Web bundle、ArkTS bridge、unsigned HAP 已构建 | 无设备安装/运行证据 | 无 | ConnectivityKit adapter 有源码，无真机 | 无调试设备 profile、签名与发布 | `仅源码/构建` |
| Windows | 是，与 macOS 同一 Tauri 工程 | 2026-09-22 `tauri build --no-bundle` 成功并产出 release `.exe`；正式 installer 未构建 | 已运行；安装包/升级未验 | 智能魔方入口已有实际交互，完整 Timer 状态矩阵未验 | 2026-09-22 GAN v4 扫描/连接/使用由所有者确认；新设备列表与 GAN v2/v3、MoYu32、QiYi/Tornado 尚未实体复验 | 无签名/安装包发布证据 | `原生构建/运行/BLE 局部实证` |
| macOS | 是 | `.app` 和未签名 DMG 已构建，DMG 已校验 | `.app` 已启动 | 未完成 Timer 状态矩阵 | BLEC adapter 有源码，无实体 GAN 证据 | 未签名、未公证 | `源码/构建/启动，交互未验` |

下一共享层提取顺序固定为：先建立 canonical surface manifest 与 Web/App exact-set guard；再依次收敛完整设置工作区、完整统计工作区、本地多人、联机、设备中心；最后执行全状态视觉、读屏和五平台设备矩阵。每个单元必须先有 Web 与 `@cuberoot/app-ui` 两个真实 consumer，禁止只把代码移动到 package 后就记为完成。

### 4.4 历史基线（2026-08-30 起）

以下 `BASE-*` 保留迁移起点和历史证据；当前状态以 4.1～4.3 与第 5 节 `PAR-*` 为准。

| ID | 已发现差异 | 当前证据 | 状态 |
| --- | --- | --- | --- |
| BASE-01 | 人数选择器已由 `@cuberoot/timer-ui` 共用；五端 App 可进入 `@cuberoot/app-ui` 的真实 2/3/4 人与联机页面，不再只读“1人”或外跳。Web 仍消费自己的 Battle/NetBattle 视图，完整 UI/UX 尚未收敛为同一个 React 视图 | capability guard + App 多人集成测试；五端设备和 Web/App 集合差分仍缺 | `进行中` |
| BASE-02 | 原静态“3×3”已换成 Web/Mobile 共用项目选择器；43 项、二阶选择和重启恢复已在 OPPO 实证，但全项目能力与全视口视觉矩阵未完成 | shared catalog、共用组件、OPPO CDP | `进行中` |
| BASE-03 | 静态“解法”文案已删除；222/pyra/skewb 的完整还原与逐面/V 提示已由 Web/Mobile 共用同一 solver/UI。333 六方法的 mask、阶段、执行、双语标签和可取消调度已迁到 runtime-neutral `@cuberoot/puzzle-solvers/timer-333-step`，Web 分步面板与复盘参考成为真实 consumer；顶栏 StageSolver 现已通过共享 UI/Worker 与 Mobile adapter 接入；六方法 React 面板仍未接 Mobile，SQ1/Megaminx 与 More 独立通用求解器也缺 | small hints 共用 UI；333 package exact golden + 旧 Web 路径 identity migration + stale/cancel/error 回归；Mobile 已有 StageSolver consumer，但六方法面板及真机证据仍缺，整体不完成 | `进行中` |
| BASE-04 | 重复比赛名根因是 Mobile 同时渲染两条来源；上方重复条已删除，打乱下方唯一出处现已收敛为 Web/Mobile 共用 `TimerWcaScrambleSource` | OPPO 重装后只显示一条出处；共享组件与独立对抗审核 | `完成` |
| BASE-05 | 三项来源入口、手动队列、比赛/日期、比赛搜索、国旗、轮次/组别、2×2 配置、WCA 难度/合并/最优、非二阶按步数、随机 3×3-family 难度、完整出处、有限池练习进度与公开打卡已改为 Web/Mobile 共用 UI/纯逻辑；其他项目相关配置和完整异常/平台矩阵仍未关闭 | shared source/editor/WCA/random difficulty/by-steps/provenance/progress/marks；Web/Mobile occurrence、随机难度元数据/答案与保存成功后打卡回归、Web/OPPO 360px 成对实测 | `进行中` |
| BASE-06 | 五端 App 已接真实 2～4 人本地模式和联机模式；但网站与 App 仍分别维护 Battle/Net React 视图，完整 UI、设置、历史、视频、多 BLE 与五平台设备矩阵尚未收敛 | Web `TimerShell`/Battle/Net 对比 `@cuberoot/app-ui` 的 `BattleModes`，并由定向集成测试锁基础流程 | `进行中` |
| BASE-07 | session CRUD/项目关联、7 个 quick action、完整成绩行、快捷菜单/底部操作表、备注、Undo、8 类派生标签及筛选均由 `@cuberoot/shared/timer` 与 `@cuberoot/timer-ui` 单源维护。App 智能魔方成绩通过共用 recorder 落盘 `moves/device/stageSegments`。成绩对比与基础成绩详情也已迁入同一 shared model + timer-ui modal；详情覆盖原始/生效成绩、日期、4 罚时、打乱、CFOP/BLD/MBLD、备注、移组、删除、焦点/Backdrop/Escape/Android Back、窄屏布局及 QTM/QTPS、首动、停顿基础复盘指标，Web 和五端只传持久化与可选重型复盘 slot，旧 Web/App 私有详情已删除。网站当前的 NxN/Clock/Pyraminx/Skewb/SQ1/Megaminx/FTO 预览也已共用同一 dispatcher/renderer；完整动作谱/时间线/三维回放/反馈已于 2026-09-11 收敛为共享 ReconstructReport/SolveRecap；完整统计图表及真机全矩阵仍缺；网站主路径当前没有传入 `onBulkDelete`，不可达的批量删除代码不冒充既有 parity 要求 | shared history action/filter/tag/move/compare/detail/preview/reconstruction metrics 合同；基础指标边界与旧 Web identity、compact/full 单实例、中英文回归通过；App 34 files / 230 tests 与相关 typecheck 通过；Mobile/Desktop/Harmony production build、Capacitor sync、304-task Android assembleDebug 和 OPPO 覆盖安装/字节一致通过，屏幕仍在系统通知层，详情交互待解锁 | `进行中` |
| BASE-08 | 19 个 Timer EventId 已按 shared map 请求精确 WCA 项目；比赛索引/中英本地化/城市检索/日期区间、二阶类型、WCA/最优、完整 3×3-family 难度/合并与 222/pyra/skewb 真题按步数已接共享契约；pyra/skewb/ivy/gear 随机按步数也走同一 Worker host。完整来源元数据、用户可见异常分型、全配置/真机矩阵仍未关闭 | shared map/difficulty adapter、strict competition merge、exact-event pool、68 项 Mobile pool/source 回归、19 项 shared contract、3 项 UI interaction | `进行中（P0）` |
| BASE-09 | shared editor/opaque queue 已接入，支持持久化、顺序循环、跨项目重置与空打乱；Mobile 已直接消费 shared `ScrambleHistory`，上一条/下一条、队尾生成、solve 后前进和左右键/44px 触摸入口共用同一游标。每个已显示 slot 冻结 event/source identity/source snapshot/case/真题 occurrence/availability；普通/date 池、cache、live+2×2 预计算合并也统一按 shared 官方 competition/event/round/group/extra/number slot identity，而非打乱文本。回看重复文本真题后保存不会串 occurrence；context 重置与异步 stale/cancel 已锁。仍缺 OPPO/iOS 真机交互与完整视觉矩阵 | Mobile history 既有 57 项/typecheck/Vite build；occurrence pool 4 files 50/50、重复文本不同 slot、同 slot 重复输送、cache 重启与 boundary fixture | `待真机（P0）` |
| BASE-10 | “手动输入打乱”不是“手动录入成绩”；普通时间、OK/+2/DNF/DNS、FMC、MBLD、打乱和备注现已迁到 Web/Mobile 共用规则与弹层，Mobile More 和 repository 已接入；仍待 OPPO 完整输入/滚动/返回视觉验收 | shared parser/copy/modal、Web 薄 wrapper、Mobile repository 与 80 项定向回归 | `待真机（P0）` |

因此在下列矩阵全部关闭前，任何文档、提交说明或交付消息都不得声称“计时器已一模一样”。

独立审计补充的工作量基线：`@cuberoot/timer-ui` 已覆盖更多共用 React 产品面，但网站私有 Battle/Net、完整统计/设置等仍未全部迁移。迁移必须按 P0“完整共享壳与所有可见控件真实事件”→ P1“统计/设置/数据能力”→ P2“全状态视觉矩阵”推进；当前五端 App 已有真实 2/3/4 人与联机入口，仍不等于与网站 Battle/Net 的全部 UI、设置、历史、视频和设备能力相同。

## 5. 实施与验收矩阵

2026-09-22 增量：Web 与 Installed App 的标准化 move/state 会话已共用 `SmartCubeSessionController`，连接 lease、MoveClock、状态推进与 solved 边沿不再各自实现；Solo 模式继续共用 `SmartCubeSoloTimerController`，统一 armed 首转起表、首转及恢复动作录制、打乱完成预备、权威状态同步和 solved 停表顺序。同日智能魔方设备名、电量、协议、连接/还原状态及重置、状态回读、陀螺仪校准、断开交互收敛到 `TimerSmartCubeDeviceModal`，Web 与 Installed App 均为真实 consumer；Web 仍保留浏览器环境检测、失败详情与 MAC 输入，平台仍分别持有发现、权限、GATT、重连策略、比赛断连和多人路由。智能计时器、Stackmat、完整权限矩阵和更多型号真机证据仍未完成。2026-09-11 的完整复盘和实时魔方同源结论继续有效。以下表项区分源码/自动化与真机验收；早期证据日志保留其历史含义，不得由共享组件存在推断智能魔方所有型号和模式已完成。

状态只允许：`未开始`、`进行中`、`待独立审核`、`待真机`、`完成`、`平台豁免`。

| ID | 产品面 | 单一来源目标 | 自动化验收 | 设备验收 | 状态 |
| --- | --- | --- | --- | --- | --- |
| PAR-001 | 顶栏人数控件 | `@cuberoot/timer-ui` 共用组件；宿主只提供模式状态/路由 adapter | Web 与 App 都可交互；App capability guard 锁定 1/2/3/4/net 都进入本地产品面 | 五平台逐项切换、活动期禁切与返回恢复 | `进行中` |
| PAR-002 | 1～4 人与联机模式宿主 | 共享规则与最终共用 React 视图；禁止长期保留 Web `BattleView/NetBattleView` 与 App `BattleModes` 两套产品 UI | App 2/3/4/net、create room、同步倒计时与下一轮集成测试已通过；仍需 Web/App surface 集合差分和同一视图迁移 | Android、iOS、HarmonyOS NEXT、Windows、macOS 各模式完整 smoke | `进行中` |
| PAR-003 | 项目选择器 | 43 项目录、分组、ID bridge 来自 `@cuberoot/shared/timer`；弹层来自 `@cuberoot/timer-ui` | 目录全等、选择/恢复、来源兼容与无 333 fallback 测试 | 窄屏弹层、滚动、逐项选择 | `进行中` |
| PAR-004 | 打乱来源入口 | 共用来源控件与 schema；平台只注入 fetch/cache adapter | 自动从 Web 事实源生成 `43 项 × 真题/随机/手动 × 配置` 集合差分；任何 App-only disabled 或缺入口直接失败 | 逐项目切换、输入、配置、重启恢复；二阶真题和手动输入列为首批 P0 反例 | `进行中` |
| PAR-005 | 真题配置与出处 | 共用比赛/日期/轮组/难度交互；单条出处只显示一次 | 缓存、空池、回退、出处 fixture | Brockport Bolt 等真题实测 | `进行中` |
| PAR-006 | 解法、难度和提示 | 共用可见控件及展开状态，不保留静态占位 | 222/pyra/skewb 多题逐公式迁移 fixture、空/错误/stale/运行态与支持边界；333 六方法引擎 exact golden、Web identity migration、调度 cancel/stale/error 已锁，StageSolver 共享 UI、Worker/表 adapter 已接入；仍缺六方法 Mobile React consumer；SQ1/Mega/Trainer/general solver 尚需各自矩阵 | 320/340px 点击、键盘展开、收起、纵向可达、无横向溢出；仍待 OPPO/iOS | `进行中` |
| PAR-007 | 计时 Surface | 已有 `TimingSurface`/`SegmentTime` 继续作为唯一组件 | phase、检查、`+2`、DNF、pointer fixture；Installed App 的 Surface 不得 flex 缩到固有内容高度以下，防止数字裁切或后续内容遮挡 | OPPO 中文竖屏 idle 数字边界已验；仍待触摸长按、运行/检查/停止、横屏/大字、旋转/中断和其余平台 | `进行中` |
| PAR-008 | 打乱文本与魔方图 | `@cuberoot/timer-ui/TimerCubePreview` 为 Web/五端唯一 dispatcher；显示开关和 2D/3D 控件、默认、归一化与持久化也共享；单人/联网使用独立 `TimingSurface.cornerSlot`，宿主只控制响应式外框 | renderer identity、333/pyra 分派、SQ1/Mega SVG、invalid fail-closed/recovery、2D/3D rebuild、设置交互/迁移/持久化、联网 consumer 与生产 chunk 测试 | OPPO 已安装准确 APK，但仍在通知层；横竖屏、拖动不误触、动态字号、全部支持项目与显示设置仍待完整矩阵 | `进行中` |
| PAR-009 | 左下统计与成绩历史 | shared timer schema/stats；紧凑统计、成绩行、快捷菜单/底部操作表、注释编辑、Undo toast、筛选、成绩对比、基础成绩详情及网站当前打乱预览已由 Web 与五端共用；bulk 当前不可达；完整复盘已共用 ReconstructReport，完整统计继续提取共用 | 紧凑 current/best/rolling、Mobile 持久化、行 DOM/七项动作/焦点/视口/Undo/tag/filter/compare/detail/preview 单源回归通过；详情的异常 partial/倒序/超总时长/NaN 分段和 BLD memo 均 fail closed，App 智能魔方新成绩也已共用 move/stage producer | 本轮新 APK 与解锁后的详情、GAN、标签、TalkBack、多视口真机证据待补；iOS 和其余三端全状态矩阵仍待验 | `进行中` |
| PAR-010 | session、PB、目标、轮次 | shared 数据契约与共用 UI | 持久化/迁移/边界测试 | 进程重启恢复 | `进行中` |
| PAR-011 | 统计/图表/复盘面板 | 完整 ReconstructReport、SolveRecap、PlaybackPanel、时间线、动作谱、方法分析与反馈已迁入 timer-ui，纯算法/姿态进 shared，3D 进既有 puzzle-render-core；完整 StatsModal/五图仍待迁移 | 468 条分析测试、32 条组件/守卫、4 条完整真值通过；Mobile 生产 bundle 导入全部四条并逐条打开 WebGL 与报告，无页面异常/390px 溢出；App 两次连续还原与详情关闭重开集成通过 | iPhone 实际动作/姿态、新记录完整回放及五平台矩阵仍待验，不将导入样本算作 BLE 实拧 | `进行中` |
| PAR-012 | 更多菜单和设置 | 菜单模型、复盘与共用设置控件单源；宿主注入平台动作 | More 12/12、设置 64/65 consumer 有真实 effect；只缺 fake-cube 开发项，完整设备 parity 未验收 | 局部浏览器及既有 OPPO 证据不替代五端全矩阵 | `进行中` |
| PAR-013 | 键盘、触摸、检查和系统中断 | shared timer machine + `input-contract`；轮盘 React UI/DOM pointer lifecycle/CSS 走 `@cuberoot/timer-ui`；平台只分类目标并执行纯决策命令 | action/default/rebind/digit precedence、modal/input/running priority、八向 action/enabled map、mouse/touch slop/dead-zone、轮盘 DOM/disabled/highlight/cancel exact golden；Web identity migration | Mobile 已接共用轮盘、自定义键盘决策与任意键停表；OPPO 来电/锁屏/切后台仍待验 | `进行中` |
| PAR-014 | 智能魔方 | GAN v2/v3/v4、MoYu32、QiYi 协议与复盘 producer 进入 shared/app-ui；Web/App 共用 `SmartCubeSessionController` 管理 MoveClock、权威状态、solved 边沿和连接 lease，共用 `SmartCubeSoloTimerController` 管理 Solo 起表、录制、打乱引导和停表顺序，并共用 `TimerSmartCubeDeviceModal` 展示设备名、电量、协议、连接/还原状态及恢复操作；宿主只保留 discovery/permission/GATT/MAC/重连、比赛断连、多人路由及训练投影；LiveCubeState/SimCubeView 共用 | 会话 controller 覆盖 move 先推进后通知、设备时间戳、state resync 单次完成、reset 不制造完成事件和旧 lease 失效；Solo controller 覆盖 armed 首转先起表再录制、`futureHistory` 仅在运行中补录且不制造预备/广播、权威 sync 不制造完成边沿、上下文切换隔离及运行中关闭门禁后仍可 solved 停表。Web 重连/首次握手/小程序桥接及 App native bridge 均接入共享链路；App 的 cube arm 现与 Web 同走 `arm-from-cube`，无检查时直接进入 `ready`。共享设备弹层另有 Web/App consumer 守卫、状态/恢复交互、焦点、遮罩/Escape、忙碌关闭保护和 Android Back 回归；Android picker 前缀过滤已有自动化，2026-09-20 起仅显示设备名，地址只用于内部去重/连接 | Android 当前真机扫描、连接和使用已由所有者确认；本轮未构建 APK、未新增型号证据，所以型号级完成仍只认 GAN v4。iOS 新版停表/姿态、多品牌、完整诊断、自动重连和五平台权限/后台矩阵仍未完成 | `进行中` |
| PAR-015 | 多人智能魔方与本地 Battle | `@cuberoot/shared/timer` 的 reducer/`LocalBattleRound` 与模式 capability 是规则来源；App `LocalBattleMode` 已真实消费 reducer，Web 已消费部分共享规则与 round codec，但两端 React 视图尚未合一 | App 2/3/4 人、事件切换、同题分组、计时、罚时、并列/下一轮与 stale/failure reducer fixture；Web/App 共用本地仅 `333`、联机 `333/333oh` 的 BLE 门禁；历史/repository、完整设置、Web/App 同视图和设备矩阵仍缺 | 触摸、横竖屏、五平台与共享/四路真实 BLE 组合 | `进行中` |
| PAR-016 | 联机房间 | DTO、13 项白名单、计分/同步/统计、runtime decoder、admission gate 与注入式 HTTP client 已进入 `@cuberoot/shared/timer`；App `NetBattleMode` 已接创建/加入/恢复/房间/计时 UI，三个宿主都注入同一 client/session contract；Web `NetBattleView` 仍须与其收敛为同一 React 视图 | capability 安全矩阵及 App create room、同步倒计时、settled round 交互已有定向回归；真实 PostgreSQL 并发、版本化 staged rollout、完整 Web/App surface equality 尚缺 | 两设备真实房间、邀请/后台恢复、视频/权限和五平台完整状态 | `进行中` |
| PAR-017 | 登录、在线足迹与同步提示 | 登录入口进入「我的」，复用唯一账号与票据契约；登录不伪装成绩已同步 | auth 与未同步文案测试 | 第一方原页登录与第三方系统浏览器回跳 | `进行中` |
| PAR-018 | 中英文、主题与 token | 共用 copy key/组件；禁止 inline 语言分叉与第二套色值 | en/zh key、主题截图、token 守卫 | 系统主题/字体切换 | `未开始` |
| PAR-019 | TalkBack/VoiceOver 与键盘焦点 | 共用语义结构；平台读屏验证 | axe/role/name/焦点测试 | TalkBack + VoiceOver | `未开始` |
| PAR-020 | 响应式、无遮挡、无溢出与视觉回归 | 共用 CSS/token；同视口截图基线；固定层、安全区、软键盘与锚定弹层必须进入布局合同 | 320/360/390/412/768、横竖屏、200% 字号、键盘开闭截图 diff + overflow/可见性断言 | OPPO 与 iOS 逐状态截图；确认内容不被状态栏、手势区、底栏、键盘、菜单或对话框遮住 | `进行中` |
| PAR-021 | 离线、升级和旧数据 | shared schema + Mobile repository adapter | 冷离线、迁移、回滚 fixture | 杀进程/升级安装 | `进行中` |
| PAR-022 | 重复实现守卫 | package 边界 + 精确重复/假控件 ratchet | 已有架构边界测试；App capability guard 要求 1/2/3/4/net 都进入真实本地模式并拒绝浏览器 fallback、Stackmat 占位和无 adapter 的麦克风入口；完整 Web 可达集合和 Battle/Net React 视图重复守卫仍缺 | 不适用 | `进行中` |

### 5.1 项目选择不能只验菜单

网站当前 43 个 `EventId` 必须全部来自 `TIMER_EVENT_PICKER_GROUPS`，Web、Android、iOS 禁止再维护第二份名单。PAR-003 只有以下九栏全部完成后才可关闭：

| 子项 | 完成条件 | 当前状态 |
| --- | --- | --- |
| 2026-09-01 | 历史自动标签从 Web 私有实现收敛到 `@cuberoot/shared/timer/history-tags`，统一 8 类 ID/双语/顺序/toggle/PB/ao/MBLD 规则；Web 与五端共用 `TimerHistoryTagBadges/Filter`，窄屏由组件自身折叠 `2 +N`、宽屏全显，匹配数为 polite live status。Client 定向 21/21、App UI 全集 222/222、shared/timer-ui/app-ui/client typecheck、Mobile/Desktop/Harmony Web build、Harmony unsigned HAP、iOS Simulator 编译与 Android `assembleDebug` 通过；8,788,904-byte APK SHA-256 `20d7047529134cd9577706ef3389ef386d32029355ffd0ac2073a44eb0298bda` 已覆盖安装到 OPPO `PFDM00`，回读 `base.apk` 字节一致 | 关闭 tag 数据源/UI 缺失、Web/App 双实现、ao 厘秒漂移、MBLD 伪 ao 标签、窄屏宿主重复分支和隐藏标签无完整读屏名的代码缺口。锁屏期间不记新 UI/TalkBack 为已验；App 智能魔方 `moves/stageSegments` producer 、bulk/compare 和完整历史面板仍待完成，整体继续 `ACTIVE — NOT COMPLETE` |
| UI / catalog | 43 项、顺序、分组、双语名、图标、焦点、Escape、点外关闭完全共用 | `进行中` |
| active state | 当前项目写入 shared `TimerStoreSettings.event`，重启恢复 | `进行中` |
| scramble correctness | 每个开放项目都有明确 provider；不支持必须显式失败，严禁 unknown/失败回退三阶 | `进行中` |
| history / stats isolation | 新增、修改、删除、统计只操作当前项目 bucket；切换不串数据 | `进行中` |
| attempt snapshot | 开始时冻结 `event + scramble`，停表后即使 UI 状态变化也写入同一上下文 | `进行中` |
| real/source config | 真题、随机、手动及比赛/日期/轮组/难度按项目能力与网站一致 | `未开始` |
| preview / notation | NxN 尺寸与异形项目 renderer/记号正确，不把所有项目画成三阶 | `进行中` |
| event-specific modes | BLD memo、MBLD、relay、trainer case、target/round/rank 等项目语义一致 | BLD memo 与 CFOP 分段已共享接线并通过自动化，其他模式及设备矩阵仍缺，故 `进行中` |
| device gating | 智能魔方只在共享 capability 允许时自动预备/停表，非兼容项目不得误触发；Solo、本地、联机三套矩阵已合入 shared 并遍历全部 43 项，仍待五端实体设备验证 | `进行中` |

核心防假功能测试必须遍历全部 43 项：选择项目后 resolver 收到同一 `EventId`，生成的哨兵打乱与保存的 `solve.event`/`solve.scramble` 一致，历史与统计只读该项目 bucket；异步旧项目结果不得覆盖新项目。仅截图显示菜单或只验证 3×3/2×2 样例均不算完成。

2026-08-30 当前能力基线必须如实保留：目录为 43/43；随机来源真正可生成 42 项（21 个 cubing provider、shared `222`、8 个 trainer provider、8 个 compound provider、Gear/Ivy 两个 shared provider，以及复用既有 `cstimer_module` 的 Kilominx/Master Pyraminx 两个 Worker provider）。`custom` 按 canonical 契约只走手动/空槽，不得伪造随机题。当前 129 个 `项目 × 来源` 格均有明确路由语义：127 格进入真题池、本地 provider 或手动队列，`custom` 的 Real/Random 两格进入网站同款的 ready 空槽并可计时；这不等于存在第 43 个随机生成器。在所有 preview/notation、case metadata、来源配置与真机逐状态等价前，PAR-003/004 仍不能关闭。二阶随机 11 类、真题 10 类及按步数已迁到 shared catalog/predicate/Worker；222/pyra/skewb 解法提示已共用，333/SQ1/Megaminx/Trainer/general solver 仍未等价。

### 5.2 打乱来源必须按网站逐项目做集合差分

禁止再维护一张“Mobile 支持项目”清单然后据此宣布完成。验收程序必须从网站 `/timer` 当前 registry/config 读取事实，生成并锁定下列矩阵：

| 维度 | 必须相等的内容 |
| --- | --- |
| 来源入口 | 每个 `EventId` 是否显示真题、随机、手动，以及默认来源 |
| 真题 | WCA event spelling、比赛池、比赛/日期/轮次/组别/难度选择、出处、空池、加载、错误、缓存和刷新 |
| 随机 | provider、记号、长度/难度/case 配置、生成中、失败和取消旧请求 |
| 手动 | 输入框、粘贴、是否校验、空值、清空方式、是否需要提交、刷新/历史、项目切换和重启恢复；必须与网站事实逐项相等，不能擅自增加“更合理”的校验或按钮 |
| 保存 | 开始时冻结的 `event + source + source config + scramble` 与最终 solve 完全一致，不串项目或来源 |

二阶真题与手动输入是当前已知的最低反例，修复它们只表示矩阵前两处差异关闭，不代表来源 parity 完成。测试必须遍历网站 registry 的全部项目和来源；网站新增来源或配置后，CI 应因集合不等立即失败，迫使 Mobile 同步或记录经所有者批准的平台豁免。

打印/PDF 同样属于完整功能矩阵：Web `more.print` 的内容、顺序、语言与打印样式必须成为单一事实源，五端只实现各自系统打印/分享 transport。中英文 PDF 都由 `core/packages/client/scripts/render-mobile-timer-pdfs.cjs` 从 `@cuberoot/shared/timer` + `@cuberoot/timer-ui` 的同一文档源生成，不维护第二套英文模板。验收至少包含中文 PDF 与英文 PDF 各一份，经真实 PDF 渲染检查确认无裁切、遮挡、溢出、乱码或缺页；只提供中文、只打开网站或另写宿主模板均不算完成。

2026-08-31 当前状态：打印报告 DOM、双语 copy、摘要/完整成绩表、来源与特殊成绩格式、按需快照生命周期均已进入 `@cuberoot/timer-ui` / `@cuberoot/shared/timer`，Web 与五端共用产品层消费同一组件；Android 只保留 `PrintManager + WebView.createPrintDocumentAdapter` transport，iOS 只保留 `UIPrintInteractionController + viewPrintFormatter` transport，Desktop/Harmony 仍需分别验收实际系统打印结果。当前输出目录中的中文、英文 A4 PDF 均为 7 页，已逐页检查宽度、长文本换行、嵌入字体、裁切、遮挡、溢出、乱码和缺页。OPPO Reno7 Pro 5G 已从共用 More 菜单打开 ColorOS 系统打印预览，中文报告可见；取消后返回 App，打印 portal 与 body class 均清理为零。iOS 同一 Mobile build 已由 Xcode 26.6 / iOS 26.5 Simulator SDK 编译成功，并安装启动于 iPhone 17 模拟器；iOS 原生打印面板、取消/完成与真机保存/输出仍待实证。因此只有 Android 设备打印链路已实证；其余四端仍待运行验收，整个 Timer 继续 `NOT COMPLETE`。

网站当前有 19 个 Timer `EventId` 映射到 17 个真实 WCA scramble `event_id`；映射必须来自 shared 单一表，Mobile 不得再维护名单。生产页另有一个必须如实登记的边界：来源为“真题”但当前项目没有 WCA 映射时，Web 保留“真题”选中并落到该项目自己的本地随机 provider；这不是 mapped 真题请求失败时的网络降级。Mobile 在完全一致阶段须复现同一来源解析：无映射只允许同 `EventId` provider，绝不能回退 333；有映射但真题加载失败则显示加载/错误，不得用随机题冒充真题。

#### 网站手动来源的精确基线（2026-08-30）

这里的“手动输入”是打乱队列，不是成绩手动录入。实现和审核不得凭常见产品习惯补功能，当前网站契约为：

1. 来源下拉第三项是“手动输入”；原文 textarea 立即持久化，没有提交按钮、独立清空按钮或 placeholder，删空文本即清空。
2. 同一份原文队列跨全部 43 个项目共享；每个非空行只做首尾 trim，随后作为 opaque 文本使用，不做项目记号或合法性校验。
3. 改动内容立即重置游标与打乱历史，从第一条显示；“下一打乱”和完成一把依次消费，到末尾循环。
4. 左右键只浏览已经显示过的打乱历史，不额外消费队列。
5. 刷新后原文仍在，但来源按网站设置加载规则强制回 WCA 真题；切项目继续使用同一队列。
6. 空队列显示“在上方「打乱来源」粘贴打乱,每行一条”。网站当前仍允许以空打乱开始和保存成绩；Mobile 若禁止开始就是行为差异，不能以“更安全”解释为一致。
7. 开始时必须冻结 `event + scramble`；哪怕计时中编辑队列或切换 UI 状态，保存也不能串到新上下文。
8. SQ1 等展示 adapter 可以无法渲染非法 opaque 文本，但存储的原文与成绩打乱不得被静默改写。

该基线来自网站源码与生产页面的来源切换、textarea 属性和空态实测；后续网站若改变，集合差分与本文必须同步更新。

### 5.3 对抗性审核门槛

任何“完整复刻”“完全一致”“全部做完”的结论必须同时具备：

1. 一份由源码/运行页面生成的 Web 可达功能清单，不能只靠人工记忆。
2. 至少两个独立 agent 审核：一人验证实现，一人专门寻找反例；审查者不得只重复实现者的测试样例。
3. 自动化集合差分为零、全状态截图/交互证据齐全，并由 OPPO Android 与 iOS 各自真机/模拟器验证。
4. 审核发现任一遗漏时，先把遗漏登记为 P0/P1 和失败 fixture，再修代码；不得仅口头补充。
5. 汇报必须同时给“已完成”和“仍缺”数量；不得用 43 项菜单、38 个 provider 或单张相似截图代表整体完成。

## 6. 每个工作包的完成证据

每项从“进行中”改为“完成”前必须记录：

1. 共享入口和两个真实消费者的源码位置。
2. Web、`@cuberoot/app-ui` 与受影响宿主的相关 typecheck/test/build 命令及通过结果。
3. 网站移动视口与 App 相同状态截图；视觉任务需保存可重复截图条件。
4. 所有可见控件的实际点击/键盘/返回结果，不以静态截图代替。
5. Android OPPO Reno7 Pro 5G 的 ADB 证据只算 Android；iOS、HarmonyOS NEXT、Windows 和 macOS 另记各自安装、启动和交互证据。
6. 涉及 BLE 时每个目标平台分别追加 GAN 16 UI 证据；模拟器、桌面本机构建或 unsigned HAP 不替代真实 BLE。
7. 独立 agent 的重复实现、跨包边界、假控件和遗漏状态审计结论。

### 6.1 UI/UX 不遮挡与无溢出硬门槛

以下任一失败都会阻止对应功能和整体 parity 标记“完成”，不得以“主要功能能用”豁免：

1. 视口覆盖：至少验证 320、360、390、412、768 CSS px；Android/iOS/HarmonyOS 设备补充竖屏、横屏、显示大小/字体放大和系统手势导航，Windows/macOS 补充小窗口、缩放与系统大字。
2. 固定层覆盖：系统状态栏、刘海/挖孔、安全区、底部三栏、toast、更多菜单、modal、软键盘出现时，当前焦点、主要动作和最后一行内容仍可见且可触达。
3. 长内容：43 项项目菜单、最长中英文项目名、长比赛名、长打乱、长备注、错误文案与登录 provider 全量渲染；不能只测短样例。
4. 弹层：锚定菜单必须做视口 clamp；首尾项目均能滚动到并点击；关闭后焦点返回触发器；不得越过可见左右边缘或藏在底栏后。
5. 溢出断言：`documentElement.scrollWidth <= clientWidth`；关键控件 `getBoundingClientRect()` 落在可见区域；滚动容器首尾可达；截图没有裁切、重叠、低对比度或意外省略。
6. 键盘与读屏：邮箱、手机、搜索、备注等输入框聚焦后不得被软键盘遮住；TalkBack/VoiceOver 焦点顺序与视觉顺序一致，触摸目标不因缩放重叠。
7. 对照方式：必须成对运行当前 Web 与当前 App，并固定相同的 CSS 视口/DPR、缩放/系统字号、语言、主题、项目、人数、来源、持久化设置、数据 fixture、计时阶段、弹层和键盘状态；每对同时保存截图、关键 DOM 边界、computed style 与点击结果。只检查 App 自身“不溢出/同一行/有颜色”只能算 App 回归证据，不能据此判断与 Web 一致；单张首页截图也不能代表菜单、加载、错误、空态、计时中或键盘态。
8. 打乱公式的等宽字体与加宽 `word-spacing` 只能作用于公式节点；比赛出处、国旗、项目、轮组、题号和状态标签必须使用共享界面字体并显式恢复正常字距。验收须读取子节点 computed style 和逐词 Range 边界，不能只看整行未溢出。

## 7. 固定审核清单

独立审核至少检查：

- `@cuberoot/app-ui` 或任一宿主是否 import/复制了 `core/packages/client` 私有源码，或出现 app→app import。
- Web 与五端 App 是否还存在相同名字但不同实现的计时 UI、状态机或 CSS。
- 所有看起来可点击的元素是否是真 `<button>`、`select`、链接或具备完整键盘语义的控件。
- App 是否用“即将推出”、无响应、浏览器跳转或静态占位冒充网站已有能力。
- 网站新增/删除 `/timer` 控件时，是否同步更新本矩阵和跨端截图/交互测试。
- 平台豁免是否确属系统能力差异，而不是为了省实现成本。

## 8. 历史证据日志

2026 年按日期交付记录与逐条证据表见 [history/mobile-timer-parity-log-2026.md](history/mobile-timer-parity-log-2026.md)。
