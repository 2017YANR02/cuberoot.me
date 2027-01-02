# Windows Microsoft Store 上架基础

决策日期：2026-11-15。Windows 使用公司账号、免费 MSIX 应用和既有 CubeRoot 会员体系，首版不接 Microsoft Store IAP。Windows/macOS 仍共用 `core/apps/desktop` 与 `@cuberoot/app-ui`，不新增业务工程。当前分层证据只见[App 路线图](../product/apps/mobile-app-roadmap.md)。

## 2027-01-01 官网发布（洛杉矶时间）

上海魔方根科技有限公司的 CubeRoot Windows x64 官网版 1.0.18 于 12:15 上线。[发布流水线 53189312389](https://github.com/2017YANR02/cuberoot.me/actions/runs/53189312389) 已通过，[公网清单](https://static.cuberoot.me/downloads/windows/latest.json) 指向 `96341638d2`。安装版和便携版均已核对完整 SHA-256、大小及 HTTP 206 续传。两份哈希前缀分别为 `1f9d6c786648` 和 `45c7c6aaa77d`。按[官网分发流程](../product/apps/app-downloads.md)沿用未签名构建。两个公网 EXE 的 PE 证书表均为空，未配置 Authenticode。未做 Windows 真机安装或升级验收。

Microsoft Store 尚未提交。待核实 [Partner Center 雇佣验证工单](https://engagecenter.microsoft.com/#view/Microsoft_AzureCXP_EngageHub_Support/CaseDetailsMenu.MenuView/~/communications/case/2612210010001285) 处理结果，取得正式 Identity Name 和 Publisher 后再构建 MSIX。

## 发行入口

- 官网 EXE：继续使用 `.github/workflows/app_release.yml`，版本、发布和更新 feed 保持原流程。
- 商店 MSIX：新增 `.github/workflows/windows_store.yml`，仅手动构建 Windows x64 候选包；无 Android/macOS jobs、网站发布、商店上传或内购商品创建。
- MSIX 使用原生 `microsoft-store` Cargo feature。App 启动读取原生渠道，商店版不暴露官网 EXE 更新入口；正式更新由 Store 管理。
- Tauri 现有 CLI 不直接输出 MSIX。本项目对同一 Tauri release EXE 使用 Windows SDK `MakeAppx` 包装，保留其默认 schema/语义检查，不用 `/nv` 跳过验证。
- 默认产出未签名 `.msix`，供 Store 提交处理；不能把它当作普通用户可直接双击安装的包。测试签名/受限分发与正式商店签名另行完成，不在此入口生成或安装信任证书。

## Partner Center 配置

### 微软雇佣验证补件（2026-12-29，北京时间）

阿里云工单 0007KTX5EF 最终回复暂不能另开中文盖章证明，建议使用域名证书及操作日志。已向[微软工单 2612210010001285](https://engagecenter.microsoft.com/#view/Microsoft_AzureCXP_EngageHub_Support/CaseDetailsMenu.MenuView/~/communications/case/2612210010001285) 上传两页英文说明及证据 PDF，包含上海魔方根科技有限公司持有的 cuberoot.me 证书、过户日志、实名认证和通讯地址。原件存于 Sync 公司备案与许可证目录。微软显示上传成功，刷新后可见附件，列表将不足 1 MB 的文件显示为 515 MB。

已回读 12 月 28 日 18:36（太平洋时间）的留言，请求人工升级、确认附件可读、明确过户域名所需购买凭证、预计审核日期及回电安排。工单 Open，待微软答复。开发者门户本次显示选择账号类型，未重新注册，原申请审核状态待核实。工作台排期已刷新确认。

### 英文持有证明申请与微软回电请求（2026-12-28，北京时间）

北京时间 16:30，阿里云工程师确认暂不支持英文版。16:36 已在[原工单 0007KTX5EF](https://smartservice.console.aliyun.com/service/chat?id=0007KTX5EF) 改申请注册商盖章的中文版 PDF，要求列明上海魔方根科技有限公司自 2026-12-26 过户生效至出具日持有 `cuberoot.me`，如模板允许另列到期日。留言和工作台排期已回读。待确认出具时间及费用，尚未收到证明。

北京时间 15:32:45，已按阿里云工程师要求向工单 0007KTX5EF 保密补交营业执照和经办人身份证正反面水印件。提交前核对了含三份材料的 ZIP 附件，重新打开工单显示消息已加密，附件明细不可见。待工程师确认可读并出具英文证明。工作台补件记录已刷新核实。

上海魔方根科技有限公司已向[阿里云域名工单 0007KTX5EF](https://smartservice.console.aliyun.com/service/chat?id=0007KTX5EF) 申请英文或双语持有证明，要求按可核实记录列出公司名称、地址、域名归属和日期。已分派工程师，待确认能否出具及是否收费，未授权付款或修改登记。

已在[微软原工单 2612210010001285](https://engagecenter.microsoft.com/#view/Microsoft_AzureCXP_EngageHub_Support/CaseDetailsMenu.MenuView/~/communications/case/2612210010001285) 申请人工回电及升级审核，要求先邮件确认时间并说明缺件及预计审核日期。通信页显示 12 月 27 日 22:40（太平洋时间），已回读正文。工单仍为 Open，尚未确认回电、升级或通过。跟进两张工单及原邮箱。工作台排期已刷新核实。

### 域名持有者与备案核对（2026-12-26，北京时间）

17:47:15，阿里云操作记录显示 `cuberoot.me` 的「域名过户注册联系人」和「域名信息修改」均成功。[域名控制台](https://dc.console.aliyun.com/next/index#/domain-list/all)显示中文持有者为上海魔方根科技有限公司，英文持有者为 `shang hai mo fang gen ke ji you xian gong si`，持有者实名认证成功，域名状态正常。[阿里云网站备案](https://beian.aliyun.com/pcContainer/myorder)仍为沪ICP备2025130431号-1，主办单位与新持有者一致。DNS 服务器仍为 `dns3.hichina.com` 和 `dns4.hichina.com`。Chrome 实测[主站](https://cuberoot.me/zh)可访问。工作台过户节点已保存并刷新核实。

北京时间 12 月 26 日 13:35 提交[阿里云域名工单 0009LT9AXD](https://smartservice.console.aliyun.com/service/chat?id=0009LT9AXD)，仅咨询，未授权客服代办。13:53 售后工程师核实本域名后书面确认，过户给现备案主体可保留备案号，无需注销、取消接入或重新备案。过户前后均完成实名认证的，解析和网站访问全程不受影响。控制台提示属于合规校验。工单显示「待您反馈」。

北京时间 12 月 26 日 15:22，上海魔方根科技有限公司的[域名信息模板](https://dc.console.aliyun.com/next/index#/info-stencil/infoStencil) 25623586 已提交实名。17:27 复核，模板实名成功，邮箱验证成功。工作台已分别记录提交和审核通过，刷新后已核实。

维护者本人已完成手机验证和过户提交。微软尚未确认审核延迟是否与此前个人持有域名有关。

### 公司域名证书补件与催审（2026-12-26）

过户后从阿里云重新下载的证书已存入 `~/Documents/Sync/公司证件/上海魔方根科技有限公司/备案与许可证/2026-12-26-cuberoot.me-阿里云域名证书.jpg`，并登记到公司证件资料索引。下载文件实际为 JPEG，归档时仅修正扩展名并按日期命名，文件内容与原件一致。

已在 [微软原工单 2612210010001285](https://engagecenter.microsoft.com/#view/Microsoft_AzureCXP_EngageHub_Support/CaseDetailsMenu.MenuView/~/communications/case/2612210010001285) 上传新证书，收到成功通知，刷新后附件仍在。原件为 385,361 字节，附件列表却显示 376 MB。已在工单中说明实际大小、过户日期及公司拼音与英文名的对应关系，请求转交雇佣关系验证团队人工审核、确认附件可读并告知预计完成时间。已打开 12 月 26 日新增的通信记录核对正文，工作台补件节点已保存并刷新核实。

工单仍为 Open。商店开发者门户显示雇佣关系验证仍在审核中，页面提示通常需要 3–4 周。继续查看工单及原注册邮箱，等待微软确认。若直达链接提示无权限，从商店开发者门户的 Get support 登录 Engage Center，进入「支持 → 管理案例」查看原工单。

### 公司账号催审（2026-12-21）

上海魔方根科技有限公司 [Store 开发者门户](https://storedeveloper.microsoft.com/en-US/onboarding)公司申请显示邮箱及企业验证已通过，雇佣验证仍在审查，Finish account setup 不可用。已向 Windows Developer Center 提交[支持请求 2612210010001285](https://engagecenter.microsoft.com/#blade/Microsoft_AzureCXP_EngageHub_Support/CaseDetailsMenu.MenuView/case/2612210010001285)，在工单列表核实创建成功。已请求升级核查 11 月 16 日补件、预计完成时间及是否还需证明。跟进原注册邮箱及工单，待验证通过后完成账号设置、取得包身份并准备 MSIX。应用尚未送审。工作台版本 176 已回读。

### 公司账号核验材料（2026-11-16 补件）

本次补件用于公司账号的 `Employment verification`（申请人与公司的关联核验），不是应用包送审。当前状态与下一步统一见[App 路线图](../product/apps/mobile-app-roadmap.md#2026-11-15-windows-microsoft-store-基础本地未送审)。

- 提交时间：2026-11-16 18:27（America/Los_Angeles，UTC−08:00），即北京时间 2026-11-17 10:27；Store Developer 对话中已出现本次说明、附件及微软接收回执。
- 提交附件：`cuberoot-domain-verification.pdf`，共两页。第一页为阿里云域名证书原图转 PDF，保留完整正文和印章；第二页为阿里云原始「已付款业务清单」直接打印为 PDF。未用自行撰写的证明替换官方材料。
- 证书记录：域名 `cuberoot.me`，持有人「颜瑞民 / yan rui min」，注册商 Alibaba Cloud Computing (Beijing) Co., Ltd.，注册日期 2018-12-13，到期日期 2028-12-13。
- 付款记录：2025-06-05 转入阿里云，金额 CNY 110，到期日期 2028-12-13；这是域名转入付款，不是 2018 年首次注册的付款记录。两份官方材料的出具日期均保留为 2026-11-17。
- 在表单评论中已明确说明：Ruimin Yan（颜瑞民）是申请公司 Shanghai CubeRoot Technology Co.,Ltd.（上海魔方根科技有限公司）的法定代表人；证书中的 `yan rui min` 是同一人；域名仍登记在其个人名下，未声称已过户给公司。
- 提交后的微软回执提示通常需 5–7 个工作日，并会通过邮件通知结果或补件要求；此时仅证明材料已接收，不代表核验通过。

原始证书、两份独立 PDF、合并提交 PDF 和 `microsoft-submission-result.jpg` 保存在维护者本机的 `.local-data/windows-store/verification-2026-11-16/`。这些私有材料及微软附件临时签名链接不进入 Git；本节只保留材料摘要和证据定位。

### 正式应用包身份

公司主体完成 Microsoft Store 开发者验证后，新建 **MSIX/PWA 类型**应用，预留 `CubeRoot`（名称可用性待后台核验）。不要新建 EXE/MSI 类型条目来接收此 MSIX。

从应用 Product identity 原样取得以下值，保存为 GitHub 仓库 Actions variables，或者在本地执行命令时通过同名环境变量注入。这些是公开包身份，不是商户或微软账号凭据；不要根据品牌、域名或组织名称猜值。

| 变量 | 来源 |
| --- | --- |
| `WINDOWS_STORE_IDENTITY_NAME` | Package/Identity/Name |
| `WINDOWS_STORE_PUBLISHER` | Package/Identity/Publisher，完整 `CN=...` 字符串 |
| `WINDOWS_STORE_PUBLISHER_DISPLAY_NAME` | Package/Properties/PublisherDisplayName |
| `WINDOWS_STORE_VERSION` | 本轮明确选定的 `Major.Minor.Build.0`；CI 从 `version` 输入赋值 |

缺失身份时脚本直接停止。版本首段大于 0，各段不超过 65535，第四段保留为 0；不得用独立 workflow 的运行次数冒充全局递增版本。提交前核对 Partner Center 已上传/发布的最高版本，选择更高值，Tauri 内部版本使用前三段。

## 构建与产物

从 `core/` 执行：

```sh
pnpm --filter @cuberoot/desktop store:check
pnpm --filter @cuberoot/desktop store:test
pnpm --filter @cuberoot/desktop build:store
```

`store:check` 可在 Mac 上运行，只校验身份、版本、原有品牌图标和协议配置；不调用 SDK、不生成安装包。正式身份未取得时只能用合成 fixture 验证代码，不能宣称已核实真实微软配置。

`build:store` 必须在干净的现有 Windows checkout 中运行，依赖仓库指定 Node/pnpm、Rust x64 MSVC、Visual Studio C++ Build Tools 和 Windows 10/11 SDK。脚本使用独立 Cargo target，原生构建携带 `microsoft-store` feature，检测 EXE 的 x64 PE 架构，再调用 MakeAppx。Web UI 仍走现有 Desktop build，不复制资源或业务源码。

输出位于仓库 `.local-data/windows-store/<version>-<commit>-<unique>/artifacts/`：

- `CubeRoot-<version>-x64.msix`：未签名候选包。
- `AppxManifest.xml`：本次实际包身份、权限和回跳配置。
- `receipt.json`：来源提交、版本、渠道、EXE/MSIX SHA-256、大小及未签名/未提交状态。

CI artifact 保留 30 天。正式送审候选包和验证证据需及时保留在持久发行档案；`.local-data/windows-store/target` 仅为可重建编译缓存。旧官网下载包、现有会员商品和其他平台构建不由此工作流改变。

## 权限、登录与运行环境

- `runFullTrust`：Tauri 是 Win32 桌面进程，承载本地 WebView2、系统凭据、文件导出/打印和原生设备适配；不是 UWP 重写，也不申请管理员提权。
- `bluetooth`：智能魔方 BLE；协议解析继续复用现有共享实现。
- `microphone`：用户启用 Stackmat 音频输入时使用，不因应用启动主动录音。
- `internetClient`：账号、会员、网站内容和联网功能。
- `me.cuberoot.app`：MSIX 清单把完整 URI 作为一个参数交给原进程；复用现有 single-instance、deep-link、PKCE/state 和系统安全存储。商店 feature 下不再调用运行时注册，不把 WindowsApps 的版本目录写入普通协议关联。

清单的最低技术基线为 Windows 10 build 19041、x64；这不代表已经验收所有系统。首发至少实测 Windows 11 x64；若保留 Windows 10 可安装范围，还须验证相应环境。WebView2 Evergreen Runtime 必须可用；本轮不把 NSIS 的运行库安装步骤误认为 MSIX 也会执行。缺运行库的干净环境仍是送审前阻塞项：需落实受支持的依赖部署或明确的启动安装引导并实测，再确定正式支持范围。

官网下载版与 MSIX 可能同时安装，但当前 single-instance 插件使用相同 `me.cuberoot.desktop` 作为互斥身份：旧 EXE 正在运行时，MSIX 启动/回跳可能交给旧进程。因此测试前先退出另一渠道；正式发行前必须明确迁移或共存方案并实测，不能宣称两者可同时运行。不为绕过互斥而擅改稳定 identifier。

协议默认应用选择、凭据复用、WebView2/IndexedDB 路径与升级保留也须实测；不能假定相同 identifier 会自动迁移旧成绩。未完成迁移前保留旧安装，先导出/备份数据，不自动卸载或搬移目录。

## 会员支付

Windows 保留网站 canonical 会员页、套餐、订单和服务端权益；不增加微软商品、独立会员表或 Windows 专用价格规则。现有 PC 收银流程优先复用扫码/网站付款，付款成功只以服务端验签/查单结算为准。原生商店渠道不会切到 Apple/Google Billing。

Android `webMembership` 桥目前会选择 H5/wap 并标记 `android-direct`，本轮没有给 Windows 接这个桥；不能为了打开浏览器误用 Android 渠道。如果后续需要 Windows 外部收银体验，先把真实多端需要的契约抽到合适公共模块，保留桌面支付方式和订单归属校验。

送审时声明使用安全第三方支付，商店描述说明可选会员、实际价格范围和条款；支付提供方和退款入口须清晰。普通计时与免费功能不能被写成必须购买。会员续订/取消/退款仍由原购买渠道处理；已有有效权益由同一账号读取，不自动把 Apple/Google 订阅迁成网站订阅。

## 提交资料与验收顺序

### 核验期间可准备的资料

商店文案唯一来源为 [store/listing.json](../../core/apps/desktop/store/listing.json)，包含 `en-US`、`zh-CN` 的描述、短描述、功能、支持/隐私链接、硬件说明和七张截图的配文。这是首发草稿，`releaseNotes` 留空；不承诺所有平台成绩自动同步、全部工具离线可用或所有蓝牙型号兼容。会员价格及支付渠道是 2026-11-16 公开 API 快照，送审前必须复核。

从 `core/` 运行，无需包身份、Windows 或生产凭据：

```sh
pnpm --filter @cuberoot/desktop store:materials:check
pnpm --filter @cuberoot/desktop store:materials --online
```

第一条离线检查语言、字段长度、首发留空字段和配置边界；第二条另核对公开页面 HTTP/标题及线上套餐、价格、付款开关，再导出 `.local-data/windows-store/materials-<unique>/`。双语描述中的价格占位符统一从 `membershipSnapshot` 填入，避免只改价格快照却漏改文案。资料包包含两种语言可复制的 `.txt`、填好价格的 JSON、英文审核说明、空白身份模板和源文件 SHA-256 收据。检查通过仅代表这些静态/公开接口检查，不证明页面交互、支付或 Windows 包可送审。构建 CI 只做离线检查，避免生产网络暂态阻断打包。

Partner Center CSV 的 `Field`、`ID`、`Type` 必须来自该应用导出模板，不能猜造。应用创建后可直接逐字段填入，或先导出官方 CSV 再把本资料映射进去；本地 JSON/文本不是 Microsoft API 请求体或可直接导入的官方 CSV。

| 后台配置 | 准备值 / 送审边界 |
| --- | --- |
| 应用类型 / 名称 | MSIX/PWA；预留 `CubeRoot` 后再核对名称可用性 |
| 类别 | 建议 `Utilities & tools`，按实际后台选项及工具定位确认，不填游戏 |
| 下载价格 / 会员 | 免费下载；可选现有账号会员、第三方付款，不创建 Microsoft IAP 商品；后台若询问是否存在购买，按真实第三方购买回答 |
| 设备 / 架构 | Windows Desktop / x64；不勾选 Xbox、Holographic 或未构建的 ARM64 原生包 |
| 系统要求 | 当前 manifest 为 Windows 10 build 19041 起；保留该范围前须取得 Windows 10 与 Windows 11 实测，WebView2 缺失路径仍为阻塞项 |
| 语言 | 英文 `en-US`、简体中文 `zh-CN`，与 MSIX Resources 对齐 |
| 支持 / 用户协议与隐私 | 各语言复用 `listing.json` 的官网链接；公开客服邮箱从网站维护，不在资料包复制个人电话号码 |
| 发布方式 | 预设人工发布暂停，核验及认证通过后再安排正式公开发布；不因默认设置自动上线 |
| 市场 / 日期 | 暂不指定全球覆盖或上线日期；创建应用后核对地区服务、支付及资料要求 |
| 评级 / 产品声明 | 等实际 IARC 问卷；计时工具定位不等于低龄评级。核对在线工具/社区可达的用户内容、交流、购买及数据功能，不把问卷全部回答为“否” |
| 内容权利 / 无障碍 | 按最终包和可达内容核验；不作未验证的完整授权或无障碍声明 |

### 审核备注、截图与候选包证据

英文 [reviewer-notes.md](../../core/apps/desktop/store/reviewer-notes.md) 已准备产品路径、`runFullTrust`、蓝牙、Stackmat 音频、协议回跳、第三方会员支付及客服说明。先按最终 Windows 候选包逐步实测再复制至认证备注；测试账号只填后台受限字段，不提交 Git，不要求审核员真实付款，不复用管理员或客户账号。备注中的 WebView2、共存等未完成项必须先关闭，不能靠向审核员解释代替修复。

[Windows 双语素材](app-store-screenshots/README.md)每种语言七张，首图已按 16∶10 重拍。按顺序对应计时、分段分析、WCA 统计、公式库、赛历、拟真魔方和三阶教程。配文在 `listing.json` 的 `screenshotCaptions`，中文取 `zh-CN`，图片目录取 `zh-Hans`。

这套图含宣传标题。按本渠道的无营销字样方案，从最终 Windows 候选包核对并采集同顺序的纯界面图，核对 Partner Center 当前素材栏规则后再选用相符的文件。沿用 PNG、至少 1366×768、单张不超过 50 MB 的准备规格。避免真实订单、电话和凭据，不用其他平台替代。离线文案导出脚本不采集或验证 MSIX 画面，收据中的 `not-captured` 仅描述该脚本的输出。

包内图标继续复用 Desktop 的 `StoreLogo.png`、`Square44x44Logo.png`、`Square150x150Logo.png`。可选的商店 300×300 图标与包内尺寸不同，不把现有 50×50 StoreLogo 直接当成 300×300 素材；首轮可使用包内图标，暂不增加宣传图或预告片。

取得正式身份后，将 [identity.env.example](../../core/apps/desktop/store/identity.env.example) 复制到仓库根 `.local-data/windows-store/identity.env`，只填写后台原值及明确选定的版本。在 `core/apps/desktop/` 验证：

```sh
node --env-file=../../../.local-data/windows-store/identity.env scripts/windows-store.ts check
```

CI 对应三个 Actions variables 仍按前文设置；版本通过 workflow 输入。空模板会被拒绝，不包含临时身份或正式版本猜值。

每个最终候选版本单独保留 MSIX、manifest、构建收据、WACK 报告、Windows/硬件环境、安装升级记录与截图。WACK 通过与人工功能验收分别记账。若产品声明、在线文案、价格或候选包发生变化，重新核对受影响项目后再送审。

### 送审顺序

1. 核对公司账号、包身份和名称；按真实计时/训练工具定位填写非游戏分类，最终以 Store 审核为准。
2. 保存中英文商店描述、真实 Windows 截图、隐私政策和支持链接；核对账号、购买记录、蓝牙及麦克风披露。评分问卷按真实功能回答。
3. 使用确切提交构建候选包，审阅 manifest/receipt；运行 Windows App Certification Kit，保存结果和例外原因。
4. 完成干净安装、启动、WebView2、覆盖升级、卸载行为、离线计时、成绩保留、导入导出与打印。
5. 验证登录冷/热回跳、账号切换、注销及与旧 EXE 共存；验证 GAN 16 UI、权限拒绝、快速转动和重连，以及 Stackmat 输入。
6. 用获准测试账号验收付款、取消、重复通知、返回刷新、退款和跨端读取同一权益，确认商店版不出现 EXE 更新入口。
7. 保存测试凭据到后台专用受限字段（不进 Git），向审核解释 full-trust 和第三方会员支付，提交最终候选包；审核和公开发布另记证据。

## 官方依据（2026-11-15 核对）

- [Microsoft Store 政策 §10.8](https://learn.microsoft.com/en-us/windows/apps/publish/store-policies#108-financial-transactions)：PC 非游戏应用可使用安全第三方支付，须披露；安装完成后可在浏览器完成交易。
- [MSIX 准备清单](https://learn.microsoft.com/en-us/windows/apps/publish/store-readiness-checklist)：包身份、签名和提审资料。
- [手动生成 MSIX](https://learn.microsoft.com/en-us/windows/msix/desktop/desktop-to-uwp-manual-conversion)：manifest 与 MakeAppx。
- [桌面协议扩展](https://learn.microsoft.com/en-us/windows/apps/desktop/modernize/desktop-to-uwp-extensions)：`windows.protocol` 参数。
- [WebView2 分发](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/distribution)：Evergreen 与运行库部署。
- [Tauri Microsoft Store](https://v2.tauri.app/distribute/microsoft-store/)：官方页面当前描述 EXE/MSI 路线，不应把它当作原生 MSIX 输出支持。

资料字段补充核对（2026-11-16）：[商店文案字段](https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/add-and-edit-store-listing-info)、[截图与图标](https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/screenshots-and-images)、[CSV 导入导出](https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/import-and-export-store-listings)、[认证备注与发布暂停](https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/manage-submission-options)。
