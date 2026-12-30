# CubeRoot 五端四栏产品合同

状态：`ACTIVE`

最后更新：2026-12-21

所有者决定：Android、iOS、HarmonyOS NEXT、Windows 和 macOS 共用“计时 / 工具 / 赛事 / 我的”四个产品 surface；紧凑窗口使用底栏，桌面窗口仍消费同一个 React 导航与四栏状态，不得建立平台专用功能树。四栏的内容、视觉、交互、状态和功能完整一致是验收目标，第一原则是不复制网站页面形成多端维护。五端宿主与单一来源的最高优先级边界见 [cross-platform-app-contract.md](./cross-platform-app-contract.md)。

若某项只能通过高成本原生重写实现，优先补通用 capability port 并如实记录平台限制；只有所有者明确接受的高成本豁免可以保留未完成，且当时不得声称“完整一致”。

“完整一致”必须按 [mobile-timer-parity-tracker.md](./mobile-timer-parity-tracker.md) 的零遗漏笛卡尔积验收。实现者无权自行把网站已有功能判成“代价高所以不做”；必须先列明成本与方案并取得所有者明确批准。菜单数量或某个子功能通过都不能代表计时栏完成。

## 1. 唯一产品结构

| 底栏 | 权威内容 | App 行为 | 完成标准 |
| --- | --- | --- | --- |
| 计时 | 网站 `/timer` 的完整 UI/UX；原生 BLE 等只替换 transport | 使用打包进 App 的共享 React 计时器，离线可用 | 按 [mobile-timer-parity-tracker.md](./mobile-timer-parity-tracker.md) 全矩阵验收 |
| 工具 | 当前语言的网站首页 `/` 或 `/zh`，以及从其中进入的所有子页面 | 直接显示网站真实页面；一般站内链接留在同一 Web browsing context，计时根入口及 App 外观入口按下述 bridge 合同交给壳 | 首页内容、卡片、路由和子页面不复制；真实点击 smoke 通过 |
| 赛事 | 当前语言的比赛详情页或比赛中心 | 单色粗饼 SVG 位于头像左侧，首次打开时加载 | 切换标签后保留比赛、项目、轮次与滚动位置，工具页独立保留 |
| 我的 | 五端共享 App 首页；Web 与 App 共用第一方表单 | 首页、登录和设置随 App 打包，账号管理与会员子页复用网站 | 邮箱、短信、密码在 App 内完成，第三方使用现有授权和回跳 |

按本人 WCA ID 匹配报名和成绩。优先打开比赛当地日期内的本人赛事，若有多场优先有本人成绩的一场；没有当天比赛时，若已报名赛事在开赛前两天内，提前打开该赛事（同样优先开赛日更近的一场）。按公开赛程在首轮开始前打开赛程，正在进行时打开对应项目和轮次的成绩页，多个项目并行时优先最近开赛的轮次，开始时间相同则按赛程顺序。轮间休息或当天赛程不可用时打开成绩页；提前两天窗口内赛程不可用时仍打开赛程。最后一轮结束后打开「纪录和领奖台」。没有当前或即将开赛的比赛时打开最近有参赛成绩的比赛的「纪录和领奖台」，其次是下一场已报名比赛。缺少 WCA ID 或没有匹配时打开比赛中心。关注关系和计时真题来源均不算参赛。赛事和工具沿用同一网站消息协议，宿主按来源窗口分别校验并管理状态。

“完整网站”在这里是内容事实源，不意味着把 Next 源码复制进任一宿主，也不意味着把整个 App 启动地址改成远程 URL。计时仍保留本地优先和原生能力；工具、账号管理子页和赛事复用在线页面。

## 2. 不重复造轮的固定边界

