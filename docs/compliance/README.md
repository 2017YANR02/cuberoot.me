# 备案、认证与商店审核

先按平台核对当前文档与外部控制台证据；代码就绪、材料提交、审核通过和正式发布分别记账，不能相互推断。

事实源：平台后台/用户明确反馈、准确日期与主体；仓库只记录核对结果，不存凭据。

开始：[备案与主体迁移汇总](filing-and-identity.md)，再按具体平台读提审/支付说明。

下次 App 提审或发布先查[全平台商店截图与上传清单](app-store-screenshots/README.md)。按目标渠道、设备及语言取图，核对候选包和后台现有素材。历史版本的截图回执不代表新版已上传。

## 正式 App 审核通过后自动发布

苹果大陆商店改名或撤审前，先查[大陆 ICP 校验与恢复送审](#大陆-icp-校验与恢复送审)。预检显示 `wouldSubmit: true` 仍可能在加入审核单时被拦截。

自 2026-12-06 起，每次获授权提交苹果、安卓或原生鸿蒙正式版本，默认选择审核通过后立即发布。首次送审、更新和驳回重送均适用。仅在维护者明确指定本次版本手动或定时上线时采用例外，并记录平台、版本和要求。地区、分阶段推送比例仍沿用本次发行计划。

| 商店 | 提交前核验 |
| --- | --- |
| Apple App Store（iOS、macOS） | 在 `core/` 使用 `node scripts/apple-review.mjs --platform IOS --version <版本> --build-number <构建号>` 预检，macOS 用 `MAC_OS`。获授权正式送审时加 `--confirm`。命令设置并从 Apple 回读本版本的 `AFTER_APPROVAL`，回读不符即终止。已有多项目审核单、重送或网页提审也须对同一版本设置并回读该字段，再提交原审核单。 |
| Android · Google Play | 在「发布概览」确认本应用「自管式发布」关闭，记录后台状态后再提交 production。该开关影响本应用其他待发布更改，若开启，先核对受影响的更改再调整。 |
| 原生鸿蒙 · 华为应用市场 | 在当前版本的「上架时间」选「审核通过立即上架」，保存后核对版本及选项，再正式送审。 |
| 国内 Android 商店 | 逐渠道选「即时上线」或同义选项；平台默认自动上线时核对该渠道说明。只支持人工发布的渠道须记录限制及批准后的发布入口。 |

送审记录写明渠道、版本、构建号和实际核验的发布模式。审核通过后分别核对商店后台状态和目标地区公开版本。平台选项见 [Apple 发布说明](https://developer.apple.com/help/app-store-connect/manage-your-apps-availability/select-an-app-store-version-release-option/)、[Google Play 发布说明](https://support.google.com/googleplay/android-developer/answer/9859654?hl=zh-Hans)、[华为发布指引](https://developer.huawei.com/consumer/cn/doc/App/agc-help-release-app-guide-0000002287176372/)。

CubeRoot 的 iOS、Apple Watch 伴侣 App 与 Mac App Store 构建可在 Mac mini 或 MacBook Pro 上，用各自 Xcode 中已授权的 Apple Developer 账号云签。Pro 导出期间暂时调整钥匙串搜索列表，结束后恢复。Mac 的应用和安装包分别验证签名。日常上传、关联构建和提审复用 `CubeRoot` App Store Connect API 配置。若签名机仍可看到本地分发身份，脚本停止导出。Apple 要求账户重新登录、双重验证、更新权限或接受新协议时，由对应账户持有人在 Apple 界面完成。[iOS 发布流程](../../core/apps/mobile/README.md#ios-release-with-asc) · [Mac App Store 发布流程](../../core/apps/desktop/README.md#mac-app-store)

## 大陆 ICP 校验与恢复送审

适用于 CubeRoot 在 App Store Connect 出现 `appIcpNumberDetails` 错误的情况。**严禁为排障下架、移除销售地区或清空备案号。** 先记录在架版本、销售范围、候选中英文名、构建和 iOS、Mac 各自的审核状态。两端共用 App 信息，已有版本排队时先评估重送风险，不能为了测试而撤审。

1. **App 名称不符**（`Your app name does not match MIIT's records.`）。核对工信部生效的 App 名称及备案号。获授权后，将简体中文商店名与备案名对齐。此次为“魔方根”，英文保留 CubeRoot。保存后重新打开 [App 信息](https://appstoreconnect.apple.com/apps/6816632957/distribution/info)，检查是否还有提供商警告。
2. **提供商名称不符**（`Your developer name does not match MIIT's records.`）。在“App 信息”警告下点 **“确认信息”**。此次跳转到 [App 合规](https://appstoreconnect.apple.com/apps/6816632957/distribution/compliance) 后自动弹出“确认 ICP 备案号信息”，原号已带入。直接打开合规页的“编辑”只显示备案号表单。由有权且了解事实的人核实 App 所有权及提供商与备案主体的关系并亲自确认。若无入口、关系不明或警告持续，保留现场并联系维护者，按授权向 Apple 支持核实。
3. **核验和重送**。刷新“App 信息”核对警告已消失，确认原备案号、销售范围和国区在架版本未变。按[送审流程](#正式-app-审核通过后自动发布)核对候选版本、构建和截图，检查已有审核单，获授权后提交。分别回读审核单与版本状态。`READY_FOR_REVIEW` 只表示可供审核，`WAITING_FOR_REVIEW` 表示已排队。再比对销售范围和国区公开版本。

[1.0.12 处理记录](filing-and-identity.md#2027-01-02-ios-商店改名与重送受阻)和[送审回执](mobile-store-submission.md#2027-01-02-ios-1012-补充-iphone-duo-截图北京时间)记录了这次无需等待个人会员转组织即可恢复送审的经过。会员转换、审核通过和正式上线另行核实。

## 审批、备案和上架的交接

每次完成提交、收到补件要求、核实审核通过或拒绝、发布、变更或撤回后，当次更新[工作台总排期](https://cuberoot.me/zh/admin/team?section=schedule&schedule=bb5a92ca-79f6-4b19-a548-9af52de60225)中的「新公司备案与上架（目标排期）」并回读确认，同时更新[备案跟踪](filing-and-identity.md#当前进度与下一步2026-11-26)或对应平台跟踪文档。本地入口为[工作台排期](http://localhost:3000/zh/admin/team?section=schedule)。

优先更新已有任务，缺项再新增。写明核对日期、经营主体、平台与地区、应用或版本、外部页面显示的状态、证据入口、卡点及下一步。把「已提交」「审核结果」「正式上线」记成独立节点。审批没有变化时沿用已有任务，记录最新核验即可。暂排日期注明用途，审核中不得凭预计时间标记完成。须等待审核或人工操作时，留下触发条件和续办入口。工作台保存失败或无权编辑时，在跟踪文档记明尚未同步，并在当次交付说明。证件、密钥及私人联系资料按仓库敏感信息规则保存。

## 对外沟通留档

接手邮件、客服工单或官网咨询时，先按平台、事项及新旧编号查[对外沟通日志](history/correspondence.md)和平台记录。核对使用哪个账号、回复发到哪里、是否已有答复。历史发送记录不代表再次发送的授权。

发送前核对表单或邮件中的最终正文。发送后在同一轮把以下内容追加到日志，并从对应跟踪文档链接到该条记录。工作台只记进度、编号和下一步。

- 日期及时区、发送账号的角色、收件方、渠道、主题、关联工单和业务对象。
- 实际发送的正文及附件清单。私人姓名、联系方式等用占位符替换并标明删改范围，敏感信息只按项目规则保存在根目录 `.password.md`。只有摘要时注明原文缺失，不凭记忆补写。
- 提交结果、回执编号、查询入口、最后核对状态和下一步。把草稿、已发送、平台确认收件、人工答复和问题解决分开。结果不明时先查回执，避免重复发送。

收到回复或再次跟进时，在对应记录下按日期追加，保留原文与之前的结果。交付前核对日志能从跟踪页打开，正文、账号角色及编号与实际提交一致。

## 外部平台前端故障的接口兜底

正常页面流程排查后仍无法提交时，已获授权的业务操作可通过同一平台的官方接口完成。先核对当前账号、主体和目标记录，再从页面实际发出的请求确认接口、字段和返回的业务错误。仅修正已从材料或页面核实有误的字段，沿用当前授权会话、材料引用及服务端校验。如需登录、验证码、签名或人工审核，仍按平台流程完成。

提交前核对后台是否已有记录，失败或超时后先回读再决定是否重试。提交后同时核对业务返回码和后台状态。故障记录保留接口路径、错误码、出错字段及修正方式。凭据、证件号码、完整请求体及附件地址不进入文档或排期。见[版权中心机构实名认证故障记录](filing-and-identity.md#2026-12-07-版权中心机构实名认证与-android-软著)。

## 文档与登记

- [备案与公司主体迁移](filing-and-identity.md)

- [CubeRoot 中国大陆 Android 分发调研](china-android-distribution.md)
- [企业对公账户认证](enterprise-verification.md)
- [CubeRoot 网站实名认证](face-verification.md)
- [Google Play membership release setup](google-play-billing-setup.md)
- [CubeRoot 移动端商店提交资料](mobile-store-submission.md)
- [CubeRoot iOS 构建、上传与 `asc` 送审流程](../../core/apps/mobile/README.md#ios-release-with-asc)
- [Windows Microsoft Store 上架基础](windows-store-submission.md)
- [微信自动续费申请准备](wechat-autorenew-application.md)
