# CubeRoot 五端 App 立项规划、选型与预算（历史归档）

状态：`HISTORICAL`。原位于 [mobile-app-roadmap.md](../mobile-app-roadmap.md) 第 1–22 节，完整保留立项阶段的竞品调研、技术路线选型、成本预算、上架策略与决策检查表；当前各平台进度与验收入口以[路线图](../mobile-app-roadmap.md)为准。

## 1. 先说结论

CubeRoot 最适合的路线不是把 App 启动运行时整体改成远程网站 WebView，也不是为五个平台各写一遍，而是：一个共享 React 产品层负责完整四栏体验，网站继续提供 canonical Tools/Account 页面，每个平台只有薄宿主和系统能力 adapter。

1. 网站继续负责完整内容、SEO、后台、长文和重型工具。
2. Android/iOS 继续使用同一个 React + Vite + Capacitor 宿主；不迁移或重写已经成立的移动端工程。
3. HarmonyOS NEXT 使用 ArkTS + ArkWeb 薄宿主，Windows/macOS 使用同一个 Tauri 桌面宿主；三者消费同一 React App 和共享包。
4. 从现有网站提取计时、训练、公式、同步和智能魔方协议中的纯逻辑，网站和五端共用。
5. 五个平台只分别实现必须原生化的能力：BLE、权限、安全存储、通知、震动、保亮、深链、分享、文件和生命周期。
6. 公式、统计、比赛、公告等内容继续由现有 API/静态数据提供；这些内容更新后无需重新上架。
7. 只有打包进 App 的界面、宿主或原生代码发生变化时，才构建对应平台新版本并经过其发布流程。

推荐首发范围：

- 本地优先的计时器、打乱和训练记录。
- 原生智能魔方连接。
- 公式训练和离线缓存。
- 登录、同步、语言、主题、深链和分享。
- 少量真正适合手机的 WCA/比赛提醒。

首发暂不原生重写（仍可从“工具”进入网站唯一页面）：

- 管理后台和内容编辑器。
- 大型统计图表和低频 WCA 数据页。
- 数学、百科、规则等长文全集。
- 重型视频复盘、超大 WASM 求解器和小众工具全集。
- 任何只为“App 看起来功能多”而复制的网页。

## 2. 项目目标和非目标

### 2.1 目标

- 从现在起按 Android、iOS、HarmonyOS NEXT、Windows、macOS 五端一次设计和追踪，不把后三端留作模糊的远期可能性。
- Android/iOS 共用 Capacitor Mobile；Windows/macOS 共用 Tauri Desktop；HarmonyOS 只增加 ArkWeb 薄宿主。
- 五端共用同一业务、React 产品层、账号、数据、对战和智能魔方协议，不从任一 app 复制到另一 app。
- 网站内容更新时，App 尽量自动读取新内容，不要求同步改两份。
- App 离线时仍能计时、查看已缓存公式、训练和保存记录。
- iOS 用户能直接连接智能魔方，不再依赖 Bluefy。
- 支持英文和简体中文，并允许在商店支持的国家和地区尽量广泛分发。
- 发布、签名、测试、上传和商店资料逐步自动化。
- 保持 API 向后兼容，允许旧版 App 在用户未及时升级时继续工作。

### 2.2 非目标

- 不用“先做一个删减版，以后再补”降低已纳入合同的三栏或 `/timer` 完整度。
- 不维护 React Web、Android、iOS、HarmonyOS、Windows、macOS 六套业务 UI。
- 不把远程网站 URL 当成 App 的主要运行代码。
- 不在没有实体设备验证的情况下承诺支持某个智能魔方型号。
- 不把“中国大陆 Android 全渠道分发”误认为勾选一个国家即可完成。
- 不以绕过审核为目的伪报应用类别、数据用途或账号类型。

## 3. CubeRoot 现状审计

### 3.1 已经可以复用的基础

当前仓库已经具备：

- Next.js 网站和统一的中英文语言边界。
- `manifest.json`、192/512 图标、maskable 图标和 standalone 显示模式。
- 移动端安全区和窄屏适配基础。
- 现有 Hono API、账号系统、WCA OAuth、内容数据库和静态统计数据。
- 计时器、打乱、训练、模拟器以及大量智能魔方协议实现。
- GAN、Giiker、GoCube、MoYu、QiYi 等设备协议和合成测试基础。
- 完整的账号注销后端清理清单。
- GitHub Actions、Next 部署和后端迁移管道，可继续扩展移动端构建。

### 3.2 不能直接当作移动 App 的部分

- 当前 `sw.js` 是清除旧 Service Worker 的 kill-switch，不是真正离线缓存实现。
- Web 智能魔方入口依赖 Web Bluetooth；已安装 Android/iOS 使用原生 BLE adapter，不能把浏览器限制套用到原生 App。
- 当前 Next.js App Router 包含服务端路由、动态页面、代理和构建期行为，不能直接假设能导出成一个完整静态目录给 Capacitor。
- 部分求解器依赖 COOP/COEP、Worker、WASM 和大资源，不能直接全量搬入移动壳。
- 页面组件中可能含 Next 路由、服务端组件、浏览器 API 和网站布局依赖，需要先区分“纯逻辑”和“网站专属 UI”。

### 3.3 对架构的直接影响

该决策已落实为独立 Mobile/Desktop/Harmony 宿主和共享 app-ui；不修改 Next 配置强行静态导出整站。复用应发生在以下层级：

- 数据结构、校验、算法和状态机。
- 计时器核心、训练调度和智能魔方协议解析。
- API client、认证模型和同步规则。
- 不依赖 Next 的轻量 React 组件。
- 设计 token、图标和双语文案资源。

以下内容保留平台实现：

- Next 路由、SEO 和服务端渲染属于网站。
- Capacitor 导航、原生桥、权限和离线数据库属于 App。
- BLE 扫描连接由 Android/iOS 原生层负责；协议解析尽量共用 TypeScript。

## 4. 同行通常怎么做

成熟产品通常不是把网站完整复刻到手机，而是共享账号、数据和后端，再为移动场景挑选高频工作流、离线能力和系统能力。

本节是 App 总体信息架构的行业背景，不得覆盖仓库所有者后来明确提出的 `/timer` 完整一致合同：计时器的数据与 UI/UX parity 同为硬门槛，不能再用“移动端聚焦”删减网站已有计时功能。工具和“我的”继续通过网站唯一 surface 避免复制。

