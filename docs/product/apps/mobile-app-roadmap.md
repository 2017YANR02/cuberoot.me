# CubeRoot 五端 App 完整路线图

状态：`ACTIVE`。2026-11-15 按当前源码整理入口；构建、设备、审核与部署仍分别记账。

2026-12-29（洛杉矶时间），上海魔方根科技有限公司 CubeRoot 使用 Mini 的 `934c2abcaf` 和构建时本地改动签名上传，未推送 GitHub。本次获准跳过未完成的真机验收，未安装到设备。中英文介绍、更新说明与[双语截图](../../compliance/app-store-screenshots/README.md)已回读。本机核验记录见 `.local-data/releases/mobile-20261229-0409/`。工作台排期已回读至版本 218。

- [iOS 1.0.11（18，含 Apple Watch）审核单](https://appstoreconnect.apple.com/apps/6816632957/distribution/reviewsubmissions/details/275e070b-15a3-49b7-a96b-cbcea43f1a1f)已提交，状态 `WAITING_FOR_REVIEW`，发布方式 `AFTER_APPROVAL`。保留含中国大陆、美国的 148 个地区。两种语言各 8 张 iPhone、8 张 iPad、4 张 Watch 截图。预检零阻塞，仍有两款订阅缺推广图和关键词重复提示。待审核通过后核验中美商店。
- [Google Play 发布概览](https://play.google.com/console/u/1/developers/6323828446405834634/app/4976362312165645983/publishing)已接收 Android 1.0.16（1000016）正式版和两种语言各 8 张手机截图。04:51 确认快速检查已结束，正式版和双语商品详情均列在「正在审核中的更改」。沿用原地区，自管式发布已关闭，审核通过后全量发布。待核验审核结果和公开版本。AAB SHA-256 为 `0807bab6c0bf595e0052781a414bdb16b26ba132bbb9032e21c223a2c409d06e`。
- [官网直装 APK 1.0.16（1000016）](https://static.cuberoot.me/downloads/android/CubeRoot-1.0.16-1000016.apk)已上线。签名、更新清单、固定版本链接和 latest.apk 均已核验，两个下载地址均支持分段下载。APK SHA-256 为 `61496991a47a1516af8111ffa4eab18b181a5c448a0e21270f6489cb0bb6b867`。

2026-12-29（北京时间），上海魔方根科技有限公司「魔方根」中国大陆华为双端正式包重新签名、验签并更换草稿，均未送审。两端设置页均已显示备案号。鸿蒙 0.1.4（1004）调整静音取景音频焦点后未再报原问题。针对 Pura 80 滑动卡顿更新悬浮导航，已换包并通过智能预检。滑动优化包上架自检 19:16 通过，覆盖 6 台设备、83 个用例，未识别到风险。报告另提示设备类型覆盖不全。性能明细仅列 Mate 60 Pro，未提供 Pura 80 同机卡顿率。华为安卓 1.0.15（1000015）50c0d09e7c 已换草稿，nova 7 Pro 上架测试通过。Mate 30 复盘模型下载、复用、取景已验。nova 7 工具与助手超时，旧内核网页修订只在本地验证。小米通用包 c2c8af923a 已存草稿。[报告与真机证据](../../compliance/filing-and-identity.md#2026-12-29-华为云真机app-改名和网信办主体)。

2026-12-28 03:24（洛杉矶时间），上海魔方根科技有限公司 CubeRoot macOS 0.1.6（13）的[审核单](https://appstoreconnect.apple.com/apps/6816632957/distribution/reviewsubmissions/details/783e2d36-20a3-4bb1-a1eb-269e4dfa7a8f)和版本均仍为 `WAITING_FOR_REVIEW`，发布方式为 `AFTER_APPROVAL`。0.1.5（12）已可分发，[中国大陆 Mac App Store](https://apps.apple.com/cn/app/cuberoot/id6816632957?platform=mac) 显示 0.1.5。美国链接在本机跳转至中国大陆首页，未核实美区版本。工作台排期已回读版本 199。待 0.1.6 审核通过后核验中美商店。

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

## 历史与立项归档

- [五端 App 迭代与决策历史（含阶段 0–10 详单与 2026-10/11 批次记录）](history/mobile-app-history.md)
- [立项规划、技术选型、成本预算与上架策略（原第 1–22 节）](history/mobile-app-initial-plan.md)
