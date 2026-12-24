# CubeRoot 五端 App 完整路线图

状态：`ACTIVE`。2026-11-15 按当前源码整理入口；构建、设备、审核与部署仍分别记账。

2026-12-24（洛杉矶时间），上海魔方根科技有限公司 CubeRoot `0ee020931d` 的 [iOS 1.0.10（17，含 Watch）](https://appstoreconnect.apple.com/apps/6816632957/distribution/reviewsubmissions/details/2531d51a-3925-431f-bd50-ec45ec128ccc) 和 [macOS 0.1.6（13）](https://appstoreconnect.apple.com/apps/6816632957/distribution/reviewsubmissions/details/783e2d36-20a3-4bb1-a1eb-269e4dfa7a8f) 已送审，沿用原地区。两端送审预检零阻塞，均已确认 `AFTER_APPROVAL`。待回读审核结果，通过后核验中美公开商店。上版 iOS 1.0.9 与 macOS 0.1.5 均可分发，iOS 中美商店已核实 1.0.9。

[Android 官网和 Google Play 正式轨道](https://github.com/2017YANR02/cuberoot.me/actions/runs/51622244405)已启动，自管式发布关闭。待核对官网签名包、Play 送审、审核和上线。工作台首次保存未确认，需在新版 API 部署后回读补齐。

2026-12-21 19:24（洛杉矶时间），上海魔方根科技有限公司 CubeRoot iOS 1.0.9（构建 16，含 Apple Watch）已提交。[审核单](https://appstoreconnect.apple.com/apps/6816632957/distribution/reviewsubmissions/details/3b86b51e-bac4-4b56-a519-14776c6dad8f)和版本均为 `WAITING_FOR_REVIEW`，发布方式为 `AFTER_APPROVAL`。保留含中国大陆、美国在内的 148 个地区。工作台版本 179 已回读送审节点，排期已达 150 项上限。

- 构建基于 `aecc360594` 和当时本地改动。Apple 云签、字体检查、Mobile 类型检查通过，Apple 处理为 `VALID`，IPA SHA-256 为 `bb4d7a3bb3012d97345890d9a3c2c19c790365a1f531179e3681fe73b490dd71`。送审预检零阻塞，两款订阅缺推广图，关键词与副标题有重复。未安装到真机或通过 TestFlight 验收。
- 审核结果待核对上述审核单。
- 正式发布待审核通过后核验中国大陆和美国公开版本。12 月 21 日已确认 1.0.8 审核单完成，中美均于 12 月 15 日上线 1.0.8。

2026-12-14 16:20（洛杉矶时间），CubeRoot iOS 1.0.8（构建 15，含 Apple Watch 伴侣）已正式送审。[Apple 审核单](https://appstoreconnect.apple.com/apps/6816632957/distribution/reviewsubmissions/details/9a763ad3-0c7c-44d2-ac49-5b493faa0c50)及版本均已回读为 `WAITING_FOR_REVIEW`，发布模式为 `AFTER_APPROVAL`。保留 148 个在售地区，含中国大陆和美国。工作台已分别保存并回读送审、待审核和待核验上线节点。审核通过后核对中美公开版本。

构建基于 `c06acc32d4` 和本地 iOS、Watch 及 Mobile 包的版本号调整。Xcode 云签名、IPA 签名与字体、Mobile 类型检查和 8 项针对性测试通过。Apple 已处理为 `VALID`，IPA 送审预检零阻塞。非阻塞提示为两款订阅缺少推广图及关键词与副标题重复。构建 15 未安装到真机。

2026-12-14（洛杉矶时间），App Store Connect 回读 iOS 1.0.7（构建 14）审核单为 `COMPLETE`，版本为 `READY_FOR_DISTRIBUTION`，发布模式为 `AFTER_APPROVAL`。中国大陆与美国公开商店均显示 1.0.7，发布时间为 12 月 9 日 21:13（洛杉矶时间）。工作台的审核与发布节点已分别更新并回读。[商店记录](../../compliance/filing-and-identity.md)

2026-12-12（北京时间），小米、OPPO、vivo [五份 AI 盖章底稿](../../compliance/china-android-distribution.md#小米oppovivo-盖章底稿2026-12-12北京时间)和预览已备，论坛作者声明、图片和视频上传提示、服务端独立核验已通过本地联调，中英文隐私政策已补充附件核验、结果保存及公开提示，中英文用户服务协议已补充 AI 标识条款，论坛图片、缩略图和视频传播标识写入已在本地验证，工作台版本 154 已回读。生产环境待 0410、0411 迁移、API 与网页部署，再重建官网包和华为包，核对协议和隐私链接，按渠道明确要求取证。6 组对照样本仅供内部使用，不作为送审门槛。待正式包替换调试证据、百炼和公安材料核准及承诺事项复核后签章。未送审。

2026-12-12（北京时间），Android 推送 SDK 中英文披露和五店申报底稿已备，待网页发布后核对链接及最终包检测结果。华为真机测试暂缓。[材料与核对范围](../../compliance/china-android-distribution.md#android-推送-sdk-申报材料2026-12-12北京时间)。

2026-12-12（北京时间），华为 Android 已绑定包名及发行指纹，个推华为通道与应用回执已配置，HMS 签名测试包构建通过。待华为真机验证离线送达、隐私授权与跳转，未送审。[配置与验收记录](../../compliance/china-android-distribution.md#华为-android-hms-离线推送2026-12-12北京时间)。

2026-12-12（北京时间），华为 Android 个推服务端上线（3134872f79），迁移 0409 已生效。一加回到前台后收到单机测试通知，点击打开 2023 世界锦标赛详情。后台即时与杀进程送达未验证。[实收证据与限制](../../compliance/china-android-distribution.md#华为-android-个推上线与单机实收2026-12-12北京时间)。

2026-12-12（北京时间），华为 Android 个推应用开通，独立凭据在本地鉴权成功。一加已覆盖安装带专属 AppID 的签名包，核对「暂不」与系统通知授权。线上配置仍关闭，未发送推送。见[华为复测](../../compliance/china-android-distribution.md#华为-android-独立包复测2026-12-12北京时间)。

2026-12-12（北京时间），华为 Android 独立签名测试包 1.0.11-local 已与官网包并存于一加。Mobile 与 API 类型检查、53 项针对性测试、临时 PostgreSQL 迁移验证通过。通知链接冷启动与后台唤回到达比赛验证码页。未实测推送、登录及华为设备，未部署或送审。[验证范围与后续工作](../../compliance/china-android-distribution.md#华为-android-独立包复测2026-12-12北京时间)。工作台版本 141 已回读。

2026-12-12（北京时间），一加 Android 16 已从官网 1.0.11 覆盖安装签名测试包 1.0.11-local。计时入口、工具页、带音轨录制及逐帧操作通过。工作台版本 140 已回读。[真机证据与待测范围](../../compliance/china-android-distribution.md#一加真机升级复测2026-12-12北京时间)。未发布或送审。

2026-12-12（北京时间），大陆 Android 调试包 1.0.7-debug 完成通知选择前延迟桌面 WebView 启动、推送配置授权检查和 OpenCV 5 原生构建调整。Mobile 类型检查、10 项推送与 2 项工具页测试、Capacitor Android 同步、ARM64 direct assembleDebug 通过。Pixel 6 API 36 模拟器验证桌面首次启动、暂不、系统拒绝通知、复盘相机及录音拒绝、返回计时与按需打开工具页。[证据与正式包待办](../../compliance/china-android-distribution.md#冷启动与复盘复测2026-12-12北京时间)。未安装真机、未发布。

2026-12-09（洛杉矶时间），iOS 1.0.7（构建 14，含 Apple Watch 伴侣）于 10:30 送审。Xcode 从 `6344285d5` 归档并完成 Apple 云签，App Store Connect 处理结果为 `VALID`，IPA 预检零阻塞。审核单和版本均回读为 `WAITING_FOR_REVIEW`，发布模式为 `AFTER_APPROVAL`。工作台已保存并回读构建 14 的送审里程碑。本次验证了 iOS 场景配置回归，构建 14 未安装到真机。同期核对中国大陆和美国公开商店，两个地区均已上架上一版 1.0.6。[1.0.7 审核单](https://appstoreconnect.apple.com/apps/6816632957/distribution/reviewsubmissions/details/9dc17910-af0b-4632-94cb-9ed681879a1c)

2026-12-07 iOS 送审（洛杉矶时间）：1.0.6（构建 13）已于 07:10 提交。App Store Connect 回读为 `WAITING_FOR_REVIEW`，发布方式为 `AFTER_APPROVAL`。以 `3b75da3561` 归档并通过 Xcode 自动分发签名。构建处理结果为 `VALID`，IPA 商店预检零阻塞。iPhone 15 Pro Max 上用同一归档的开发签名包验证了录制、停止和进入裁剪。已在工作台登记提交、审核和公开上架三个节点并回读版本 111。[App Review 审核单](https://appstoreconnect.apple.com/apps/6816632957/distribution/reviewsubmissions/details/8ce1e60d-36f5-47e0-a7e4-08d37b309500)

2026-12-06 iOS 发布核验（洛杉矶时间）：1.0.5（构建 12）审核通过后停在手动发布。已按维护者授权发布，App Store Connect 回读为可分发。[中国大陆](https://apps.apple.com/cn/app/id6816632957)与[美国](https://apps.apple.com/us/app/id6816632957)公开商店均已显示 1.0.5。工作台原审核和上架节点已更新并回读为完成。后续送审执行[审核通过后自动发布规则](../../compliance/README.md#正式-app-审核通过后自动发布)。

2026-12-02 iOS 发布核验（洛杉矶时间）：CubeRoot 1.0.3（构建 10）采用通过审核后自动发布，App Store Connect 显示可分发。苹果公开商店记录的发布时间为 15:02，[中国大陆](https://apps.apple.com/cn/app/id6816632957)和[美国](https://apps.apple.com/us/app/id6816632957)均已显示 1.0.3。此版支持按国家或地区订阅 WCA 新比赛公示，以及比赛公示和纪录快讯的系统通知。

当前实现定位：`apps/mobile`（Android/iOS）、`apps/desktop`（Windows/macOS）、`apps/harmony`（HarmonyOS NEXT）消费 `packages/app-ui`；Web 为 `packages/client`，运行时中性契约在 `packages/shared`。路径相对 `core/`，包身份和命令以各 manifest 为准。

最近备案与主体操作见[备案汇总](../../compliance/filing-and-identity.md#备案与主体迁移进度2026-11-15)；历史批次已移到[迭代与决策历史](history/mobile-app-history.md)。先读下面的执行进度与产品合同，不把旧批次的“待实现/未发布”当作当前结论。

> Android、iOS、HarmonyOS NEXT、Windows 和 macOS 已由仓库所有者于 2026-08-31 确认为同一个完整产品目标。五端一次设计，但绝不维护五套业务代码；宿主、共享层、能力接口和总体完成口径以 [cross-platform-app-contract.md](./cross-platform-app-contract.md) 为最高优先级合同，当前状态只在本路线图记录。网站继续作为第六个在线 surface 与内容事实源。

> 2026-12-21 在「工具」和「我的」之间增加常驻「赛事」，五端共用 `@cuberoot/app-ui` 的同一 React 实现；网站首页、子页面和未改写的 `/account` 必须直接复用，不在 App 复制。页面或按钮可见不等于完成；所有当前已配置登录方式、子页交互与会话状态都要按平台端到端验收。唯一合同与成本回退规则见 [mobile-three-tab-contract.md](./mobile-three-tab-contract.md)。
>
> 计时器产品面的 Web/五端完整 UI/UX 一致性已由仓库所有者于 2026-08-30 提升为明确合同，逐项状态与验收证据统一记录在 [mobile-timer-parity-tracker.md](./mobile-timer-parity-tracker.md)。本路线图继续负责 App 总体范围与发布门槛，不再用“首版不覆盖网站 100%”解释 `/timer` 内的假控件或交互缺失。

> 状态：执行中
>
> 入口整理日期：2026-11-15；各验收日期保留原记录
>
> 目标：以最低长期维护成本，把同一个 CubeRoot 产品发布到 Android、iOS、HarmonyOS NEXT、Windows 和 macOS，并逐步覆盖对应商店和安装渠道。
>
> 原则：网站继续是完整产品和内容源；五端共享业务、React UI、账号、数据和协议，只由薄宿主提供系统能力，不复制整站或平台专用业务实现。

## 0. 当前进度与验收入口

本节保留总体范围、当前验收入口与待完成检查。按日期的旧实现批次已归入[历史记录](history/mobile-app-history.md)，其中旧开关、商店状态和“未实现”不代表当前状态。只有完成实现并取得对应验证证据后才打勾；只完成代码但缺少真机、账号或商店证据的项目保持未勾选，并注明依赖条件。

### 2026-12-12 Android 问答导出

本地共享网页及 Android 保存接口已实现。运行 `pnpm --filter @cuberoot/shared build`、`pnpm --filter @cuberoot/mobile android:apk:debug`，修正大文件触发 Binder 容量异常后以 `node scripts/build-android.ts debug` 重建原生壳。Pixel 6 API 36 模拟器已安装调试包，使用本地嵌入样本验证系统保存、取消、PDF 显隐标识、复制、分享页及朗读提示。仍待网站部署、正式包重建及真机验证。见[验证记录](../../compliance/china-android-distribution.md#android-ai-生成内容标识验证2026-12-12)。

### 2026-12-01 鸿蒙上架自检与订阅推送

- 华为云测在 0.1.1（1001）的 7 台设备、82 个用例中发现 1 个 UX 图标清晰度问题，机型为 Pura 90 Pro。0.1.2（1002）改用品牌矢量前景和白色背景分层图标。带 Push 发布 Profile 的 App 与内置 HAP 均通过 SDK 验签，包内保留两层 SVG。候选包 SHA-256 为 `bb04e6fa65591211219862dbd0b3de9a9636fe76777bf42251c54d14309292e7`。
- 12-01 11:57 上传 1002，合法性「已达标」，华为软件包管理中该包的「上架自检」已显示「通过」。大陆发布草稿已关联 1002、保存审核测试账号和外接设备复测说明，智能预检通过。GAN 动作回传与 Stackmat 信号解码仍待鸿蒙真机验证。本次未提交应用审核。推送自分类中即时聊天、工作事项提醒已通过；报名开放和截止通知标题增加“你关注的比赛”，订阅权益已按新模板重提，获批与生产文案部署分别核对。
- 官网各公开渠道的当前版本见[下载页](https://cuberoot.me/zh/download)和[版本来源说明](app-downloads.md)。本路线图中的版本号均按对应日期记录。

### 2026-11-28 五端消息箱与系统通知

- 五端共享「我的 → 消息」，登录后的账号使用网站消息箱。系统通知版本 3 增加通用消息提醒，点击后按账号恢复消息箱。公开比赛及报名提醒沿用既有订阅。
- 本地已构建 Android Debug APK、iOS 模拟器应用、鸿蒙 unsigned HAP 和 macOS 开发版 App。Windows MSIX 打包配置通过本地检查，仍需在 Windows 编译和安装。生产推送开关、服务端凭据、签名包及五端 App 关闭后系统送达仍待验收。[各通道配置](../../operations/record-notification-setup.md)

### 2026-11-27 iOS 登录修复复审

- Apple 在 iPhone 17 Pro Max 和 iPad Air 11 英寸（M3）上测试 `1.0.2` 构建 `8`，登录卡在「正在返回 CubeRoot App」页面，按 2.1(a) 退回。构建 `9` 包含 App 内邮箱密码登录。25 项登录相关测试通过，审核演示账号的生产登录接口返回成功。在 iPhone Duo 和 iPad Air 11 英寸（M4）模拟器核对了「我的 → 登录 / 注册 → 用密码登录」路径。iPad 上使用实际审核账号登录后，进入会员页并看到了月卡和年卡。两款 iPhone 模拟器的自动化未完整走通，手机端登录结果待复核。审核备注已更新为相同入口与订阅步骤。第三方登录和购买交易待另行验收。
- 于 03:46 PST 用 ASC CLI 在 [原 iOS 审核单](https://appstoreconnect.apple.com/apps/6816632957/distribution/reviewsubmissions/details/63c0190e-a8d1-4682-9c35-f979b1c14667) 重送构建 `9`、月卡、年卡和订阅组。iOS 版本与审核单均回读为「等待审核」，发布模式为审核通过后自动发布。中国大陆与美国分发可用。macOS `0.1.2` 构建 `7` 仍在等待审核。通过后核验发售和正式订阅。

### 2026-11-26 五端 App 内登录

- iOS、Android、HarmonyOS NEXT、Windows 和 macOS 共用「我的」首页与随 App 打包的登录页。App 与网站共用第一方表单和同一账号 API。App 直接安装第一方会话，第三方保留系统浏览器与深链回跳。账号空间、安全与会员按需打开原有网站子页。
- iPhone Duo 模拟器通过 CubeRoot Dev 的本地 Vite 热加载显示新首页，邮箱、手机号、密码输入保持在 App 内，示例无效手机号收到服务端校验响应。真实验证码、已有账号及第三方账号验收待完成。

### 2026-11-25 iOS 与 macOS 复审

- macOS `0.1.2`（构建 7）因中英文商店描述缺少使用条款链接被退回（3.1.2）。已在两种语言补齐 Apple 标准 EULA，复用已上传的构建，于 22:01 PST 用 ASC CLI 重送 [macOS 审核](https://appstoreconnect.apple.com/apps/6816632957/distribution/reviewsubmissions/details/f90c912a-b32d-4ae2-8377-2ab397ccbb3f)，回读为「等待审核」。
- iOS `1.0.2`（构建 8）已补齐两种语言的 EULA。后续审核员在 iPad 上未找到月卡和年卡（2.1(b)）。审核账号重新通过邮箱密码登录，正式与 Sandbox 商品接口均返回两项商品并确认账号绑定。两项订阅均配置了 148 个地区，包括美国和中国大陆。已在审核备注和回复中写明「我的 → 资料名称旁的皇冠按钮『订阅 Pro』→ 月卡或年卡」。沿用原构建、订阅组与两项订阅，于 22:04 PST 用 ASC CLI 重送 [iOS 审核](https://appstoreconnect.apple.com/apps/6816632957/distribution/reviewsubmissions/details/63c0190e-a8d1-4682-9c35-f979b1c14667)，回读为「等待审核」。iPad 的商店沙盒流程待 Apple 复审。
- 两端均设为审核通过后自动发布。待 Apple 确认版本与订阅商品可售后，再验收正式购买、权益到账和恢复。

### 2026-11-25 中国大陆合规复核

- 在 [CubeRoot 的 App 合规页面](https://appstoreconnect.apple.com/apps/6816632957/distribution/compliance) 复核：人工智能生成或合成内容、安全评估两项均于 11 月 20 日保存为「否」，当前状态均为「有效」。安全评估栏的「有效」对应已保存的声明，没有附政府审核通过记录或评估报告。App 列表仍显示通用公告。
- iOS 与 Mac App Store 宿主停用生成式 AI 助手及其分享路径。大陆 App 的论坛、公开发布、链接分享、计时实况及在线对战继续受地区限制。两条线上线路的地区接口均可访问，已运行地区与论坛搜索的 62 项相关测试。恢复相关功能前，按实际服务核对申报及材料。[Apple 中国大陆合规说明](https://developer.apple.com/cn/help/app-store-connect/manage-compliance-information/view-china-mainland-compliance-information/)

### 2026-11-24 Mac App Store 订阅接入

- Mac App Store 宿主已接入 StoreKit 2，复用 iOS 的商品、账号绑定与服务端验单。开发签名沙盒包已在 Apple Silicon Mac 构建、签名并运行，开发构建使用独立的测试会话。arm64 和 x86_64 的 Swift 桥接通过 SDK 类型检查。构建入口见[桌面宿主手册](../../../core/apps/desktop/README.md#macos-订阅与沙盒构建)。
- 真机已登录 CubeRoot 测试账号并从 StoreKit 取得月卡 $3.99、年卡 $39.99。Apple 系统日志证实月卡请求进入 Sandbox 认证。维护者决定暂缓沙盒交易验收，继续准备正式版本。购买确认、签名验单、权益到账和恢复保持待验。

### 2026-11-23 iOS 1.0.2 与首批 Apple 订阅

- iOS `1.0.1` 与 macOS `0.1.1` 当前均在售。中国大陆 App Store 首发日期为 2026-11-20。
- iOS `1.0.2`（构建 8）的原提交已撤回。11 月 23 日 23:41 PST，构建 8、个人会员订阅组、自动续费月卡与年卡一并重新送审。版本和两项商品均为「等待审核」，版本设为通过后自动发布。
- 月卡与年卡的真机沙盒购买、恢复和权益到账已验证，正式验单接口已启用。过审后核对版本和商品均已可售，再验收正式购买、权益到账和恢复。11 月 24 日为状态复核节点，审核通过与正式购买日期待 Apple 确认。验收细节见[会员内购记录](../../compliance/mobile-store-submission.md#94-会员内购复用现状与实施边界)。
- Mac App Store 与 iOS 共用 App Store Connect 记录和同一组订阅商品。当前 Mac 版可读取同一 CubeRoot 账号的会员权益。Mac 端 StoreKit 购买、恢复和真机沙盒测试仍待接入，完成后单独提交 macOS 新版，时间待排。

### 2026-11-21 Apple 商店更新

- ASC CLI 确认首发 iOS `1.0`（构建 5）和 macOS `0.1.0`（构建 3）已通过审核，中国大陆商店可售。
- 以 `0758a302a` 构建并签名 iOS `1.0.1`（构建 7，含 Watch）与 macOS `0.1.1`（构建 6，Apple Silicon / Intel 通用）。两包均为 `VALID`，补齐中英文更新说明和审核备注后通过 ASC CLI 提交。分别回读为 `WAITING_FOR_REVIEW`，审核记录是 iOS `cdb028d5-7310-4c84-a0d1-fc616211e01a` 与 macOS `ada0ff12-99ad-4daf-a4a3-a81a55a36669`。两端通过后自动发布。
- 本次沿用当前大陆发售范围和功能限制。生成式 AI 继续关闭，三项分享和联机功能在大陆仍受限。月卡、年卡仍待补齐各自审核资料。
- macOS 构建 5 因签名资源文件只有所有者可读被拒绝上传。构建 6 用 `umask 022` 签名，打包前已核对 App 内的文件可读、目录可进入，签名验证通过。macOS 预检时 CLI 遇到两个 App 信息记录，分别读取并核对年龄分级，送审预演和 Apple 实际提交均通过。

### 2026-11-20 Apple 商店首发

- iOS `1.0`（构建 4）在 App Store Connect 等待审核，审核通过后自动发布。已重新选中中国大陆，大陆安全评估仍待完成。论坛限制已经通过自有 Next 和 Vercel 两条线路部署，适用于通过中国大陆网络访问的 iOS 和 Mac App Store 客户端，覆盖论坛入口、搜索结果和 App 内直达链接。复盘公开发布和评论、公开反馈讨论仍需单独核对大陆发售信息。
- 同一 Apple 记录已添加原生 macOS `0.1.0`。Mac App Store 构建使用 `me.cuberoot.app`、App Sandbox 和 Apple Silicon / Intel 通用二进制。构建 2 的签名安装包已由 Apple 处理为 `VALID`，本机验证副本已打开中英文计时界面，商店截图已上传。ASC CLI 预检零阻塞，正式提交时 Apple 因中国大陆安全评估信息缺失拒绝加入审核，版本仍为 `PREPARE_FOR_SUBMISSION`，并保留待重试审核草稿。原生打包与送审入口见 [Desktop README](../../../core/apps/desktop/README.md#mac-app-store)。
- 维护者随后确认暂停大陆 Apple 客户端的公开发布、评论和链接分享。修订使用上一轮区域判定，地区未知时默认关闭相应功能。覆盖 iOS、Apple Watch 和 Mac App Store 的复盘分享，移动和桌面的计时实况及联机对战，以及嵌入网站上的公开发布、评论和匿名共享。保留本地记录、文件导出、私密复盘及具名文档协作。签名后上传的 iOS 构建 5（含 Watch）与 macOS 构建 3 均已由 Apple 标为 `VALID`，已分别关联首发草稿，送审预检均为零阻塞。
- 2026-11-20 05:57 PST：大陆限制已随 `a7e26b12a` 在两条生产线路部署，区域接口回读 `private, no-store` 和客户端可用的 CORS 响应。App Store Connect 的安全评估与生成式 AI 两项声明均显示「有效」。已撤回 iOS 构建 4 的首次审核，使用 ASC CLI 重新提交 iOS `1.0`（构建 5，审核记录 `3e8fb127-db47-41bc-b2e0-0f7107e90b6b`），并提交 macOS `0.1.0`（构建 3，审核记录 `62842c24-dd42-42a0-bc54-674988268199`）。回读两端均为 `WAITING_FOR_REVIEW`，以 App Store Connect 的通过与正式上架为后续验收依据。

### 2026-11-15 Windows Microsoft Store 基础（本地，未送审）

- 所有者选定公司账号、免费 MSIX 上架、复用既有会员支付，首版不接微软内购。配置与送审入口见[Windows 上架基础](../../compliance/windows-store-submission.md)。
- 同一 Tauri 宿主增加 `microsoft-store` 编译渠道：商店版使用 MSIX 协议注册并停用官网 EXE 更新入口，网站会员/账号与其他宿主沿用原实现。普通 Vite 预览保留，不要求 Tauri IPC。
- 增加真实包身份/版本校验、既有图标复用、Windows SDK MakeAppx 打包、来源提交与 SHA-256 收据，以及仅 Windows 手动构建的 CI 定义；不上传商店、不发布官网、不触发其他平台。
- 本地证据：打包校验 4 项、渠道隔离 2 项、既有 Windows 更新 UI 2 项及账号文档 95 项通过；Desktop 类型检查与 Web production build、脚本定向类型检查、架构边界、workflow actionlint 和 diff 检查通过。Mac 上 `cargo check --locked --features microsoft-store` 通过，仅证明 macOS 编译兼容；不覆盖 Windows 专属编译分支。Chrome 隔离外网的 production bundle 预览正常挂载“计时 / 工具 / 我的”，无 pageerror；不代表 Windows 原生验收。
- 合成身份的 `store:check` 通过，仅验证代码和现有图标；Partner Center 包身份及 Windows CI 尚未核验/运行。独立审查发现并修复浏览器预览依赖原生 IPC 的回归，保留 WebView2 与跨渠道共存为正式发行门槛。基础代码已按所有者要求本地提交 `b5237695d0`，本任务未推送。
- 公司注册：Store Developer 已通过 D-U-N-S 匹配 `Shanghai CubeRoot Technology Co.,Ltd.`（上海魔方根科技有限公司），填写注册号、官网及公司公开地址，验证 `ruiminyan@cuberoot.me`；联系人与客服号码按所有者确认填写，不存入 Git。所有者在协议弹窗处明确授权接受 Microsoft Developer Agreement，已提交。2026-11-15 提交时 `Mandatory due diligence` 为 `Checking`，当时提示最长可能需要 2 个工作日；该状态已由下方补件后的实际状态覆盖。
- 公司核验补件（2026-11-16 18:27，America/Los_Angeles）：邮箱与企业信息均为 `Verified`；申请人与公司的关联核验此前未通过，微软要求原始已付款域名凭证。已提交阿里云域名证书及付款清单合并 PDF，并在评论说明颜瑞民是公司法定代表人、域名仍在其个人名下；材料及回执定位见[核验材料](../../compliance/windows-store-submission.md#公司账号核验材料2026-11-16-补件)。提交后 `Employment verification` 为 `Under review`，回执提示通常需 5–7 个工作日并邮件通知。`Finish account setup` 仍禁用；公司账号尚未完成核验，应用尚未创建，正式包身份尚未取得。
- 核验期间资料准备（2026-11-16，本地）：已准备中英文商店描述/功能/硬件说明及截图配文、英文认证备注、后台配置表和空白正式身份模板；[准备入口](../../compliance/windows-store-submission.md#核验期间可准备的资料)可独立于包身份导出草稿，双语价格从同一快照生成。7 个公开网址/接口及线上套餐核对通过；资料检查、脚本定向类型检查、4 项既有打包测试、actionlint 和文档链接检查通过。生成物登记检查与 HEAD 同有 3 项既有错误（助手页面产物缺失、头像许可证据缺失、打乱产物归属重叠），本轮未新增错误。资料尚未填入微软后台，Windows 截图、WACK、真实会员付款和原生运行环境验收仍待最终候选包完成；不把资料导出当作应用送审。
- 待完成：微软公司账号及 Product identity 核验、Windows 原生 MSIX/认证工具检查、测试签名或商店测试分发、WebView2 缺失处理、安装升级与数据保留、登录冷/热回跳、GAN 16 UI/Stackmat、真实付款退款。旧 EXE 与 MSIX 共享 single-instance 身份，先退出另一渠道再测试；迁移/共存方案未验收。未提交应用审核或公开发布，不将 Windows 或五端总体标为完成。

### 2026-11-15 计时器实时分享第一版（本地，未发布）

- Web Solo 与共享 App 的「设置 → 计时 → 实时分享」接入同一 `@cuberoot/timer-ui/live-share`，支持生成、复制、二维码与结束分享；观看端为 `/timer/watch`，复用计时显示、成绩行、统计、智能魔方和复盘组件，不挂载计时控制器、BLE 或成绩写入逻辑。
- 范围：单人计时，当前分组最近最多 200 条摘要（另限 512 KiB），实时打乱、计时状态/精度、魔方姿态、带时间戳的动作及完整停表记录；历史详情按需读取。每个链接 4 小时、最多 16 个观看者。观看凭证放 URL fragment，发布与观看凭证分离；PG 只存权限哈希与生命周期，实况只驻留单 API 进程，重启后发布者补快照。
- 源码：`core/packages/shared/src/timer/live-share.ts`、`core/packages/timer-ui/src/timer-live-share.ts`、`core/packages/timer-ui/src/TimerLiveWatch.tsx`、`core/apps/api/src/timer_live_relay.ts`。上线需要 migration `0330_timer_live_shares.sql` 和新增 WebSocket nginx location；尚未执行线上迁移或部署。
- 本地验证：隔离 PG 16 的 migration 与真实 HTTP/WebSocket；Web 和 mobile Vite 宿主的创建、复制/二维码、实时起停、成绩同步、多人独立详情、手机布局、撤销及再次创建。浏览器仅将新增分享 API/WS 定向到本机 3006，未向生产创建分享；屏蔽入站消息后自动重连恢复，无浏览器异常。类型检查、mobile 前端生产构建、架构边界及 13 项新增 Relay/连接生命周期测试通过。截图与验证摘要在 `.local-data/timer-live-share/`；本轮测试服务已关闭，原 Web 开发服务保留。
- 复盘离线回归：16 个文件通过，308 项通过、19 项既有跳过；云端同步门禁因既有 `2467:truth_rule_changed` 阻挡，未修改基准或上传测试报告。未完成实体 GAN 16 UI 的 BLE 教学链路、原生安装包与跨网延迟验收；不据浏览器测试宣称五端真机完成。

### 2026-11-15 第三轮计时单屏验收（本地提交，未发布）

后续按用户要求统一横屏纵向排列，取消打乱与计时左右分区，详见[纵向布局复验](mobile-timer-vertical-layout-2026-11-15.md)。默认三阶七组视口保持单屏且上下顺序正确；iPhone、Duo模拟器与Mac原生包取得限定页面证据。长打乱和主动放大的自定义布局保留不重叠的滚动兜底。

详见[第三轮报告](mobile-ai-acceptance-round3-2026-11-15.md)：安装端统一开启单屏布局，修复小竖屏统计溢出和短横屏打乱字号，长打乱局部滚动，自定义大间距保留可达兜底。默认三阶七组浏览器尺寸通过；Mac 原生窗口、iPhone 横竖屏与 Duo 收起/展开两个方向取得限定页面证据，iOS/Mac/Android debug 构建成功。不把共享页面、静态旧内核检查或模拟器替代实体设备与五端验收。

### 2026-11-15 第二轮 AI 验收（本地提交，未发布）

详见[第二轮报告](mobile-ai-acceptance-round2-2026-11-15.md)：按宿主内容尺寸统一计时槽位、收敛拖宽侧栏、修复原生外链/邮箱交接、旋转时残留按压、旧 WebView CSS 回退、安装端子页语言及短横屏统计遮挡，修复按颗粒度提交。iOS/Mac/Android debug 构建成功；iPhone/Duo 模拟器与本机 Mac 取得限定页面和导出取消证据，Android AVD 只确认安装启动。网站语言与键盘修复尚无发布后复验；手机触摸滚动、最终 Mac 窄窗边缘拖动及各实体平台系统能力仍待验，不改变真机或五端完成勾选。

### 2026-11-15 第一轮 AI 验收（本地提交，未发布）

详见[本轮验收报告](mobile-ai-acceptance-2026-11-15.md)：聚焦共享“计时/我的”，修复短视口统计不可达、会话竞态、嵌入页语言、Mac 浏览器交接权限及模拟器 Keychain 签名。浏览器布局、Mac 原生窗口/滚动、真实默认浏览器登录回跳与冷启动会话恢复取得证据；iPhone 18 Pro/Duo 模拟器最终包已覆盖安装启动，记录横竖屏与设置适配。网站登录桥焦点修复仅本地提交，未部署，取消登录后的键盘恢复和手机触摸滚动仍待验。未执行实体 iPhone、Android、Windows 或 Watch 页面验收及 BLE 实物验收；不改变五端整体完成、商店发布或真机门槛。

### 阶段 0：身份、账号和合规底座

- [x] 发布者采用组织路线；现有公司和营业执照可用于后续组织验证。
- [x] 华为开发者联盟企业开发者实名认证已完成。（2026-09-01，所有者提供控制台“已认证 / 企业”截图；这不等于应用注册、调试签名或上架完成）
- [x] 产品名暂定 `CubeRoot`，正式标识暂定 `me.cuberoot.app`，首发语言为英文和简体中文。
- [x] 公开支持邮箱暂定 `yrmfxc@gmail.com`，App 内已提供邮件入口；隐私政策 URL 定为 `/privacy` 和 `/zh/privacy`。
- [ ] 确定公开开发者名称、地址和联系电话。（需要所有者确认公开资料）
- [x] 注册并完成 Google Play Console 组织账号验证。（2026-11-14 已验证并关联上海魔方根科技有限公司；商家收款资料未迁移，应用级交易者声明仍待审核）
- [x] Google Play 组织核验所需的 D-U-N-S 已由邓白氏门户核验通过。（所有者提供门户结果）
- [x] 核对 Apple Developer Program 个人会员有效期、已接受协议与 Xcode Team。（2026-09-11 门户显示个人 Team、续费日期 2027-09-11，Program License Agreement 于 9 月 10 日接受、Developer Agreement 于 9 月 3 日接受，所见页面无待处理提示；未出现字面 `Active`，不虚构该标签。Xcode 开发签名已通过；不包含 App Store Connect Paid Apps Agreement/税务/收款验收）
- [ ] 为 App 内会员购买完成 Paid Apps Agreement、税务、收款与商品配置。（2026-09-29 所有者确认首发个人月／年自动续费订阅（覆盖此前手动续购决定）；企业、优惠、家庭共享暂不加入。商品已创建，价格 CNY 29.90/299；Paid Apps Agreement 已签署，当前 Pending User Info，银行与税务未齐，Sandbox 验收及订阅审核材料待完成）
- [ ] 建立 Android 真机和测试者名单。（组织账号不预设个人账号的 12 人/14 天门槛；质量测试仍建议 15 到 20 人）
- [ ] 建立发布账号 2FA、恢复方式、密码管理和签名密钥备份规则。（需要账号所有者参与）
- [x] 完成当前构建的数据与 SDK 清单：本地计时数据、可选账号、网络状态、Browser/Network/Haptics/Secure Storage/BLE；无广告、分析或用户画像 SDK。
- [x] 完成双语移动端隐私政策源码、App 内隐私入口、支持邮箱和版本信息。
- [ ] 在提交商店前，把最终组织法定名称及公开地址、电话补进隐私政策，并与商店开发者资料逐字核对。（需要所有者确认公开资料）
- [x] 当前可选登录与 BLE 已补齐数据声明、账号删除入口、权限/SDK 清单和商店问卷草稿；未来加入同步、分析、崩溃上报或付费时重新复核。

### 阶段 1：技术验证

- [x] Windows 上的 Android SDK、JDK、adb 和 Gradle 构建链可用。
- [x] 已建立 `core/apps/mobile` React + Vite + Capacitor workspace，Web 资源从本地 `dist` 打包。
- [x] Debug 使用独立 application ID `me.cuberoot.app.debug`，Release 保留 `me.cuberoot.app`。
- [x] 已构建并在 MuMu 模拟器安装 Debug APK，验证启动、横屏布局和 Android 返回键。
- [x] 已验证 HTTPS 网络访问；计时仍是打包进 App 的本地核心体验，工具和账号子页是底栏合同明确的在线网站 surface，不是过渡入口。
- [x] 已用本地计时、记录和设置替换“启动即跳整站”的过渡界面；工具/我的在同一 React 底栏中直接显示网站 canonical 页面，不复制卡片、子路由或账号 UI。
- [ ] 在实体 Android 设备完成启动、触摸、键盘、安全区、旋转、后台恢复和 adb 日志的完整矩阵。当前 OPPO Reno7 Pro 5G 已完成安装、冷启动、基本触摸计时、手动打乱 IME、点击打乱三动作与 GAN 16 UI 主链实测；旋转、后台/系统中断、大字与全弹层安全区仍未关闭。
- [x] 用实体 Android 设备和智能魔方完成 BLE 扫描、连接、读写和通知 spike。（OPPO Reno7 Pro 5G + GAN 16 UI）
- [x] 输出 BLE 插件能力报告和“现成插件或自有桥”架构决定。

当前证据：

- 基础工程提交：`b2328f45f3`。
- Debug/Release application ID 隔离提交：`73ca6bb116`。
- MuMu 过渡网络壳验证提交：`0c6cb4d55c`。
- 早期移动端提交已经过 rebase，不再用会失效的旧短 SHA 作路线图证据；以下可重跑命令、产物和设备记录为准。
- MuMu 实测完成一次 `6.93` 计时，修改为 `+2` 后显示 `8.93`，添加备注后杀进程重启，记录数和最佳成绩均保留。
- MuMu 已实测桌面启动图标；Android 12 系统启动页已完成原生主题迁移并通过构建。录屏只能确认背景和交接过程，未把系统图标层作为已验证证据。
- Debug APK：`core/apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk`。
- 2026-08-30 真机已接入：OPPO Reno7 Pro 5G `PFDM00`，Android 13 / ColorOS 13.1，1080×2400、arm64；Debug APK 安装成功，冷启动约 0.9 秒，无崩溃或 ANR，登录 deep link 由系统正确解析。触摸计时由所有者实测可用。
- 首个 BLE 验证组合已跑通：上述 Reno7 Pro + GAN 16 UI。Android 13“附近设备”授权、扫描、选择、GATT 连接、FFF5 写入、FFF6 notify、GAN v4 解密和真实 `L` / `L'` 转动解析均有 adb 证据。

### 阶段 2：共享核心边界

2026-09-12 微信手机号实时授权（本地实现与验证；未 push / 部署 / 上传）：

- 复用 `/auth/wechat/miniprogram`、既有 `auth_identity_pending`、手机号 identity、账号绑定码和 shared 解码契约，无新账号体系或新 migration。未知微信取消旧 `create:true` 直接注册旁路，改为独立手机号实时授权或验证旧号；已绑定微信直接登录。
- 手机号命中旧号须核对目标再确认；新手机号须明确创建或验证旧号。手机号/微信同一事务绑定，冲突、换绑竞态和错误目标失败关闭，不合并会员。仅复用既有中国大陆号码契约。
- 微信实时组件 + 后端 OpenID/code 归属与 AppID 水印校验；普通非实时组件仍由发布扫描阻断。新增手机号能力、额度、隐私声明和真机流程独立发布确认门禁，未冒充后台已开通或已购买额度。
- `/dev/auth`、API 清单、隐私政策与小程序说明同步。账号齿轮仅尺寸变更：18 → 28px，点击区 32 → 44px，不改五端复用的账号入口。
- API 定向 160 项通过（含独立 PostgreSQL 16 实库 55 项；测试实例已停止），服务端 typecheck 通过；小程序全量 371 项、typecheck 及微信/抖音构建通过，后续浏览器返回与旧 API 兼容另作定向回归并重建。两位 Agent 交叉审查已修复取消/过期后回退登录、匹配目标消失、浏览器确认失败卡住、弹窗期间切号与网页返回重试问题。
- Web 定向 69 项、typecheck 与架构守卫通过；真实本地 `/zh/dev/auth` 在 390px 无横溢出，齿轮以实际 CSS/Lucide 隔离布局在 320/390/560px 测得 44px 热区与 28px 图标。官方微信 CLI 精确关闭并重开本项目成功，但未读取 IDE 编译面板、不冒充原生授权弹窗或真机验收。
- 复用现有 esbuild 的标识符压缩（非 watch 构建，不改属性名或预算），最终 `dist` 458245 字节（约 448 KiB，原约 540 KiB），低于 512 KiB；构建/扫描定向 49 项通过。真实上传前检查已无体积、指纹、凭据或敏感能力机器失败，仍被 11 项人工后台/隐私/真机确认和稳定基础库确认阻断。不把构建成功说成可上传或已上线。

2026-09-11 防重复账号与确认安全增量（仅本地，未 push / 部署）：

- 邮箱/手机普通验证码与抖音未知身份复用既有 pending 流程：已有身份直接登录，未知身份由用户明确创建或验证旧号后绑定，密码找回不注册。Web 与小程序共用 shared pending 解码契约；App 沿用 canonical 网站账号页面，不另写登录业务 UI。
- 抖音旧号绑定使用独立 10 分钟一次性绑定码，验证后显示目标账号并再次确认；码用途与合并码隔离，pending 不进入 URL 或小程序持久化存储。微信仍保留 UnionID 与显式创建路径，手机号授权方案尚未实现。
- 三个 agent 交叉审查发现并修复了跨标签切换账号时签发码与不可撤销合并的身份错配；服务端分别强制 `expectedUid` / `expectedSourceUid`，旧合并客户端失败关闭。合并仅加强确认，不扩展会员或数据迁移策略。
- 隔离 PostgreSQL 16 实库 41 项通过：并发、猜码预算、原子消费、过期、冲突回滚、已删除/合并目标。此证据不是生产 PostgreSQL 13 或线上迁移验证。React 实组件隔离 API 浏览器矩阵 144 个登录场景与 32 个管理场景通过；App 登录 14 tests、Mobile 20 tests 通过。真实验证码投递、各 provider 授权、设备回跳与注销全流程仍需部署后验收，不新增发布完成勾选。
- 最终定向 Web 120 tests、额外文档/边界/解绑注销/跨端回跳 100 tests、小程序全量 335 tests 通过；shared 构建、API bundle、Mobile Web 资源及微信/抖音构建通过。小程序普通登录晚响应覆盖新会话、预览过期后永久 busy、存储不可读时误写完成会话三个反例先失败、修复后通过。官方开发者工具 CLI 已关闭并重开本项目；未读取 IDE 编译面板，不能据此称已通过开发者工具交互验收。本轮未原生重打包、安装、上传或发布。

2026-09-11 智能魔方与登录增量（本地证据，不代表发布完成）：

- Web 的 `LiveCubeState`、`SimCubeView`、完整 `ReconstructReport`、`SolveRecap`、时间线与动作谱已提取到既有 `timer-ui`；几何/动画移入既有 `puzzle-render-core`，纯复盘/姿态/定锚逻辑移入 `shared`。Web 保留薄适配，App 消费相同公开入口，没有第二套 renderer 或复盘算法。
- App 已接入实时定锚、姿态记录、还原停止事件、自动展开复盘、历史完整报告、反馈与回放分享；智能魔方四组设置与 Web 共用默认值、持久化和控件。GAN 停止转动后主动状态校验用于恢复丢失的末帧；不能把恢复时的到达时间称为原始设备计时精度。
- 真实 App 组件集成覆盖两次连续 GAN 还原、首末手/姿态落盘、重复停止去重、自动复盘、完整详情和关闭后重新打开。四条 canonical 复盘真值全量通过；生产 Mobile bundle 经浏览器导入同四条样本，逐条渲染 WebGL、动作谱与阶段分析，390px 文档宽度均为 390，无页面异常。样本只导入隔离浏览器，不触碰用户手机数据。
- 仍未完成：其他品牌 native driver、完整连接诊断/重置 UI、自动重连、多人独立 BLE、权限/后台/断连压力矩阵及五平台真实交互。iPhone 12 Pro Max 的旧版异常计时已人工停止并保留记录；新版本真实转动、还原停表与姿态仍待所有者实拧验收，不能打勾为“智能魔方整体完成”。
- 登录继续复用网站唯一 `LoginForm`/`AccountPanel`：请求有时限、失败可重试、等待可取消，账号绑定加载失败不会伪装为空列表；App 旧票据在登出、换号和卸载后失效。Apple 门户配置与本地协议/安全测试不等于生产 Apple 登录 E2E；IAP 与上架门槛仍保持未完成。
- 本轮最终本地验证：App 41 files / 295 tests、Mobile 7 files / 20 tests；Apple API 4 files / 44 tests、登录/bridge 定向 87 tests（随后新增真实 502 双语回归）；相关包类型检查、架构守卫、凭据扫描和全部四条复盘真值通过。登录真实组件另有隔离 API 的 32 格视觉验证。WebGL 故障/重试、旧连接清理误杀新连接、详情关闭事件参数和长读数布局循环均有独立审查及回归，不把这些测试计作真实 Apple 授权。
- Xcode 开发签名构建与 `codesign --verify --deep --strict` 通过；Android `assembleDebug` 304 tasks 成功，最终 APK SHA-256 `d663e21fa9840dc17d6379054f89f0e8b534c999ef03b04304f1e856bb477c27`，本次未安装到 Android 设备。iPhone 的现有异常记录已实测打开三维回放/动作流并播放，仍保留原始 `48:13.98`，没有伪造新实体魔方成绩或修改该记录。
- 最终前端再次 build + 双平台 sync、iOS/Android 编译后覆盖安装到 iPhone 12 Pro Max。XCTest 截图/界面树确认 428px 屏内 Timer 宽 428，连接按钮 y=781～825、44px 高，导航从 y=836 开始，不再遮挡；旧成绩仍为 1 条。完整统计可滚动的 390/428×926、844×390 浏览器布局矩阵通过，真实手机的大字/旋转/VoiceOver 仍待验。最终 `dist/index.html` 与签名 App 内文件 SHA-256 均为 `df57768fdb5f528d0ed4cf2ccd41eb3b133aae0aa731f0ded90bec85e52b5e0a`。

- [x] 完成计时器、打乱、统计、存储、训练、BLE、API 和设置的依赖盘点。
- [x] 提取计时记录模型、校验、统计和序列化，网站与 App 使用同一实现。
  - [x] 计时记录模型、观察罚时规则和统计函数已迁入 `@cuberoot/shared/timer`，网站原路径保留兼容导出。
  - [x] 输入校验和版本化序列化已共享；App 的 IndexedDB 仓储只接受通过统一 schema 校验的数据。
- [x] 提取无框架依赖的三阶打乱生成核心，网站与 App 使用同一实现。
- [x] 定义 BLE transport，并让 Web/Native transport 共用协议、设备时钟和状态跟踪层。
- [x] 共享层回归测试和移动端 adapter contract tests 全部通过。
  - [x] 既有共享包构建、网站 typecheck、93 个计时/统计测试和 4 个复盘真值 fixture 已通过；本轮 47 个计时、迁移、元数据和品牌资源定向测试再次通过。
  - [x] 移动端仓储 adapter 的 contract tests 已通过，覆盖初始化、并发写、修改/删除、跨网站/App 导入导出、逐版本迁移、损坏数据、导入预览和单次撤销。

当前证据：

- 共享计时模型、统计和观察规则提交：`6fec2c94c3`。
- 共享计时状态机提交：`fba563fc35`。
- 版本化 schema、IndexedDB 仓储和 adapter contract tests 提交：`ac5a88bf39`。
- 共享三阶打乱生成器和边界回归测试提交：`968d330692`。
- 2026-08-30 BLE 复用边界：Mobile 只保留 Capacitor `BleTransport`；GAN v4、补帧、`MoveClock` 和 `SmartCubeStateTracker` 位于 `@cuberoot/shared`，网站旧路径只作兼容导出。移动端 28 项与网站智能魔方/时钟定向 30 项测试通过。
- 2026-09-01 智能魔方逐步提示、匹配、偏离修正 requester、Solo 生命周期 controller 与模式 capability 已收敛到 shared；Kociemba cubie 逆运算只保留在 puzzle-solvers，Web 与五端产品层共用 `TimerScrambleStrip`，各宿主只保留 facelets/Worker/BLE 适配。最新 debug APK 已覆盖安装到 OPPO，但安装时手机锁屏，因此新版提示、故意偏离、修正完成和首个 Worker 冷启动延迟仍须解锁后用 GAN 16 UI 实测，不能沿用旧版自动计时证据冒充。
- 2026-09-01 成绩历史的 8 类自动标签、PB/ao/MBLD 计算、OR 筛选、徽标和响应式折叠已由 Web 与五端共用 shared/timer-ui 实现。随后智能魔方动作收集、相对时钟、cube state、CFOP 检测/识别、HTM、朝向归一化和 `stageSegmentsFor` 也收敛到 runtime-neutral shared；Web Solo、Web 本地/联机与五端 App 共用同一 recorder/producer，App 新成绩会把 `moves/device/stageSegments` 一起写入，可自产跳O/跳P。写入先由仓储稳定 ID 幂等重试，持续失败则保留带原 session 的待保存成绩并给出常驻重试入口；切换或删除原 session 不会把成绩误写进当前 session。最终 8,788,904-byte Debug APK SHA-256 为 `65ea300af612de852f515fec72d29b16fb416e1a3ffd51ab867a92b28b1bb31a`，已覆盖安装并从 OPPO 回读一致；手机锁屏，所以 GAN 16 UI 实拧、标签点击和 TalkBack 仍未记为通过。
- 2026-09-01 历史 rolling 列继续收敛：值与 strict PB 投影由 shared 一次计算，Web 与五端共用列头、picker、日期分组、逐行值/PB 和窄屏第二行布局；FMC/MBLD 与筛选后不重算语义由同一实现保证，旧 App 每行重复日期和 Web 私有 rolling 循环均已移除。Client 60 项、App 全集 232 项回归、四包 typecheck、Mobile/Next/Harmony production build、Android/iOS sync、Android APK、Xcode iOS Simulator、Harmony unsigned HAP 与 macOS Tauri bundle 均通过，三名独立 agent 最终 GO。最终 8,789,280-byte APK SHA-256 为 `a062067af322d8d71a2386896c44d8093c89c94a8603b00baf347d72e7a9d123`，已覆盖安装到 OPPO 且与设备内 `base.apk` 一致，进程 24998 无 crash/ANR；系统 Chrome 的 320/360、normal/compare、长成绩、多标签、200% 字号和 AX 审计通过。手机仍锁屏，因此真实触摸、TalkBack 与横竖屏实测仍是验收边界。
- 2026-09-01 分组能力继续单源化：shared 统一 create+activate、项目↔分组联动、删除 selection 与默认名称，timer-ui 统一文案、44px 触点、portal/Tab trap、busy/rename/delete 焦点；Web 首次空库会持久化一个稳定 snapshot，并和五端共用同一受控弹层，旧 App 文案文件已删除。Client 9 files / 74 tests、App 全集 34 files / 233 tests、四包 typecheck、Mobile/Next/Harmony production build、Android/iOS sync、Android 304-task APK、Xcode iOS Simulator、Harmony 33-task unsigned HAP 与 macOS Tauri bundle 均通过。最终 APK 为 8,789,280 bytes / `c07470eddb3507ba956fb9e3ae7be235473880ea38a9859c9d71939190dc0cfd`，已覆盖安装到 OPPO 并从设备回读一致，进程 27880 且无 crash/ANR；真机已验证弹层、IME 不遮挡、第一次 Back 只收键盘/第二次关弹层、新建、重命名及焦点、删除取消/确认/活动回退、清空取消，临时分组删除后原“默认”7 条成绩完整。TalkBack、横屏/大字及其他平台实体设备仍待验。Harmony HAP 为 9,530,319 bytes / `4cda90930301bdc351e04e009ecfbe0aa1607599d01dfd98decf4b1303f55a78`；macOS x64 DMG 为 6,448,538 bytes / `f2b38037ad6e555f8487c5849cf6f682a5b5954885535be949c45e3b608d4bd8` 且 `hdiutil verify` 有效。

### 阶段 2A：五端一次到位架构

- [x] 仓库所有者确认 Android、iOS、HarmonyOS NEXT、Windows、macOS 均为正式客户端目标；PWA 不替代 Windows/macOS 客户端完成口径。
- [x] 建立 [五端 App 单一来源合同](./cross-platform-app-contract.md)，锁定 Capacitor Mobile、Harmony ArkWeb、Tauri Desktop 与共享层的依赖方向。
- [ ] 完成现有 Web/五端计时器迁移，使 `@cuberoot/timer-ui` 覆盖网站 `/timer` 的完整可达功能，不留宿主私有业务副本。
- [x] 已从 Mobile 提取有真实多宿主消费者的 `@cuberoot/app-ui`；Mobile、Desktop 和 Harmony 只通过公开入口消费，无 app→app 源码或 `dist` 依赖。
- [x] 已建立 `core/apps/desktop`，Windows 和 macOS 共用同一 Tauri 工程。
- [ ] Desktop 两平台构建、安装、实体机功能、签名与发布验收完成。macOS 本机已有可启动 `.app` 和经 `hdiutil verify` 的未签名 DMG；Windows 当前源码的 release 可执行文件已构建，并有 Desktop 实际运行与 GAN v4 BLE 使用证据，但正式安装包、升级、签名和完整功能矩阵仍未验收。
- [ ] `core/apps/harmony` 完成设备安装、ArkWeb/bridge 交互、BLE、签名与发布验收。已在官方手机模拟器验证离线成绩持久化，首个正式包已签名并验签；真机 BLE 和商店验收待完成。
- [ ] BLE、安全存储、认证、文件、分享、打印、保亮和生命周期 capability contracts 与宿主 adapters 逐项完成。五端 BLE 已接共享多协议扫描、选择和连接链路及本地多人独立连接。Windows 旧版已实测单颗 GAN v4，五端同时连接多颗魔方待实体设备验收。
- [ ] 建立五端 build/安装/真机或实体电脑/签名/发布矩阵；五端全部通过前总体状态保持 `NOT COMPLETE`。

当前证据：

- `@cuberoot/app-ui` 已是五端唯一 React 产品层；`@cuberoot/app-ui` typecheck 与自动化测试已本地通过。
- Desktop 源码已共用 Tauri 宿主、系统 keyring、深链、外链和 BLEC transport；BLEC 通过 `tauri-plugin-blec` / `btleplug` 使用 Windows 与 macOS 的系统 BLE 栈，并复用 `@cuberoot/app-ui` 中的 GAN v2/v3/v4、MoYu32 和 QiYi connection。2026-09-22 当前源码执行 `tauri build --no-bundle` 成功，产出 `src-tauri/target/release/cuberoot-desktop.exe`；所有者同日确认 Windows Desktop 上 GAN v4 可以正常连接和使用。这只证明 Windows 原生编译和该型号主链，不替代正式安装包、其他协议或压力矩阵。2026-09-01 当前源码的 macOS `CubeRoot.app` 已启动；`CubeRoot_0.1.0_x64.dmg` 为 6,297,645 bytes，`hdiutil verify` 通过，SHA-256 为 `94af17fe41d3dade835ebe929a83858d6d2ea0ff2acfc386c5fea29bf3d61fea`。该包未签名、未公证，也没有 macOS 实机 BLE 证据。
- Harmony 的本地 Web bundle、ArkWeb/ArkTS bridge、ConnectivityKit BLE bridge、安全存储与 unsigned HAP 已通过官方 Hvigor 构建。2026-09-01 在当前 Intel `x86_64` Mac 上使用 DevEco Studio `26.0.0.821` 的官方 SDK 再次执行 `assembleHap`，日志为 `BUILD SUCCESSFUL`，产物是 `entry-default-unsigned.hap`。当时 `hdc list targets` 为 `[Empty]`，仅取得编译证据，`HARMONY-01` 保持进行中。
- 2026-11-27，`pnpm --filter @cuberoot/harmony build` 和 Hvigor `assembleApp` 均通过。`0.1.0`（`1000`）验证首个公司发布签名流程。`0.1.1`（`1001`）替换 1×1 占位图标，商店使用同一正式图案；对比了编译器缩放后的包内图标。使用上海魔方根科技有限公司发布证书及 AppGallery Profile 签署 `me.cuberoot.app`，DevEco SDK `verify-app` 分别通过 `.app` 和内置 HAP 的验签，两者的证书与 Profile 均和华为下载件一致。当前交付件为 `.local-data/harmony-release/CubeRoot-HarmonyOS-0.1.1-1001-release-signed.app`，SHA-256 为 `e67da90546a3c393988f971611ff07d72e949ba80336ac5c8073bc55d6a45985`。后续版本沿用本次发布密钥。商店进度见[备案与主体迁移汇总](../../compliance/filing-and-identity.md)。
- Harmony 首次 BLE 现由 `UIAbilityContext` 显式请求 `ACCESS_BLUETOOTH`，Asset Store 机密限定为 `DEVICE_UNLOCKED`，系统备份关闭，native 版本由 build guard 对齐 `package.json`；BLE connect 以 generation + GATT identity 拒绝超时连接的迟到回调，避免同设备快速重连被旧请求断开。ArkTS/HAP 目前只能在已安装的官方 CLT 上本地编译；GitHub CI 尚无官方 Harmony SDK runner，不能把 Vite build 当成 native 回归。旧工作室账号曾完成企业认证；当时自动调试签名因未连接 HarmonyOS NEXT 设备而无法生成 profile，`build-profile.json5` 的 `signingConfigs` 仍为空，Hvigor 明确跳过签名。模拟器不需要签名，真机才需要把设备写入调试 profile；不得为绕过设备门槛手填、生成或提交 `.p12`、密码或本机 profile。
- Desktop BLE 现有 8 秒实时扫描、按地址去重、RSSI 排序、名称列表选择、连接后 service/characteristic discovery、通知、读写和写入模式选择；关闭弹层、重扫和发起连接都会停止旧扫描。2026-09-27 所有者在 Windows 持续拧动 GAN v4 / MoYu32 时复现假连接，原生日志确认 `tauri-plugin-blec 0.12.0` 的容量 1 通知队列在 `commands.rs:179` 因 `Full(..)` panic，终止 `listen_notify` 却没有断连事件。Desktop 现通过插件公开的 Rust `Handler.subscribe` 直接转发到 Tauri IPC Channel，取消该中间队列；其余扫描、连接、退订与 GATT 仍由 BLEC 管理，不复制厂商协议。IPC 转发失败通过独立错误通道使所属前端会话断开，并等待原生清理后重连；已关闭的 WebView 无法保证收到错误通知。Rust 测试覆盖 4,096 帧顺序完整性和 IPC 失败，adapter 测试覆盖清理屏障及旧订阅迟到错误，Desktop CI 同时运行原生测试。新构建的 GAN v4 / MoYu32 持续拧动及 macOS 真机验证仍待验收，不能用自动化代替实物压力测试。
- 2026-11-29 本地多人多魔方已接入五端宿主。桌面端改用 btleplug，按设备隔离 GATT、通知与清理，并保留 Tauri IPC 直接转发。鸿蒙按设备存储 GATT 会话，桥事件携带连接标识，断开或重连只影响该设备。macOS `tauri:build --debug --no-sign --no-bundle`、桌面蓝牙桥测试与鸿蒙 `assembleHap` 已通过。Windows BLE 模块通过 `x86_64-pc-windows-msvc` 交叉检查，完整 Tauri 构建因本机缺少 `llvm-rc` 未完成。五端实体多颗魔方验收仍待完成。
- Android 对不支持安全 main-frame message listener 的旧 WebView 启动即 fail closed，并锁定 release manifest 的 10 项权限及 legacy 权限 `maxSdkVersion=30`/扫描 `neverForLocation`。Capacitor 内部仍注册 Cookies/Http/SystemBars 辅助 JS interface；通用 plugin dispatcher 已主 frame 隔离，但远端 iframe 的 cookie 边界仍是发布前 P2 审核项，文档不得声称“所有原生接口均仅主 frame”。
- `@cuberoot/app-ui` 已接真实 2/3/4 人 `LocalBattleMode` 与 `NetBattleMode`，三个宿主均注入同一联机 client/session contract；本地模式已有原子轮次、胜场/次数/最佳、按键冲突交换、共享一颗智能魔方轮换与打乱失败的 12 秒超时/原位重试；联机已有 WCA 身份、邀请二维码、房主转让/踢人、历史打乱及 single/ao5/mean。Web 仍有另一套 Battle/Net React 视图，完整设置/视频/每人独立 BLE/高级历史展示、staged API 部署、真实双设备和五平台交互仍未完成。
- API CORS 与网站 embed bridge 已在本地源码加入 Tauri origins，但本轮未 push/部署；不能把本地代码写成生产 Desktop Tools/Account/登录已通。

#### 四栏验收进度

稳定 ID 和验收含义定义在 [mobile-three-tab-contract.md](./mobile-three-tab-contract.md)；状态和证据只在本表更新。

| ID | 状态 | 当前证据/缺口 |
| --- | --- | --- |
| NAV-01 | 进行中 | 五端共享四栏。iPhone Duo 模拟器（iOS 27.2）已验证头像左侧单色粗饼入口与上次比赛的「纪录和领奖台」。东莞十年赛真实赛程回放验证二阶第 3 轮切至三阶第 4 轮及赛后领奖台。原有 OPPO 证据仅覆盖三栏，四栏真机及其他平台待验 |
| NAV-02 | 进行中 | 工具、账号子页和赛事分别挂载并复用同一生命周期；本地 bridge 重试/可信 ACK 与返回协议已接线，但生产站 bridge 尚未部署，OPPO 子页系统返回仍会直接回计时；待部署后五端回归 |
| WEB-01 | 进行中 | OPPO 已加载生产 `/zh`，62 个真实链接/卡片可枚举，360 CSS px 无横向溢出；其余四端尚无同状态实证 |
| WEB-02 | 进行中 | OPPO 已实点“模拟”进入 `/zh/sim?puzzle=3&img_dist=6`；全卡片及页内功能矩阵未完成 |
| WEB-03 | 进行中 | shared 导航/外链协议与宿主 back/openExternal 已在本地源码实现；生产 bridge 尚未部署，下载/分享/文件/全屏和五端实机待验 |
| WEB-04 | 未开始 | 待建立受限页面清单、Browser 回退和明确提示 |
| ACC-01 | 进行中 | OPPO 已实证未改写的 `/zh/account`，邮箱/密码/手机/WCA/Google/微信/支付宝全部可见且 360 CSS px 无横向溢出；其余四端尚无同状态确认 |
| ACC-02 | 进行中 | canonical LoginForm 交互已委托系统浏览器；待生产部署、五端各 provider 真实账号与绑定/解绑验收 |
| ACC-03 | 进行中 | Browser PKCE→secure session→带 requestId 的 web ticket→iframe 及双向 logout clear 已接线；协议兼容、并发启动和未完成 PKCE 重开复用已有单测，10 秒票据超时已实现但迟到结果/真实 provider 仍待生产 E2E |
| IOS-01 | 进行中 | Android/iOS 共用 `@cuberoot/app-ui` 和同一 Capacitor 宿主；待 iOS 完整互动验收 |
| IOS-LOGIN-01 | BLOCKED | 网站唯一 LoginForm/后端尚无已验证的 Apple 4.8 等价登录 |
| QA-01 | 进行中 | OPPO 已实测 Wi-Fi/移动数据同时关闭时 Tools 保留 iframe 上下文并显示“离线”，遮罩期间 iframe 退出无障碍焦点且系统返回直接回计时；恢复网络后自动回到生产 `/zh`，全程 360/360；弱网、网站 5xx 与 frame 拒绝仍待可观测 bridge 或通用宿主能力后注入 |
| QA-02 | 进行中 | OPPO Tools/Account 主内容为 360/360，但生产首页 DeskPet 固定层右缘仍约溢出 30 CSS px；五端全弹层/键盘/安全区/动态字号仍未关闭 |
| XPLAT-01 | 已完成 | `@cuberoot/app-ui` 已有 Mobile、Desktop 和 Harmony 真实消费者，无 app→app import |
| DESKTOP-01 | 进行中 | 同一 Tauri 工程与 BLEC adapter 已落地；macOS `.app` 已启动、未签名 DMG 已校验，Windows CI 定义未实际跑；签名/公证、Windows 构建安装和两端 BLE 证据未齐 |
| HARMONY-01 | 进行中 | 官方手机模拟器安装、断网计时及重启后成绩保留已验；首个正式包已通过发布验签，待真机蓝牙验证、鸿蒙 ICP 和上架 |

### 阶段 3：PWA 补强和网站兜底

- [ ] 完成 manifest、图标、启动 URL 和 standalone 行为复核。
  - [x] `manifest.json`、`start_url`、`display: standalone`、192/512/maskable 图标和 iOS touch icon 已有静态测试覆盖。
  - [ ] Android/iPhone 添加到主屏后的独立窗口、语言入口和启动恢复仍需实体设备验证。
- [ ] 实现明确边界的离线缓存、升级、回滚和清理策略。
  - [x] 已确认当前 Next 站点不注册新 Service Worker，`/sw.js` 只负责清退旧 Vite 缓存，避免把整站误标成离线可用。
  - [ ] 若以后启用 PWA 离线，仅缓存明确列出的静态壳和数据版本，不缓存登录/API 写请求。
- [ ] 验证断网刷新、账号隔离及 COOP/COEP 特殊路由。

### 阶段 4：Android 基础 MVP

- [ ] 固定“计时 / 工具 / 赛事 / 我的”四栏按 [mobile-three-tab-contract.md](./mobile-three-tab-contract.md) 全部验收；基础三栏和分组主路径已落地，子页、全局返回/异常、TalkBack 与双平台真机矩阵未完成。
- [x] 触摸计时、检查时间、`+2`、DNF、删除和备注闭环。
- [ ] WCA 打乱、项目、session、PB、平均和基础趋势闭环。
  - [x] 三阶 WCA 风格打乱、记录数、最佳、ao5 和 ao12 已完成。
  - [ ] 多项目、session、PB 里程碑和趋势图尚未完成。
- [x] 本地数据库、schema 迁移、进程重启恢复和数据导出闭环。
  - [x] IndexedDB 仓储、版本字段、输入校验、串行写入、进程重启恢复、JSON 导入和导出已完成。
  - [x] 网站 v1/v2/v3 与 App envelope 共用一条校验/迁移链，双向备份 fixture、10 MB 上限、导入预览、原子恢复点和单次撤销已覆盖。
- [ ] 公式集拉取、离线缓存和训练闭环。
- [ ] 英文/简体中文、深浅主题、保亮、震动、分享和深链闭环。
  - [x] 英文、简体中文、系统/浅色/深色主题和 JSON 文件导入导出已完成。
  - [x] 观察和计时阶段已接入标准屏幕保亮，停止后立即释放；ready/stop 已接入官方 Capacitor Haptics，并有状态策略测试与 Android 构建证据。
  - [x] 计时器打印已由 Web/Android/iOS 共用同一 React 报告 DOM 和生命周期；Android/iOS 只保留薄系统打印桥，中文/英文 A4 PDF 已完成自动化与逐页渲染验收。
  - [x] OPPO Reno7 Pro 5G 已从 App 共用 More 菜单打开 ColorOS 系统打印预览；中文报告可见，取消后返回 App 且打印 portal/body class 清理完成。
  - [ ] iOS 原生打印面板、取消/完成回调，以及 Android/iOS 真实保存/纸张输出仍须分别实测；当前只有 Xcode 26.6 / iOS 26.5 Simulator SDK 编译与 iPhone 17 模拟器安装启动证据。
  - [ ] 系统文件分享、保亮和震动仍需 Android 真机实测；深链尚未完成。
- [ ] API client 的超时、认证、错误和版本头统一。
- [ ] TalkBack、动态字号、对比度和触摸目标基础检查通过。
- [ ] 生成并验证 Android 内部测试 AAB。
  - [x] 本机已用临时上传密钥生成并验证签名 Release APK/AAB；CI 也使用临时密钥强制验证 release 签名、版本和完整权限白名单。
  - [ ] Play App Signing 的真实上传密钥、internal track 安装/升级和回滚尚未验证；需要已通过验证的发布账号。
- [x] 完成当时 Android MVP 范围的代码正确性、复用维护性和发布合规三路 agent 审计；当时范围无新增阻断，iOS Apple 4.8 等后续 P0 仍保持未完成。

当前阶段 4 证据：

- 本地 MVP 以本节可重跑测试、构建产物和设备记录为证据；不保留 rebase 前的失效短 SHA。
- 移动端仓储 10 项测试、网站计时/迁移/元数据/品牌资源 47 项定向测试、共享包构建、网站与移动端 typecheck 全部通过。
- `cap:sync`、`assembleDebug`、`assembleRelease` 和 `bundleRelease` 已通过；本地签名 AAB 经 `jarsigner` 验证。
- JDK 21、Android API 36、Gradle 8.14.3 与硬件加速模拟器已在 macOS 命令行复核；保亮/震动增量通过移动端测试、typecheck、Capacitor Android sync 与 Debug APK 构建。Pixel API 36 模拟器实测运行时持有 App 的 `SCREEN_BRIGHT_WAKE_LOCK`，停表后释放；`dumpsys vibrator_manager` 记录到 `me.cuberoot.app.debug` 的 ready/stop 触觉事件。
- Release 元数据实测为 `versionName 0.1.0`、`versionCode 1000`、`targetSdk 36`；当前 Debug APK 合并 manifest 已复核网络、震动、Android 12+ 附近设备，以及仅限 API 30 以下的旧版 Bluetooth/定位兼容权限。没有相机、麦克风、存储或通知权限，BLE 硬件 `required=false`。
- MuMu 冷启动约 1.25 秒；杀进程后的记录、语言和主题仍保留，设置页可见隐私、支持和版本入口。
- 品牌资源由网站现有图标生成，CI 会重新生成并检查差异，避免维护第二套手工图片。

### 阶段 5：原生智能魔方

- [ ] Android BLE 权限、可选硬件声明和权限拒绝恢复完成。
- [ ] Native BLE transport 的扫描、连接、读写、通知、MTU 和断线事件完成。
- [x] 至少一个真实型号端到端跑通，并建立首条设备/系统矩阵记录。（OPPO Reno7 Pro 5G + GAN 16 UI）
- [ ] 掉通知、后台、蓝牙关闭、距离中断和最终一步恢复验证通过。
- [ ] 脱敏诊断导出和无需实体魔方的审核 demo 模式完成。

当前决策与目标设备：

- 首测手机：OPPO Reno7 Pro 5G `PFDM00`（Android 13 / ColorOS 13.1）；首测魔方：GAN 16 UI（GAN v4）。
- 原生 transport 采用 `@capacitor-community/bluetooth-le` 8.x 的薄 adapter；选择依据是 Capacitor 8 同主版本、Android/iOS central BLE、manufacturer data、读写、通知、断线和 MTU 能力齐全。智能魔方协议继续复用 `@cuberoot/shared/smart-cube` 下的 GAN v2/v3/v4、MoYu32 与 QiYi 实现，由 `@cuberoot/app-ui` 负责原生连接编排；网站保留 Web Bluetooth adapter，不复制协议、不从 client deep import。
- Capawesome BLE 因本项目不需要其付费的 peripheral/headless/foreground 扩展而不选；Capgo Web Bluetooth shim 因设备选择语义受限且会把 Mobile 重新耦合到浏览器 GATT 对象而不选。只有社区插件真机 spike 暴露无法补齐的硬阻断时，才重开插件或自有原生桥决策。
- 真机证据已覆盖 Android 13 附近设备授权、扫描、选择、连接、服务发现、写命令、通知、GAN v4 解密、状态帧与真实转动解析。2026-08-30 进一步实测打乱匹配后自动预备、第一手起表、复原自动停表并保存 `5.20`，统计从 `3/3` 更新为 `4/4` 后自动切换下一条比赛打乱。权限拒绝恢复、后台、蓝牙关闭、距离中断和反复重连仍是独立未完成门槛。
- 2026-09-01 的 shared 指引/修正与 Solo lifecycle controller 已通过 Web/App 延迟 requester、同 target coalesce、新 target 续跑、协议错拒绝晚帧、同批帧、连接/切题后 authoritative state 重放、一次性完成 edge 与 43 项能力矩阵回归；Android APK 为 8,788,904 bytes、SHA-256 `5cc6b17112332c4c1e814b7495852365f761e951f0ee6b6fc8d046b3b7935ce7`，已安装到同一 OPPO 且与设备内 `base.apk` 字节一致。实体 GAN 新路径未在解锁屏幕上复验，故本阶段仍不完成。
- 2026-09-01 的成绩对比已由 Web/五端共用 shared model 与 timer-ui modal；selection 携带 session+event context 并在 render 阶段 fail closed。四包 typecheck、32+5 定向回归、Mobile production build、Capacitor Android sync 与 `assembleDebug` 通过。最新 Debug APK SHA-256 为 `9aed714e5107dfdd424556391d0bdc8348ad2aa2aa9440eaf28818795ed258a0`，已覆盖安装到 OPPO；设备仍锁屏，故该条不作为成绩对比视觉/交互或 GAN 实拧证据。
- 2026-09-01 的 CFOP 分段与 BLD memo 已从 Web 私有 hooks 收敛为 shared `TimerAttemptSplitRecorder`、canonical `stageSegmentsFor` 与 timer-ui status/settings。Web/五端共用键盘、44px 触摸、设置、停表落盘和 legacy migration；BLD 项目禁止智能魔方首手自动起表，避免漏掉记忆时间。当前只有类型检查与自动化证据，Android 新包及解锁后的 OPPO 分段/BLD/GAN 实测仍待本轮后续记录。
- 2026-09-01 的基础成绩详情已收敛为 shared 派生规则与 `@cuberoot/timer-ui/TimerSolveDetailModal`；Web 和五端共用原始/生效成绩、日期、4 罚时、打乱、CFOP/BLD/MBLD、备注、移组、删除、焦点和关闭 DOM。Web 只动态注入既有重型复盘，App 只注入宿主预览；Android Back 会先触发备注失焦保存，详情按 session+event context fail closed，字段级更新和异步关闭 identity gate 防止丢更新/误关新详情。Client 3 files / 8 tests、App 3 files / 43 tests、四包 typecheck、Mobile build/sync 与 304-task `assembleDebug` 通过；两名独立 agent 最终 GO。8,788,904-byte Debug APK SHA-256 为 `34996ebbcac28b655b4ad163793e522dc29ad1af7c3cd79ad2a35f9270c32c03`，已覆盖安装到 OPPO 且设备内 `base.apk` hash 一致，进程启动无 crash/ANR。手机前台仍是 `NotificationShade`，所以详情视觉/点击没有冒充通过；该时点的非 NxN 预览缺口已由下一条关闭，完整复盘仍未共享。
- 2026-09-01 的网站/五端打乱预览已收敛到 `@cuberoot/timer-ui/TimerCubePreview`/`TimerScramblePreview`；NxN、Clock、Pyraminx、Skewb、FTO 复用 cubing.js，SQ1/Megaminx renderer 迁入既有 `puzzle-render-core`，Web 旧路径只兼容 re-export，App 私有 `ScrambleCube` 与多余 `visualcube` 依赖删除。坏手动题 fail closed 且下一条可恢复，宿主外层继续控制 152×114/120×90/矮横屏隐藏；极端 MBLD 在 320/360px Chromium 实测无裁切或横向溢出。共享预览 5/5、App 230/230、相关 typecheck、Mobile/Desktop/Harmony production build、Android sync 与 304-task `assembleDebug` 通过，独立 agent 最终 GO。8,789,280-byte Debug APK SHA-256 `b10ac740a2de615131ec3a5700443d68d4dee7a814d94fcf45340e90cf903c61` 已覆盖安装到 OPPO 且设备回读一致；设备仍在 `NotificationShade`，所以逐项目真机视觉/交互仍待解锁后验收。
- 2026-09-01 的基础复盘指标已收敛到 `@cuberoot/shared/timer/reconstruct/solve-metrics` 与 `@cuberoot/timer-ui/TimerReconstructMetrics`：Web 和五端共用 QTM/QTPS、首动延迟、最长停顿/次数算法与三张卡片，旧 Web 路径仅 identity re-export；Web 复用既有计算，compact 详情只在有动作时计算一次，full/report 不重复。3 files / 6 定向测试、5 files / 41 架构复用守卫、App 230/230、四包 typecheck、Mobile/Desktop/Harmony production build、Android sync 与 304-task `assembleDebug` 通过。8,789,280-byte Debug APK SHA-256 `1b465438efc0c885020641c11fdd0aa7e851a06c16417f73cc43dd08f37526fe` 已覆盖安装到 OPPO 且设备回读一致，进程 19717 无 crash/ANR。最新 iOS Simulator app 已由完整 Xcode build、安装并在 iPhone 17 启动；Harmony 34-task `assembleHap` 产出 9,522,434-byte unsigned HAP（SHA-256 `5750fc207b540085267616aacec7caa41ba06087406c9854a35beb30ae37738b`）；macOS Tauri 产出并启动 `.app`，6,446,677-byte x64 DMG（SHA-256 `2c72ab75d82621cab4ebd4a9b1cd506110536a9180f02ca7f871c73445f34d32`）通过 `hdiutil verify`。Android 仍在 `NotificationShade`，iOS 只验到计时页启动，Harmony 无设备，macOS 未进入有 moves 的详情，Windows 仍需原生机器；所以新指标卡视觉/点击与 GAN 实拧继续待设备验收，完整动作谱/时间线/回放/反馈仍未共享。
- 2026-09-01 的打乱图显示和 2D/3D 设置已收敛到 shared schema/default/normalizer、timer-ui 设置行与唯一 `TimerCubePreview`；App 单人/联网都从独立 `TimingSurface.cornerSlot` 渲染并以 `data-no-timer` 隔离拖动，不再嵌进可点击打乱条。对抗审查进一步锁定跨目标、跨 pointer 松手反例，联网计时面现仅接受自己捕获的 pointer 完成或取消，三名独立 agent 最终 GO。App 34 files / 232 tests、Client 13 files / 91 tests、四包 typecheck、skill validator、五端共享 Web build 和当前 Mac 可运行的四类原生构建通过。最终 Debug APK 为 8,789,280 bytes、SHA-256 `8d086683393d2cc203ac6aa7c0d764eb73fb5662cd78da4983e31e465a52fc00`，已覆盖安装到 OPPO 且设备回读一致；Harmony unsigned HAP 为 9,524,322 bytes / `7dc1abfb2bd2fd0c2e37a14f53a2f2e76d70313250d42c58c219c77eccc574a6`，macOS x64 DMG 为 6,446,983 bytes / `e24c0d4ab815e3c6671f0d41afd1deb89f4ff3862b14be8f83d6db46d38234c7` 并通过 `hdiutil verify`，iOS Simulator Xcode build 成功。Android 进程 23966 仍在锁屏通知层，exit-info 未见 crash/ANR，但本次锁屏启动仍有 safe-area/Capacitor bridge 初始化错误待解锁复跑，故新增开关、3D 拖动、无遮挡和启动完全正常均未记为真机通过；Windows 仍需 Windows 原生构建。

### 阶段 6：账号、同步和合规闭环

2026-09-11 首次第三方身份选择的本地增量（独立于下方既有生产证据）：

- 六种 Web 第三方身份共用待确认认证流程，已绑定直接登录；未知身份由 canonical `AuthPanel` 显示「登录已有账号 / 创建新账号」，不按邮箱自动合并，不复制原生账号业务 UI。产品取舍与六项官方对标依据见 `mobile-three-tab-contract.md` 的“统一登录与已有账号选择”。
- 微信小程序保留原有明确创建/绑定入口，移除从浏览器确认页自动传 `create:true` 的旁路；验证已有账号时不显示创建入口，服务端另以票据 `existing_only` 阻止新建账号回传。小程序 `check:all`：318/318 测试、类型检查、微信和抖音构建通过；未上传小程序，不把构建写成发布。抖音独立原生登录策略不在本次六种 Web provider 改动范围内。
- 真实 `LoginForm` / `IdentityChoicePanel` 的中英 × 深浅主题 × 320/390px × 选择/原账号验证/绑定确认/账号切换/失败/取消，共 48 格隔离浏览器检查通过，无横向溢出、截字或页面异常；创建仅在主动点击时发请求，取消不发创建/绑定请求，确认账号不匹配时按钮禁用。这里只使用虚构身份和隔离 API，不是 Apple 或其他 provider 的真人 E2E。
- 后端本地 17 文件 / 148 项回归与 API 类型检查通过；独立审查另在新建隔离 PostgreSQL 上通过 18 项真实事务测试、23 项 Hono 鉴权/票据测试和 65 项前端选择/回调/原生交接测试，凭据扫描无泄漏。已修复并发锁顺序、Apple NULL 密钥版本约束、微信既有账号限制与迟到响应、中文回跳和第一方凭据入口限制；不把相互重叠的测试数量相加成一个“总测试数”。
- 最终所有登录响应与身份确认统一复用 shared `decodeWebSession`，拒绝缺 UID 等异常响应并保留旧会话；移除已无生产消费者的旧 WCA 交换 helper（未删除文件）。增量 5 文件 / 65 项经独立复跑通过，client 最终类型检查、API bundle 构建与架构边界检查通过；目录登记和跟踪文档已同步。
- 新迁移 `0232` 与后台待确认身份流程仍须以本轮最终提交的 CI、实际部署和 ledger 核对为上线证据；既有 Apple 4.8、真人绑定/解绑、原生回跳和商店提交勾选不提前关闭。

2026-09-11 生产部署证据（不替代真人授权或商店发布）：

- 登录与共享复盘源码已推送为 `83ef9a85d94d122cac059a2610f38fa1cf90c56a`；Deploy Core `34660153874`、Deploy Next `34660153841` 与该 SHA 的 Vercel deployment 均成功。服务器活动 API release 包含同一 SHA；健康接口为 `ok / connected`，最优求解器 warm-up 后 `ready: true`。
- `0231_auth_apple_token.sql` 已由部署 migration runner 应用，生产 ledger 的 SHA-256 与仓库一致（`62f6c5736058a01ff68f072c094ecc3f37b347c255dcda55a98fc3161012b998`）；两列分别为 `bytea` / `smallint`。Apple 签名私钥和独立 token 加密密钥仅在服务器受控环境保存，配置文件权限 `600`，不进 Git、前端或 App。
- 公开 `/v1/auth/providers` 已返回 `apple: true`；真实授权接口返回正确 Services ID / HTTPS callback，带有效 state 的取消回调返回 canonical 网站。隔离的未登录 Chrome 实点生产中文账号页「通过 Apple 登录」，到达 Apple 官方「Sign in to Apple Account」并显示 CubeRoot Web Login，无页面异常；未输入个人凭据、未创建或绑定账号。
- 真实 Apple 首次/再次授权、隐藏邮箱、App 回跳、绑定/解绑、撤销及注销仍待验，以下相关勾选保持未完成。网站部署不会替换手机内已打包代码；本次不是 TestFlight 或 App Store 发布。
- 此次干净 CI 暴露 Desktop 缺少共享依赖预构建；`18aecdfbb` 只补 `visualcube` 后，干净 CI 进一步暴露它依赖的 `shared/dist` 尚未生成。后续本地修复让 Desktop 的 dev/build/typecheck/test 共用 `puzzle-solvers → shared → visualcube → puzzle-render-core` 构建顺序。独立 `git archive` 目录与离线 frozen install、不复用原工作区 node_modules/dist：旧命令准确复现失败，修复后的 production build、typecheck 与 Desktop 2/2 测试通过；仍未证明 Windows/macOS 原生 CI 已通过。
- 所有者确认后，本地清理了 14 个旧文件和 client 的冗余 `stack-kernel` 直接依赖。5 个 sim 二级兼容入口先改为直指公开 renderer 出口，再删除中间层，避免 Knip 对 sim 的既有排除漏报断引用；实际共享报告、CSS、NxN 引擎与 renderer 的 `stack-kernel` 依赖均保留。新增入口回归检查、删除后 Knip 和 client typecheck 已通过；清理可从 Git 恢复，不涉及用户成绩、密钥或生产数据。
- 所有者先暂停 push，随后再次明确授权发布本轮清理与修复。删除后类型检查、Knip、全部 4 条复盘真值和定向回归通过；部署契约仍保留间接依赖 `stack-kernel` 的必要触发路径。后续以精确提交 SHA 的 CI/部署结果补记，不把本地通过写成远端全绿。

- [x] 原生安全会话交接固定为系统浏览器复用网站唯一 `LoginForm`；Account iframe 的邮箱/手机/密码和全部 SSO 交互都委托该 Browser PKCE 流。provider-null 交接只显示第一方凭据，provider-tagged 交接显示 canonical SSO 列表，不另建 Mobile 表单。
- [ ] 底栏“我的”使用未改写的 `/account` 并完整显示网站当前 provider 集；源码已移除 `auth=mobile`，待 Android 重装、iOS 和全 provider 真实账号验证。
- [ ] Account iframe、系统浏览器与 Keychain/Keystore 安全会话的登录、退出和注销双向同步完成。源码已接 Browser PKCE→secure session→90 秒 web ticket→iframe、iframe logout/delete→native clear、App logout→iframe clear；不传长期 JWT，不建第二套表单。待部署与 Android/iOS 全 provider E2E；iframe-only 旧会话和外部 Browser 独立 logout 仍未自动衔接。
- [ ] iOS 第三方主账号登录的 Apple 4.8 等价方式与发布证据完成。当前是 P0 `BLOCKED`；优先在网站唯一 `LoginForm`/后端同源实现 Sign in with Apple，不隐藏 provider 冒充 parity。
- [ ] 原生安全存储、token 刷新、匿名数据合并和多设备同步全部完成。
  - [x] Android/iOS 共用 PKCE + 一次性票据登录客户端，JWT 进入 Keychain/Keystore 保护的安全存储，并实现刷新、`/auth/me` 校验、离线保留和 401 清理。
  - [ ] 登录前本地记录合并、outbox、冲突和多设备同步尚未实现；App 已明确提示计时记录仍只在本机。
- [ ] outbox、幂等重试、冲突策略和旧版 API 兼容测试通过。
- [ ] App 内账号注销和网页删除入口端到端验证通过。（App 已提供退出、网站账号管理和网站注销入口；待部署与真实账号端到端验收）
- [ ] 三栏与完整 Account provider 数据流下的双语隐私政策、支持入口、本地数据删除、账号删除和 SDK/provider 清单重新核对完成。旧“只有邮箱/手机系统浏览器登录”草稿不再是最终构建事实。
- [ ] 当前本地 MVP 的隐私政策补入最终组织身份并线上发布。（当前未 push，线上 URL 尚不可作为证据）
- [ ] 服务条款、最终发布主体、服务端数据保留规则和数据请求流程完成发布验收。
- [ ] 重新核对 `0.1.0` 的 Google Data safety、Google Play 内容表和 Apple App Privacy 草稿。`docs/compliance/mobile-store-submission.md` 已更新为三栏 Web surface、完整 provider 和冷离线失败的当前事实，但仍明确标为 `NOT SUBMISSION READY`，最终包/账号/控制台尚未复核。

### 阶段 7：Google Play 封闭测试

- [ ] Play internal track 的签名 AAB、升级和回滚验证通过。
- [ ] 根据组织账号 Play Console 显示的实际要求完成测试；若账号被明确要求 closed test，再按控制台给出的测试人数和时长执行。
- [ ] 离线、同步、BLE、后台、升级、注销和设备矩阵反馈闭环。
- [ ] Production access 获批，商店说明、截图、图标、内容评级和隐私资料完成。
  - [ ] 双语商店说明、版本说明、审核备注、Data safety、内容表和提交前复核清单已有草稿，但须按最终 provider、权限、archive 隐私报告和真机证据复核后才能完成。
  - [ ] feature graphic、Android 真机截图、公开组织资料、目标受众及控制台实际问卷尚待完成。

### 阶段 8：Android 正式发布

- [x] Google Play 已成功上架。（2026-10-13 所有者确认；确切上线日期、线上版本及放量比例未在本轮核验）
- [ ] 已测试的同一构建分阶段放量，监控崩溃、ANR、登录、同步、BLE 和 API。
- [ ] 100% 放量且无已知 P0/P1，记录版本号、commit、AAB digest 和商店状态。
- [ ] 上传密钥、恢复资料、上一版兼容和暂停发布能力验证完成。

### 阶段 9：iOS 移植与 TestFlight

- 2026-11-20 PST：阿里云已核实 CubeRoot iOS App 备案号 `沪ICP备2025130431号-2A`，App Store Connect 已保存。首发构建 `1.0.0 (4)`（`3b383d226`）在 iOS 内嵌工具和账号页停用生成式 AI 与公开答案分享，保留普通站内搜索，并在 App 设置中展示备案号。Client 定向检查、App UI / Mobile 类型与测试、Xcode 模拟器构建、安装和启动通过。正式归档及签名导出通过，Xcode 显示 Apple 已收包并开始处理。TestFlight 真机、App Review、大陆安全评估申报与实际商店上架仍需分别核实。

- 2026-11-20 PST：App Store Connect 已将构建 `1.0.0 (4)` 标为 `VALID`，出口问卷已完成，中国大陆暂不参与首发。Mac mini 桌面会话的 `asc` 已将构建 4 关联至现有 `1.0` 草稿并回读确认。送审预检列出一项阻塞，内容版权声明待核对使用范围后填写。版本仍为 `PREPARE_FOR_SUBMISSION`。

- 2026-11-20 PST：iOS `1.0`（构建 4）已通过 Mac mini 的 `asc` 提交，审核记录 `94b663ca-1fbc-42bd-9fed-0e50001a692a` 回读为 `WAITING_FOR_REVIEW`。首发选择 147 个地区，中国大陆暂缓，沿用审核通过后自动发布。维护者已在 [App 隐私](https://appstoreconnect.apple.com/apps/6816632957/distribution/privacy) 发布已填问卷。构建包含 Apple Watch 伴侣 App，已从 watchOS 模拟器捕获并用 `asc` 上传 422 × 514 的计时截图。月卡和年卡缺少审核资料，本次仅提交 App。真机 TestFlight、App Review 结论和正式上架仍待核实。

2026-10-15 本地发布工具接入：Mac 已安装 asc 5.14.0；`@cuberoot/mobile ios:release` 提供离线 plan、只读 status、复用既有 Capacitor 同步的 archive/export，以及核对 IPA SHA-256 后上传并等待处理的 upload。导出后核对 IPA bundle ID、version、build number，禁用导出时自动改号。plan 与缺参数/非法参数拒绝检查通过；Xcode toolchain doctor 通过。维护者确认创建 App 管理权限 API 密钥并授权保存后，`CubeRoot` profile 已存入 System Keychain，网络认证、CubeRoot app 查询和 `ios:release status --profile CubeRoot` 均通过；私钥备份位于仓库外且权限为 600，凭据不入 Git。新入口尚未实际归档、签名或上传；不改变下列 TestFlight/审核验收状态。使用方式见 Mobile README 的 iOS release with asc。

- [x] 已准备 Mac、Xcode 26.6 正式版和 iPhone 真机。（2026-09-11：Xcode 26.6 build 17F113；iPhone 15 Pro Max / iOS 26.6.1 已实际连接、安装并运行 App）
- [x] 确认 Apple Developer Program 个人会员有效期、已接受开发者协议与 Xcode Team；证据与边界见阶段 0。App Store Connect 收款协议和付费发布条件仍独立待验。
- [ ] iOS 工程、签名、Core Bluetooth、Keychain、Universal Links 和分享完成。
- [x] 已在同一个 React + Vite + Capacitor 8 App 中加入并维护 iOS 工程；`@capacitor/ios` 与 Core/CLI/Android 同为 `8.5.0`，App ID 为 `me.cuberoot.app`，未另写 iOS 业务 UI。
- [x] 已完成 mobile 测试、typecheck、production build、`cap sync ios`、无签名 iOS Simulator 编译、安装和启动验证；iOS 26.5 的 iPhone 模拟器可见并运行 CubeRoot。
- [x] iOS App Icon 与深浅启动图复用网站 canonical SVG，经 `assets:ios` 机械生成并纳入 CI 漂移检查；Xcode asset catalog 编译通过。模拟器因系统启动快照缓存尚未留下“启动 logo 可见”的截图证据，因此这里只记录生成与编译事实。
- [x] React 主应用保持异步加载，HTML 与 `Suspense` 两层均复用同一个 `loading-screen` 品牌壳；最终 Simulator 安装后的时间点截图显示约 1 秒仍为 iOS 缓存的原生启动快照、约 3 秒出现 `CubeRoot` 品牌壳、约 5 秒进入共用计时器，且由启动壳回归测试锁定。
- [x] iOS 模拟器已验证真实比赛打乱在线获取、共享项目图标、共享七段计时界面和共享展开魔方图。
- [x] 真实比赛打乱采用 50 条、固定抓取时间起算 7 天的有界缓存；缓存过期、去重以及错误项目/记号过滤由移动端测试覆盖，不把 130 万条比赛打乱打进安装包。已映射项目冷离线无缓存时明确失败，不用随机题冒充比赛真题；无映射项目才按网站契约使用同项目本地 provider。
- [ ] 在 iOS 模拟器实际执行一次无缓存断网冷启动并保存取证。（当前只有在线模拟器画面和自动化测试证据）
- [x] Xcode 工程保持 Automatic Signing，Debug/Release Bundle ID 均为 `me.cuberoot.app`；2026-09-11 已选择 Team，签名构建、`codesign` 校验、iPhone 覆盖安装与启动通过。此处仅证明开发签名，不证明 App Store 分发签名。
- [x] 当前共享前端重新 build + sync 后已覆盖安装到 iPhone 15 Pro Max；自动截图证实“难度”在顶栏、“最优打乱”在设置 → 打乱，原有 1 条成绩保留。
- [ ] iOS GAN v4 的完整实体设备验收。2026-09-11 所有者已确认 iPhone 12 Pro Max + GAN 连接，旧版仍出现无实时立体图、还原不停表；新代码已接共享实况图/复盘并修复停止状态 edge/补漏末帧，但必须用新包实拧确认扫描、连接、解密、首末手、姿态、自动起停与断线恢复，不能沿用 Android 成功记录或纯测试打勾。
- [x] 同一移动端 Web 构建已重新同步 Android，并在本机用 JDK 21 完成既有 `assembleRelease`/`bundleRelease` 与本轮 `assembleDebug`；当前 Debug APK 为 8,788,813 bytes（SHA-256 `04553497db3a00d8b2d702d9ade9566212e263b0f9b2030cb2b4b9c6857f0fb9`），已重装到 OPPO Reno7 Pro 5G；真实 3×3 打乱、Capacitor Clipboard、Tools 断网恢复、断网时系统返回回计时和完整 Account 首屏均通过真机回归。
- [ ] iOS 权限、后台、系统中断、安全区、动态字体和 VoiceOver 验证通过。
- [ ] 网站唯一 `LoginForm`/后端提供满足 Apple 4.8 的等价登录（优先 Sign in with Apple），且完成全 provider、会话衔接、TestFlight 和 App Store 审核取证。（当前 P0 `BLOCKED`）
- [x] Apple 门户已配置 Sign in with Apple primary App ID `me.cuberoot.app` 与 Services ID `me.cuberoot.web`，并取得仅本机保存的有效 SIWA 私钥。（2026-09-11，配置/密钥格式证据；不代表生产配置、令牌交换或登录 E2E）
- [x] Release Archive 与 Apple Validate App 通过。（2026-09-28 PDT：Xcode 27.0 / iOS SDK 27.0，`me.cuberoot.app` `1.0 (1)`；App Store IPA 使用 Cloud Managed Apple Distribution，`codesign --verify --deep --strict` 通过，服务端返回 `Validated App`。）
- [ ] 最终 Xcode Privacy Report 完成复核；本轮 IPA 可见 Capacitor/Cordova 隐私清单，但不能以 Apple 上传校验替代完整隐私声明复核。
- [x] App Store Connect 应用条目、构建上传与 Apple 处理完成。（2026-09-28 PDT：App `6816632957` 的 `1.0 (1)` 上传返回 `Upload succeeded`，TestFlight Build Uploads 为 `Complete`；构建已关联到待提审版本，仍为 `Missing Compliance`，待明确加密出口分类及所需材料，不代表可测试或可提审。）
- [ ] TestFlight 内部构建在 iPhone 安装、启动并完成首发核心回归。
- [ ] Apple IAP 复用网站会员、订单和服务端权益，完成购买、恢复、续期/到期、退款/撤销及跨端会话验收；全球发行包含中国大陆，备案和地区材料须完成后才能开放对应地区。
- [ ] App Store 审核通过，且业务逻辑未复制为 iOS 专属实现。

当前 iOS 证据与阻塞：

- **2026-09-29 最新状态（后面的 09-28 条目为历史）**：首发月/年自动续费商品已创建，价格 CNY 29.90/299，同组同级、非欧盟 148 地区；Paid Apps Agreement 已签但银行/税务未齐。StoreKit 原生桥、登录账号绑定、服务端 Apple 验签/当前状态核对、权益视图、恢复/通知及账号合并/注销处理已在本地实现；shared build、App UI 404 项测试和 Mobile 交易边界测试通过。新 `1.0 (2)` 已通过分发归档、Apple 校验、上传与处理，出口问卷完成，已关联版本 1.0 草稿；未提交审核，不以此关闭 Sandbox 与真机门槛。密钥已获所有者批准创建并配置；购买开关在部署验收前关闭。内容排除已覆盖 SQ1 PBL 衍生记号表，剩余 two-tool/SpeedCubeDB 等授权依据未齐，Content Rights 尚不能作肯定声明。详情见商店准备文档 9.4。

- 2026-09-28 PDT 已完成首个 `1.0 (1)` 分发包：共享 App UI typecheck 与 366 项测试、Mobile typecheck 与 28 项测试、Vite build、Capacitor iOS sync 均通过；Release 归档后以 Team `R25HL7AXXK` 导出 Apple Distribution 签名 IPA。Apple Validate App 与正式上传均成功，23:12 PDT 已确认 TestFlight Build Uploads 为 `Complete`；构建 ID `8437a5b6-caa1-4d5d-85e7-9ccc09c23600`，当前 `Missing Compliance` 指向加密算法问卷。加密声明、TestFlight 安装及 App Review 仍是独立步骤。Mac 本地产物与日志位于 `~/Library/Developer/CubeRootReleases/ios-1.0-20260929/`，不纳入 Git；导出 IPA SHA-256 为 `c1bdac48bcac8ff8611cd28cde531bde809a2994af77de31b8098922ebb382c1`。本轮未提交审核、未公开发布。
- 同轮提审准备补充：已保存普通计时、数据本机保存、在线账号/工具和可选 BLE 的审核 Notes，并将 `1.0 (1)` 关联到版本。Business 页面确认 Free Apps Agreement 为 Active，DSA trader 声明待填，Paid Apps Agreement 为 New；App Information 的大陆 ICP 备案号为空。独立审计确认实际 IPA 包含 `shared/smart_cube/gan_crypto.ts` 的 JS AES-128 与 GAN/MoYu 重叠帧编解码，不可声明为仅使用 Apple OS 加密；全球发行包含法国，分类与适用材料仍需确认。技术草稿保存在上述本机产物目录 `export-compliance-technical-draft.md`，不是已签声明或获批文档。账号页仍有数字会员购买入口，公开 membership API 启用微信/支付宝，尚无 iOS StoreKit 验收证据；首发购买方案待所有者决定。Simulator Release build、iPad Pro 13-inch (M5) 安装与进程启动通过，但 Device Hub UI 工具读取连续超时，尚未获得真实商店截图或 iPad 运行交互证据。原有第三方内容授权保留未确认；未代填 DSA 身份、备案号或法律文件。
- 本轮 App Store Connect 已保存中英文支持网址 `/contact`、`/zh/contact`，免费价格与全部 175 个国家/地区（包含未来新增地区）；可用范围设置不证明各地区材料齐全。所有者确认隐私声明已发布；因第三方内容授权尚未确认，所有者要求内容版权声明暂留空。本轮只核对 iPad device family、四方向及 1024px 宽屏布局源码，未将其记为 iPad 真机验收。
- `xcodebuild` 使用 Xcode 26.6、iOS Simulator SDK 26.5 完成 Debug 构建；`simctl install` 和 `simctl launch` 对 `me.cuberoot.app` 成功。
- iOS 原生工程只承载 Capacitor 壳，计时 UI、项目图标和魔方展开图分别复用 `@cuberoot/timer-ui`、`@cuberoot/event-icon` 和 `@cuberoot/visualcube`；架构边界守卫与相关定向测试通过。
- 小程序的计时页已确认只是指向网站 `/zh/timer` 的 WebView；移动 App 以该真实网站界面为产品事实源，但不跨 app 导入小程序源码。计时器状态正按 `docs/product/apps/mobile-timer-parity-tracker.md` 与零遗漏审计迁到 shared/timer-ui；迁移未完成，未接真实行为的控件不能用占位、外跳或隐藏冒充完成。当前仍是 `ACTIVE — NOT COMPLETE`。
- Android/iOS 原生安全会话交接共用一个 React/Capacitor 客户端和网站唯一 `LoginForm`；服务端使用 90 秒单次 ticket、PKCE S256 与原子核销，原生会话进入 Keychain/Keystore 保护的安全存储。底栏 Account 是未改写的网站 `/account` surface并显示全部当前 provider；源码已把其所有登录入口交给 Browser，并用另一张 90 秒 web ticket 回灌 iframe，也同步 iframe/App logout。协议、错误和账号响应继续复用 shared 契约，不建第二套账号系统；生产部署、真实 OAuth 回跳、异常恢复、绑定/解绑、退出和注销仍需双平台端到端验收。
- 2026-09-11：所有者已重新登录并在 Xcode 选中 Team；使用现有 `cap:sync:ios`（含 production build）后执行 `cap run ios --no-sync`，开发签名构建、安装和启动成功。`codesign --verify` 通过，原生包的 `public/index.html` 与 Vite `dist/index.html` SHA-256 一致；不再把先前账号登录异常写成当前已确认阻塞。
- 本轮重打包前，`@cuberoot/app-ui` 37 files / 274 tests、`@cuberoot/mobile` 7 files / 20 tests 及两包 typecheck 通过。Appium/XCUITest 真实 iPhone 截图确认上述布局与旧成绩保留；这是局部 UI/升级数据证据，不替代完整计时、BLE、登录、隐私或五端验收。自动化入口见 [mobile-ios-automation.md](../../../core/apps/mobile/docs/mobile-ios-automation.md)。
- 2026-09-11 门户显示个人 Team `R25HL7AXXK`、续费日期 `2027-09-11`，两份开发者协议的接受日期如阶段 0 所记。早先 Keys 空且 SIWA key 因没有可用 identifier 禁用的阻塞已解除：所有者注册并配置 primary App ID `me.cuberoot.app`，Services ID `me.cuberoot.web` 已关联它，域名为 `cuberoot.me`、`www.cuberoot.me`、`api.cuberoot.me`，return URL 为 `https://api.cuberoot.me/v1/auth/apple/callback`；所有者 Save 后回到列表。SIWA `.p8` 已生成并下载，`openssl pkey -check -noout` 返回 `Key valid`，本机权限为 `600`；未输出内容、未入 Git，文档不保存私钥路径。生产 secret 配置、Apple 实际令牌交换和真实登录/注销 E2E 仍待验，不能以“已下载 key”关闭发布门槛。
- 当前剩余门槛是 iOS BLE 故障验收、Apple 登录与账号删除 E2E、Apple IAP/收款协议/商品及购买生命周期、完整真机矩阵、Release archive/privacy report、全球（含中国大陆）地区材料、上传与 TestFlight。会员年费、有效期和开发签名成功不能倒推这些步骤已完成；具体准备与现有会员复用边界见 `docs/compliance/mobile-store-submission.md` 第 9 节。

### 阶段 10：全球发布和长期维护

- [x] 建立仓库内 `cuberoot-mobile` Codex skill，统一单代码库、双机交接、iOS 发版与签名安全流程。（结构校验、成对 eval 和独立审计通过）
- [x] 将 skill 和路线图升级为五端单一来源合同；未来 AI 不得为 HarmonyOS、Windows 或 macOS 新建业务 UI 分叉。
- [ ] 五端宿主、按真实消费者提取的 capability contracts、跨端 CI 和完整验收矩阵全部落地。
- [ ] 按地区和质量指标逐步扩大可用范围。
- [ ] 发布 runbook、版本支持矩阵、政策/证书日历和质量看板完成。
- [ ] 建立每月发版、季度兼容测试、半年隐私复核和年度账号维护节奏。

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
- 中国大陆 Android 可采用官网 APK 与本地商店并行分发；各渠道资料、备案、支付与设备适配需独立核对。优先维持同包名和兼容签名，不预设每家商店都需要不同签名或专属 SDK。渠道要求与实施前置项见 [中国大陆 Android 分发调研](../../compliance/china-android-distribution.md)。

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
- 新公司开发者实名认证已提交，进度见[备案与主体记录](../../compliance/filing-and-identity.md#2026-11-21-华为开发者企业认证)。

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


## 2026-10-14 Android 手动发布与更新入口

已实现手动 GitHub workflow 构建固定提交、维护者 Mac 正式签名、官网 APK/清单原子替换及独立 Play AAB API 提交流程；普通 push 不发包。App「我的」页增加原生版本/渠道检查：direct 提示下载及安装步骤，Play 打开商店。

官网 0.1.0（1005）已发布：源码 bb0e1033ff，手动构建 run 38530262256 成功；正式证书与 1004 一致，包名 me.cuberoot.app、minSdk 26、不可调试、16 KB 对齐校验通过。APK 12,182,671 字节，SHA-256 f697eea97f9b2a754945286b0e054885276b42b6d13097b1638de0a88483127f；远端与公网校验一致，版本清单 no-store、APK Range 206，官网页面显示1005及匹配链接。

同源 Play AAB 已构建并验签。API 上传与设置 production 草稿成功，但 edits.validate 返回403（调用者无权限），编辑事务已撤销。随后通过所有者已登录的 Play Console 上传同一 1005 AAB，正式轨道100%发布、沿用全部目标地区、支持设备数无减少；只有去混淆文件及原生调试符号两项非阻断提醒。已点击送审并核验发布概览显示“正在审核中的更改”，快速检查通过后进入审核，自管式发布关闭；这不代表已审核通过或1005已在商店可下载。自动化服务账号的正式发布权限仍待补齐，不把这次所有者网页送审当作 API 发布已打通。

随后所有者明确授权仅增加 CubeRoot 应用级正式发布权限，已在 Console 保存（Google 自动附带政策声明与深层链接管理；未授予管理员或账号级权限）。同一服务账号重新创建临时 edit，`edits.validate` 返回200，随后删除未提交 edit 返回204；原403阻断已消除。没有重新提交或替换正在审核的1005，完整 API commit 的实发证据留待下一次新版本发布。

当前没有连接Android真机，未验覆盖安装、系统安装授权、实际下载与更新后业务；1004首次升级仍须手动下载。旧包GETUI_APPID为空，本次同样未启用推送，不宣称通知可达。

## 早期迭代记录索引

过程记录与重要决策见[迭代历史](history/mobile-app-history.md)，不作为当前任务清单。