```text
计时领域逻辑              → @cuberoot/shared
Web + 五端计时 React UI → @cuberoot/timer-ui
工具/赛事/账号管理子页与路由    → core/packages/client（线上网站唯一实现）
我的首页与网站共用登录表单  → @cuberoot/app-ui（React）
五端四栏 React 产品组合       → @cuberoot/app-ui（当前唯一实现）
Android/iOS 宿主与 Web 容器   → core/apps/mobile（同一份 React + Capacitor 代码）
HarmonyOS NEXT 薄宿主         → core/apps/harmony（ArkTS + ArkWeb；unsigned HAP 已构建，设备待验）
Windows/macOS 共享桌面宿主    → core/apps/desktop（同一 Tauri 工程；macOS 本机构建已验，Windows 待验）
原生 BLE/权限/分享/安全存储   → 各宿主 platform adapter
```

禁止：

- 在 Mobile 重写网站首页卡片、目录、搜索、账号页面或任一工具子页面。
- Android、iOS、HarmonyOS、Windows 和 macOS 各写一套底栏、工具页或账号页。
- 让 Harmony/Desktop import Mobile 源码或 `dist`，或先复制再承诺以后合并。
- Mobile import `core/packages/client` 私有源码或 CSS。
- 把网站页面抓取、复制或静态导出进 App 后再单独维护。
- 建设第二套登录表单、账号模型或 token 生命周期。
- 用无响应控件、“即将推出”或打开错误页面冒充一致性完成。
- 让系统状态栏、挖孔/刘海、软键盘、四栏底栏、toast、菜单或对话框遮挡正文和操作。
- 以横向溢出、屏外控件、裁切文字、不可读对比度或只能看到但点不到的内容交付。

允许：

- Web 内容继续由网站部署独立更新，无需每次重新上架 App。
- 共享 React 产品层只维护一套 Web 容器、四栏、网络/返回/外链状态；各宿主只维护系统薄适配。
- 网站页面需要 BLE、文件、相机、下载、OAuth 或其他 iframe 受限能力时，对该动作回退到系统浏览器或原生 adapter；不得复制整页。

## 3. Web surface 决策与成本上限

### 3.1 在线子页：同 App 内嵌真实网站

只要生产 `/`、`/zh`、`/account`、`/zh/account` 未通过 `X-Frame-Options` 或 CSP `frame-ancestors` 禁止嵌入，就采用 App 内 iframe Web surface；每次发布前重新验证响应头：

- 工具、我的账号子页和赛事各自拥有独立的浏览上下文，切换底栏不丢失当前子页面。
- App 先显示本地计时页，在线时后台加载工具首页。切入工具栏时复用该 iframe，仍在加载时显示启动屏的品牌 Logo 流光。
- iframe 直接访问 `https://cuberoot.me` 的真实路由，站内卡片与子页面无需客户端路由表。
- 底栏由打包的 `@cuberoot/app-ui` 持有，不进入网站源码。
- 网站与原生壳通过 `@cuberoot/shared/mobile-embed` 协作：网站报告当前栏的历史深度，宿主把系统返回动作送给当前 iframe；产品栏切换和 App 外观使用明确消息，不维护客户端页面路由副本。
- 工具、账号子页和赛事需要网络；离线时计时仍可用，Web surface 显示明确网络状态。
- 三个在线页面复用同一加载、离线、错误和重试 UI。普通工具页可在 iframe 加载后展示，并继续有界重试 init。账号子页并行加载网页与申请一次性票据，在可信 iframe 应答后交付票据，账号空间、安全和 Pro 订阅页在 Android/iOS 宿主收到对应的会话交接确认、且目标页面就绪后才展示。订阅页等待当前渠道的套餐、不可用状态或错误提示。旧版网页交接后仍会刷新，加载层持续保留到新文档正文就绪。交接时只显示 App 加载态，账号子页在收到身份前不渲染网站登录表单。网页桥等待和已发出票据的交接等待各有时限。
- 跨域 iframe 的初始空白、弱网挂起、HTTP 5xx 和 frame 拒绝不能仅靠父页面 `load/error` 可靠区分；不得用假定时器冒充检测成功。共享层先可靠处理宿主 Network 离线，其他故障以生产 bridge ACK 或已授权的通用宿主能力补齐，不为五个平台各造 WebView 回调。