| 产品 | 移动端重点 | 对 CubeRoot 的启发 | 官方资料 |
|---|---|---|---|
| GitHub | 通知、收件箱、评审和移动工作流与网站同步 | App 聚焦随手处理，不必搬完整开发后台 | [GitHub 通知设置](https://docs.github.com/en/subscriptions-and-notifications/get-started/configuring-notifications) |
| Notion | 共享同一工作区和数据，但移动端承认部分桌面能力有限；按页面提供离线使用 | 共享数据源，明确哪些页面适合离线，不假装移动端与桌面完全相同 | [Notion 移动端](https://www.notion.com/help/notion-for-mobile)、[离线页面](https://www.notion.com/help/use-pages-offline) |
| Linear | 手机端聚焦查看、更新、创建和通知，复杂管理仍更适合桌面 | CubeRoot App 应优先计时、训练、连接和提醒 | [Linear 移动端](https://linear.app/docs/get-the-app) |
| Steam | 手机端强化登录确认、商店、聊天和通知等原生场景 | App 可以承担系统通知和认证辅助，而非复刻全部 PC 能力 | [Steam Mobile](https://store.steampowered.com/mobile/?l=english&show=steamapp) |
| ChatGPT | 在手机上强化语音、相机、屏幕分享等设备能力 | 原生 App 的价值应来自 BLE、相机、震动和系统集成 | [ChatGPT 语音模式](https://help.openai.com/en/articles/20001274) |
| Spotify | 账号和内容云端共享，移动端对下载内容提供离线播放 | 训练素材和公式可选择性下载，不能把所有数据无条件缓存 | [Spotify 离线使用](https://support.spotify.com/us/article/listen-offline/) |

可复用的行业规律：

1. 一个账号和一个后端，而不是网站账号与 App 账号分裂。
2. 默认产品面先共享账号和数据；已明确列入 parity 合同的 `/timer` 则必须同时达到完整功能与 UI/UX 一致。
3. 手机端围绕高频动作和硬件能力设计。
4. 离线是明确选择和状态，不是“缓存应该碰巧能用”。
5. 管理、长文和重型操作可以留在网站。
6. App 能链接回网站，但核心体验不能只是一个网站浏览器。

## 5. 技术路线选择

### 5.1 方案比较

| 方案 | 现有代码复用 | 原生 BLE | iOS | 长期维护 | 审核风险 | 结论 |
|---|---:|---:|---:|---:|---:|---|
| 纯 PWA | 高 | Android 部分可用，iOS 不可用 | 无商店级原生能力 | 最低 | 无 App Store 产品 | 保留为网站增强，不是最终 App |
| 纯 WebView / 启动即远程 URL 整站套壳 | 很高 | 需要额外桥接 | 可做 | 表面低、实际易碎 | Apple 4.2 风险高 | 不作为正式路线；不否定三栏内受控的工具/Account 在线 surface |
| Android TWA | 很高 | 仍受 Web 能力限制 | 不支持 | 低 | Android 可行但价值有限 | 不选 |
| React Native / Expo | 中低 | 可用 | 可用 | 中 | 低 | 会重写较多 DOM/CSS 组件 |
| Flutter | 低 | 可用 | 可用 | 高 | 低 | 对本项目复用率太低 |
| 原生 Kotlin + Swift | 最低 | 最强 | 最强 | 最高 | 低 | 团队规模不合适 |
| React + Vite + Capacitor | 高 | 通过插件或自有桥可用 | 可用 | 较低 | 低到中 | Android/iOS 既定宿主 |
| 共享 React + Tauri Desktop | 高 | 通过插件或自有桥可用 | 不用于本项目 iOS | 较低 | 低到中 | Windows/macOS 共用宿主 |
| ArkTS + ArkWeb 薄宿主 | 高 | 通过鸿蒙 adapter | 不适用 | 中 | 待鸿蒙实测 | HarmonyOS NEXT 既定宿主，禁止 ArkUI 重写业务 UI |

### 5.2 为什么 Android/iOS 继续使用 Capacitor

- 继续使用 TypeScript、React、CSS 和现有前端知识。
- Android 可完全在 Windows 上开发和构建。
- 业务逻辑可与网站共享，不必为 iOS 重写一次。
- 能调用 Android BLE 和 Apple Core Bluetooth。
- 能接入通知、震动、保亮、分享、深链和本地存储。
- 最后仍生成真实 Android/iOS 工程，能进入官方商店。

需要接受的边界：

- 不能把现有 Next 运行目录直接等同于 Capacitor 的静态资源目录。
- 必须为移动端建立一个可输出 `index.html` 和静态资源的 Vite 应用。
- Capacitor 每次发布仍需把 Web bundle 复制到原生工程并重新构建。
- 原生插件、权限或打包代码变化仍需经过商店审核。

### 5.3 为什么不是一个原生框架强行覆盖五端

- 当前 Capacitor Android/iOS 已有真实构建和设备证据，迁移只会重做宿主，不会减少业务代码。
- Windows 和 macOS 需要的是一个共享桌面宿主；Tauri 可以复用同一 Web 前端，同时保留桌面窗口和系统 API 边界。
- HarmonyOS NEXT 需要 ArkTS/ArkWeb 与鸿蒙系统能力；不假定 Capacitor 或 Tauri 提供未经验证的一方正式支持。
- 真正的单一来源位于 `@cuberoot/shared`、`@cuberoot/timer-ui` 和已有多宿主消费者的 `@cuberoot/app-ui`，而不是要求所有平台使用同一个原生打包工具。

## 6. 推荐架构

```mermaid
flowchart TD
  DB[(PostgreSQL / 静态数据)] --> API[现有 Hono API]
  API --> WEB[Next.js 网站]
  API --> APP[共享 React App]
  CORE[共享 TypeScript 核心] --> WEB
  CORE --> APP
  UI[@cuberoot/timer-ui / app-ui] --> WEB
  UI --> APP
  APP --> MOBILE[Capacitor Mobile]
  APP --> HARMONY[ArkWeb Harmony]
  APP --> DESKTOP[Tauri Desktop]
  MOBILE --> ANDROID[Android adapters]
  MOBILE --> IOS[iOS adapters]
  HARMONY --> HOS[HarmonyOS adapters]
  DESKTOP --> WINDOWS[Windows adapters]
  DESKTOP --> MACOS[macOS adapters]
  APP --> LOCAL[(本地数据库 / outbox)]
  LOCAL <--> API
```

### 6.1 建议的代码边界

当前代码边界：

```text
core/
  apps/
    mobile/             # 现有 React + Vite + Capacitor，Android/iOS 宿主
    harmony/            # ArkTS + ArkWeb 宿主；unsigned HAP 已构建，设备待验
    desktop/            # 一个 Tauri 工程产出 Windows/macOS；macOS 本机构建已验
  packages/
    client/             # 现有 Next 网站
    shared/             # 已有共享类型和轻量纯函数
    timer-ui/           # 迁移中：目标为 Web/五端唯一计时 React UI
    app-ui/             # 五端唯一的三栏 React 产品组合
```

不要再为已有多消费者的共享能力另造包或宿主私有副本。后续提取新共享能力的顺序是：

1. 移动端要复用一个已有模块。
2. 先确认它不依赖 Next、DOM 或 Web Bluetooth。
3. 用 `git mv`/最小改动提取到共享位置。
4. 网站改为 import 共享模块并跑原有回归测试。
5. 移动端再 import 同一个模块。

### 6.2 BLE 分层

智能魔方代码应拆为两层：

当前真实已安装客户端 BLE transport 契约以 `@cuberoot/app-ui` 的 `BleTransport` 为准；Capacitor、Tauri BLEC 和 Harmony ConnectivityKit 只各自实现该薄 transport，路线图不复制一份会漂移的 TypeScript 接口。Harmony transport 已通过 ArkTS/HAP 编译，但尚无设备与 GAN 16 UI 实测。

- Web adapter：包装现有 `navigator.bluetooth`，网站继续使用。
- Native adapter：包装 Android/iOS Capacitor BLE、Windows/macOS Tauri BLEC 与 Harmony ConnectivityKit BLE；每个平台仍分别取得设备证据。
- Protocol layer：GAN、MoYu、QiYi 等解密、校验、时钟拟合、掉步恢复和状态机。
- UI layer：设备选择、连接状态、错误提示和权限引导。

协议与平台 transport 保持分层；新宿主出现时从真实调用面逐项提取共享 contract，不在路线图或共享包中预造接口。

### 6.3 数据和同步规则

不同数据不能用同一种冲突策略：

| 数据 | 离线行为 | 建议同步规则 |
|---|---|---|
| 计时记录 | 必须离线创建 | 客户端 UUID；append-only；删除用 tombstone |
| 训练进度 | 必须离线更新 | 按练习项合并次数、最后时间和复习状态 |
| 设置 | 本地立即生效 | 字段级 last-write-wins，记录更新时间 |
| 公式内容 | 可离线读取 | 服务器权威；按版本或 ETag 增量刷新 |
| WCA/比赛/统计 | 缓存只读 | 服务器权威；TTL + 手动刷新 |
| 用户资料 | 短期离线展示 | 服务器权威；写入失败进 outbox |
| 会员/权限 | 可缓存但不能永久信任 | 服务端校验；给短期 grace period |

同步必须具备：

- 本地 schema version 和迁移。
- outbox 重试，不因断网丢用户操作。
- 幂等写入键，防止重试产生重复记录。
- 明确的 `createdAt`、`updatedAt`、`deletedAt` 或 revision。
- 登录前匿名数据与登录后账号数据的合并规则。
- 退出登录时是否保留本地记录的明确选择。
- 同一账号多设备修改时的冲突日志。
- API 版本兼容和最低支持 App 版本。

### 6.4 远程内容与远程代码的边界

可以远程更新而不重新审核：

- 公式、教程正文、比赛、统计、公告。
- 功能开关、实验参数、最低版本提示。
- 服务器返回的 JSON 配置和已审核 UI 能渲染的数据。

不应把以下内容当成免审核热更新：

- 下载一段新 JavaScript，改变 App 的主要功能。
- 从服务器下发未经审核的新可执行模块。
- 用远程网页悄悄替换已审核的核心 App。

Apple 的自包含和远程代码规则会使这种“全量热更新”方案有风险。CubeRoot 应做服务器驱动内容，不做服务器驱动可执行代码。

## 7. 网站更新后，App 到底要不要改

这是长期省心的关键。按变更类型判断：

| 变更 | 网站是否立即更新 | App 是否立即更新 | 是否需要商店审核 |
|---|---:|---:|---:|
| 数据库里的公式、名称、教程内容 | 是 | 下次同步后是 | 否 |
| 静态统计 JSON / 比赛数据 | 是 | 刷新缓存后是 | 否 |
| 后端修复且响应兼容旧版 | 是 | 自动受益 | 否 |
| 网站 SEO、长文布局、管理后台 | 是 | 不相关 | 否 |
| 共享核心逻辑修复 | 是 | 需要构建新版 | 是 |
| App 内打包的 UI / 文案 | 网站视改动而定 | 需要构建新版 | 是 |
| BLE 插件、权限、原生代码 | 否或部分 | 需要构建新版 | 是 |
| 图标、启动图、商店截图 | 否 | 需要更新资料或版本 | 通常需要审核 |
| 隐私用途、数据收集或付费模型 | 可能 | 必须同步更新声明和实现 | 通常需要审核 |

结论：大部分内容更新不用改 App；真正打包在 App 里的代码变化才发版。这与主流产品的维护方式一致。

## 8. 成本预算

以下金额以 2026-08-12 的官方美元标价为准，税费和汇率按注册地区另算。

### 8.1 必须支付的商店账号费用

| 项目 | 费用 | 周期 | 备注 |
|---|---:|---|---|
| Google Play Console | 25 美元 | 一次性 | 开发者账号注册费 |
| Apple Developer Program | 99 美元 | 每年 | 维持上架、签名和发布能力 |
| 两个平台首年合计 | 124 美元 | 首年 | 不含税 |
| 第二年起最低固定费用 | 99 美元/年 | 每年 | Google 不重复收注册费 |

官方依据：[Google Play 开发者账号](https://support.google.com/googleplay/android-developer/answer/6112435?hl=en)、[Apple 会员对比](https://developer.apple.com/support/compare-memberships/)。

### 8.2 很容易漏掉的实际成本

| 类别 | 最省方案 | 稳妥方案 | 是否首发必需 |
|---|---|---|---:|
| Android 设备 | 用现有真机和测试者设备 | 至少覆盖低端、主流、高刷/大屏设备 | 是，至少 1 台真机 |
| iPhone/iPad | 后期借用真机 | 至少 1 台当前受支持 iPhone | iOS 阶段必需 |
| Mac | 后期短租云 Mac / CI runner | 自有受支持 Mac | iOS 构建签名必需 |
| 智能魔方 | 只支持已有实测设备 | 建立型号和固件矩阵 | BLE 功能必需 |
| 截图和视频 | 自己制作 | 设计和本地化外包 | 是 |
| 隐私政策和条款 | 自己整理事实 | 法律专业复核 | 是，专业复核视风险 |
| 崩溃监控 | 自建日志或免费额度 | 托管服务 | 强烈建议 |
| CI 构建 | GitHub 免费额度内 | 付费 macOS/Android 分钟 | 可后置 |
| 客服 | 现有支持邮箱 | 工单系统和 SLA | 是，至少邮箱 |
| 翻译 | 英文 + 简中自有 | 增加重点市场语言 | 全球可用不等于全语言 |

### 8.3 开发时间成本

对熟悉现有仓库的单人开发，粗略规划值：

- PWA 基础补强：1 到 2 周。
- Android 技术验证壳：1 到 2 周。
- 可用 Android v1：4 到 8 周；BLE 型号多、离线同步复杂时按 6 到 10 周准备。
- Android + iOS 双平台首版：6 到 12 周，不含账号审核和外部等待。
- 后续常规维护：每月集中一个小版本，紧急崩溃或协议修复例外。

这些是范围估算，不是承诺工期。最大的变量不是页面数量，而是 BLE 真机矩阵、离线同步、登录合规和首次审核整改。

### 8.4 外包参考区间

仅作为预算量级，不是报价：

- 简单混合壳和基础账号：约人民币 3 万到 10 万。
- 含可靠 BLE、离线同步和双平台的正式产品：约人民币 10 万到 30 万以上。
- 设备适配、长期维护、设计、合规和服务器工作通常另计。

CubeRoot 已有大量核心代码和后端，自研的现金成本较低，但测试时间不能省。

### 8.5 如果以后收费

数字功能、订阅、会员和内容购买会触发 Apple/Google 的支付政策、佣金、税务和地区差异。2026 年各地区支付规则仍在变化，不能先假定网站付款链接一定允许直接放进 App。

2026-09-11 所有者已确认 App 内提供会员购买，全球发行包含中国大陆；原“首版不放购买入口”建议已失效。实施必须复用网站同一会员和权益，新增 StoreKit 支付 adapter、服务端交易验证、恢复、退款/撤销与地区规则，不另建 Apple 会员。商品类型、周期、SKU、价格、既有网站权益叠加和家庭共享由所有者确认；详细盘点见 `docs/compliance/mobile-store-submission.md` 第 9.4 节。

## 9. 审核与总时间

### 9.1 Google Play

如果是 2023-11-13 之后创建且被该政策覆盖的个人开发者账号，申请正式发布前通常需要：

1. 建立 closed test。
2. 至少 12 名测试者持续选择加入 14 天。
3. 在 Play Console 申请 production access。
4. Google 表示该申请通常会在 7 天内完成，但可能更久。
5. 单次应用变更审核应预留最多 7 天，特殊情况可能更长。

官方说明：[个人账号测试要求](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en)、[审核处理时间](https://support.google.com/googleplay/android-developer/answer/9859751?hl=en)。

这项 12 人/14 天要求不能自动套到组织账号。CubeRoot 已决定走组织路线，应以账号验证完成后 Play Console 对该账号显示的实际门槛为准。无论是否有硬性人数要求，都应做 internal/closed 测试；若控制台要求上述个人账号流程，代码可测试以后到第一次公开发布应额外预留至少 3 到 4 周，计划按 4 到 6 周更稳妥。

注意：14 天从测试版本可用且测试者真正 opt-in 后开始，不是从注册账号那天开始。

### 9.2 Apple App Store

Apple 公布的数据是 90% 的提交在 24 小时内完成审核，但这不是保证。第一次发布仍建议留出 1 到 2 周缓冲，用于：

- 账号或组织验证。
- 隐私、年龄评级和出口合规问卷。
- 登录、账号删除、BLE 审核说明和演示账号。
- 4.2 最低功能、4.8 登录、2.5.2 远程代码或付费规则整改。
- 被拒后修复、重新构建和再次审核。

官方说明：[App Review](https://developer.apple.com/app-store/review/)、[App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)。

### 9.3 账号验证也会占时间

- Apple 组织账号需要真实法律实体和 D-U-N-S Number。
- 个人账号通常更快，但 App Store 会展示个人法定姓名。
- Google 个人和组织账号都要完成身份、联系方式和可能的设备验证。
- 账号资料、收款/税务和公开开发者信息应从第一天保持一致。

不要在临近发布时才注册账号。组织验证，以及账号控制台实际要求的任何测试流程，都是最长的外部等待，应与开发并行启动。

## 10. 全球上架策略

### 10.1 “全球上架”要拆成四件事

1. 商店可用地区：能否在当地 App Store/Google Play 分发。
2. 法律与合规：当地是否要求额外许可证、备案、隐私代表或交易者信息。
3. 产品可用：登录、地图、通知、外链和第三方 API 在当地是否可达。
4. 支持能力：语言、客服、退款和故障处理能否覆盖当地用户。

在控制台勾选全部国家不等于这四项都完成。

### 10.2 推荐的首发地区策略

- Apple：在符合当地法律、账号材料完整的前提下，开启 Apple 支持的国家和地区；Apple 当前支持在 175 个国家和地区提供 App，并可选择自动加入未来新增地区。见[可用性管理](https://developer.apple.com/help/app-store-connect/manage-your-apps-availability/manage-availability-for-your-app-on-the-app-store)。
- Google Play：开启 Play Console 支持且产品依赖可正常工作的国家和地区，并逐步放量。见[国家/地区分发要求](https://support.google.com/googleplay/android-developer/answer/6223646?hl=en)。
- 首发语言：英文为默认商店语言，简体中文为第二语言；App 内继续只支持现有的英文和简体中文。
- 发布方式：先 5% 或小范围 staged rollout，观察崩溃和登录，再逐步到 100%。
- 自动选择未来新增地区前，确认隐私、内容和服务依赖能满足未知地区要求。

### 10.3 中国大陆

中国大陆需要单独看待：

- Apple App Store 中国大陆可能要求有效的 ICP 备案信息；游戏等类别还可能需要额外版号/许可证。见[App 信息要求](https://developer.apple.com/help/app-store-connect/reference/app-information/app-information)。
- 应用类别必须按真实主要用途选择。CubeRoot 可评估“工具”或“体育”等实际匹配类别，不能为了规避要求把游戏类产品虚假分类，反之亦然。
- Google Play 不能当作中国大陆 Android 的完整分发渠道。
- 中国大陆 Android 可采用官网 APK 与本地商店并行分发；各渠道资料、备案、支付与设备适配需独立核对。优先维持同包名和兼容签名，不预设每家商店都需要不同签名或专属 SDK。渠道要求与实施前置项见 [中国大陆 Android 分发调研](../../../compliance/china-android-distribution.md)。

2026-09-11 所有者已确认全球发行目标包含 Apple 中国大陆；须按实际类别完成对应 App 备案/材料，不能把网站备案直接当作 App 备案。材料未齐时不得自行宣称大陆可上架，也不擅自永久排除该地区。中国大陆 Android 多商店仍是独立渠道工作，不因 iOS 地区选择自动完成。

### 10.4 欧盟和其他地区材料

- App Store Connect 需要根据欧盟 DSA 声明 trader / non-trader，并在适用时验证公开联系方式。见[Apple DSA 说明](https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements/)。
- 隐私政策不能只写笼统模板，要对应实际 SDK、日志、账号、BLE 标识、推送 token 和分析数据。
- 若使用加密通信或自有密码学，Apple 会询问出口合规；如实回答并保存判断依据。
- 若产品明确面向儿童，会触发更严格的数据、广告和家庭政策。不要为了年龄评级好看而错误声明目标人群。

## 11. CubeRoot App 功能范围

### 11.1 Android v1 必须有

#### A. 计时器

- 触摸起停、检查时间、DNF/+2、删除和备注。
- WCA 打乱生成和项目选择。
- session、个人最佳、平均和基础趋势。
- 屏幕保亮、震动和音效开关。
- 完整离线工作，重启后记录不丢。
- 数据导入/导出或账号同步至少有一种可靠恢复路径。

#### B. 智能魔方

- 扫描、选择、连接、断开和重连。
- 清晰的权限解释，只有用户点击连接时请求权限。
- 支持型号必须来自真机验证矩阵。
- 展示电量、连接状态、最后动作和异常原因。
- 掉通知、后台切换、蓝牙关闭、距离中断后的恢复。
- 保留现有 fake cube / fixture 能力，提供审核和自动测试 demo 模式。

#### C. 公式训练

- 选择训练集和 case。
- 查看公式、图形和训练进度。
- 常用训练集可下载离线。
- 训练记录在断网时写入本地，联网后同步。
- 内容版本变化时增量更新，不要求 App 发版。

#### D. 账号与同步

- 登录、退出、token 刷新和会话过期提示。
- 匿名计时数据升级到账号时的合并确认。
- 账号注销入口和可访问的网页删除入口。
- 隐私政策、服务条款、支持邮箱和版本信息。
- 多设备同步的冲突和失败状态可见。

#### E. App 基础能力

- 英文、简体中文、深色和浅色主题。
- `cuberoot.me` Universal Link / App Link 深链。
- 系统分享入口。
- 离线、同步中、失败和已同步状态。
- 崩溃恢复和最低版本提示。
- 无 BLE 设备仍可安装和使用普通计时器。

### 11.2 Android v1 可选

- 比赛收藏和开赛提醒。
- 个人 WCA 资料和最近成绩。
- 简单的 3D 模拟器/公式预览。
- 主屏幕快捷方式。
- 小组件。

这些功能不能阻塞计时、BLE、离线和同步的可靠性。

### 11.3 只保留网站唯一实现

- `/dev`、管理后台和运维页面。
- 完整 `/wca` 数据探索、大地图和复杂图表。
- `/math`、`/regulation`、百科长文和全部教程。
- 大型视频复盘与编辑。
- 需要大表、COOP/COEP 或高内存的求解器。
- fork 工具和只适合桌面的页面。

App 的“工具”可用真实链接进入这些网站页面，保留站内导航与需要时的系统浏览器回退，不在壳内伪装成本地页面，也不复制它们的 UI/路由。

### 11.4 iOS v1

iOS v1 原则上与已稳定的 Android v1 同功能，不在移植阶段额外扩产品范围。主要工作是：

- Core Bluetooth adapter。
- iOS 权限文案、后台行为和设备测试。
- Sign in with Apple / 现有登录方式的合规处理。
- Universal Links、APNs、Keychain、分享和隐私清单。
- iPhone 安全区、键盘、旋转、动态字体和 VoiceOver。
- TestFlight、截图、审核资料和 App Store 提交。

## 12. 分阶段实施计划

阶段状态、勾选项与证据只维护在本文第 0 节。实施时按第 0 节当前未完成项推进，并使用第 6 节架构、第 11 节范围、第 14 节测试和第 15 节发布规则；不得在这里再建立第二套阶段清单。

## 13. 商店审核注意事项

### 13.1 Apple 最低功能

Apple 4.2 要求 App 有足够实用性。风险最大的形态是：启动后只有一个网页、几个外链，离线空白，原生能力很少。

CubeRoot 应以这些证据证明不是简单套壳：

- 本地离线计时和记录。
- 原生 BLE 智能魔方。
- 本地通知、震动、保亮、分享和深链。
- 离线训练内容和同步状态。
- 针对手机的导航和交互。

### 13.2 登录

- iOS Account tab 会展示网站现有 Google、微信等第三方主账号登录，明确进入 Apple 4.8 等价登录审核边界；当前 iOS App Store 发布为 P0 `BLOCKED`。
- 网站唯一 `LoginForm`/后端必须提供满足当时 4.8 隐私条件的等价方式，实施优先考虑 Sign in with Apple；现有邮箱/手机方式尚无满足“可隐藏邮箱”的完整证据。
- WCA 不得凭名称假定为公民电子身份或特定服务账号例外；隐藏网站已有 provider 也不是同时满足产品 parity 与合规的解法。
- 审核账号不能依赖短信、人工批准或仅开发者能完成的步骤。
- OAuth callback、Universal Link 和隐私页必须在审核环境可达。

### 13.3 账号删除

- App 内必须能找到注销入口，不能只让用户发邮件。
- Google 还要求提供网页删除链接。
- 注销必须覆盖站内账号和私有数据；WCA 官方公开数据与站内账号资产要在政策里解释清楚。
- 删除后的法定保留数据、匿名化公共内容和恢复窗口要如实说明。

### 13.4 隐私和 SDK

- Analytics、crash、push、登录、广告和支付 SDK 都要纳入清单。
- “SDK 默认收集但我没主动调用”仍可能需要声明。
- BLE 设备名称、MAC/标识、诊断日志可能属于设备或使用数据，必须评估。
- 不需要的 SDK 不要装；每多一个 SDK 都增加体积、隐私和供应链成本。
- 用户拒绝非核心追踪后，计时和训练仍应可用。

### 13.5 权限

- 权限在用户触发功能时请求，不在首次启动连环弹窗。
- 先用页面解释用途，再弹系统权限。
- 拒绝后提供设置入口和不依赖该权限的替代体验。
- Android manifest 和 iOS usage description 只声明真实使用能力。
- 不把 BLE 标为硬件必需，否则无 BLE/不满足特性的设备可能无法安装普通计时器。

### 13.6 内容和分类

- 公式、用户内容、评论或论坛若在 App 展示，需要举报、屏蔽、管理和联系方式。
- 年龄评级按真实内容填写。
- 应用分类按主要用途选择，不能为了许可证或曝光虚报。
- 如果以后加入用户生成内容、聊天或公开资料，重新做安全与审核评估。

### 13.7 支付

- 数字会员或功能解锁先做专项政策评估。
- 不直接把网站购买按钮嵌进 App 再期待审核通过。
- 需要恢复购买、服务端收据校验和退款后的权限回收。
- 各地区允许的支付方式可能不同，发布前核对最新政策。

### 13.8 审核说明

每次提交都准备：

- 可用测试账号。
- 不需要实体魔方的 demo 路径。
- 智能魔方连接步骤、支持型号和权限原因。
- 需要特殊操作的测试视频。
- 后台、通知、蓝牙和账号删除说明。
- 与上版相比发生了什么变化。
- 服务端依赖状态和可用测试数据。

## 14. 测试计划

### 14.1 设备矩阵

最低矩阵：

- Android：低端/主流各一台，至少覆盖 Android 12 前后权限差异。
- Android：一台高刷新率或大屏设备，检查计时触摸和布局。
- iOS：一台当前主流 iPhone；条件允许再覆盖较小屏幕。
- HarmonyOS NEXT：一台真实 HarmonyOS NEXT 设备；Android 兼容模式不计。
- Windows：一台实体 Windows 11 电脑，验证 WebView2、安装/升级、协议唤起、凭据库和 BLE。
- macOS：一台实体 Mac，验证 WKWebView、app/dmg 安装、URL scheme、Keychain、BLE、签名和公证。
- 每个 BLE 型号记录魔方型号、硬件版本、固件和加密版本。
- 测试者设备补充品牌定制系统、电池优化和后台限制。

### 14.2 关键场景

#### 计时

- 快速触摸、长按、误触、多指、系统手势。
- 来电/通知、锁屏、切后台、旋转、低电量。
- 计时过程中进程被杀。
- +2、DNF、删除、撤销和 session 切换。
- 系统时间改变、时区改变和夏令时。

#### BLE

- 首次授权、拒绝、永久拒绝和从设置恢复。
- 蓝牙关闭、开启和飞行模式。
- 魔方休眠、超距、被另一台设备占用。
- 高频转动、最后一步、通知乱序/缺失和重复。
- App 后台、系统回收和屏幕锁定。
- 多个同名设备和旧配对记录。

#### 离线与同步

- 首次启动完全离线。
- 登录前创建记录，登录后合并。
- 两台设备同时修改。
- 上传成功但客户端超时后重试。
- 服务器 401、409、429、500 和超时。
- App 从旧 schema 逐版本升级到当前 schema。
- 注销、重装和恢复备份。

#### 商店和升级

- internal → closed → production 的同签名升级。
- 上一正式版升级后本地数据保留。
- 最低版本强制更新和可选更新。
- 深链在未安装、已安装、未登录和离线时的行为。
- 隐私/删除/支持链接从商店和 App 内都可访问。

### 14.3 自动化层次

- 单元测试：协议解码、计时状态机、同步合并和迁移。
- fixture 测试：每个设备的真实/脱敏数据帧。
- contract 测试：Web BLE 和 Native BLE adapter 行为一致。
- 集成测试：本地数据库、outbox、API 重试和登录刷新。
- UI 测试：核心计时、训练、注销和权限引导。
- 真机手测：BLE、后台、通知、震动、键盘和系统中断。

自动化不能替代 BLE 实物验证；实物验证也不能替代协议边界回归测试。

## 15. 构建、签名和发布自动化

### 15.1 版本规则

- 用户可见版本：语义化版本，如 `1.2.0`。
- Android versionCode：由版本号确定且 CI 校验当前构建；每次提交商店前再与 Play Console 已用最大值比较，不能复用。
- iOS build number：未来接入 iOS 发布后由 CI 单调递增。
- 每个商店构建记录 commit SHA、构建时间和 API compatibility version。
- 数据库 schema 和本地 schema 独立版本化。

### 15.2 Android CI

推荐流程：

1. PR/commit 跑共享核心、mobile typecheck 和测试。
2. 合并后生成 debug/internal AAB。
3. release tag 触发正式签名 AAB。
4. 上传 Play internal track。
5. 人工检查 release notes、隐私变化和 rollout 比例。
6. 推广到 closed/production，避免重新构建不同二进制。

签名注意：

- 使用 Play App Signing。
- 上传密钥和恢复信息离线备份。
- CI secret 只给最小权限。
- 不把 keystore、密码或 service account JSON 提交到仓库。

### 15.3 iOS CI

- 使用受支持的 macOS runner。
- 证书和 provisioning 尽量自动管理，但保留所有者恢复能力。
- TestFlight 先行，App Store release 人工确认。
- 可用 fastlane 或商店官方 API 自动上传构建、截图和 metadata。
- 自动化不能代替隐私、付费和审核说明的人工复核。

### 15.4 Desktop 与 Harmony CI

- `test.yml` 已定义 Windows/macOS Tauri 矩阵，但在对应 run 实际成功前只能记为 CI 定义，不是双平台构建证据。
- Desktop CI 的 `tauri build --no-bundle` 只验证原生编译；不替代 installer、签名、公证、安装、升级或实机 BLE。
- Harmony 已用当前官方工具链生成 unsigned HAP；下一门槛是在模拟器/真机安装并验证 ArkWeb 本地 bundle、bridge 与 BLE。unsigned HAP 仍不等于签名或发布完成。

### 15.5 发布频率

- 网站和 API 可以持续发布。
- App 不跟随每次网站 commit 发版。
- 常规 App 变更按月集中。
- 数据丢失、崩溃、登录失效、严重 BLE 回归和强制 SDK 要求走紧急版本。
- 内容修正优先由服务端数据解决，无需商店版就不要发商店版。

## 16. 长期维护清单

### 每次服务端发布

- 保持旧版 App 使用的字段和语义。
- 新字段先可选，旧字段至少保留一个支持窗口。
- 错误响应可被旧版安全处理。
- 不强制所有用户当天升级。

### 每次 App 发布

- 升级迁移测试。
- 权限、SDK、隐私标签差异检查。
- 账号删除回归。
- 登录和深链回归。
- 离线和重试回归。
- BLE 真机 smoke test。
- release notes 双语。
- 审核说明和 demo 账号复核。

### 每月

- 查看 crashes、ANR、启动、同步和 BLE 错误。
- 处理商店评论中可复现的问题。
- 检查测试设备的系统升级影响。
- 清理不必要 SDK 和权限。

### 每季度

- 在仍受支持的最旧 App 上验证当前 API。
- 检查 target SDK、Xcode、证书和商店政策日期。
- 复核隐私政策、数据保留和第三方处理者。
- 恢复演练：签名密钥、账号、CI 和数据库备份。

## 17. 最常见的坑，以及如何避免

### 坑 1：把 App 整个启动运行时改成远程整站套壳

后果：Apple 4.2 风险、离线差、导航怪、BLE 仍难用。

避免：核心计时/训练做成本地 bundle 和本地数据；工具/Account 在受控三栏中显示网站唯一实现，但不把 App 启动地址指向远程整站，不复制网站 UI/路由。

### 坑 2：为了“共用代码”强行共用所有 UI

后果：Next、DOM、原生权限和导航互相污染，最后更难维护。

避免：优先共享业务逻辑、数据和无平台依赖组件；平台壳允许不同。

### 坑 3：每次网站更新都发 App

后果：审核频繁、用户更新疲劳、发布风险放大。

避免：内容/API 服务器驱动，App 每月集中发版。

### 坑 4：把热更新变成远程执行新功能

后果：Apple 2.5.2 风险，审核版本与线上行为不一致。

避免：远程只下发数据和配置，核心可执行代码随商店版本。

### 坑 5：最后一周才注册商店账号

后果：身份验证、D-U-N-S，以及账号控制台实际要求的测试流程卡住。

避免：阶段 0 立即开户和招测试者，与开发并行。

### 坑 6：个人/组织身份选错

后果：公开姓名不符合品牌预期，迁移账号和 Bundle 所有权很麻烦。

避免：有真实法律实体且希望展示 CubeRoot 品牌就选组织；没有实体不要伪造组织。

### 坑 7：Android 只测模拟器

后果：BLE、厂商后台限制、触摸和性能问题上线才出现。

避免：第一周就真机 BLE spike，封闭测试覆盖不同品牌。

### 坑 8：宣称支持没实测的魔方

后果：固件、广播、加密和丢步差异导致差评或数据错误。

避免：商店和 App 内只列入验证矩阵的型号。

### 坑 9：权限一次性全要

后果：拒绝率高、审核解释困难、用户不信任。

避免：点击相关功能时再请求，拒绝后普通计时仍可用。

### 坑 10：只做云同步，不做 outbox

后果：弱网下记录丢失或重复。

避免：本地先提交，后台幂等同步，用户能看到状态。

### 坑 11：API 只考虑最新版 App

后果：一次后端改动让大量未升级用户崩溃。

避免：版本化、向后兼容、最低版本策略和旧版监控。

### 坑 12：注销只清本机登录

后果：违反商店账号删除要求。

避免：调用服务端真实删除流程并提供网页入口，端到端验证。

### 坑 13：隐私表只按自己写的代码填

后果：第三方 SDK 实际收集与声明不符。

避免：逐 SDK 查看行为，用抓包和后台数据验证。

### 坑 14：把数字会员网页付款直接放进 App

后果：付费政策驳回或后续下架风险。

避免：首版不放购买入口；移动付费单独立项。

### 坑 15：一次开启全球 100% 放量

后果：地区依赖、崩溃和客服问题同时爆发。

避免：全球可选区不等于立即全量，先 staged rollout。

### 坑 16：没有密钥和账号恢复方案

后果：人员或设备变化后无法更新 App。

避免：账号 2FA、恢复码、上传密钥、证书和 CI 权限都纳入运维备份。

## 18. 当前下一步

早期“从零开始”的注册、建壳和 Windows 准备清单已经完成或失效，不再作为执行计划保留。当前动作、外部账号阻塞和设备证据只按第 0 节推进；Android/iOS 日常命令见 `core/apps/mobile/README.md`，五端宿主顺序见第 22 节。

## 19. 开发环境

现有 Mobile、Desktop 和 Harmony 工程已经成立。开发者必须现场读取 Node、pnpm、Rust/Tauri、DevEco/Harmony SDK、JDK、Android SDK、Xcode 和设备状态，不得按早期计划重新创建技术壳或重复验证已完成的 OPPO + GAN 16 UI BLE spike；也不得把 macOS/Harmony 本机构建证据扩大成其他平台、签名或设备证据。

### 19.1 HarmonyOS 开发主机门槛（先检查，禁止重复踩坑）

开始安装 DevEco 或模拟器前先运行 `uname -m`，只按实际架构选择工具：

| 主机 | DevEco 安装包 | 本地 HarmonyOS 模拟器 | 可作为的证据 |
| --- | --- | --- | --- |
| Intel Mac，`x86_64` | Mac X86 | **不支持**；Device Manager 会明确提示只支持 Mac ARM 和 Windows，不得继续下载镜像或反复调整代理/签名 | ArkTS/HAP 编译和 unsigned HAP |
| Apple silicon Mac，`arm64` | Mac ARM | 支持；从 Device Manager 创建官方手机模拟器 | 模拟器安装、启动、ArkWeb 与 bridge 交互；不替代真机 BLE |
| Windows 10/11 x64 | Windows 64-bit | 支持 | 与 Mac ARM 相同，仍须独立保存实际运行证据 |
| HarmonyOS NEXT 真机 | 与开发主机架构无关 | 不适用 | 安装、系统能力、BLE 和真机签名证据 |

2026-11-21 实测记录：

- 在 Apple silicon Mac 上使用 DevEco Studio 6.0.2.642 和 API 22 的 nova 16 Pro 官方模拟器安装本地构建的 unsigned HAP。关闭模拟器外网后手动计时一次，成绩为 3.10 秒；强制停止并重新打开 App 后，历史仍显示 1 条成绩，最佳为 3.10 秒。
- 鸿蒙宿主已接入共享蓝牙计时器设备选择、GAN / 奇艺协议和 Stackmat 麦克风输入，工具页通过原有宿主桥接入设备扫描。该版通过宿主类型检查、共享测试及 Hvigor 构建；上述离线计时验收使用此前安装的版本。蓝牙实物连接、成绩回传及工具页真机交互待验。
- 新公司开发者实名认证已提交，进度见[备案与主体记录](../../../compliance/filing-and-identity.md#2026-11-21-华为开发者企业认证)。

- 模拟器验证不需要配置签名；需要真机验证时，先连接 HarmonyOS NEXT 设备并确认 `hdc list targets` 可见，再让 DevEco 自动生成调试 profile。证书、密码和本机签名材料不得进入 Git。

2026-11-27，在 Mac mini 的 nova 16 Pro 官方手机模拟器安装 `0.1.1` 同次构建的未签名 HAP，启动后核对计时、项目选择、设置和工具页，提取前三个界面作为上架截图。原始截图及保留全画面的 9:16 商店素材保存在 `.local-data/harmony-release/screenshots/`。工具页可见 AI 助手入口，账号登录与真机 BLE 未验收。

### 19.2 Android 智能魔方桥接进度（2026-09-20）

- `core/apps/mobile` 的 Capacitor BLE transport 已完成 Android 权限初始化、设备选择、GATT 连接、service/characteristic discovery、通知、读写、MTU 和断连清理；写入能力缓存按 `deviceId` 隔离，避免多连接或迟到清理串用其他设备的 write mode。
- `@cuberoot/app-ui` 的 `useInstalledSmartCube` 现已在宿主提供 service discovery 时，识别 `GAN`、`MG`、`AiCube`、`Gi`、`WCU_MY3`、`QY-QYSC`、`XMD-TornadoV4-i` 名称前缀。Android 多品牌设备选择按 DCTimer 的策略使用低延迟无 service 过滤扫描，避免未在广播包声明 GATT UUID 的魔方被系统提前丢弃；原生选择列表再按上述名称前缀做大小写不敏感的软件过滤并按蓝牙地址去重，不展示其他未知 BLE 设备。列表只显示设备名称，MAC 地址仅用于内部去重和连接。选中后再由设备名与已发现的 service 判定协议。Desktop 已提供 discovery 和共享设备列表；当前仍不提供 discovery 的 Harmony 路径继续保持原 GAN v4 入口，不误标为其他协议已支持。
- GAN v2/v3 与 MoYu32 已完成代码级 Android bridge。MoYu32 覆盖名称推导 MAC、service/characteristic 校验、A1/A3/A4 握手、AES 通知、状态/动作/电量/姿态、设备增量时间、AC 陀螺开关、坏密钥熔断和断连迟到通知隔离；成绩设备型号不再固定写成 `gan-v4`。
- QiYi 已完成代码级 Android bridge，覆盖 `fff0` service、`fff6` 通知/优先写入、`fff5` 后备写入、Android 地址优先与设备名 MAC 后备、AES-ECB hello/ACK、状态与完整历史动作、电量、设备时间、Tornado V4 陀螺仪、坏帧熔断和断连迟到通知隔离。状态帧中晚于 facelet 快照的 future-history 动作会继续推进本地魔方状态；仅在计时已经运行时记入复盘，不会在空闲态、预备监听或 battle 中误触发起表。
- 自动化证据包括 app-ui 的 GAN/MoYu32/QiYi connection 与 hook 定向测试、Mobile transport 的 Android 多前缀原生 picker 路由与非 Android 无过滤回退测试、设备隔离测试，以及 shared/app-ui/mobile 构建或类型检查。2026-09-20 所有者已确认当前 Android 真机能够正常扫描、连接并使用智能魔方；由于本次未单独登记魔方型号，不增加任何品牌协议的型号级验收，既有 OPPO Reno7 Pro 5G + GAN 16 UI 记录仍只证明 GAN v4 主链。
- QiYi、GAN v2/v3 与 MoYu32 仍需补齐多品牌真机矩阵；自动重连、后台/蓝牙关闭/距离中断和异常压力测试也未完成。QiYi 真机需分别确认实际 Android MAC 与名称后备、`fff6`/`fff5` 写通道、广播包不含 service UUID 时的选择器可见性、状态历史以及 Tornado V4 陀螺仪。

### 19.3 Desktop 智能魔方桥接进度（2026-09-22）

- Windows 与 macOS 继续共用 `core/apps/desktop` 的同一 Tauri 宿主，不新增平台专用协议实现。前端 `TauriBleTransport` 通过 BLEC/btleplug 调用系统 BLE 栈，协议、加解密、状态跟踪和 UI 继续来自共享包。
- Desktop 智能魔方弹层现会主动扫描并显示支持设备列表，按地址去重、按 RSSI 排序，只展示名称和信号等级；用户选择设备后按原扫描得到的设备 ID 连接，不再自动连接信号最强的一台，也不在 UI 暴露设备地址。
- 连接后会读取系统返回的 GATT service/characteristic，映射 notify/indicate/read/write/write-without-response 能力，并按实际写入属性选择 BLE 写入方式。由设备名称和 service 共同路由 GAN v2/v3/v4、MoYu32、QiYi/Tornado 共享 connection。
- 2026-09-22 所有者已确认 Windows 上 GAN v4 可以正常连接和使用。GAN v2/v3（含 `MG`、`AiCube`、`Gi` 名称）、MoYu32、QiYi/Tornado 的 Desktop 入口已有源码与自动化覆盖，但尚无实体魔方验收；macOS 也尚未做任何型号的 BLE 实机验收。
- 下一门槛是分别记录 Windows/macOS 的型号、硬件/固件、广播名称、系统地址形态、service/characteristic、写入模式、通知稳定性和断连恢复；同时补蓝牙关闭、拒绝权限、同名多设备、超距、休眠、快速转动和重新扫描矩阵。自动重连仍未实现。

## 20. 决策检查表

在每个大阶段开始前重新确认：

| 决策 | 当前推荐 | 何时可改变 |
|---|---|---|
| 五端总体目标 | Android/iOS/HarmonyOS NEXT/Windows/macOS 一次到位 | 仅所有者明确修改产品范围时改变 |
| Android/iOS 宿主 | React + Vite + Capacitor | 出现不可修复的官方平台阻断才重评 |
| HarmonyOS 宿主 | ArkTS + ArkWeb 薄壳 | 官方能力实测出现硬阻断才重评，禁止先重写 UI |
| Windows/macOS 宿主 | 同一个 Tauri Desktop | 桌面原生能力实测出现硬阻断才重评，禁止两套工程 |
| 共享 React 产品层 | 已落地的 `@cuberoot/app-ui` 为五端唯一实现 | 不允许 app→app import 或复制源码 |
| 网站地位 | 完整内容和 SEO 主站 | 不改变 |
| App 地位 | 高频、离线、原生能力 | 按真实使用数据扩展 |
| 业务逻辑 | 共享 TypeScript 核心 | 不复制三套 |
| 内容更新 | API/数据驱动 | 保持 |
| 代码更新 | 商店构建和审核 | 保持 |
| 首发付费 | 个人月卡、年卡采用 Apple 自动续费，复用网站权益；2026-09-29 所有者再次确认 | 保留远端 StoreKit 与 API 实现；Sandbox 与真机购买验收仍待完成，详商店准备文档 §9.4 |
| 首发语言 | 英文 + 简体中文 | 有用户和支持能力后增加 |
| 中国大陆 | 全球发行目标明确包含 Apple 中国大陆；Android 多商店独立记账 | 按实际 App 备案、类别与渠道材料开放，不以网站备案替代 |
| 发布节奏 | staged rollout + 月度版本 | 严重故障走紧急版 |

## 21. 官方资料索引

商店账号、审核和分发：

- [Apple Developer Program 会员对比](https://developer.apple.com/support/compare-memberships/)
- [Apple App Review](https://developer.apple.com/app-store/review/)
- [Apple App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- [Apple App Store 可用地区管理](https://developer.apple.com/help/app-store-connect/manage-your-apps-availability/manage-availability-for-your-app-on-the-app-store)
- [Apple App 信息和中国大陆材料](https://developer.apple.com/help/app-store-connect/reference/app-information/app-information)
- [Google Play 开发者账号](https://support.google.com/googleplay/android-developer/answer/6112435?hl=en)
- [Google 新个人账号测试要求](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en)
- [Google 审核处理时间](https://support.google.com/googleplay/android-developer/answer/9859751?hl=en)
- [Google 国家/地区分发要求](https://support.google.com/googleplay/android-developer/answer/6223646?hl=en)

隐私、账号和地区合规：

- [Apple App Privacy Details](https://developer.apple.com/app-store/app-privacy-details/)
- [Apple App 内账号删除](https://developer.apple.com/support/offering-account-deletion-in-your-app/)
- [Apple 欧盟 DSA trader 要求](https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements/)
- [Google Data safety](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en)
- [Google 账号删除要求](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en)

技术：

- [Capacitor Getting Started](https://capacitorjs.com/docs/getting-started)
- [DevEco Studio 与当前系统要求](https://developer.huawei.com/consumer/cn/deveco-studio/)
- [HarmonyOS 开发入门：模拟器无需签名，真机需要签名](https://developer.huawei.com/consumer/cn/develop-novice-guide/)
- [Android Studio 安装](https://developer.android.com/studio/install)
- [Android Bluetooth permissions](https://developer.android.com/develop/connectivity/bluetooth/bt-permissions)
- [Apple Core Bluetooth](https://developer.apple.com/documentation/corebluetooth)
- [Xcode 系统要求](https://developer.apple.com/xcode/system-requirements/)
- [Apple 2026 提交 SDK 要求](https://developer.apple.com/news/upcoming-requirements/?id=02032026a)
- [Google target API 要求](https://support.google.com/googleplay/android-developer/answer/11926878?hl=en)

## 22. 最终执行顺序

```text
现在
  1. 完成网站/五端计时器零遗漏迁移，关闭共享层中的已知重复和缺口
  2. 保持现有 Android/iOS 同一 Capacitor 宿主，完成双平台真机与发布门槛
  3. 继续保持 @cuberoot/app-ui 为五端唯一 React 产品层，只补真实 capability adapters
  4. 用同一 core/apps/desktop 完成 Windows/macOS 构建、安装、BLE、签名/公证与发布证据
  5. 在现有 unsigned HAP 基线上完成 core/apps/harmony 的设备安装、ArkWeb/bridge/BLE、签名与发布证据
  6. 五端接入同一账号、同步、多人、智能魔方和三栏完整功能
  7. 建立五端 CI、安装产物、依赖方向和生成物漂移守卫
  8. 完成五端输入/窗口/离线/生命周期/辅助功能/BLE/升级矩阵
  9. 各平台按商店或安装渠道独立分阶段发布，但五端总体全部通过前保持 NOT COMPLETE

长期
 11. 内容继续走网站/API 即时更新
 12. 客户端代码按兼容发布节奏集中发布
 13. 旧版兼容、隐私、SDK、证书和五端系统版本定期复核
```

最省心不是永远不更新 App，而是把“每天会变的内容”和“必须审核的客户端代码”分开。只要这个边界从第一天守住，CubeRoot 网站继续快速迭代，App 不需要跟着每次手工改一遍。


