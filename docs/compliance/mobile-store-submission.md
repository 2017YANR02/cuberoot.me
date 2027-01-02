# CubeRoot 移动端商店提交资料

## 2027-01-02 iOS 1.0.12 补充 iPhone Duo 截图（北京时间）

11:42 回读 App Store Connect，构建 19 仍关联版本 `f4e46dad`，状态 `DEVELOPER_REJECTED`，保留审核通过后自动发布。原审核单已撤回，[大陆 ICP 主体校验仍待解决](filing-and-identity.md#2027-01-02-ios-商店改名与重送受阻)。维护者要求先增加 Duo 预览，本轮只做了送审预检，未重送。中英文各有 iPhone 8、iPad 8、Watch 4 张，无 Duo 组。拟单独新增 `APP_IPHONE_DUO`，保留原图组。

11:59 [1.0.12（19）后台](https://appstoreconnect.apple.com/apps/6816632957/distribution/ios/version/inflight) 新增[双语 Duo 截图](app-store-screenshots/2027-01-02/manifest.csv)。仅向空组追加，简体中文组 `e88b836b`、英语组 `d4f73476` 各 5 张。回读 10 张均为 `COMPLETE`，按顺序比对 MD5 全部匹配，原 40 张 ID、顺序、校验值和状态未变。Pro 的 `.local-data/duo-appstore-20270102/` 保留原图、排版脚本、预览和前后快照。截图取自 iOS 27.2 Duo 模拟器已安装的 1.0.12 开发构建 3，不代表分发构建 19 真机验收。已恢复模拟器原训练设置。未更改销售地区。

11:59 预检确认构建 19 已关联，发布方式为 `AFTER_APPROVAL`。有两份 App 信息，按候选 `4ffdd009` 单独核实用户生成内容、聊天与社交媒体申报。向已有 iOS 空草稿 `d1f03173` 加入版本时，Apple 再次返回 `appIcpNumberDetails` 错误 “Your developer name does not match MIIT's records.”。回读审核项目 0 个，版本仍为 `DEVELOPER_REJECTED`，未重新排队。大陆公开页仍为 CubeRoot 1.0.11。12:00 已保存并重新打开工作台排期核对。跟进[转组织案例 103060617482](history/correspondence.md#103060617482)，主体一致后，复核版本、中英文名、50 张截图、审核单和自动发布选项，再按授权重送。不要重复上传或新建空审核单。

12:13 维护者要求试用原商店名。只将共享 App 信息 `4ffdd009` 的简体中文名称从魔方根改回 CubeRoot，回读两种语言均为 CubeRoot。50 张截图的 ID、顺序、校验值和状态均未变。Mac 审核单 `3df75c2d` 仍在等待审核，未撤审。iOS 构建 19 仍关联，发布方式为 `AFTER_APPROVAL`。按候选 App 信息单独核实分级声明后预检通过，实际加入原 iOS 空草稿 `d1f03173` 时，Apple 返回 “Your app name does not match MIIT's records.”。回读审核单仍为 0 项，iOS 版本仍为 `DEVELOPER_REJECTED`。Pro 的 `.local-data/duo-appstore-20270102/restore-name-1212/` 保存前后对照和回执。未更改备案号、销售地区或设备上的 App 名称。

13:29:47 [iOS 1.0.12（19）已重新送审](https://appstoreconnect.apple.com/apps/6816632957/distribution/reviewsubmissions/details/d1f03173-55f4-4240-ad7e-9a08f94b0600)。[维护者确认 ICP 关系后](filing-and-identity.md#2027-01-02-ios-商店改名与重送受阻)，复用仅含该版本的草稿，正式提交并回读审核单与版本均为 `WAITING_FOR_REVIEW`，构建 `VALID`，审核通过后自动发布。候选中文魔方根、英文 CubeRoot，50 张图含 Duo 双语各 5 张，与送审前一致。全部 175 个地区的开关逐项比对无变化，含中国大陆在内开放 148 个地区。大陆公开仍为 CubeRoot 1.0.11。Mac 0.1.7 仍等待审核，未动。工作台已回读。Pro 本机 `.local-data/duo-appstore-20270102/reconfirm-1309/review-1328/` 留存提交回执、地区、名称及截图核对结果。后续查审核单，获批后再核实中美区公开版本和名称，勿重复提交。

## 2027-01-01 发布跟踪（洛杉矶时间）

上海魔方根科技有限公司的本批发布对应 `96341638d2`。网页与 API 已上线。中英文隐私页均已确认显示实时分享范围、4 小时有效期、短链接存储及音视频权限。以下商店状态独立核对。

| 渠道与版本 | 已核实 | 待办 |
| --- | --- | --- |
| [iOS、iPadOS、Apple Watch 1.0.12 (19)](https://appstoreconnect.apple.com/apps/6816632957/distribution/ios/version/inflight) | 版本 `f4e46dad` 已关联有效构建。双语合计 40 张截图已核对。回读 `AFTER_APPROVAL` | 审核单 `bf4214a7` 已于 17:18:05 提交，等待审核。通过后核对大陆和美国区公开版本 |
| [Mac App Store 0.1.7 (14)](https://appstoreconnect.apple.com/apps/6816632957/distribution/macos/version/inflight) | 版本 `8406c7bc` 已关联有效构建。双语合计 14 张截图已核对。回读 `AFTER_APPROVAL` | 审核单 `3df75c2d` 已于 17:18:13 提交，等待审核。通过后核对大陆和美国区公开版本 |
| [Mac 官网 0.1.7 (14)](https://static.cuberoot.me/downloads/macos/latest.json) | [通用 ZIP](https://static.cuberoot.me/downloads/macos/CubeRoot-0.1.7-universal.zip) 已上线，Apple 公证 `b1f63834` 通过。公网 22,090,892 字节，SHA-256 前缀 `819b22261c7f`，全文比对和 Range 通过。解压后双架构、签名、公证票据、Gatekeeper 与系统分发检查通过 | 外层缺签名的 DMG 未发布。Mac App Store 状态另计 |
| [Android 官网 1.0.19 (1000019)](https://static.cuberoot.me/downloads/android/latest.json) | [正式签名包](https://static.cuberoot.me/downloads/android/CubeRoot-1.0.19-1000019.apk) 已上线，SHA-256 前缀 `d2e7af152dd3`。版本包、latest.apk 和两份模型均核对哈希及 Range。Fold8 模拟器从 1.0.17 覆盖升级后，LSLL 随机和选定情况均已建房，房间码重入通过 | 未做真机升级验收 |
| [Google Play 1.0.17 (1000017)](https://play.google.com/console/u/1/developers/6323828446405834634/app/4976362312165645983/publishing/submission-activity/12/details) | [发布流水线](https://github.com/2017YANR02/cuberoot.me/actions/runs/53189292921) 于 12:00 提交正式版，自管式发布已关闭。第 12 号提交审核通过，12:37 全面发布。13:17 核实[美国区公开页](https://play.google.com/store/apps/details?id=me.cuberoot.app&hl=en_US&gl=US)显示 1.0.17 和安装按钮 | 未做真机升级验收 |
| 华为 Android 1.0.17 (1000017) 和原生鸿蒙 0.1.5 (1005) | 已分别验签。安装包 SHA-256 前缀依次为 `81043ef9da00`、`62fa62e51977`。鸿蒙已核对内层 HAP，包名及 7 项权限与 0.1.4 草稿一致 | 未提交。登录 AppGallery Connect 后复核上架资料、测试结果和立即上架选项 |

两端 Apple 审核账号与提交资料一致。已确认非管理员可登录，生产与沙盒会员接口均返回绑定信息和两项商品。未进行真实购买。已更新审核备注，包含大陆助手、公开社区、联机与分享。本次同步调整两个候选版本的英文关键词，删除与副标题重复的词，补充联机、多人和回放。已回读确认此次只修改英文关键词，重复警告消失。

### 2027-01-01 Apple 申报进度（洛杉矶时间）

- 两个构建已在 App Store Connect 填写标准加密算法，按当前销售地区回答不在法国分发。175 个地区中 148 个已启用，法国未启用，中国大陆已启用。本次未改销售地区。两端重新运行 `asc validate` 均为零错误、零阻断，剩余两条订阅图片建议。网页核对已发布的 App 隐私问卷共 18 类，含音频、照片或视频、用户内容、用户 ID 及产品交互，未修改问卷。
- [App 合规](https://appstoreconnect.apple.com/apps/6816632957/distribution/compliance)原有的大陆 AI 和安全评估声明均为 2026-11-20 选择的「否」。本次已将 AI 声明改为「是」，填报达摩院交互式多能型合成算法（网信算备330110507206401230035号），第三方技术选择「是」，上传 12 月 15 日双方签章的[通义千问合作证明](filing-and-identity.md#当前进度与下一步2026-11-26)，回读「待验证」。
- 安全评估改为「是」。[公安平台历史安全评估](https://beian.mps.gov.cn/web/business/safeEval/history)显示上海魔方根科技有限公司的 CubeRoot iOS 1.0.4 和 macOS 0.1.4 均为「审核通过」。已提交两条记录同屏的原始截图。报告栏限单文件，按 iOS、macOS 顺序合并两份四页盖章扫描件，逐页渲染与原件一致。Apple 回读「待验证」。这是历史评估材料，尚未取得 Apple 对本次版本的验证结果。
- 两端正式提交前分别确认审核单仅含目标版本且发布模式为 `AFTER_APPROVAL`。17:18 提交后，审核单与版本均回读 `WAITING_FOR_REVIEW`。苹果[大陆合规说明](https://developer.apple.com/help/app-store-connect/manage-compliance-information/view-china-mainland-compliance-information)及后台提示均说明材料随版本审核。两项声明提交和两端版本送审均已同步工作台。审核结果、合规验证与各地区实际可用性分开核对。

### 构建及审核路径核对

- iOS 27.2 的 iPhone 18 Pro 模拟器开发版已打开「计时 → 设置 → 人数」，确认「1人」至「4人」及「联机」均可见。选择「联机」后可见创建房间、加入房间和房间码输入框。设置中可见实时分享及生成分享链接。未创建实际房间或分享链接，未测试真机和商店安装包。

- 华为 Android 仅使用带 HMS 的候选包。使用 JDK 21、专属个推配置和无密钥版 AGC 配置，显式启用 `ANDROID_HMS_PUSH=true`。上传前比对已签 APK 的包名、版本、证书及权限清单，核对只有一个华为应用标识、推送自动初始化关闭，且没有引入生物识别权限。本次与华为和通用 Android 各自的 1.0.15 草稿对照，签名证书和权限清单一致。尚未验证 HMS 离线送达。

- 对照生产 API 第 `53189246537` 次部署的源映射与 `96341638d2`，论坛路由、助手入口、安全模块、计算模块和计时统计的 SHA-256 均一致。生产构建已含 `reviewAssistantRequest` 调用，纠正了 [12 月 29 日复核](filing-and-identity.md#2026-12-29-华为云真机app-改名和网信办主体)时发现的生产版本差异。安全和计算模块与 12 月 28 日专项复测版一致，但助手入口和计时统计已变，不能将旧样本结果直接记作线上实测。
- 本地助手安全与计算 55 项、论坛举报与管理员封禁等 17 项定向检查通过。仍需按线上版本核实真实模型响应、普通用户屏蔽、后台处置与设备权限拒绝路径。

## 2027-01-01 联机与分享更新（送审核对清单）

本轮按维护者决定恢复安装版内容，取代旧版地区开关和首发排除清单。审核范围包括 App 内打开的网站。部署 `/api/installed-forum` 的改动也会让仍轮询此接口的已发行 Apple 客户端收到可用状态，因此网站发布前也要核对影响，不能只看新版安装包。

- 在 `core/` 运行 `node scripts/apple-review.mjs --profile CubeRoot --content-only` 可只读检查年龄分级。2027-01-01 回读「用户生成内容」「消息与聊天」「社交媒体」均已启用。该检查没有修改商店资料。年龄分级与[中国大陆合规声明](https://developer.apple.com/help/app-store-connect/manage-compliance-information/view-china-mainland-compliance-information)分别核对。按候选包实际可用的助手、公开发布、链接分享和房间音视频功能复核声明及适用材料，不能直接沿用旧包的答案。
- 对照[审核指南 1.2](https://developer.apple.com/app-store/review/guidelines/#user-generated-content)，在非管理员账号下验证发帖过滤、举报入口、用户屏蔽和联系渠道，再用管理端验证举报处理。区分好友黑名单、论坛屏蔽和管理员封禁，分别记录实际效果。不要把未验证的能力写入审核备注。
- 核对商店隐私问卷及线上中英文隐私政策，覆盖房间身份和成绩、实时分享的范围与期限、回放短链接的服务器存储和音视频权限。用测试数据确认拒绝相机、麦克风权限后仍可普通计时。检查当前审核账号可用、iPhone 和 iPad 可找到订阅和恢复购买入口。用候选包核实下方路径后再提交。

**审核备注草稿**

**中文**

打开「计时 → 设置 → 计时 → 人数 → 联机」。在一台设备上创建房间，另一台设备输入四位房间码加入。两台设备可使用同一条打乱分别计时。「实时分享」位于人数设置下方，由用户主动生成链接。持有链接的人可查看当前分组最近最多 200 条成绩、计时状态及智能魔方复原过程。链接 4 小时后失效，也可提前结束分享。

**English**

Open Timer → Settings → Timing → Players → Online. Create a room on one device and enter its four-digit code on a second device. Each participant can time the same scramble independently. Live sharing appears below Players. The user creates a link that lets anyone with it view up to 200 recent solves in the current session, timer status and smart cube reconstructions. The link expires after four hours or when the user ends sharing.

## 历次提交记录

> 2026-12-31 iOS 视频复盘诊断（本地源码，未发布）。复盘失败、取消或进程中断时，正式包通过已有诊断接口自动上报，范围和保留期限见[隐私政策](../../core/packages/shared/src/privacy.ts)。上架前同步在线政策，核对 App Store Connect 的诊断数据披露和最终包隐私报告。没有接入第三方崩溃 SDK。管理员可在 `/admin/disk?tab=boot` 筛选 iOS 视频复盘，或用 `GET /v1/app/boot-diagnostics?code=TMR-RUNTIME-VREVIEW&limit=100` 查询。中断仅证明任务未完成，需结合苹果崩溃报告判断原因。

> 2026-12-22 登录增量（本地源码）。iOS 引入 Google Sign-In，iOS 和 Android 可选微信及抖音 SDK，鸿蒙引入微信 SDK，Mac App Store 版增加 Apple 登录权限。见[配置和验收清单](../product/apps/installed-login.md)。按最终构建核对第三方 SDK、隐私清单、应用信息及各渠道数据披露，特别是 iOS 同时链接的两款可选 SDK、微信剪贴板提示和 Android 合并清单。未进行签名包授权验收。

> 支付渠道增量（2026-10-13，源码）：Android `play` 保留 Google Play Billing；官网 `direct` 包复用网站支付宝／微信 H5 单次购买。原生读取包内渠道配置，direct 不注册或同步 Billing（当前依赖仍打包），通过系统浏览器经商户域名收银中转页支付，回到 App 后查服务端订单；不传递账号登录凭据，不把回跳当成支付成功。订单、金额、支付方交易记录与必要网络信息的数据流已补入网站隐私政策。既有 Play 订阅须在 Play 管理，换包不取消。此增量不代表 direct 已签名、发布或完成真机支付；证据和阻塞仅在路线图记账。

> 当前发行状态（2026-10-13）：所有者确认 Google Play 已成功上架。下方是旧构建的提交资料快照，其中 `NOT SUBMISSION READY` 及 `versionCode 1000` 不代表当前 Google Play 发行状态或线上版本。正式送审增量和发布证据以 [路线图](../product/apps/mobile-app-roadmap.md) 为准；本次未重新核验 Console。iOS 和后续新版本仍须按最终包独立复核。中国大陆 Android 渠道另见 [分发调研](./china-android-distribution.md)。

最后核对：2026-09-15（新增纪录通知源码；最终发布包仍待复核）
适用构建：`@cuberoot/mobile` `0.1.0`，Android `versionCode 1000`
应用标识：`me.cuberoot.app`

快照原始提交状态：`DRAFT — NOT SUBMISSION READY`（历史状态，Google Play 已被上方发行记录覆盖）。该快照已完成 iPhone 开发签名、覆盖安装和局部 UI 验证；门户已有会员有效期和开发者协议证据。快照中 4.8 登录 E2E、iOS BLE、会员 IAP、Paid Apps Agreement/税务/收款、全球含中国大陆材料、最终 archive 隐私报告、完整真机矩阵和商店素材仍待关闭。开发签名不等于分发签名、上传或审核完成；进度唯一账本仍是 `docs/product/apps/mobile-app-roadmap.md`。

适用范围仅为 `core/apps/mobile` 的 Android Google Play 与 iOS App Store 提交。`@cuberoot/app-ui` 虽由五端共用，Windows/macOS Tauri 和 HarmonyOS NEXT 的安装包、签名、公证、分发渠道与商店资料必须按各自平台另行验收；本文件、macOS 本地 DMG 或 Harmony unsigned HAP 都不能证明那些平台已可发布。

这份文件是 `0.1.0` 的版本锁定快照，也是 Google Play 提交表、未来 App Store Connect 提交表和审核备注的单一工作稿。发布下一版本时先复制或整体更新版本事实，不得只改其中一处。每次加入登录、云同步、分析、崩溃上报、广告、付费、BLE 或新的原生权限后，必须先更新本文件和隐私政策，再生成新商店构建。

状态标记：

- `[已核对]`：已从当前源码、依赖或签名构建中验证。
- `[提交前复核]`：内容已有草稿，但必须针对最终上传包再核对。
- `[所有者填写]`：需要公司、账号或市场决策，代码无法替代。
- `[iOS 发布待验]`：开发签名/真机运行已有证据，但发布资格、Release archive、上传或商店状态尚未确认。

## 1. 当前可直接复用的应用事实

2026-10-06 内测构建增量（覆盖下方历史 1000 快照，不代表正式上架资料已完成）：候选包为 `0.1.0 (1003)`，包名/minSdk 26/targetSdk 36 不变。包含浏览器登录回跳的安全存储读取修复，以及近期已提交的计时器/设备功能。相对 1001，最终 APK 新增 `RECORD_AUDIO` / `MODIFY_AUDIO_SETTINGS` 用于 Stackmat 本机音频输入，并显式将麦克风硬件声明为可选；其他权限未新增。正式发行前须复核 Android Stackmat 权限拒绝、音频生命周期及隐私说明，不能沿用旧版“不请求麦克风”的描述。商店发布状态和真机验收仍分别记录于路线图。

2026-10-04 Google Play 增量：Android 已接入 Billing Library 9.1.0 源码与独立交易归属/权益账本，新增 `com.android.vending.BILLING` 普通权限；购买记录、随机混淆账号标识、Google 订阅状态与退款处理须纳入最终 Data safety。商家、商品、服务账号、RTDN、签名包和真实内测以 [配置清单](google-play-billing-setup.md) 及路线图的分层证据为准，当前仍不代表内购已开通。商店图标/头图/两张截图与初始表单已在 Console 保存；截图来自 iPhone，最终 Android 包仍需实机核对。

| 字段 | 当前值 | 状态 |
|---|---|---|
| 应用名 | CubeRoot | 已核对 |
| Android application ID | `me.cuberoot.app` | 已核对 |
| 当前版本 | `0.1.0`（`versionCode 1000`） | 已核对 |
| 默认商店语言 | English | 提交前复核 |
| 第二语言 | 简体中文 | 已核对 |
| 支持邮箱 | `yrmfxc@gmail.com` | 已核对 |
| 发布者法定名称、地址、电话 | Apple 当前走个人会员路线，Google Play 走组织路线；由所有者确认各商店公开资料，不混用个人/组织身份 | 提交前阻塞 |
| 英文隐私政策 | `https://cuberoot.me/privacy` | 源码已完成，推送部署后复核 |
| 中文隐私政策 | `https://cuberoot.me/zh/privacy` | 源码已完成，推送部署后复核 |
| 登录要求 | 核心计时无需账号；设置中可选登录同一 CubeRoot 网站账号 | 已核对 |
| 广告 | 无 | 已核对 |
| 付费/订阅 | 网站已有会员。Apple 渠道首批为个人会员自动续费月卡和年卡，价格由 StoreKit 按商店地区提供 | 已通过购买与恢复沙盒验收，随 iOS 1.0.2 等待审核 |
| 用户生成内容/聊天 | 必须包含 Tools 在线页面的实际可达范围，不能仅按本地计时器回答“无”；论坛、评论、公开资料及多人功能须逐项复核 | 提交前复核 |
| 核心功能 | 本地优先计时、43 项目录与按项目 provider、真实比赛打乱的有界在线缓存、历史记录、罚时、备注、统计、JSON 备份与恢复、可选原生 BLE 智能魔方；工具与账号复用网站唯一页面，登录不代表上传计时数据 | 已核对 |

当前 App 不是启动即打开远程整站的 WebView 套壳。计时器、历史、统计和 IndexedDB 存储打进同一个 React + Vite 包；工具与“我的”则在共用三栏内显示网站 canonical 页面，不复制网站卡片、路由或账号表单。已映射的 19 个 WCA 项目会从 CubeRoot API 下载公开比赛打乱并在本机保存最多 50 条、最长 7 天；冷启动无缓存且断网时明确显示不可用/错误，不用随机题冒充比赛真题。无 WCA 映射的项目按网站契约使用同项目本地 provider。账号交互通过系统浏览器走网站唯一 LoginForm 的 PKCE 流，再把短期交接结果写入原生安全存储；当前计时记录、备注和设置仍只保存在本机。

## 2. Google Play Data safety 草稿

Google 将“收集”定义为把数据从设备传给开发者或第三方。当前版本的计时记录与设置只在设备本地处理；用户主动导出 JSON 属于用户发起的本地文件/系统分享流程，App 不会自动上传。智能魔方的扫描结果、蓝牙地址和连接状态在本机处理；成绩会在本机持久化转动、设备型号/名称及可选姿态轨迹，用户可主动分享包含回放数据的链接，不自动上传这些成绩。App 会向 CubeRoot API 请求公开比赛打乱，服务器会处理并记录 IP 地址、设备或客户端类型等标准网络信息，因此最终问卷不能继续按“没有远程 API”直接回答 No。依据：[Google Play Data safety 填写说明](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en)。

针对当前 `0.1.0`：

| 控制台问题 | 草稿答案 | 依据 |
|---|---|---|
| App 是否收集或分享需要声明的用户数据 | 提交前复核，不能预填 No | 比赛打乱请求会让自有服务器处理并记录 IP 与客户端类型；计时数据、备注和设置不上传，且没有分析、广告或崩溃上报 |
| 数据是否在传输中加密 | Yes（提交前以最终包和控制台字段复核） | 比赛打乱请求使用 `https://api.cuberoot.me`；不得把 HTTPS 等同于“不收集数据” |
| 是否提供账号创建 | Yes | 可选登录从“我的”进入网站当前 provider 集，实际凭据交互由系统浏览器中的唯一 LoginForm 完成；App 核心计时不要求账号 |
| 是否允许用户请求删除数据 | Yes | App 内提供网站统一账号注销入口；单条记录可删除，清除 App 存储或卸载可删除全部本地数据。最终控制台填写公开删除 URL |
| 是否经过独立安全审查 | No | 当前没有第三方认证，不得误填 |

提交前必须重新执行：

1. 对最终 AAB 的合并 manifest、运行时权限和依赖清单做一次扫描。
2. 确认没有临时调试、日志上传、分析或崩溃上报依赖进入 release。
3. 实机导出一次备份，确认只交给用户选择的系统目标，不会自动上传。
4. 如果功能或依赖发生变化，逐项重填，不复制旧版本答案。

Google 要求所有已发布 App 完成 Data safety 表并提供隐私政策，即使 App 不收集数据；只留在 internal testing 的 App 有单独例外。隐私政策必须是公开、可访问、非 PDF 的网页。

## 3. Google Play App content 草稿

| 项目 | 草稿 | 状态 |
|---|---|---|
| App access | 核心计时、历史、设置、备份无需账号；可选账号区显示网站当前 provider 集，并把登录交给系统浏览器。提交前按最终 provider、Apple 4.8 方案和控制台要求准备可用审核账号或说明 | 提交前复核 |
| Ads | No | 已核对 |
| Content rating | 按整个 App（含 Tools 在线页面、论坛/评论和多人入口）的实际可达内容逐项填写；不得按本地计时器范围预填全 No，由控制台计算评级 | 提交前复核 |
| Target audience | 不默认选择儿童年龄段；由所有者根据实际营销对象选择 | 所有者填写 |
| News app | No | 已核对 |
| Government app | No | 已核对 |
| Financial features | None | 已核对 |
| Health features | None | 已核对 |
| Data deletion URL | `https://cuberoot.me/account?view=delete`（中文入口可用 `/zh/account?view=delete`） | 源码入口已完成，部署后复核 |

App 已允许通过系统浏览器创建同一网站账号，并提供 App 内可达的网站注销入口；提交前必须验证公开删除 URL、真实账号注销和控制台 User Data/Account deletion 回答一致。依据：[Google Play User Data 政策](https://support.google.com/googleplay/android-developer/answer/10144311)。

## 4. Android 权限与 SDK 清单

### 4.1 历史 release manifest 与本次增量

- `android.permission.INTERNET`
- `android.permission.ACCESS_NETWORK_STATE`
- `android.permission.VIBRATE`（普通权限，用于计时器 ready/stop 触觉反馈，不弹运行时授权框）
- Capacitor 生成的应用签名级动态 receiver 权限
- Android 12+：`android.permission.BLUETOOTH_SCAN`（`neverForLocation`）与 `android.permission.BLUETOOTH_CONNECT`，只在用户点击连接智能魔方后请求“附近设备”授权
- Android 11 及以下兼容：`BLUETOOTH` / `BLUETOOTH_ADMIN`、`ACCESS_COARSE_LOCATION` / `ACCESS_FINE_LOCATION` 均限制为 `maxSdkVersion=30`
- BLE 硬件声明为 `required=false`；没有 BLE 或不授权的设备仍可使用普通计时器
- 旧 release 没有相机、麦克风、通讯录、存储或通知权限；本次 Android 新增 `POST_NOTIFICATIONS`，不能沿用“无通知权限”答案
- `android:allowBackup="false"`

2026-09-16 的 [CI Android 构建](https://github.com/2017YANR02/cuberoot.me/actions/runs/35061047653/job/104681244124)（`ab783cbeab`）已完成 APK/AAB 构建和 CI 临时证书签名验证；release APK 清单确认新增 `ACCESS_WIFI_STATE`（网络状态）、`POST_NOTIFICATIONS`（通知）、`com.vivo.notification.permission.BADGE_ICON`（角标）和 `getui.permission.GetuiService.me.cuberoot.app`（推送服务权限）。该次任务在旧权限白名单比对处失败，CI 白名单现同步这四项，继续逐项精确比对，不允许任意 SDK 权限通过。此证据不代表启用真实厂商配置后的最终 AAB 或通知真机验收；条件厂商依赖改变时必须重新扫描最终产物。

### 4.2 当前运行时依赖

- `@capacitor/core` / `@capacitor/android`：官方原生容器
- `@capacitor/browser`：承载网站唯一 LoginForm 的 PKCE 登录交互，并在用户主动操作时打开外部页面
- `@capacitor/app`：接收系统浏览器登录后的 App deep link，并读取 App 标识
- `@capacitor/network`：只显示设备在线/离线状态
- `@capacitor/haptics`：只在计时器 ready 和停止时提供设备触觉反馈，不读取或上传数据
- `@capacitor-community/bluetooth-le`：用户主动连接时扫描并连接附近的兼容智能魔方；设备名称/地址用于本机连接与 GAN 密钥派生，转动和状态在本机处理，不上传扫描列表、地址或实时魔方数据
- `@aparajita/capacitor-secure-storage`：将 CubeRoot 会话保存在 iOS Keychain 或 Android Keystore 保护的加密存储中；禁用 iCloud 同步
- Android 个推 `gtsdk 3.3.15.0` / `gtc 3.3.3.0`：纪录系统通知；仅客户端/服务端配置齐全且登录、同意 SDK 隐私、允许系统通知后初始化。条件厂商依赖见 [配置说明](../operations/record-notification-setup.md)。安全存储另保存设备随机撤销凭据，退出断网时重试，不保留旧 JWT。
- React / React DOM：本地界面渲染
- `@cuberoot/shared`：网站与 App 共用的计时数据模型、迁移和打乱逻辑
- `@cuberoot/timer-ui`：网站与 App 共用的计时界面组件和七段字体
- `@cuberoot/event-icon`：网站与 App 共用的项目图标资产和渲染组件
- `@cuberoot/visualcube`：网站与 App 共用的魔方状态 SVG 渲染器

Android 还包含个推传递依赖卓信 ID `3.3.7.58976`（中互智安（北京）科技有限公司），用于设备识别与安全风控，数据范围包含设备特征与应用信息，见[卓信隐私政策](https://zxid.mobileservice.cn/privacy)。CubeRoot 关闭个推智能/应景/应急推送、跨应用链路合并及 IMEI/IMSI/MAC/ICCID/序列号/广告 ID/基站信息采集开关；源码移除电话状态、任务列表、全量应用列表、后台定位权限，禁止 SDK 合并开启明文流量。旧 Android 的 BLE 兼容定位权限仍保留。最终 SDK 实际行为仍须真机验证。

Android 当前已包含第三方推送 SDK，不再宣称“无推送 SDK”。个推提供者为每日互动股份有限公司，数据处理范围包括设备标识、设备/应用和网络信息，可选信息及定位权限见[官方隐私政策](https://docs.getui.com/privacy/)；CubeRoot 不启用广告画像或电子围栏，但不能据此声称第三方 SDK 不处理设备信息。系统通知可包含比赛纪录、评论、私信等消息正文，按系统设置显示在锁屏。账号与设备绑定、通知偏好、已验证邮箱、撤销/保留规则须同步到最终 Data safety 和隐私声明；iOS 尚未接入该 SDK。

Mobile 不复制登录表单；“我的”显示网站实际 provider，凭据交互由系统浏览器中的网站 LoginForm 执行。最终 AAB、Data safety、隐私政策和审核备注必须与实际 SDK/权限一致。未取得同意前不初始化的源码门槛已实现，仍需最终包冷启动/拒绝权限实测；未配置 SDK AppID 的 debug 包不能作为真实推送验证。官网隐私政策本轮只改本地源码，尚未发布。

## 5. Google Play 商店文案

### 5.1 英文

App name:

```text
CubeRoot
```

Short description:

```text
Offline speedcubing timer with WCA-style scrambles and local history.
```

Full description:

```text
CubeRoot brings timing, speedcubing tools, and your CubeRoot account together in one app.

• Time solves with touch-and-hold controls or a connected keyboard
• Select supported puzzle events and scramble sources
• Use competition scrambles online or from a valid local cache
• Use optional 15-second inspection with automatic +2 and DNF penalties
• Review solve history, edit penalties, and add comments
• Track your best time, ao5, and ao12
• Export and import a versioned JSON backup
• Choose English or Simplified Chinese and follow the system light or dark theme

No account is required for timing. Optional sign-in uses the same CubeRoot account and configured sign-in options as the website. Your timer history remains local and is not uploaded automatically.

The Tools and Account tabs display CubeRoot's online pages and require a network connection. Local timing and history remain on your device. Competition scrambles require network access or a valid local cache; unavailable competition scrambles are never silently replaced with random ones.
```

Release notes `0.1.0`:

```text
Initial release candidate: local timing and history, puzzle and scramble selection, inspection penalties, statistics, bilingual themes, JSON backup and restore, and online Tools and Account tabs.
```

### 5.2 简体中文

应用名：

```text
CubeRoot
```

简短说明：

```text
离线魔方计时器，支持 WCA 风格打乱、本地记录与统计。
```

完整说明：

```text
CubeRoot 将计时、魔方工具与 CubeRoot 账号整合在同一个 App 中。

• 触摸按住或连接键盘进行计时
• 选择支持的魔方项目与打乱来源
• 在线或通过有效本地缓存使用比赛打乱
• 可启用 15 秒观察，并自动判定 +2 与 DNF
• 查看历史、修改罚时并添加备注
• 统计最佳、ao5 与 ao12
• 导入和导出带版本信息的 JSON 备份
• 支持英文、简体中文及跟随系统的深浅主题

计时无需账号；可选登录复用网站同一 CubeRoot 账号与已配置的登录方式。计时记录仍保存在本机，不会因登录而自动上传。

“工具”和“我的”展示 CubeRoot 在线页面，需要网络连接。本地计时和历史记录保存在设备上；比赛打乱需要网络或有效本地缓存，不可用时不会悄悄替换为随机题。
```

版本说明 `0.1.0`：

```text
首发候选版：本地计时与历史、项目和打乱选择、观察罚时、统计、双语主题、JSON 备份与恢复，以及在线“工具”和“我的”三栏体验。
```

## 6. Google Play 审核备注

可直接粘贴并按最终构建调整：

```text
CubeRoot requires no account or subscription for basic local timing. Competition scrambles require either a valid local cache or network access; the app reports an unavailable state instead of substituting a random scramble. Optional account sign-in from the Account tab uses CubeRoot's canonical provider screen and completes credentials in the system browser; timer records remain local and are not uploaded by signing in.

To test: hold the main timer area until it turns ready, release to start, then tap to stop. History, penalties, comments, backup/import, language, theme, privacy, support, and version are available from the bottom navigation and Settings.

Credential entry for sign-in and user-selected external pages intentionally use the system browser. Tools and Account remain visible in the app's shared three-tab shell. Timer records and preferences remain local to the app and are not uploaded automatically.
```

## 7. 截图和素材拍摄表

**当前批次**见[全平台商店截图与上传清单](app-store-screenshots/README.md)。下一次更新优先使用清单中的简体中文和英文 PNG。Apple Watch 选择原始截图，Google Play、国内 Android、华为 Android 和原生鸿蒙分开取图。先核对候选包和控制台当前要求，再替换相应语言及设备组。

**历史回执**　iOS 1.0.9 使用 [2026-11-23 定稿](app-store-screenshots/2026-11-23/)。2026-12-21（洛杉矶时间）已上传并回读 30 张，均为 `COMPLETE`。当时每种语言含 iPhone 竖屏、13 英寸 iPad Pro 竖屏和横屏各五张，计时图放大真实比赛来源行。iPad 先竖后横，当时保留原 Apple Watch 截图。新批次的数量、方向和手表内容见当前清单。

需要的非截图素材：

- [x] 512×512 App 图标已有统一生成源。
- [x] Android launcher 和系统启动页由同一品牌源生成。
- [ ] Google Play feature graphic。（在最终商店视觉方向确认后制作）
- [ ] Android 竖屏图已备，提交前按实际渠道在代表性真机复核。
- [ ] 宣传视频。（首发非必需，不为凑资料制作）

## 8. 发布者与控制台待填项

以下内容不得由代码猜测：

- [ ] Google Play 组织账号已完成注册、付费和验证。
- [ ] 公开开发者/组织名称与营业执照一致。
- [ ] 公开地址和联系电话已确认。
- [ ] 目标受众年龄段已由所有者确认。
- [ ] App 类别已确认；候选为 Sports，但以实际定位为准。
- [ ] 国家/地区发布范围已确认，并排除无法履约或法律要求尚未满足的地区。
- [ ] 生产上传密钥已在密码管理和离线备份流程中保存。
- [ ] Play App Signing 已启用，内部测试 AAB 已验证安装、升级和回滚。
- [ ] 最终隐私政策 URL 已在线打开并与当前构建一致。

CubeRoot 走组织账号路线，不把新个人账号的 12 人/14 天要求自动套用。完成组织验证后，以 Play Console 对该账号实际显示的测试门槛为准；无论是否有硬性人数要求，都应做 internal/closed 真实设备测试。官方个人账号规则：[App testing requirements](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en)。

## 9. Apple App Store 预备草稿

这是 iOS 本地技术验证后的起点，不代表已经完成 App Store 提交：

- `[已核对]` iOS 与 Android 使用同一个 `@cuberoot/app-ui` React 产品层和同一 Capacitor 8 宿主；`@capacitor/ios` 为 `8.5.0`，Bundle ID 为 `me.cuberoot.app`。
- `[已核对]` Xcode 26.6（build 17F113）已完成 iOS 26.5 Simulator Debug 构建、安装和启动；Automatic Signing 已启用。
- `[已核对]` iOS App Icon 与深浅启动图由网站 canonical 品牌 SVG 机械生成，并纳入 CI 漂移检查；不是第二套手工素材。
- `[已核对]` 2026-09-11 选择 Team 后，`me.cuberoot.app` 开发签名、`codesign` 校验、iPhone 15 Pro Max / iOS 26.6.1 覆盖安装与启动通过；当前共享 bundle 已 build + sync，Appium 截图确认“难度”顶栏、“最优打乱”设置内和 1 条旧成绩保留。完整回归范围见路线图，不将这条局部证据视为商店验收。
- `[已核对]` 2026-09-11 Apple Developer 门户显示个人 Team `R25HL7AXXK`、续费日期 `2027-09-11`，Program License Agreement 于 9 月 10 日接受、Developer Agreement 于 9 月 3 日接受，所见页面无待处理提示；页面没有字面 `Active`，不另造该标签。
- `[iOS 发布待验]` 上述协议不是 App Store Connect Paid Apps Agreement；IAP 税务/收款、Release Archive、上传和 TestFlight 仍待验证。
- `[iOS 发布待验]` 网站当前显示第三方主账号 provider，但尚无完成真实账号 E2E 的 Apple 4.8 等价登录；在网站唯一 LoginForm/后端同源补齐并实测前，不得提交审核或隐藏 provider 冒充完成。

- iOS 与 Android 都会请求公开比赛打乱；可选登录还会处理邮箱或手机号对应的 CubeRoot 账号、显示名、WCA ID、会话凭证与标准网络信息。App Privacy 必须针对最终构建重新判断联系人信息、用户 ID、IP/客户端信息的类别、用途、关联性和保留方式，不能预填“Data Not Collected”。计时记录、备注和设置仍只保存在设备本地。
- 必须在最终 iOS archive 中生成并检查 Xcode Privacy Report，核对 App 与第三方 SDK 的隐私清单、required-reason API、诊断、分析、账号和网络行为；当前尚无可用于发布结论的 archive/report 证据。
- `[模拟器证据]` 当前 Debug `.app` 内能看到 Capacitor 与 Cordova 自带的 `PrivacyInfo.xcprivacy`，两者声明不跟踪、无收集项和无 required-reason API；KeychainSwift 源包也带同类清单，但没有作为独立文件出现在当前 `.app`。这只是未签名 Simulator 包扫描，不能替代最终 Release archive 的合并隐私报告，也不能决定 App Store Connect 的数据标签。
- App Store 的隐私回答要包含第三方伙伴代码的数据实践，不能只看 CubeRoot 自己写的代码。依据：[Apple App Privacy Details](https://developer.apple.com/app-store/app-privacy-details/)。
- 支持 URL 和隐私 URL 可沿用公开网页；截图、设备尺寸、年龄评级和出口合规要在 App Store Connect 中按最终构建填写。
- Windows 不能完成最终 iOS 签名和上传；需要 macOS/Xcode 或受控的 macOS CI。上传构建的官方路径见：[Upload builds](https://developer.apple.com/help/app-store-connect/manage-builds/upload-builds/)。

### 9.1 开发与商店准备并行

先做账号、配置与资料，不必等所有界面定稿；最终截图和上传包则来自已验收候选版。下表是操作说明，不是第二份进度账本；完成状态只更新路线图第 0 节。

| 现在可准备 | 操作路径 / 边界 |
|---|---|
| 会员与协议 | Apple Developer → Account → Membership details 核对会员状态、到期日与 Team；App Store Connect → Business 核对协议。法律协议由 Account Holder 阅读并接受，AI 不代签 |
| 应用条目 | App Store Connect → Apps → `+` → New App；先查是否已有 CubeRoot，复用 `me.cuberoot.app`，不要新造 Bundle ID。名称、默认语言与 SKU 由所有者确认后创建 |
| 登录配置 | 在现有网站唯一账号体系中配置 Sign in with Apple，沿用 App 的系统 Browser → PKCE → 一次性票据流程；门户资源、私钥和真实账号验收见下节，不创建 iOS 私有账号系统 |
| 资料草稿 | 准备双语介绍、支持/隐私 URL、真实账号删除路径、审核账号与 BLE 测试说明；类别、年龄、地区、公开身份、欧盟 trader 和大陆备案由所有者确认 |
| 最终候选版 | 完成核心计时、升级数据保留、登录/注销、BLE、离线与权限测试后，拍最终截图；从同一候选版 Archive、校验、上传，再在 TestFlight 测同一个构建 |

官方说明：[账号首页与会员信息](https://developer.apple.com/help/account/basics/account-landing-page/)、[新建应用条目](https://developer.apple.com/help/app-store-connect/create-an-app-record/add-a-new-app/)、[App Store Connect 工作流](https://developer.apple.com/help/app-store-connect/get-started/app-store-connect-workflow/)。创建条目不等于上传，更不等于提交审核或公开发布。

### 9.2 Sign in with Apple 门户与验收

先查询现有资源再创建；以下是维护流程，已完成的门户配置见本节证据，不要重复注册资源。源码、门户配置与线上启用仍是不同层级：

1. Apple Developer → Certificates, Identifiers & Profiles → Identifiers → `me.cuberoot.app` → Sign in with Apple → Configure；首次启用时配置 primary App ID，保留既有 Bundle ID。
2. Identifiers → Services IDs：复用已有、与 CubeRoot 匹配的 Services ID；没有时再通过 `+` → Services ID 注册。进入 Sign in with Apple → Configure，选择上述 primary App ID，登记真实网站域名与后端 HTTPS return URL；值必须与服务端配置逐字一致，不能拿 `me.cuberoot.app://auth/callback` 代替 Apple 的 Web return URL。
3. Keys → 对应 Sign in with Apple key：确认 primary App ID 与 key ID。新私钥仅在确有需要时创建，下载后直接进入仓库外受控密钥存储；不进 Git、不贴聊天、不写进 App bundle 或前端环境变量。生产配置值应走既有后端 secret 管理，不能把源码接入记成生产启用。
4. 如需给隐藏邮箱用户发送邮件：Services → Sign in with Apple for Email Communication → Configure，登记实际发信域名/地址并核对 SPF/DKIM；“能登录”不等于 relay 邮件可达。
5. 分别实测首次授权、隐藏邮箱、再次登录、取消、过期/重复回调、已有账号绑定/解绑，以及 App Browser 回跳、退出与账号注销。删除使用 Apple 登录的账号时，还必须验证 Apple token 撤销，不只清本地 Keychain 或站内账号。

官方依据：[Web 配置](https://developer.apple.com/help/account/capabilities/configure-sign-in-with-apple-for-the-web/)、[私钥与 primary App ID](https://developer.apple.com/help/account/capabilities/create-a-sign-in-with-apple-private-key/)、[邮件 relay](https://developer.apple.com/help/account/capabilities/configure-private-email-relay-service/)、[账号删除](https://developer.apple.com/support/offering-account-deletion-in-your-app/)。门户/生产配置、E2E 和最终审核必须分开记账。

当前后端配置契约（代码接入不等于已部署；私钥实际值不得填入本文）：

| 服务端变量 | 取值来源 / 用途 |
|---|---|
| `APPLE_LOGIN_ENABLED` | 完整配置并准备启用时设为 `1`；未配置不能显示可用登录 |
| `APPLE_CLIENT_ID` | `me.cuberoot.web`；2026-09-11 已实际注册并关联 primary App ID `me.cuberoot.app` |
| `APPLE_TEAM_ID` / `APPLE_KEY_ID` | 实际 primary App ID 所属 Team 与对应 Sign in with Apple key ID |
| `APPLE_PRIVATE_KEY` | `.p8` PEM 内容，仅由既有安全部署环境注入，不进前端、App、日志或 Git |
| `APPLE_REDIRECT_URI` | `https://api.cuberoot.me/v1/auth/apple/callback`，必须与 Services ID 的 HTTPS return URL 一致 |
| `APPLE_TOKEN_ENCRYPTION_KEY_V1` | 独立 32-byte base64 服务端密钥，用于 Apple refresh token 的 AES-GCM 加密；与签名 key/JWT secret 分离 |
| `JWT_SECRET` / `PUBLIC_SITE_ORIGIN` | 复用现有 CubeRoot 会话和 canonical 网站 origin，不再建 Apple 专属会话体系 |

Apple `form_post` 回调通过 303 返回网站既有 `/auth/social/callback`。浏览器交接以 state + S256 challenge/verifier 绑定，再复用已有 App PKCE/一次性票据；不把 verifier 或长期 token 放 URL。身份依据 Apple 验签后的 `sub`，不按邮箱自动合并，也不保存 Apple 邮箱；仅请求 email scope，不请求姓名。refresh token 加密保存在现有 `auth_identities`；解绑/注销前必须验证 Apple revoke 成功，失败保留记录供重试。当前尚无真实 Apple 登录、隐藏邮箱、解绑/注销、外部撤销通知和五端 PKCE E2E 证据；不能提前关闭 Apple 4.8 门槛。

首次身份选择增量（2026-09-11，本地实现）：Google、Apple、微信、QQ、支付宝和 WCA 的网站授权，未知身份先不创建账号，用户明确选择新建或验证已有账号后再确认绑定。`0232_auth_identity_pending` 仅保存短期票据摘要、已验证身份资料及必要的 Apple 加密凭据，认证尝试 15 分钟过期，后台每分钟清理到期记录；成功确认时身份和凭据在同一事务迁入原账号体系。浏览器仅在 sessionStorage 保存短期不透明票据，不把它放入 URL。放弃未完成流程不等于撤销 Apple 授权；既有解绑/注销的 revoke 规则不变。最终隐私披露需包含这段短期认证数据处理；此项不证明个人授权或五端回跳已验收。

2026-09-11 门户配置证据：primary App ID `me.cuberoot.app` 和 Services ID `me.cuberoot.web` 已注册、关联，域名 `cuberoot.me`、`www.cuberoot.me`、`api.cuberoot.me` 与上表 HTTPS return URL 已配置，所有者 Save 后返回列表。先前“没有可用 identifier，无法建 SIWA key”的阻塞已解除；所有者已生成并下载 `.p8`，本机 `openssl pkey -check -noout` 返回 `Key valid`，文件权限设为 `600`。私钥内容和本机路径不记入本文件、不入 Git；仍未证明生产已注入配置、Apple 令牌交换或登录 E2E。IAP 商品/价格/周期决策继续待所有者确认，SIWA 配置不意味着已启动付费商品配置。

同日后续部署证据：源码 `83ef9a85d` 的 Core / Next / Vercel 部署已成功，`0231` 迁移摘要与生产 ledger 一致，服务器 Apple 配置已安全注入，公开 provider 返回 `apple: true`。隔离浏览器已从生产中文登录按钮进入 Apple 官方授权页面，确认显示 CubeRoot Web Login；有效 state 的取消回调也已通过。完整记录见路线图阶段 6。此项仅关闭配置、部署与授权入口检查，不证明个人凭据授权、隐藏邮箱、App 回跳、绑定/解绑或撤销/注销通过；`DRAFT — NOT SUBMISSION READY` 不变。

### 9.3 首发与后续更新

防重复账号本地增量：邮箱/手机号验证码及抖音未知身份先进入既有 15 分钟待确认流程，明确新建或验证旧号后才完成；`0234_auth_identity_choice_providers` 扩展既有表的 provider 约束，不新建账号体系。抖音通过网站原账号生成的独立 10 分钟绑定码进行目标预览与主动绑定，验证码仍只保存摘要并限次验证，pending 不进入 URL 或小程序持久化存储。此项需后端迁移、网站部署与新版小程序发布；旧小程序遇到新身份确认响应不得静默创建。尚不代表真实 provider、五端回跳、退出/注销或商店验收通过，也不代表微信手机号授权或 Apple IAP 已接入。

2026-09-12 后续增量：微信手机号实时验证已本地接入既有账号体系；命中手机号原账号后显示目标并要求确认，未知号码保留验证旧号/明确创建。微信与手机号同事务绑定，不自动合并；短期手机号认证资料 15 分钟过期并清理，成功后必要身份数据进入原账号身份表。隐私政策已同步数据用途与生命周期。仍需部署、微信实时手机号能力/额度及后台隐私声明核验、新版小程序上传和真机验收；不据此勾选 iOS 原生、Apple IAP 或商店发布完成。

兼容性门槛：不可撤销的账号合并请求现在必须携带已确认来源账号 `expectedSourceUid`，服务端在验证/消费合并码之前核对。旧客户端缺字段或跨标签切换账号均失败关闭；网站与 API 应协同发布，旧页面刷新后再操作，不能为了兼容恢复可能合并错误来源账号的旧路径。账号绑定码及合并码签发同样必须核对 `expectedUid`。

2026-09-11 登录 UI/UX 本地验收补充：网站唯一登录/绑定组件已覆盖 Apple provider 可用性、失败重试、等待取消与卸载/BFCache 恢复；请求时限包含响应体读取。App 的账号管理 Browser 启动有独立期限，旧 web-ticket 不得在登出/换号后恢复旧会话。真实 LoginForm 的中英 × 320/390px × 深浅主题 × 正常/等待/取消/真实 502 错误共 32 格浏览器验证通过，无溢出/截字/页面异常；API 使用隔离响应，未连接 Apple。服务暂不可用错误复用双语提示，不直接显示英文后端错误。这些是组件/协议回归证据，尚未完成真实 Apple 授权、隐藏邮箱、退出/注销及五平台回跳矩阵，不能据此解除 4.8 提交阻塞。

本次智能魔方增量会在本机成绩中保存动作与可选姿态轨迹、设备型号/名称，并提供用户主动分享回放入口；不新增自动上传。最终隐私说明、审核备注和数据问卷须与这一持久化/分享行为对齐，不能再把所有转动数据描述成“只在内存中”。

| 环节 | 首发 | 后续 App 代码更新 |
|---|---|---|
| ① 测试 | 首发核心矩阵 | 测变更范围，并保留升级、登录/注销与 BLE 等必要回归 |
| ② 商店资料 | 创建条目并准备完整资料 | 复用既有条目；更新版本说明及有变化的截图、隐私、权限等 |
| ③ 构建上传 | build + sync → Release Archive/校验 → 上传/处理 | 同样需要新构建与上传；先与控制台核对版本和未用 build number |
| ④ TestFlight | 项目首发建议完成内部测试 | 按风险安排；不是 Apple 规定每次上架的必经步骤，外部测试另有 Beta App Review |
| ⑤ 审核发布 | 选择已测试构建提交 App Review，通过后按所有者确认的方式发布 | 同样提交新版审核；不是只做第 ⑤ 步 |

仅更新兼容 API、比赛/公式等服务器数据通常不需新 App 包；`app-ui`、`timer-ui`、宿主、原生权限或包内 React/TS/CSS 变化则需重建受影响平台。网站部署不等于用户手机里的包自动更新；不要为免审核增加远程可执行代码热更新。日常命令继续复用 Mobile README，不另建第二套发布脚本。

官方依据：[上传构建](https://developer.apple.com/help/app-store-connect/manage-builds/upload-builds/)、[TestFlight](https://developer.apple.com/testflight/)、[创建后续版本](https://developer.apple.com/help/app-store-connect/update-your-app/create-a-new-version/)、[发布流程](https://developer.apple.com/help/app-store-connect/manage-your-apps-availability/overview-of-publishing-your-app-on-the-app-store/)。流程资料核对日期：2026-09-11；账号、隐私或政策变化时重新核实。

### 9.4 会员内购：复用现状与实施边界

**2026-11-23 首批订阅验收与送审记录（PST）**

- 付费协议更新已由维护者接受，App Store Connect 的待处理提示已消失。订阅组 `22424056` 包含 `me.cuberoot.app.membership.monthly` 和 `me.cuberoot.app.membership.yearly` 两项自动续费商品，两项审核截图均已上传。
- iPhone 15 Pro Max 使用真实 Apple Sandbox 分别完成月卡和年卡的购买、服务端验签、CubeRoot 权益到账与恢复。恢复未重复增加会员时长。月卡观察到自动续费开启，Sandbox V2 测试通知已收到并入库。实际续期扣款、取消至到期、退款、账单重试及月年切换仍待专项验收。
- 原先仅包含 iOS 版本的提交已撤回。23:41 将 iOS `1.0.2 (8)`、订阅组和两项商品放在同一份审核中重新提交，审核记录 `63c0190e-a8d1-4682-9c35-f979b1c14667`。版本与两项商品回读为 `WAITING_FOR_REVIEW`，版本设为审核通过后自动发布。App Review 专用 CubeRoot 登录已验证，凭据仅保存在受限审核字段和本机 Git 忽略的凭据文件。
- 正式验单开关已启用，健康检查通过。审核账号调用构建 8 使用的入口及显式 Sandbox 入口均能取得账号绑定令牌与两项商品 ID。正式交易验收待 Apple 批准商品且版本上线后进行。真机与提审回执在维护者本机 `.local-data/ios-iap-review-20261123/`。

**2026-09-29 首次接入记录**：首发商品已在 App Store Connect 创建：`me.cuberoot.app.membership.monthly` / `me.cuberoot.app.membership.yearly`，同一组同一等级，CNY 29.90 / 299，自动续费，148 个非欧盟地区；家庭共享、促销与优惠码不启用。当前源码已接 StoreKit 2 商品、购买、恢复、交易更新和管理订阅，经既有安全会话发送交易到 API；API 使用 Apple 官方库验签并查询当前订阅状态，0254 migration 将有效 Apple 权益与原网站会员取较长有效期（不叠加时长）。账号合并保留原 token，注销解除关联；失败交易不提前 finish。iOS 内网站付款弹窗改为 Apple 内购入口。

本地实现和验证不等于上线或 Sandbox 验收。已完成 shared build、App UI 404 项测试、Mobile 新增 6 项交易边界测试、服务端状态/PG 权益测试、客户端类型及文档守卫；真实购买、恢复、续期、退款、跨账号拒绝与通知回调仍未验收。Paid Apps Agreement 已经所有者确认签署，当前 Pending User Info，银行与税务未齐。内购密钥已经所有者批准创建并安全配置，购买开关在验收前保持关闭。App Privacy 已核对包含关联身份的购买历史；线上隐私页已核对显示 Apple 自动续费、账号关联、交易记录和注销保留说明。订阅审核截图与首批订阅随版本提交仍待完成。

发布证据：`d942a0c348` 的 Test 与 Next 部署通过；API 首次部署因线上会员表列顺序不同而在 0254 迁移中止并回滚，`6537329a62` 已改用显式列名，生产列顺序回归测试 5 项通过，修复后 Test 通过，Core 重部署跟踪 run `36545773459`。原生 `1.0 (2)` 已通过 Apple 分发校验、上传与处理，出口问卷已完成，并关联到版本 1.0 草稿；未提交审核。IPA 和日志位于维护者 Mac 的 `~/Library/Developer/CubeRootReleases/ios-1.0-build2-20260929/`。内购密钥已配置服务器，生产/Sandbox 通知网址已保存；无效交易 ID 的 Sandbox 凭据探测仅证明认证通过，不代表真实交易或通知验收。

首版不配置 promoted IAP、offer codes、win-back 或 contingent pricing。当前无 PurchaseIntent/无 token 交易认领实现；不得开放这些外部购买渠道。Streamlined Purchasing 的默认开启状态不代表上述优惠已配置，后续开放前须补齐对应 StoreKit 流程并完成 Apple 要求的 approved binary 条件。

首版授权排除包括微信表情、Clawd、音乐、SQ1 PBL/finder/衍生记号表；不据此作所有第三方内容均已授权的声明。尚需核实 two-tool、SpeedCubeDB 内容许可及 Best 2x2 已授权合并的范围，内容版权声明保持待确认。

2026-11-20 补充：维护者确认当前公式为本人创作，Best 2x2 Algs 的使用已获授权。[二阶工具移植记录](../product/cubing/ports/best-2x2-algs-port.md)与 [App 发布历史](../product/apps/history/mobile-app-history.md#2026-10-06google-play-首发送审收口待最终确认)记录了维护者此前对 App 展示权限的确认。按维护者要求移除公式页、二阶工具和致谢页的公开来源名称。线上 6×6 L2E 与 L2C 接口仍分别有 7 条和 33 条带旧来源标识的记录，与 0316 迁移中的情况名、备选 ID 和公式一致。底层数据与历史记录保留。Apple 内容版权声明按 App 整体填报，依据维护者确认及仓库现有的授权记录。

2026-09-11 所有者确认 App 内购买会员，全球发行包含中国大陆。本节仅记录源码/公开 API 盘点和待决策范围，没有创建商品、接 StoreKit、修改会员或发起付款。

| 单一来源 | 当前责任 |
|---|---|
| `core/apps/api/src/routes/membership.ts` | `/v1/membership/plans`、`me`、`orders`、支付通知、管理员套餐/开通；`grantMembership` 与 `settlePaidOrder` 维护网站现有权益 |
| `core/apps/api/migrations/0046_membership.sql` 及后续会员 migrations | `membership_plans`、`membership_orders`、`memberships`；现有续约合约在 `membership_contracts`，不是 Apple 订阅 |
| `core/apps/api/src/utils/membership.ts` | `hasActiveMembership` 服务端权益闸；音乐、私有素材、复盘及师生资料等现有消费者继续复用 |
| `core/packages/client/lib/membership-api.ts`、`hooks/useMembership.ts`、`app/[lang]/membership/` | 网站会员读取、购买与管理 UI；App 不复制会员等级、价格规则或独立账号 |
| `core/apps/api/src/utils/recon_helpers.ts`、shared `account.ts` | `requireAuth` 通过 `ownerKey(uid,wcaId)` 解析既有账号，未绑定 WCA 的账号也有合成归属键；Apple 用户不应被迫再注册 WCA |

不要误接 `platform_commerce.ts` 的 `platform_memberships`：它属于另一套平台商城/课程商品域，不是 `/membership` 的核心会员。现有支付 provider 为支付宝、微信、虎皮椒和 Airwallex；所查 Mobile/API/app-ui/shared 没有 StoreKit 或 App Store Server API 集成。

公开 `/v1/membership/plans` 在 2026-09-11 返回个人月度 CNY 29.99、个人年度 CNY 299、企业月度 CNY 699、企业年度 CNY 6980，支付宝/微信渠道可用；这是当日网站价格快照，不是已确认的 Apple 商品价格。数据表支持永久/月/年等周期，旧 migration 的 seed 价格不是当前价格；`monthly_auto_renew`/`yearly_auto_renew` 下单仍明确拒绝，不能把既有微信合约管理当成已可购买的自动续费。

IAP 不只是加一个支付按钮：

- StoreKit 商品/购买/恢复放 iOS 薄宿主，服务端验签交易和 App Store 通知，再更新同一会员权益；展示价格来自当前 StoreKit storefront，不用网站 CNY 数字冒充全球商店价。
- 按真实商品建立 `productId → membership plan/entitlement` 映射与账号绑定，服务端对 transaction/original transaction、环境、Bundle ID、所有者及重放做校验；恢复购买不得转移到任意登录账号。
- 当前网站开通使用 `max(now,现有到期)+周期`，不能直接当 Apple 订阅事件处理器，否则续费/恢复/重放可能重复加时。Apple 到期、撤销、退款与其他渠道权益须按来源证据汇总，不能因一笔 Apple 退款抹掉其他渠道仍有效的会员。
- 2026-09-29 源码复核：`settlePaidOrder` 已委托 `settleMembershipPayment`，支付证据校验、订单加锁与 `grantMembershipInTransaction` 在同一事务完成；旧版非原子性描述已失效。Apple 接入仍须复用这套权益边界，并补充可撤销的逐笔来源凭证，不能直接把聚合到期日清零而损害其他渠道已购时长。
- 必须补购买取消/pending、断网、服务端通知乱序/重复、退款/撤销、恢复、到期、换账号/绑 WCA、升级与沙盒/生产隔离验收；App Store Server API key 与 Sign in with Apple key 不是同一用途。

商品创建前由所有者确认：个人/企业哪些档位首发；是否同一会员权益；月/年是自动续费还是一次购买固定期限；是否提供永久；各 storefront 价格与基准币种；免费试用/优惠、家庭共享；网站已有剩余时长与 Apple 订阅并存规则。自动续费订阅适用于持续服务、非续期订阅适用于固定期手动购买、永久权益通常对应非消耗型商品；不得未经确认将一次性年卡改成连续扣费。[Apple 商品类型](https://developer.apple.com/help/app-store-connect/reference/in-app-purchases-and-subscriptions/in-app-purchase-types/)

2026-09-29 所有者最终确认首发个人月／年自动续费订阅，覆盖此前手动续购决定；企业版、优惠与家庭共享暂不加入。两种周期应放在同一自动续费订阅组、同一权益等级，复用现有个人会员权益；网站月卡 CNY 29.99、年卡 CNY 299 是价格参考，实际 Apple 价格档及 storefront 展示仍须在商品配置时核对。商品与 StoreKit、服务端接入已完成，具体进展以上方 2026-09-29 增量为准；源码接通不代表真实购买验收完成。Apple 权益使用已验证交易的到期时间，不按每次回调累加月份；恢复购买不得重复延长时长，退款必须按逐笔交易来源撤销，会员归属要覆盖账号合并与注销；服务端验证、原生购买和恢复已有实现，真实沙盒购买、恢复及完整订阅生命周期仍待验收。免费 App 下载价格保持不变。需覆盖自动续费、取消后到期、账单重试／宽限期、月年切换、退款及通知乱序；购买页展示周期、价格、自动续费说明、条款和隐私链接，并提供恢复与管理订阅入口。

### 9.5 IAP 协议与全球（含中国大陆）材料

**Apple Sandbox 验收配置**。仅测试时保持 `APPLE_IAP_ENABLED=0`，设置 `APPLE_IAP_SANDBOX_ENABLED=1` 并用 `APPLE_IAP_SANDBOX_USER_IDS` 列出允许测试的 CubeRoot UID。沿用现有 Apple IAP 密钥、根证书及 Sandbox V2 通知 URL。iOS 测试包在 Web bundle 构建时设置 `VITE_APPLE_IAP_SANDBOX_ONLY=1`，使用 iOS 16 或更新版本，Xcode Scheme 的 StoreKit Configuration 设为 None，再以 Sandbox Apple Account 测试。商品加载和购买要求设备验证过的 Apple Sandbox AppTransaction，验单只接受 Apple Sandbox 签名交易。测试包专用于验收，正式归档清除该 Vite 配置。真机确认购买到账、恢复、续费、取消到期、退款及通知送达后再记录验收结果。

- Account Holder 在 App Store Connect → Business 接受 Paid Apps Agreement，提供税务和收款资料；Apple 当前说明该协议需处于 Active 才能做 IAP sandbox 测试。Developer Program 的年费/已接受协议不替代这一步，AI 不代签协议或猜税务答案。[IAP 配置流程](https://developer.apple.com/help/app-store-connect/configure-in-app-purchase-settings/overview-for-configuring-in-app-purchases/)
- App → Monetization → In-App Purchases / Subscriptions 创建经所有者确认的商品、组、价格、地区与审核资料；每种 IAP 类型的首个商品须与新 App 版本一起提审，后续同类型商品是否单独提交以当时控制台条件为准。[IAP 提审](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-in-app-purchase/)
- 数字会员在 iOS 内销售采用 IAP；跨平台可复用在网站取得的权益，但应按 3.1.3(b) 提供相应 App 内购买。全球地区规则有差异，不能将某一 storefront 的外部支付例外套用全球，也不能把网站微信/支付宝收银台直接嵌入中国区 App 当内购。[App Review 3.1.1 / 3.1.3(b)](https://developer.apple.com/app-store/review/guidelines/#payments)
- 中国大陆：App → App Information → Availability in China mainland，核对 App 对应 ICP filing number 和简体中文元数据与 MIIT 备案一致；网站域名备案不能自动证明 App 已备案。按实际内容判断是否还涉及游戏审批、出版、宗教或新闻许可证，不为规避材料虚报类别。尚未验实任何 CubeRoot App 备案或这些许可，不据网站资料预填。[Apple App Information](https://developer.apple.com/help/app-store-connect/reference/app-information/app-information/)
- 其他目标地区也须检查资料和支付可用性，欧盟 trader/公开联系方式独立核实。用户确认全球包含中国是发行目标，不是各地区合规已完成的证据；App 与每个 IAP 商品的可用地区均需复核。
- 内购加入后，本文“无支付 SDK/无购买”仅描述旧候选包，不再可作为正式提交答案。最终需更新 App Privacy/Data safety 的购买记录、账号关联、退款/保留规则、隐私政策、服务条款、自动续费说明与商店文案；采购功能通过前不得把草稿写成已可购买。

## 10. 每次提交前的最终复核

以下 Android 与 iOS 条目按本次目标平台执行，共通资料仍须一致；只通过其中一端不能勾选另一端发布状态。

- [ ] `package.json` 版本、Gradle versionName/versionCode 和商店版本一致。
- [ ] 使用生产上传密钥生成 release AAB，并由 `jarsigner` 验证。
- [ ] 最终 AAB 权限、SDK、Data safety 和隐私政策一致。
- [ ] release 包在 Android 真机上完成安装、冷启动、计时、杀进程恢复、导入导出和外链测试。
- [ ] release 包在代表性真机完成附近设备授权、智能魔方扫描/连接/自动计时/断线恢复，并确认拒绝权限不影响普通计时。
- [ ] 从上一商店版本升级后，本地数据不丢；回滚策略已演练。
- [ ] 按[当前截图清单](app-store-screenshots/README.md)逐一核对中英文、设备、首图和顺序，确认商店文案、截图、版本说明和 App 内实际界面一致。
- [ ] 隐私、支持链接可从未登录的公共网络访问。
- [ ] internal/closed 测试反馈已清零或有明确的接受记录。
- [ ] 控制台警告、内容评级、目标受众、国家/地区和价格均已复核。
- [ ] 保存最终 AAB 的 SHA-256、构建提交 SHA、上传时间和 Play release ID。
- [ ] iOS：门户会员/协议、Bundle ID、版本/build number、分发签名与 entitlement 已对齐；Release Archive、Validate App 和 Privacy Report 通过。
- [ ] iOS：最终候选版完成 iPhone 核心、Apple 登录/回跳/注销、BLE 与升级数据保留验收，支持型号只引用实测矩阵。
- [ ] iOS：App Store Connect 已处理目标构建，资料与所选构建一致；记录 archive/导出产物摘要、源码 SHA、版本/build number、上传与审核状态。TestFlight、App Review 和公开上架分别记录。

2026-09-29：所有者要求微信表情暂不上线。本地已从聊天表情目录及选择入口移除，历史 token 通过现有 ChatMessageText 回退为纯文本；原始素材移至 client/withheld，不随 public 分发，未删除历史消息。网站部署前在线聊天仍未生效，旧浏览器缓存不会因此立即消失。此项不构成所有第三方内容权利已确认，商店 Content Rights 仍不得凭此填写“无第三方内容”。