「我的」首页和登录随 App 打包。未登录时，打开「我的」直接显示登录/注册表单，下方可进入比赛公告与设置。进入「我的空间」、账号与安全或订阅时，加载现有网站子页。安装端 iframe 的首次入口使用网站已有显式语言路径（英文 `/en/account`、中文 `/zh/account`；工具首页与产品深链同理），避免裸英文地址被宿主的中文 `Accept-Language` 或网站旧 Cookie 改到中文。网站 canonical、分享地址与外部链接仍沿用英文裸路径；这不新增账号页面或路由。`?lang=en` 会先写入 `SameSite=Lax` Cookie 再跳回裸路径，不能替代第三方 Cookie 不可用时的显式入口。网站报告的后续导航地址与重试目标保持原样，不强行为静态工具、资源或认证地址添加语言前缀，也不通过导航 ACK 反复改写语言。

登录入口与网站同样由 `/v1/auth/providers` 的当前配置决定；网站显示邮箱、手机、WCA、Google、微信、QQ 或支付宝中的哪些方式，App 就必须显示并最终支持同一组，不建 Mobile provider 白名单。

`auth=mobile` 用于系统浏览器登录的回跳续程。第一方通过共用表单直接调用现有账号 API，成功后保存到宿主安全存储。第三方按钮仍打开系统浏览器并走原有 PKCE 回跳。旧版 App 的浏览器登录继续兼容。

#### 产品栏导航与 App 外观（2026-11-16）

所有者本轮明确要求导航及外观在 App 内统一，以下条款替代安装端此前由网站外观弹层分别保存、以及所有站内链接一律留在 iframe 的入口行为；普通独立网站仍保持原行为。

- 可信宿主 `init.shellNavigation` 开启后，同站普通计时根入口 `/timer`（含 `/en`、`/zh` 前缀，无业务参数与 hash，仅允许 `utm_*`、`gclid`、`fbclid`、`msclkid` 跟踪参数）通过 `select-tab` 切换现有计时栏，不在工具或我的内部再打开一套计时页与导航。计时子页面、静态资源、认证/API 地址及普通外链不套用根入口切栏规则。
- 计时栏的专项练习进入「工具」栏；工具中能解析到现有训练的计时链接沿用当前 iframe 的站内导航和返回栈，保留完整 URL。其余含业务参数、未知参数或 hash 的计时根链接把完整 URL 交给宿主的网页窗口。
- 工具中的普通 `/account` 根链接切换我的栏；仅带同站普通返回地址 `next` 的登录入口同样切栏。`view`、删除、账号安全、认证交接或其他业务参数仍由原有网站流程处理，外观设置委托优先于账号根入口判断。
- “我的”根页没有网站首页父级时不显示“返回首页”；账号子页缺少有效来源时返回 `/account`，已有明确来源按来源返回。iframe 历史深度为零时不继续执行浏览器后退。切换底栏保留各自 browsing context。
- 配色、背景、深浅色、对比度和语言属于同一 App 级偏好。「我的」的设置入口直接打开 App 外观页。「我的空间」与「账号与安全」按需加载网站子页。网站子页的外观偏好继续使用可信宿主同步。
- 偏好模型及严格 decoder 位于 `@cuberoot/shared/appearance`，存储与 DOM 适配复用 `@cuberoot/app-ui/appearance` 的独立入口，不 import App 根组件。旧计时主题/语言只用于首次迁移；计时备份或后续快照不得覆盖已保存的 App 外观。
- 宿主在可信 `init.appearance`、iframe ready 及偏好变更时发送最新值；`cuberoot:mobile:appearance` 同时核对 origin、实际 iframe source 与 surface。仅完整合法偏好可应用。网站回执确认支持 `inlineAccountSettings` 后，当前可见的账号 iframe 才可提交该标签内的外观偏好，宿主保存后同步各栏。旧网站兼容模式保留三个网站标签，设置暂按网站自己的存储处理。重复消息不产生事件回环，网站未提交的预览也须恢复宿主外观；iframe 禁止持久存储时仍应用 DOM 并继续初始化。
- 语言仍沿用现有显式入口和路由合同，外观消息不通过导航 ACK 改写静态、认证或后续导航 URL。旧宿主未声明 `shellNavigation` 时，不拦截网站的计时/外观入口。

这些是共享实现与验收要求，不是部署或全平台真机完成声明。网站 bridge 与新版 App 独立发布，必须分别记录双方版本、实际点击/返回、重开偏好恢复及各平台验收证据。

### 3.2 账号功能与会话一致性

- 页面显示相同按钮只是视觉验收；每个当前已配置的登录、注册、绑定、解绑、退出和注销流程都要五端分别用真实账号端到端通过。
- Account iframe、系统浏览器和宿主安全存储是不同的会话容器。验收覆盖第一方 API 登录并安全保存会话、第三方授权的深链回跳、按需打开网站子页时的 web ticket 交接、双向退出和注销，以及外部浏览器独立退出。
- 第三方登录若通过 `X-Frame-Options`、CSP、弹窗或 App 唤起限制 iframe，必须打开同一个 canonical 网站流程的系统浏览器回退；每个 provider 仍需五端真实账号端到端验收。
- 认证消息必须走 `@cuberoot/shared/mobile-embed`，并复用 `/v1/auth/mobile-session/*` 与 `/v1/auth/web-session/*` 单次票据。长期 JWT 不得进入 URL 或 `postMessage`；不得复制 `LoginForm` 或 import client 私有源码。
- 新版 Web session 请求和结果必须回显同一个 `requestId`，新版宿主只接受当前 in-flight 的同 ID 结果；网站 decoder 暂时兼容独立发布中的旧 App 无 ID 请求，并向它返回无 ID 结果。签发/交换超时、provider 启动失败和重复点击都必须有界，未完成登录再次打开时复用同一 PKCE pending state，不得让早先回调失效。
- Android/iOS 已确认登录的账号网页与 Pro 订阅网页各自保留。返回「我的」后可以重用已打开的原文档。再次进入同一账号视图直接展示，切换「我的空间」和「账号与安全」时在原网页内切换，确认目标视图就绪后展示。原会话失效、离线、网页已离开账号入口或原网页无应答时，走常规加载与会话交接。
- 网页换票失败只影响当前子页。宿主只接受可信账号页发来的明确退出或确认注销消息。票据发出前忽略旧网页无原因的清会话消息。票据发出后收到该消息或明确失败结果时，宿主以新票据自动重试一次。仍未成功时提供手动重试入口。

#### 系统通知打开详情

通知统一经过 `NotificationOpenQueue` 和共享宿主的底栏事件处理。比赛公告等站内链接进入工具栏，收件箱提醒进入“我的”消息详情。加载目的页或等待账号交接时，原生底栏重复报选中不能弹回首页。保留主动返回、换号校验、重复通知去重和最新通知优先。消息确认超时仅为仍在前台的同一账号、同一请求自动重试一次。

改通知或底栏时用 `app-smart-cube-integration.test.tsx` 分别模拟两种入口的原生重复选中，再用 `installed-notifications-header.test.ts` 核对目标消息内容、延迟登录与已读时机。收到推送、请求成功和详情可见分开验收，真机结果单独记录。

#### 统一登录与已有账号选择

可视化入口：网站 `/dev/auth`（中文 `/zh/dev/auth`），从 `/dev` 首页“账号全流程”进入。页面覆盖网站/PWA、iOS、Android、微信小程序，并说明 HarmonyOS NEXT、Windows、macOS 与抖音小程序边界；按登录/注册、App 回跳、绑定/解绑、B 并入 A 的账号合并、退出与永久注销分图展示。合并方向、凭据/数据冲突、会员迁移限制、注销数据保留与本地数据边界按当前源码说明，不承诺会员时长相加、全设备退出或远程清空设备。

微信小程序“手机号首次实时验证 → 明确确认绑定微信 → 后续直接登录”于 2026-09-12 本地接入；手机号命中原账号先显示目标，未命中保留旧号绑定码与明确创建选择。冲突不合并、不覆盖，拒绝/不支持可走已有方式；已绑定微信不重复授权。`/dev/auth` 同步流程；本地代码或流程图不构成部署、上传、后台权限或真机验收证据。

防误注册增量（本地实现，待部署/客户端发布与真人验收）：邮箱与手机号普通验证码、抖音未知身份也使用既有短期认证尝试；先验证旧号或明确选择创建，不能直接注册。密码找回保持 existing-only，不能创建账号。抖音旧号绑定复用网站 AccountPanel 生成 10 分钟独立绑定码，小程序验证 pending 身份与绑定码后显示目标账号，主动确认后原子绑定并登录；绑定码仅用于该用途，不接受合并码，不在 URL 传 pending 或长期会话。合并只增加当前账号、方向与二阶段确认，不宣称未验证目标资料已预览，也不扩大会员/数据迁移范围。

合并确认同时绑定服务端 `expectedSourceUid`；另一个标签页切换账号后不能把错误来源账号合并。缺少该字段的旧客户端失败关闭，不回退旧逻辑；未来发布需协同部署 API 与网站，并发布新版小程序，旧页面须刷新后再操作。绑定码与合并码签发均核对 `expectedUid`，不能用页面显示的旧账号为新会话账号签发代码。

2026-09-11 所有者要求所有第三方登录避免无意创建重复账号，界面保持简洁。以下是产品契约，不是上线或真实账号验收证明：

- Google、Apple、微信、支付宝、WCA 及其他已配置第三方身份，已绑定时直接登录；未知身份通过授权后，先不创建站内账号或签发站内会话。
- 未知身份只显示一个问题「你有 CubeRoot 账号吗？」和两个选择「登录已有账号」「创建新账号」；最多一行说明，不增加每次登录都要经过的向导。
- 已有账号沿用 canonical `LoginForm` 验证，再显示将要绑定的账号并主动确认。该过程中未知邮箱、手机号或另一第三方身份不得隐式创建账号；取消、过期或网络失败不得自动降级为注册。
- 不按相同邮箱、昵称、头像或设备自动合并。绑定是增加登录方式，不是合并两个已有账号的会员或业务数据；已有重复账号继续走独立的账号合并功能。
- 临时授权只用于短期、一次性的创建或绑定确认；不进入 URL、日志或长期浏览器存储。服务端校验目标账号、身份归属和并发核销，网页不能自行决定账号归属。
- 网站和 App 系统浏览器共用同一 UI；保留原始语言、目标页面和 Mobile PKCE 回跳。微信小程序已有明确创建/绑定选择时不再重复询问，但它是独立运行时，必须分别验收。

对标记录（2026-09-11，官方公开文档；并非声称已登录这些产品逐屏测试）：

| 产品/平台 | 实际文档行为 | 本项目取舍 |
| --- | --- | --- |
| [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/sign-in-with-apple/) | 建议允许关联已有账号 | 新身份先提供已有账号选择 |
| [Google Firebase](https://firebase.google.com/docs/auth/web/account-linking) | 多个 provider 可关联同一用户 ID，先登录再绑定 | 复用同一站内账号，不按 provider 建用户体系 |
| [Auth0](https://auth0.com/docs/manage-users/user-accounts/user-account-linking) | 绑定前应验证双方身份 | 不仅凭邮箱相同就合并 |
| [Spotify](https://support.spotify.com/us/article/google-login-help/) | 为已有 Spotify 账号增加 Google 登录方式 | 原账号及权益保留 |
| [Notion](https://www.notion.com/help/log-in-and-out) | 同邮箱可用 Google/Apple 快速登录 | 其邮箱前提不适用于本项目全部 provider，不照搬 |
| [GitHub](https://docs.github.com/en/authentication/securing-your-account-with-two-factor-authentication-2fa/recovering-your-account-if-you-lose-your-2fa-credentials) | 已关联社交账号可以替代口令登录 | 已绑定用户不重复询问 |

该方案是根据上述差异和 CubeRoot 多 provider 现状作出的设计选择，不把“所有大厂都先询问”当成事实。

### 3.3 iOS Apple 4.8 发布门槛

若纯 `/account` 在 iOS App 内展示 Google、微信等第三方主账号登录，[Apple App Review Guidelines 4.8](https://developer.apple.com/app-store/review/guidelines/#login-services) 要求同时提供满足其隐私条件的等价登录；邮箱/手机方式必须逐项证明满足要求，WCA 也不得未经审核就假定为公民电子身份例外。

因此，iOS App Store 发布前，网站唯一 `LoginForm` 和后端必须提供满足 4.8 的等价方式（实施优先考虑 Sign in with Apple），并完成真实 iOS 登录与审核取证。该能力应加入网站的 canonical 账号系统，让 Web 和五端自动同源；不另写 iOS 表单，也不通过隐藏网站已有 provider 来冒充“完整一致”。

### 3.4 必须实测的嵌入风险

- Android WebView、iOS WKWebView、Harmony ArkWeb、Windows WebView2 与 macOS WKWebView 的 Cookie/localStorage 分区是否允许账号页稳定登录。
- 邮箱/手机号与全部已配置第三方登录、OAuth、账号删除、下载、文件选择、剪贴板、全屏和外链行为。
- 站内前进/后退、Android 返回键、iOS 边缘返回和底栏切换后的历史恢复。
- 网站未来若新增 `frame-ancestors`，App 是否自动回退且不会白屏。
- COOP/COEP、Web Bluetooth、摄像头、麦克风、WASM/Worker 等特殊页面在 iframe 中的能力限制。
- iframe 正文底部必须能滚动到四栏底栏上方；软键盘弹出后当前输入和提交动作必须可见；页面自身 sticky/fixed 元素不得与 App 底栏或系统安全区叠盖。
- 320/360/390/412/768 CSS px、横竖屏、最长中英文文案、200% 字号下不得出现非设计内横向滚动、裁切、重叠或屏外点击目标。
- 所有菜单、popover、select、dialog 和登录 provider 长列表必须验证首尾可达、视口 clamp、关闭后的焦点恢复，不能只验静态首屏。

### 3.5 低维护回退

若某个页面或动作需要在 iframe 外打开，通过宿主 `openExternal` 打开同一线上 URL。iOS 和 Android 使用应用内系统浏览窗口，macOS 使用独立的 CubeRoot 网页窗口，关闭窗口后回到 App。Mac 的网页窗口使用独立的非持久 WebKit 数据存储，也不注入原生桥。邮箱链接交给系统邮件处理器。第三方账号授权继续使用各宿主的独立认证流程。生产部署与各平台的实际点击、关闭及返回仍需分别验收。

网站 bridge 拦截跨域链接、`target=_blank` 及用户操作触发的 HTTP(S) 脚本弹窗，通过 `@cuberoot/shared/mobile-embed` 请求宿主 `openExternal`。宿主只接受 `http:`、`https:`、`mailto:`，并校验生产 origin、实际 iframe source 和当前可见的栏。下载仍按 WEB-03/WEB-04 单独验收，不能由普通外链通过代替。

自建 Android WebView + iOS WKWebView 双原生容器、完整 Cookie bridge、下载/权限/导航代理属于高成本方案。除非 iframe/Browser 两条低维护路径都无法满足关键工作流且所有者再次授权，不启动该方案。

## 4. 五端协作合同

- 五端当前唯一 React 产品入口是 `@cuberoot/app-ui`；所有平台 AI 都必须先读本文、[cross-platform-app-contract.md](./cross-platform-app-contract.md)、`core/apps/mobile/README.md` 与 `cuberoot-mobile` skill。
- iOS 只补 URL scheme、WKWebView/权限等平台 adapter，不另建 SwiftUI 四栏或复制 React 页面。
- Android 只补系统返回、WebView/权限等平台 adapter，不另建 Compose 四栏。
- HarmonyOS 只补 ArkWeb、权限、BLE、安全存储和系统生命周期 adapter，不用 ArkUI 重写四栏或计时器。
- Windows/macOS 必须由同一个 `core/apps/desktop` 工程输出，只补各自窗口、BLE、凭据、文件、深链、签名/公证 adapter。
- Mobile、Desktop 和 Harmony 只消费 `@cuberoot/app-ui` 公开入口；禁止任何 app→app 源码或生成物依赖。
- 任一 AI 修改共享 App/宿主文件前先检查同文件是否有未提交改动；发现并行重叠时保留对方工作，不覆盖。
- 新增平台差异必须登记到本文；未登记的五端 UI 或业务分叉视为回归。

### Android 与 iOS 悬浮导航（2026-11-20）

iOS 宿主可以用原生胶囊呈现共享四栏。React 提供选中项、可用状态、本地化名称和摆放范围。原生控件把轻点和拖动请求交回共享切栏操作。iOS 26 起，横向底栏使用系统 `UITabBarController`，包含四个仅显示图标、带本地化辅助功能名称的 `UITab` 和独立的 `UISearchTab`。收起时整组紧凑居中，每个标签比原紧凑版多留 8 pt，展开时搜索框使用可用宽度。UIKit 负责玻璃材质、选中态及搜索框的展开与收起。Duo 竖栏使用独立的 `UITabBar`，沿竖轴排列并保持图标正向，按压放大和滑动选择由 UIKit 处理。旧版 iOS 沿用 SwiftUI 胶囊。底部胶囊覆盖内容，计时台和 iframe 均可延伸到胶囊下方。

Android 使用同一 React 导航与底部胶囊尺寸。切页时底栏保持居中，计时页底部内容重叠时向上让位。轻点时选中胶囊平滑滑到目标标签；长按或拖动时透镜放大，沿横轴连续跟随手指，横向拖动后松手时按手指的横坐标切换标签，手指可以位于胶囊上方或下方。松手的横坐标超出标签范围、取消手势或目标标签禁用时保留原页。图标使用主题前景色，选中项由中性胶囊标识。透镜有随拖动移动的边缘高光，支持背景 SVG 滤镜时对模糊后的背景做轻度放大。旧 WebView 和减少透明度设置回退到主题材质，减少动态效果时保留跟手位置并停用放大过渡。

Duo 的横向顶栏使用系统授权的矩形。内嵌首页和账号页通过现有可信 init 和导航回执协商可用空间。账号 iframe 复用同一份紧凑布局样式。iOS 可在旧版网站加载时提供该样式，由网页回执确认顶栏可用。支持此协议的网页可为固定控件和滚动末尾单独避让。普通网站不受嵌入布局影响。

五端 App 的全站搜索按钮随「计时／工具／赛事／我的」四项导航一起显示和隐藏，包括计时、工具子页、我的和赛事页面。横向导航时放在胶囊右侧，Duo 竖向导航时放在胶囊上方。iOS 26 及以上的横向底栏点按放大镜后，系统搜索框显示「搜索」。输入关键词即更新全站结果。在结果区域上下滑动或按键盘上的「搜索」都会收起键盘并保留结果，列表可使用腾出的高度。点搜索框可继续输入。结果下方的「在本页查找」可将同一关键词带入当前 WebView 的系统查找栏。取消搜索时返回之前的标签。其他布局点按放大镜时收起整组导航，在当前视图展开并聚焦搜索框。在这些其他布局中，点键盘的完成键收起搜索框并恢复导航，使用实体键盘时可按 Esc。只有选择搜索结果时才进入目标页面。四栏胶囊保持原位。两端共用打包的嵌入样式和兼容脚本，在当前网站版本上也可收起和展开。

### macOS 悬浮导航

macOS 11 起，Tauri 宿主在 WebView 上方用 AppKit 的 `NSSegmentedControl` 呈现横向底栏，macOS 27 起使用系统标签页角色。系统处理选中、按压和切换效果。macOS 26 起用 `NSGlassEffectView` 的标准 Liquid Glass 承载整个分段控件，macOS 11 至 15 使用 `NSVisualEffectView` 隔开滚动正文与底栏。宽度不足时仅显示图标，保留本地化辅助功能名称。共享 React 产品层提供选中项、可用状态和布局，决定是否切页。旧版系统及原生控件不可用时回退到共享导航。

### macOS 计时器控件

macOS 11 起，单人计时顶栏使用 AppKit 按钮。解法视图、视频来源、计时设备、练习内容、出题来源和设置分类使用 `NSMenu` 及其子菜单。项目选择、难度和 WCA 真题筛选使用 `NSPopover`。真题筛选使用系统搜索框、比赛表格和下拉列表，回到共享计时器执行筛选、选比赛和切换轮次与组别。视频菜单选择文件时使用系统文件选择器，取消后返回计时页。

共享计时器提供按钮布局、项目图标、选项、阶数范围和操作回调，并在菜单打开期间阻止误触计时。解法内容、视频复盘工作区、设备详情和设置页仍由共享组件提供。原生接口不可用时保留共享界面。

## 5. 稳定验收 ID

本文只定义不会随进度变化的验收含义；状态、勾选和证据只在 [mobile-app-roadmap.md](./mobile-app-roadmap.md) 第 0 节维护。

| ID | 验收合同 |
| --- | --- |
| NAV-01 | 五端消费同一份“计时 / 工具 / 赛事 / 我的”React 导航。Android 与 iOS 使用悬浮胶囊，仅显示图标，保留可访问名称与至少 44px 点击区。其他紧凑窗口使用四等分底栏 |
| NAV-02 | 切换栏保留计时状态、工具和赛事各自的浏览上下文；Web 计时根入口切到现有计时栏，「我的」在 App 内切换，已提交的外观偏好由 App 同步至各栏 |
| WEB-01 | 工具栏加载当前语言的网站 canonical 首页 |
| WEB-02 | 首页全部真实卡片可进入正确子页面，页内核心功能可用 |
| WEB-03 | 站内返回、外链、下载、分享、文件和全屏按统一策略工作 |
| WEB-04 | iframe 受限能力使用同一 URL 的 Browser 或原生 adapter 回退，并明确告知状态 |
| ACC-01 | 我的首页和第一方登录由 App 直接呈现，账号管理子页返回「我的」 |
| ACC-02 | 网站当前全部登录、注册、绑定和解绑 provider 在 App 可用 |
| ACC-03 | Account iframe、系统浏览器和安全会话的登录、退出、注销状态一致 |
| IOS-01 | iOS 复用同一四栏和 Web surface，不出现 SwiftUI 或第二套 React 业务树 |
| IOS-LOGIN-01 | iOS 满足 Apple 4.8 等价登录，同时保持 canonical provider parity |
| QA-01 | 断网、弱网、网站 5xx 和 frame 被拒不影响本地计时，并可恢复 |
| QA-02 | 全平台无系统栏、挖孔、键盘、底栏、toast、菜单或对话框遮挡、溢出和不可点击 |
| XPLAT-01 | 五端消费同一 `@cuberoot/app-ui`，无 app→app import |
| DESKTOP-01 | 一个 `core/apps/desktop` 工程分别产出 Windows/macOS build、install、实体机交互与签名/分发证据 |
| HARMONY-01 | `core/apps/harmony` 通过 ArkWeb 本地 bundle 消费共享 React App，并完成 HAP、设备交互、系统 adapter、签名与分发证据 |

P0/P1 实施顺序与所有阶段证据统一由路线图维护；稳定合同不得用平台暂时缺失来改写。

### Android 更新渠道（2026-10-14）

「我的」canonical 页面上方允许共享 App 壳显示应用版本与更新控件，账号正文仍由网站提供。Android 宿主通过原生版本/渠道能力提供信息；官网 direct 检查公开版本清单，下载及系统安装需用户确认；Play 只进入 Play 商店。其他宿主不注入 Android 更新能力，不展示错误的 APK 更新入口。

### UU 远程（2026-10-16）

用户授权将 UU 远程接入 CubeRoot App。「我的」上方的共享折叠入口提供绑定、全屏远控、小窗观看和移除本机绑定；账号正文仍使用 canonical 网站。协议及状态只在 app-ui 实现，Mobile 注入官方 AppLauncher、App 深链和现有 Keychain/Keystore adapter。官方协议调用端仅支持 Android/iOS（UU 4.42.0+），目标仅限 Windows/macOS；iOS PiP 需要 iOS 18+。其他宿主显示平台限制，不虚构可用 adapter，也不算五端全部支持。绑定信息不上传 CubeRoot、不进入网站 iframe 或计时备份。仅小窗最终成功回调表示 PiP 已启动，全屏唤起成功不等于连接成功。首次授权、真实连接及设备端效果分别验收。
