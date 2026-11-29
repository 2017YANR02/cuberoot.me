# 账号生命周期说明归档

状态：HISTORICAL。2026-11-29 从公开账号说明迁出的中英文流程细节和验收笔记，保留原有状态说明和先后关系。文中的「当前」「已实现」「未部署」均属于当时记录，现行契约及复核入口见[账号生命周期与文档边界](../account-lifecycle.md)。

来源为整理前的账号说明页，基准版本为 0e942898e0。各节保留两种语言的原始文案顺序；UI 排版与交互可从对应 Git 版本追溯。

## 各平台入口

### 中文

- 平台入口
- 网站、App 与小程序共用同一个账号。
- 从哪里进入？账号不按平台分家
- 安装端也可从「计时器设置 → 高级」登录、管理或退出账号；此入口与「我的」共用登录和会话流程，关闭设置窗口不会退出账号。
- App 设置里的「管理账号」切换到「我的」。普通网页链接可在 iOS、Android 的应用内浏览窗口或 macOS 的独立网页窗口打开。第三方登录和绑定继续使用各平台的专用授权与回跳流程。
- 网站 / PWA
- 打开聊天 → 左下角头像 → 设置 → 账号与安全；未登录时在同一面板登录。
- 看网站登录流程 ↓
- 在「我的」直接用邮箱、手机号或密码登录。第三方授权完成后回到 App。会话存入钥匙串。
- 看 App 登录流程 ↓
- 与 iOS 共用登录流程。第三方授权通过 Android 深链返回，会话使用 Keystore 保护的存储。
- 看 App 登录流程 ↓
- 微信小程序
- 已绑定微信直接登录；未绑定可授权实时验证手机号，确认原账号或明确创建。账号管理仍复用网站；WCA 绑定从小程序跳到系统浏览器完成，返回小程序后刷新账号状态。本地接入不代表已发布。
- 看手机号与旧号流程 ↓
- 抖音小程序
- 已绑定抖音身份时直接登录；新用户可明确创建账号。已有 CubeRoot 账号时，通过原生邮箱验证或网站账号页获取 6 位登录码，回小程序输入并确认同一个账号。
- 看抖音登录流程 ↓
- 其他平台：鸿蒙、Windows、macOS
- Windows 在打开登录浏览器前注册当前 EXE 的回跳协议，安装版和免安装版共用此步骤；普通启动不更改关联。移动免安装 EXE 后再次发起登录会更新路径。注册失败时不打开登录浏览器。
- HarmonyOS NEXT、Windows、macOS 共用 App 产品层和网站账号流程，只替换系统浏览器、深链与安全存储适配；每个平台的真实回跳仍须单独验收。
- macOS 商店版、独立安装版、调试版和内购沙盒分别使用各自的钥匙串服务名。商店正式版沿用原有服务名；各版本通过共用的浏览器授权和回跳流程安装会话。
- 抖音启动 → 使用宿主注入的 tt API，读取本地存储键列表；不依赖浏览器 globalThis
- 确认没有会话键 → 按游客打开公开页面；已有会话 → 校验后通过短期票据同步网站登录态
- 存储不可读、损坏会话无法清理或登录同步失败 → 停止打开网页并允许重试，不冒充游客继续
- 上述抖音启动兼容修复仅在本地实现；模拟器与真机验收、上传和发布分别确认。

### Platform entry points

- Platforms
- Website, apps and Mini Programs share one account.
- Where do you start? Platforms do not create separate account systems
- Installed apps also offer sign-in, account management and sign-out under Timer settings → Advanced. These actions share the My account authentication and session flow; closing settings does not sign out.
- Manage account in App settings opens My account. Ordinary web links can open in an in-app browser on iOS and Android or a separate web window on macOS. Provider sign-in and account linking continue through each platform’s dedicated authorization and callback flow.
- Website / PWA
- Open Chat → bottom-left avatar → Settings → Account & security; sign in within the same panel.
- Website sign-in flow ↓
- Sign in within My account with email, phone, or password. Third-party authorization returns to the app. The app stores its session in Keychain.
- App sign-in flow ↓
- Android shares the iOS sign-in flow. Third-party authorization returns through a deep link, and Keystore protects the stored session.
- App sign-in flow ↓
- WeChat Mini Program
- Linked WeChat identities sign in directly. Unlinked users may authorize real-time phone verification, then confirm an existing account or explicitly create one. Account management reuses the website; WCA linking opens the system browser and refreshes the account when you return. Local integration is not a release.
- Phone and existing-account flows ↓
- Douyin Mini Program
- Linked Douyin identities sign in directly; new users may explicitly create an account. If you already have a CubeRoot account, get a six-digit sign-in code through native email verification or the website account page, then enter and confirm it in the Mini Program.
- Douyin sign-in flow ↓
- Other platforms: HarmonyOS, Windows, macOS
- Windows registers the current EXE callback before opening the sign-in browser, for both installed and standalone builds. Normal startup leaves the association unchanged. Signing in after moving the standalone EXE updates its path; registration failure prevents opening the browser.
- HarmonyOS NEXT, Windows, and macOS share the App product layer and website account flow, with platform browser, deep-link, and secure-storage adapters. Each platform still needs its own real handoff tests.
- Mac App Store, direct-download, debug and purchase-sandbox builds use separate Keychain service names. The production App Store build keeps its original service name. All builds install sessions through the shared browser authorization and callback flow.
- Douyin startup → use the host-injected tt API and read the local storage key inventory; browser globalThis is not required
- Confirmed missing session key → open public pages as a guest; existing session → validate it and synchronize website sign-in through a short-lived ticket
- Unreadable storage, failed cleanup of a malformed session, or sign-in synchronization failure → stop opening the web page and allow retry, without silently continuing as a guest
- The Douyin startup compatibility fix above is implemented locally; simulator and physical-device acceptance, upload, and release must be confirmed separately.

## 登录与注册

### 中文

- 登录与注册
- 验证身份 → 进入原账号，或明确创建新账号。
- 登录与注册：网站和 App 共用
- 源码已实现 · 可用入口以服务端配置为准
- 邮箱 / 手机号 / 密码
- 首次使用：选择邮箱或手机号，获取验证码；验证后可选择创建账号。已有账号也可用邮箱密码登录。
- 邮箱或短信验证码：发送服务确认接受后才可验证；发送失败或结果未知时不能登录，不自动重发
- 验证通过 → 已有凭据直接进入原账号；陌生凭据先问是否已有账号，不自动注册
- 邮箱与短信验证和登录或账号选择票据一起保存；保存失败不消耗正确验证码，错误猜测仍计次
- 有旧号：验证原账号，核对登录方式、昵称和账号 ID 后确认绑定。没有账号：同意用户协议和隐私政策后创建。
- 忘记密码时，进入独立的找回密码表单，验证已绑定的邮箱或手机号后设置新密码。返回时回到刚才的登录方式，保留填写的邮箱或手机号。
- 密码登录不创建账号。「绑定已有账号」中的验证只认旧号，不会用陌生邮箱、手机号悄悄注册。
- 第三方登录
- 抖音 / Google / Apple / 微信 / QQ / 支付宝 / WCA
- WCA 返回有效账号但没有 WCA ID → 明确提示改用其他方式登录；绑定时可暂时跳过，不签发新会话。账号资料无效则报告上游异常，不误报为缺少 WCA ID。
- 网页 WCA 绑定回调 → 保留当前账号与绑定意图，通过共享绑定接口提交；失败显示原因和账号设置入口，离页后的响应不安装会话。
- 授权成功 → 服务端识别这一个第三方身份
- 已绑定
- 直接登录原账号，不重复提问
- 尚未绑定
- 你有 CubeRoot 账号吗？
- 有：登录旧号 → 核对账号 → 确认绑定。没有：同意用户协议和隐私政策后创建新账号。
- 网页注册可先同意协议后创建，也可在后续确认窗口同意。拒绝后回到账号选择，网页接口只在收到明确同意时受理创建请求。
- 拒绝授权、取消、过期或网络错误 → 提示并允许重试，不自动变成注册。不按相同邮箱或昵称认定两个身份属于同一个人。

### Sign-in and registration

- Sign-in & registration
- Verify an identity → sign in or explicitly create an account.
- Sign-in and registration: shared by website and App
- Implemented in source · availability depends on server configuration
- Email / phone / password
- New users choose email or phone, request a code, then choose whether to create an account after verification. Returning users can also sign in with an email and password.
- Email or SMS codes become usable only after the provider confirms acceptance; failed or unknown sends cannot sign in and are not automatically retried
- Verification succeeds → existing credentials sign in directly; unknown credentials ask whether you have an account, without automatic registration
- Email and SMS verification commit with sign-in or the account-choice ticket; a failed save preserves a correct code, while wrong guesses still count
- Existing account: verify it and check the sign-in method, display name and account ID before confirming. New account: accept the User Agreement and Privacy Policy to create it.
- Password recovery opens a dedicated form. Verify the linked email or phone to set a new password. Going back restores the previous sign-in method and the entered address or number.
- Password sign-in does not create accounts. Verification inside existing-account linking accepts existing accounts only; an unknown email or phone does not silently register.
- Provider sign-in
- Douyin / Google / Apple / WeChat / QQ / Alipay / WCA
- WCA returns a valid account without a WCA ID → explain that another sign-in method is needed; linking can be skipped without issuing a new session. Invalid account data is reported as an upstream error, not a missing WCA ID.
- The website WCA linking callback preserves the current account and linking intent and uses the shared linking API. Failure shows the reason and an account-settings link; responses after leaving cannot install a session.
- Authorization succeeds → server identifies this provider identity
- Already linked
- Sign in to the existing account without asking again
- Not linked
- Do you have a CubeRoot account?
- Yes: authenticate the old account → check it → confirm linking. No: accept the User Agreement and Privacy Policy to create an account.
- On the website, accept the policies before choosing to create an account or confirm them in the dialog. Declining returns to account selection. The web endpoint requires explicit consent before accepting a creation request.
- Declined authorization, cancellation, expiry, or network failure → explain and allow retry, never silently register. Matching email addresses or nicknames do not establish identity.

## App 回跳与通知

### 中文

- App：登录回跳与通知
- App 如何完成登录？
- UU 远程入口使用独立的设备绑定与回调：校验请求随机值、回调地址和有效期后，将设备标识保存在本机安全存储。它不签发 CubeRoot 会话，不改变登录、换票或账号绑定；返回“我的”只展示操作结果。源码已接入，真实设备授权与连接仍待验收。
- 在「我的」点选输入框，使用邮箱验证码、短信验证码或邮箱密码 → 原页完成验证与账号选择
- App 使用和网站共用的表单调用现有账号接口 → 安全保存会话
- 第三方登录打开系统浏览器 → 完成授权 → 通过 PKCE 与 state 校验回到 App
- Windows MSIX 版由安装清单注册登录回跳，官网 EXE 版在登录前注册；两者继续使用同一 PKCE/state 校验和系统凭据库。商店包的冷启动、已启动回跳及旧版共存仍待 Windows 实机验收
- Android / iOS 安全存储使用配对的 set/get，兼容旧版编码；登录请求丢失或 state 不匹配时停止换票并显示重试提示，不静默留在登录表单
- App 无法读取本机会话时，「我的」显示错误与重试。重试重新读取会话，确认没有会话后才显示登录入口。
- 打开网站账号管理或会员子页时，并行加载网页与申请 90 秒单次票据。网页就绪后交接 App 会话
- 会话交接成功且账号详情或订阅套餐就绪后才显示页面。旧网页刷新时，App 保留同一个加载界面。
- Android 和 iOS 返回「我的」后保留已登录的账号与订阅网页。同一会话内重开或切换账号视图时复用该网页。
- 网页明确交接失败时，App 使用新票据自动重试一次，仍失败时可在子页手动重试。网页端明确退出或确认注销后，App 同步清除会话。
- iOS 通知推送已配置时 → 请求系统通知权限 → 将 APNs 设备绑定到当前账号；拒绝不影响登录，开发与生产推送环境隔离
- Android 通知推送已配置时 → 单独征求 SDK 隐私同意和系统通知权限 → 绑定当前账号与设备；拒绝不影响登录
- 新版通知点击 → 等待安全会话恢复 → 核对收件账号 → App 内工具栏打开公开比赛页；已退出或其他账号的通知忽略，不把点击视为已读
- 比赛系统通知默认关闭，需主动开启且设备上报 pushVersion=2；升级设备不追发旧消息，账号注销继续级联删除设备和队列
- iOS 推送通道已接入源码；APNs 凭据、签名和真机送达仍需单独验证。
- 浏览器、App 安全存储、内嵌账号页是三个会话容器，不是三个账号。回跳失败时回 App 重试，不重复注册；长期登录凭据不放进网址。
- 登录成功 ≠ 计时记录已云同步。App 的计时记录、备注和设置仍在本机；账号合并也不自动收集各台设备的本地记录。
- 计时直播无需登录：创建独立的发布者与观看者令牌，观看链接只携带观看令牌；服务端只保存令牌哈希，观看者不能发布或撤销直播。直播最长 4 小时，发布者可主动停止；浏览器会话存储可恢复发布端，账号退出不代替停止直播。此能力不登录账号、不绑定身份，也不构成计时记录云同步；源码审查不代表跨设备验收。

### App handoffs and notifications

- App: sign-in handoff and notifications
- How does sign-in work in the app?
- UU Remote uses separate device binding and callbacks: after checking the request nonce, callback address and expiry, it saves the device identifier in local secure storage. It issues no CubeRoot session and does not change sign-in, ticket exchange or account linking; returning to My account only shows the result. Implemented in source; device authorization and connection still need physical-device verification.
- Select a field in My account and use an email code, SMS code, or email password → complete verification and account selection on the same page
- The app uses the shared website forms and the existing account API → store the session securely
- Third-party sign-in opens the system browser → finish authorization → return to the app through the PKCE and state checks
- Windows MSIX registers sign-in callbacks through its package manifest; the website EXE registers before sign-in. Both retain the same PKCE/state validation and system credential storage. Cold and warm handoff and coexistence with the old version still require Windows device verification
- Android / iOS secure storage uses matching set/get operations, preserving the previous encoding. Missing login requests or mismatched state stop ticket exchange and show a retry error instead of silently leaving the sign-in form
- When the app cannot read its local session, My account shows an error and Retry. Retry reads the session again. Sign-in appears once the app confirms there is no session.
- When opening a website account or membership page, the app loads the page and requests a 90-second one-time ticket in parallel, then hands off the session when the page is ready
- The app shows account details and subscription plans once the handoff succeeds and the content is ready. A legacy website reload keeps the same loading screen.
- Android and iOS retain the signed-in account and membership pages when returning to My account. Reopening or switching account views within the same session reuses that page.
- When the website reports a failed handoff, the app retries once with a fresh ticket. If it still fails, retry in the detail page. The app clears its local session when the website reports an explicit sign-out or confirmed account deletion.
- When iOS push is configured → request system notification permission → bind the APNs device to this account; declining does not affect sign-in, and sandbox and production are isolated
- When Android push is configured → separately request SDK privacy consent and notification permission → bind this account and device; declining does not affect sign-in
- New notification taps → wait for the secure session → verify the recipient account → open the public competition in the in-app Tools surface. Signed-out or foreign-account taps are ignored; opening does not mark the inbox read
- Competition push is off by default and requires opt-in plus pushVersion=2. Upgrading a device does not replay old messages; account deletion still cascades to devices and deliveries
- The iOS push channel is wired in source; APNs credentials, signing, and device delivery still require separate verification.
- The browser, App secure storage, and embedded account page are three session containers, not three accounts. Retry a failed handoff without registering again; long-lived credentials never enter URLs.
- Successful sign-in does not mean timer data is cloud-synced. App solves, notes, and settings remain local; account merging does not gather local records from every device.
- Live timer sharing requires no sign-in: separate host and viewer tokens are created, and the viewing link contains only the viewer token. The server stores token hashes; viewers cannot publish or revoke a stream. Streams last at most four hours and the host can stop them. Browser session storage can restore the host; signing out does not replace stopping the stream. This capability neither signs into an account nor links an identity, and is not timer cloud synchronization. Source review does not establish cross-device acceptance.

## 验证失败与身份冲突

### 中文

- 验证失败不注册，身份冲突不覆盖
- 这些情况不会自动新建或合并
- 拒绝授权、验证失败或超时：留在未登录流程，可重试或使用已有账号；不悄悄注册。
- 微信和手机号分别属于两个账号：停止绑定，核实账号；不能覆盖绑定或直接合并会员。
- 手机号未匹配，不代表用户没有旧号。手机号只是登录方式，不是账号本身。

### Verification failures and identity conflicts

- Failed verification never registers; identity conflicts never overwrite links
- No automatic creation or merging in these cases
- Authorization declined, verification failed, or timed out: retry or use an existing account; never register silently.
- WeChat and phone belong to different accounts: stop and resolve the conflict; never overwrite links or merge memberships automatically.
- An unmatched phone does not prove there is no existing account. A phone is a sign-in method, not the account itself.

## 小程序账号流程

### 中文

- 微信与抖音小程序：登录与旧账号
- 微信 / 抖音小程序：当前流程
- 源码已实现，尚未部署发布
- 抖音小程序
- 个人主体产品范围：抖音端新增登录与绑定仅提供抖音、邮箱、手动手机号和密码，保留已有第三方身份；所有登记页面使用原生视图，旧网页入口只做原生路由分发，不请求网页会话票据；旧 WCA 授权参数也不打开浏览器或复制授权链接。下文网页保活、偏好回传和换票流程仅适用于微信及历史网页壳，不用于当前抖音构建。
- 我的 → 抖音登录；公开浏览和普通计时不要求登录
- 服务端按 App ID 选择旧版或公司小程序的凭据。旧客户端省略 App ID 时沿用旧配置。公司小程序的 OpenID 按 App ID 隔离。
- 服务端验证抖音身份；旧小程序 OpenID 仍升级为 UnionID。同主体网站应用与小程序还各自查询 AlliedID，匹配同一账号后补齐跨应用登录入口；标识冲突时停止，不自动合并账号
- 已绑定 → 直接进入原账号；未绑定 → 选择登录已有账号或明确创建新账号
- 登录已有账号 → 原生邮箱验证码或短信验证码验证（existingOnly=true），或邮箱密码登录 → 生成 6 位登录码 → 回“我的”输入并核对目标账号 → 明确确认后完成绑定
- 登录码 10 分钟内有效且只能使用一次，不包含账号编号。登录码不是合并码，不会迁移两个账号的数据。网站「抖音登录」使用独立的网站应用凭据。历史小程序绑定要在新版服务端重新登录小程序一次，才能记录跨应用标识；此能力还取决于抖音是否将两个应用认证为同一主体并开放相应接口。抖音授权页提供电脑二维码或支持环境中的抖音 App 授权。
- 微信小程序
- 我的 → 微信登录（公开浏览和普通计时无需登录）
- 服务端验证微信身份（UnionID）；取不到则停止，不另造 OpenID 账号
- 已绑定 → 原账号登录；未绑定 → 手机号实时验证授权，或其他方式验证旧号
- 手机号命中旧号 → 显示账号并确认；未命中 → 使用原账号生成的一次性小程序登录码或明确创建，微信与手机号原子绑定
- 不会自动取得手机号：需主动点击并完成微信实时验证授权。仅支持既有中国大陆手机号契约；其他号码或不支持实时验证时，使用其他方式登录旧号，不降级到非实时授权。后台权限、额度、隐私声明和真机验收仍是发布前置条件。
- 微信小程序：手机号与旧号流程
- 本地接入 · 待后台与真机验收
- 普通浏览、基础计时不要求先登录。下面从用户需要账号功能时开始。
- 进入小程序，需要登录
- 这个微信是否已绑定 CubeRoot 账号？
- 已绑定
- 验证微信身份，恢复登录
- 直接使用原账号
- 不重复授权手机号，不重新注册。
- 未绑定 → 主入口
- 手机号快捷登录
- 说明：验证后绑定微信，下次直接登录。
- 用户同意手机号实时验证；服务端校验 AppID、OpenID 与独立授权码
- 该手机号是否已关联 CubeRoot 账号？
- 已关联
- 确认使用原账号，并绑定微信
- 未关联
- 提示未匹配账号；明确同意注册后，创建账号并绑定微信
- 其实有旧号？走「已有账号」路径 →
- 未绑定 → 次入口
- 已有账号，绑定微信
- 使用原账号的登录方式验证
- 手机号、邮箱、WCA、Apple 等已绑定方式。
- 已授权手机号：网站原账号生成一次性小程序登录码 → 回小程序预览并确认，一并绑定手机号和微信；未授权：在网站完成原有微信绑定后返回
- 登录码有效期 10 分钟，不是合并码。原账号已有其他手机号时停止，不覆盖号码；可取消并用原有方式登录、在设置中处理换绑。
- 登录完成：会员、资料仍在同一个账号
- 以后进入小程序，走「已绑定」路径。
- 三条路径是不同情况，不是每个人都要走三遍。登录和绑定完成后才到达底部结果。
- 打开别人分享的页面
- 右上角转发 → 读取当前网页地址，保留语言、网址中的筛选和锚点；排除认证回调，移除票据与令牌
- 接收者已登录 → 用接收者自己的单次网页票据同步会话；未登录 → 以游客打开页面
- 到达具体页面；课程、机构、账号和编辑页仍检查接收者自己的权限，未保存且不在网址中的内容不随分享传递；重试保留目的地
- 分享不携带发送者的登录态。本地实现仍须发布后验收微信真机转发。

### Mini Program account flows

- WeChat and Douyin: sign-in and existing accounts
- WeChat / Douyin Mini Programs: current flows
- Implemented in source, not deployed or released
- Douyin Mini Program
- Personal-account product scope: Douyin offers new sign-in and linking only through Douyin, email, manually entered phone numbers and passwords, while preserving existing third-party identities. Every registered page uses native views. Legacy web entries only dispatch native routes and do not request web-session tickets; legacy WCA parameters cannot open a browser or copy an authorization link. The web-document retention, preference handoff and ticket flows below apply only to WeChat and legacy web shells, not the current Douyin build.
- Me → Douyin sign-in; public browsing and ordinary timing do not require sign-in
- The server selects legacy or company Mini Program credentials by app ID. Older clients that omit the app ID use the legacy configuration. Company Mini Program OpenIDs are scoped by app ID.
- The server verifies Douyin identity and still upgrades legacy Mini Program OpenID to UnionID. The same-owner website app and Mini Program each request AlliedID; a match adds cross-app sign-in to the same account. Conflicting identities stop the flow rather than merging accounts
- Already linked → enter the existing account; not linked → choose to sign in to an existing account or explicitly create one
- Existing account → native email or SMS verification (existingOnly=true), or email-password sign-in → generate a six-digit sign-in code → return to Me, enter it and check the target account → explicitly confirm linking
- The sign-in code is valid for 10 minutes, works once, and contains no account number. The sign-in code is not a merge code and does not migrate data between accounts. Website Douyin sign-in uses separate website-app credentials. A previously linked Mini Program identity must sign in once on the updated server to record the cross-app ID; this also depends on Douyin recognizing both apps as the same certified owner and providing the related-ID API. The Douyin authorization page offers a desktop QR code or Douyin App authorization in supported environments.
- WeChat Mini Program
- Me → WeChat sign-in (public browsing and ordinary timing need no sign-in)
- Server verifies the WeChat identity (UnionID); if unavailable, stop rather than create an OpenID account
- Already linked → sign in; otherwise → authorize real-time phone verification, or verify an existing account another way
- Phone matches an account → show it and confirm; no match → use a one-time Mini Program sign-in code from the original account or explicitly create, linking phone and WeChat atomically
- Phone access requires an explicit tap and WeChat real-time verification. The existing phone contract supports mainland China numbers only. Other numbers or unsupported real-time verification use another existing-account sign-in method, never a non-real-time fallback. Platform permission, quota, privacy declarations and real-device acceptance remain release prerequisites.
- WeChat Mini Program: phone and existing accounts
- Locally integrated · platform and device acceptance pending
- Browsing and basic timing do not require sign-in. This flow begins when an account is needed.
- Open the Mini Program and sign in
- Is this WeChat identity already linked to CubeRoot?
- Already linked
- Verify WeChat identity and restore sign-in
- Continue with the existing account
- No repeated phone authorization or registration.
- Not linked → primary path
- Quick phone sign-in
- Explain: link WeChat after verification for future sign-ins.
- User authorizes real-time phone verification; the server checks AppID, OpenID and the separate authorization code
- Is that phone number linked to a CubeRoot account?
- Linked
- Confirm the existing account and link WeChat
- Not linked
- No matching account: create one and link WeChat only after explicit registration consent
- Already have an account? Use the existing-account path →
- Not linked → alternative path
- Link WeChat to an existing account
- Authenticate with an existing sign-in method
- An already-linked phone, email, WCA, Apple, or other method.
- After phone authorization: generate a one-time Mini Program sign-in code in the existing website account → preview and confirm it in the Mini Program to link both phone and WeChat. Without phone authorization: complete existing WeChat linking on the website and return
- The sign-in code lasts 10 minutes and is not a merge code. If the account has another phone, stop without replacing it; cancel, sign in with an existing method and manage replacement in settings.
- Signed in: membership and profile stay on one account
- Future visits follow the already-linked path.
- These are alternative paths, not three steps everyone must repeat. The final result requires successful sign-in and linking.
- Opening a shared page
- Native share menu → read the current web address, retaining language, URL filters and anchor; exclude authentication callbacks and remove tickets and tokens
- Signed-in recipient → sync their own session with a one-time web ticket; otherwise open the page as a guest
- Open the exact page; courses, organizations, account and editing pages still check the recipient’s own permissions. Unsaved content outside the URL is not transferred; retries retain the destination
- Sharing never carries the sender’s session. This local implementation still needs release and real-device WeChat sharing acceptance.

## 身份绑定与解绑

### 中文

- 绑定与解绑
- 给原账号增减登录方式，不迁移其他账号的数据。
- 绑定 / 解绑：还是一个账号，只改登录入口
- 源码已实现
- 入口：网站「聊天 → 左下角头像 → 设置 → 账号与安全」或 /account；iOS / 安卓显示同一个账号页，小程序从「账号管理」进入网站。小程序内绑定 WCA 时，先用短期票据关联当前账号，再在系统浏览器完成 WCA 授权；绑定写入服务端后，小程序返回前台刷新账号，不把长期凭据放进小程序 URL。
- 新增登录方式
- 先登录要保留的 CubeRoot 账号
- 选择绑定方式 → 验证新邮箱 / 手机号，或完成第三方授权
- 第三方绑定发起时签名会关联当前账号。回调时核对同一账号，换号后须重新发起绑定。
- 邮箱或手机号绑定与换绑和验证码核销一起完成；冲突或保存失败时都不生效
- 归属检查通过 → 新登录方式挂到当前账号，会员不另开一份
- 该身份已经属于另一个账号？停止绑定；需要合并时走下一节，不能直接抢绑。保存服务故障会提示重试，不会误报身份冲突。
- 解绑或换绑
- 查看已绑定方式 → 选择解绑，或邮箱 / 手机号的换绑入口
- 唯一登录方式不能解绑；换绑必须验证新凭据
- 成功后账号仍保留，只是旧方式不能再登录这个账号
- Apple 解绑涉及撤销授权；撤销失败保留绑定供重试，不伪报成功。每个账号各保留一个邮箱和一个手机号。
- App 中需要外部授权的绑定会转系统浏览器，并核对目标账号；浏览器登录了别的号时，不能把身份绑错。

### Linking and unlinking

- Link & unlink
- Add or remove sign-in methods without moving another account’s data.
- Link / unlink: one account, different ways to sign in
- Implemented in source
- Entry: website Chat → bottom-left avatar → Settings → Account & security, or /account. iOS / Android display the same account page; Mini Program Account management opens the website. WCA linking from the Mini Program uses a short-lived ticket for the current account, completes WCA authorization in the system browser, then refreshes the account on return; long-lived credentials never enter the Mini Program URL.
- Add a sign-in method
- Sign in to the CubeRoot account you want to keep
- Choose a method → verify the new email / phone, or authorize the provider
- A provider link signs the request for the current account. The callback verifies that same account. Start linking again if you switch accounts.
- Email or phone linking and replacement commit together with code consumption; conflicts or save failures apply neither change
- Ownership checks pass → attach the method to this account, without creating a second membership
- Identity already belongs to another account? Stop linking. Use the merge flow if appropriate; never take over the link. A storage failure asks you to retry instead of reporting an identity conflict.
- Unlink or replace
- Review linked methods → choose unlink, or replace the email / phone
- The only sign-in method cannot be removed; replacing it requires verifying the new credential
- The account remains; the removed method no longer signs in to it
- Unlinking Apple requires authorization revocation. A failure keeps the link for retry, rather than reporting success. Each account has at most one email and one phone.
- App linking that needs external authorization opens the system browser and checks the target account; a different browser account must not receive the link.

## 账号合并

### 中文

- 合并账号
- 验证 A 与 B → 确认 B 并入 A；完成后不可撤销。
- 合并账号：把已有的 B 并入 A
- 源码已实现 · 有限制 · 不可撤销
- 适合确实已经有两个账号的人，不是每次登录都要做。在统一账号页的「登录方式」中，直接点击「合并账号」整行展开，再次点击收起。
- B · 不再单独使用
- A · 保留账号
- ① 登录 A → 选择「保留当前账号」→ 生成合并码（10 分钟有效）
- ② 再登录 B → 选择「合并当前账号」→ 输入 A 的合并码
- ③ 先检查合并方向 B → A，再在确认画面主动提交；此时目标资料尚未验证，不能只凭码相信对方身份
- ④ 服务端检查两个账号、合并码、凭据冲突和数据迁移条件
- 检查通过 → 一次事务完成
- 受支持的数据、已领养宠物和登录方式转入 A，当前会话切到 A；B 的其他旧会话失效，B 不再作为独立账号使用。不能撤销。
- 检查失败 → 不迁移账号数据
- 提示冲突并停止；正确且未过期的合并码保留，可在解决冲突后重试；过期则在 A 重新生成。
- 合并码只能在你自己的两个账号之间使用，不要交给他人。绑定一个新方式 ≠ 合并两个账号。合并后旧版 WCA 会话需要重新登录。
- 哪些情况会被拦住？会员怎么处理？
- 宠物随账号迁移；同一种宠物保留亲密度较高的一份养成记录与更早的领养日期，亲密度相同则保留 A 的记录，不把两份经验相加。领养、互动与合并共用账号锁，避免并发遗漏。
- 两个不同的 WCA ID；双方各有邮箱或手机号；双方密码凭据冲突。
- 待并入账号有尚未支持迁移的直接关联数据，例如机构或课程关系；数据库唯一键冲突也会整体回滚。
- 已有会员、订单与续约合约按当前迁移规则处理；冲突会阻止合并，不能承诺两份会员时长自动相加。Apple 内购的全部历史账号令牌在已确认的合并事务中迁移到保留账号，续费和恢复仍沿用原令牌；单纯恢复购买不能转绑。
- 登录其中一个账号不能证明另一个也属于你；合并需要分别登录两边。原账号无法登录时，先找回，不能跳过验证。

### Account merge

- Merge accounts
- Verify A and B → confirm B into A. A completed merge cannot be undone.
- Merge accounts: move existing B into A
- Implemented in source · restricted · irreversible
- For someone who already has two accounts, not a step on every sign-in. Under Sign-in methods on the canonical account page, click the Merge accounts row to expand it; click again to collapse.
- B · retire separately
- A · keep this account
- ① Sign in to A → Keep this account → generate a merge code (valid for 10 minutes)
- ② Sign in to B → Merge this account → enter the code from A
- ③ Review direction B → A, then submit from the confirmation screen. Target details are not yet verified; do not trust someone’s identity from the code alone
- ④ Server checks both accounts, the code, credential conflicts, and data migration constraints
- Checks pass → one transaction
- Supported data, adopted pets, and sign-in methods move to A; the current session switches to A. Other old B sessions become invalid, and B is retired as a separate account. This cannot be undone.
- Checks fail → no account data is moved
- Explain the conflict and stop. A correct, unexpired merge code remains available for retry after resolving the conflict; generate a new one in A if it expires.
- Use the merge code only between your own accounts; do not share it. Linking a new method is not the same as merging two accounts. Older WCA sessions require sign-in again after a merge.
- What blocks a merge? What happens to membership?
- Adopted pets move with the account. For the same pet, keep the care record with the higher bond and the earlier adoption date; equal bonds keep A’s record. Experience is not added together. Adoption, care, and merging share account locks to prevent concurrent omissions.
- Different WCA IDs; both accounts have an email or both have a phone; conflicting password credentials.
- The source account has unsupported directly linked data, such as organization or course relationships; database uniqueness conflicts also roll back the entire merge.
- Existing memberships, orders, and renewal contracts follow current migration rules. Conflicts block the merge; membership durations are not guaranteed to add together. All historical Apple account tokens move to the retained account within the confirmed merge transaction, preserving renewals and restores. Restoring alone cannot reassign a purchase.
- Access to one account does not prove ownership of the other. Sign in to both; recover an inaccessible account first rather than bypassing verification.

## 退出登录与注销

### 中文

- 退出与注销
- 退出保留账号；注销永久删除，外部订阅需另行取消。
- 退出登录 ≠ 注销账号 ≠ 取消续费
- 退出登录：下次还能回来
- 在当前账号页选择「退出登录」
- Android / iOS 先关闭本机通知推送，再撤销设备绑定；离线时仅保留设备撤销凭据，联网后重试，旧绑定撤销前不绑定另一个账号
- App 清理本机会话，并通知已打开过的内嵌账号页清理网页会话。从子页回到「我的」后仍可同步退出。
- 账号、会员和服务端资料仍保留 → 下次用已绑定方式登录
- 不等于全设备退出。外部浏览器退出不能主动通知休眠 App；也不会删除本地计时记录或取消续费。
- 注销账号：永久删除，不能恢复
- 聊天 → 左下角头像 → 设置 → 账号与安全 → 底部「注销账号」
- 阅读删除与保留清单 → 输入页面要求的账号标识；设过密码还须输入当前密码
- 主动确认永久注销 → 服务端检查续约合约、机构归属等条件，并撤销已绑定 Apple 授权
- 私人会议安排随账号删除；不含账号信息的预留会议码保持占用，避免旧邀请链接被分配给另一场会议
- 复盘评论的点赞和点踩随账号删除；这类投票数据沿用现有 linked_data 规则，阻止尚未支持的账号合并
- 表情包收藏随账号删除；无其他会话或收藏引用的上传图片同时删除，别人已持有的副本解除上传者归属后保留
- 成功 → 删除站内账号与对应私有数据、推送设备绑定和队列、解除登录方式；失败 → 展示原因，不宣称已注销
- 比赛公示订阅和报名提醒设置 → 由当前会话确定账号，注销时随账号级联删除；合并后的旧账号不再生成比赛或纪录消息。登录与设备推送授权流程不变
- 源码已实现立即注销、无恢复期。App 与小程序复用网站入口，不另造删除表单；各端真实注销与会话清理仍须分别验收。
- 注销前一定要知道
- 好友聊天：任一参与账号注销时，整段会话和双方相关提醒一起删除。解除好友或拉黑只停止新消息，保留已有历史；聊天记录、表情包上传和收藏仍按现有 linked_data 规则阻止不受支持的账号合并。
- AI 回答公开分享由账号关联；注销账号会删除分享快照，使公开链接失效。浏览器本地保存的置顶聊天需在本设备另行清理。
- 企业对公认证独立于个人登录和企业成员身份。账号注销后企业认证材料、到账、退款与审核记录保留，申请人和操作人的账号引用置空；不自动退款、撤销认证或把企业归属转交他人。该流程仅本地实现，未部署或完成实款验收。
- 有待生效或生效中的自动续费合约：先取消并确认终止。是机构最后一位负责人：先转移归属。不是点注销就自动解约或退钱。
- 私有数据按清单删除，包括私人宠物领养、养成记录、复盘收藏、私有视频采集记录及其修订，以及 AI 问答监控、持久消息与检查点、私有聊天图片（含软删除附件）；公开讨论和公开复盘匿名保留，交易及必要业务审计记录保留。采集原视频沿用网盘文件清理流程；其他采集上的修订操作者归属置空。WCA 官方公开成绩不因 CubeRoot 注销消失。
- 公开选手战队、赛事分组奖项与管理员维护的出席更正按 WCA ID 关联，不属于账号私有数据；注销不会删除这些记录，出席更正的编辑账号引用会置空。
- 照片公开申请要求当前有效会员或管理员身份，审核仅限管理员。公开列表还会核对照片仍属于原账号保存的资料；注销后图片所有者匿名化，不再满足公开展示条件。
- Apple 自动续费必须到系统订阅中取消；注销 CubeRoot 不会取消续费。注销后账号令牌归属置空，保留交易对账证据，旧收据不能恢复到新账号。
- 不能声称远程清空所有手机。App 本地记录、导出备份和其他设备副本需要另外管理；注销的是 CubeRoot 账号，不是 Apple、Google 或微信账号。
- 开发参考与验收记录
- 权限、会话、资料、设备、付款及历史核对记录。
- 开发参考与验收记录
- 按主题保留实现细节、权限边界及历次核对记录。记录中的“本地实现”“尚未部署”描述当次状态，不能据此判断今天是否已经上线；当前发布状态需结合路线图与部署记录核对。

### Sign-out and account deletion

- Sign out & delete
- Sign-out keeps the account; deletion is permanent. Cancel external subscriptions separately.
- Sign out ≠ delete account ≠ cancel renewal
- Sign out: you can return
- Choose Sign out in the current account page
- Android / iOS first stops local push and revokes its device binding. Offline revocation retains only a device credential and retries online; another account cannot bind until the old binding is revoked
- The app clears its local session and tells any opened embedded account page to clear its web session, including after returning to My account.
- Account, membership, and server data remain → sign in again with a linked method
- Not a global device sign-out. An external browser cannot proactively notify a sleeping App. Signing out does not delete local solves or cancel renewal.
- Delete account: permanent, no recovery
- Chat → bottom-left avatar → Settings → Account & security → Delete account at the bottom
- Read what is deleted and retained → type the requested account identifier; enter the current password if one is set
- Explicitly confirm deletion → server checks renewal contracts, organization ownership, and other constraints, and revokes linked Apple authorization
- Private meeting plans are deleted with the account; identity-free reserved codes remain occupied so old invitations cannot point to a different meeting
- Reconstruction comment votes are deleted with the account; votes follow the existing linked_data rule for unsupported account merges
- Sticker favorites are deleted with the account. Uploaded images without other message or favorite references are deleted; copies held by others remain without uploader attribution
- Success → delete the site account, covered private data, push device bindings and queues, and sign-in methods. Failure → show the reason, never claim deletion succeeded
- Competition announcement and registration reminder preferences → owned by the current session account and deleted with that account. Merged source accounts no longer receive new competition or record messages. Sign-in and device push authorization are unchanged
- Source implements immediate deletion with no grace period. App and Mini Program reuse the website entry, not separate deletion forms; real deletion and session cleanup require per-platform testing.
- Before deleting
- Friend chat: deleting either participant removes the entire conversation and both inbox reminders. Unfriending or blocking stops new messages but retains history. Chat history, sticker uploads and favorites follow the existing linked_data rule for unsupported account merges.
- Public AI answer shares belong to the account; deleting it removes their snapshots and invalidates the links. Pinned chats saved locally in a browser must be cleared on that device separately.
- Corporate bank verification is separate from personal sign-in and organization membership. Account deletion retains enterprise documents, bank receipts, refunds and review records while clearing applicant and operator account references; it does not refund money, revoke certification or transfer ownership. This is implemented locally, without deployment or real-bank acceptance.
- Pending or active renewal contract: cancel and confirm termination first. Last organization owner: transfer ownership first. Deletion is not automatic contract cancellation or a refund.
- Covered private data, including private pet adoptions, care records, reconstruction favorites, private video capture records and their revisions, and AI chat monitoring, durable messages and checkpoints, and private chat images (including soft-deleted attachments), is deleted; public discussions and public reconstructions are anonymized. Transactions and required business audit records remain. Original capture videos follow Drive file cleanup; actor attribution on other captures is cleared. Official public WCA results do not disappear when a CubeRoot account is deleted.
- Public cuber teams, competition category awards and administrator-maintained attendance corrections are linked to WCA IDs, not private account ownership. Deletion preserves these records and clears the editor account reference on attendance corrections.
- Photo publication requests require active membership or administrator status, and only administrators can review them. Public listings also check that the photo remains in its owner’s saved profile. Account deletion anonymizes image ownership, so the photo no longer qualifies for public display.
- Cancel Apple auto-renewal in system subscriptions; deleting CubeRoot does not cancel it. Deletion clears token ownership and retains financial evidence; old receipts cannot restore to a new account.
- This does not remotely wipe every phone. Manage local App records, exported backups, and other device copies separately. You delete CubeRoot, not your Apple, Google, or WeChat account.
- Developer reference & acceptance
- Permissions, sessions, profiles, devices, payments and review history.
- Developer reference and acceptance records
- Implementation details, permission boundaries and review records are grouped by topic. “Local implementation” and “not deployed” describe the recorded change, not today’s release status; check the roadmap and deployment records for current availability.

## 访问验证和业务权限

### 中文

- 访问验证与业务权限
- 开发模式下从 localhost、127.0.0.1 或 [::1] 直接访问 → 本地页面豁免验证码；配置服务端签名密钥后，访问检查自动签发仅本机使用的 HttpOnly 通行 Cookie，供比赛数据接口验证；公开开发域名和生产环境继续使用访问验证
- 获取图片验证码 → 2 分钟内输入；字母不区分大小写
- 输入错误 → 显示剩余次数；累计输错 3 次、过期、已失效或网络/浏览器变化 → 提示具体原因，点击「换一张」后重新输入
- 验证成功 → 一次性使用该图片并签发通行 Cookie；账号登录和权限仍独立校验
- 本地豁免仅取消站点流量验证，不签发账号会话或管理员权限。手动使用本地验证码时，代理按浏览器实际 Host 校验同源请求，避免 Next 内部 localhost 地址误拒绝 127.0.0.1；外部来源、生产 Origin 与 Cookie 限制保持原规则。此修复仅本地实现，未部署。
- 除用户协议、隐私政策、联系页、账号页和技术回调外，站点图片验证码通过后可访问页面及受保护数据 7 天；账号页公开可达不代表登录，也不授予账号或管理员权限。账号退出与账号会话仍按下图处理。
- 比赛成绩验证适用于所有地区，同一浏览器通过一次可使用 7 天。同时启用全站防护与成绩验证时，成绩仍在所有地区验证，其他页面沿用全站防护的地域规则。每份新凭证单独计数：每 60 秒最多查看 30 场不同比赛，每 24 小时最多 240 场。查看同一场的不同轮次按一场计；换网络后沿用同一额度。达到上限时按提示等待；凭证被撤销后需重新验证。旧版 v2 凭证沿用原到期时间。
- 公开页面与账号操作
- 筹备期商店 /shop：主页及学习空间入口仅管理员可见；所有语言、商品详情、购物车和结算页采用相同限制
- 页面请求 → 读取服务器写入的 HttpOnly 会话 Cookie → 调用现有 /v1/auth/me 核验当前管理员身份；只有服务端确认后放行
- 游客、普通账号、失效会话或校验失败 → 返回 404；退出登录或切换到普通角色时，已打开的店铺也隐藏。页面不缓存、不索引，不加入站点地图
- 复盘测试历史仅管理员可查看。本机读取接口先验证现有账号会话；线上读取和同步沿用管理员会话或管理密钥。仅把同源 /api/admin/recon-tests 加入会话请求白名单，不允许向其他来源转发票据，也不新增账号权限。
- 会员权益文案公开读取；编辑需现有管理员认证或管理密钥，指定用户只读会话不能保存。文案修改不授予会员权限、不修改价格或服务额度，也不签发账号会话；登录、绑定、合并和注销沿用原流程。
- 使用统计默认覆盖正式域名上的匿名与登录访问，不再提供授权开关，也不伪造授权记录。DNT、GPC、嵌入页、角色预览和开发环境不采集；账号等私密页面不记录页面事件。匿名会话在标签页内随机生成，闲置 30 分钟后更新；换号清空待发队列。登录统计仅使用已有的有效内存令牌，凭据暂未就绪时等待正常刷新，不主动续签或降级为匿名。事件保留 30 天，不记录完整 URL、输入、IP 或 User-Agent；管理员报告仅返回汇总。
- 进入验证码页 → 开放模式由服务端直接返回安全的原站内页面，不等待浏览器脚本；防护开启时再检查访问资格，地区豁免或已有有效凭证则返回，明确拒绝才加载图片，检查失败可重试（服务端回跳为本地修复，尚未部署）
- 开放模式 → 直接打开公开页面；防护模式 → 按原地区规则完成访问验证后打开页面。切换不签发账号会话，不查询首页卡片锁状态或管理员角色
- Next 仅在状态服务明确返回开启时启用临时流量验证；超时、错误或无效响应不自动开启，避免与已开放的 API 反复回跳。账号、私有内容与业务接口继续独立鉴权（本地修复，尚未部署）
- 赛前训练 → 游客也可使用，训练记录保存在当前浏览器
- 需要账号或管理权限的操作 → 由对应功能与服务端接口校验
- iOS 首发构建的工具和账号内嵌页停用 AI 问答及公开答案分享，站内搜索仍可用。
- AI 问答（已部署，2026-09-29 UTC）→ 未登录先到账号页；已登录但未绑定 WCA 也到账号页完成绑定 → 服务端校验有效 CubeRoot 会话并读取账号当前真实 WCA 绑定 → 预留全站每日 1000 问额度 → 调用模型。问答接口不要求浏览器验证码；普通搜索不受账号门槛影响
- 首页的「聊天助手」打开聊天页，发送问题时仍校验登录和 WCA 绑定。
- AI 资格不由模型判断，也不接受浏览器自报的 WCA ID；解绑、注销或账号合并后重新校验，拒绝请求不占提问额度。独立会话并行执行，不再共用在线人数、每分钟请求数或 IP 限额；保留每账号短时限流、每日额度和同一会话的消息顺序
- 国家菜单图钉 → 游客进入登录页，登录后回到原网址和筛选；任何登录账号都可置顶，无需会员或 WCA ID
- 课程学习需要登录时 → 在账号页登录 → 回到原课程或课时，保留已选课时和播放位置。使用兑换码时，登录后回到兑换页，兑换成功再进入对应课程。
- 收藏内容或报名线上比赛时 → 在账号页登录 → 回到对应内容或报名页，保留已选比赛项目和场次。
- 登录后默认依次置顶 WCA 国家、IP 国家，相同国家只显示一次；未绑定 WCA 或未登录时使用 IP 国家。手动设置按账号保存在当前浏览器，取消后不自动恢复；退出登录只保留 IP 国家，定位失败不影响菜单
- 首页隐藏卡片只影响入口展示，不限制直接访问网址。

### Access checks and feature permissions

- Access checks and feature permissions
- Direct access through localhost, 127.0.0.1 or [::1] in development → local pages are exempt from CAPTCHA; with a server signing key configured, the access check issues a host-only HttpOnly traffic cookie for competition data verification; public development domains and production retain access verification
- Get an image code → enter it within 2 minutes; letters are case-insensitive
- Incorrect answer → show remaining attempts; 3 wrong answers, expiry, invalidation or a network/browser change → show the reason and require a new image
- Successful verification → consume the image once and issue an access cookie; account sign-in and permissions are checked separately
- The local exemption removes only the site traffic challenge and grants no account session or administrator permissions. Manual local verification checks the browser’s actual Host, so Next’s internal localhost address does not reject 127.0.0.1. Foreign origins and production Origin/cookie restrictions remain unchanged. Implemented locally, not deployed.
- Except for the User Agreement, privacy policy, contact page, account page, and technical callbacks, passing the site image verification grants page and protected-data access for 7 days. A publicly reachable account page does not sign in a user or grant account or administrator permissions. Account sessions and sign-out still follow the flows below.
- Competition result verification applies in every region and lasts 7 days in the same browser. Enabling both site-wide and competition protection keeps results verification worldwide. Other pages follow the regional rules for site-wide protection. Each new proof has its own allowance: up to 30 distinct competitions per 60 seconds and 240 per 24 hours. Rounds from the same competition count once. Switching networks keeps the same allowance. If you reach the limit, wait for the indicated time. A revoked proof requires fresh verification. Existing v2 proofs retain their original expiry.
- Public pages and account actions
- Shop preview at /shop: homepage and learning-space links are administrator-only; all languages, product details, cart and checkout share this restriction
- Page request → read the server-written HttpOnly session cookie → verify the current administrator role through the existing /v1/auth/me endpoint; admit only after server confirmation
- Visitors, ordinary accounts, expired sessions or failed verification → return 404. Signing out or switching to an ordinary role also hides an open shop. Pages are not cached, indexed or included in the sitemap
- Reconstruction test history is administrator-only. Local reads verify the existing account session; cloud reads and uploads use the existing administrator session or API key. Only the same-origin /api/admin/recon-tests endpoint is added to the session request allowlist; credentials are not forwarded to other origins and no new account privileges are granted.
- Membership benefit copy is public. Editing requires existing administrator authentication or an admin API key; specific-user read-only sessions cannot save changes. Copy changes do not grant membership access, change prices or service allowances, or issue account sessions. Sign-in, linking, merging and deletion retain their existing flows.
- Usage analytics covers anonymous and signed-in visits on official domains by default, without a consent toggle or fabricated consent records. DNT, GPC, embedded pages, role previews and development environments disable collection; private pages such as accounts do not emit page events. Anonymous sessions are random and tab-local, rotating after 30 minutes of inactivity. Account changes clear pending events. Signed-in analytics uses an existing valid in-memory token; unavailable credentials wait for normal refresh without initiating renewal or falling back to anonymous collection. Events expire after 30 days and exclude full URLs, inputs, IP addresses and User-Agent strings. Administrator reports contain aggregates only.
- Enter the verification page → in open mode, the server returns directly to the safe original on-site page without waiting for browser scripts. In protected mode, check access: an exemption or valid proof returns to the page, explicit denial loads the image, and a failed check offers a retry (server redirect implemented locally, not deployed)
- Open mode → open public content directly; protected mode → complete access verification under the existing regional rules. Switching modes creates no account session and does not check homepage card locks or administrator roles
- Next enables the temporary traffic challenge only when the control service explicitly reports it enabled. Timeouts, errors and invalid responses do not enable it automatically, avoiding repeated redirects against an open API. Accounts, private content and business APIs retain independent authorization (implemented locally, not deployed)
- Competition Practice → guests can train, with practice records saved in this browser
- Actions requiring an account or administrator access → checked by the feature and its server API
- The first iOS release disables AI questions and public answer sharing in the embedded Tools and Account pages. Site search remains available.
- AI questions (deployed, 2026-09-29 UTC) → guests sign in on the account page; signed-in users without WCA link it there → server verifies a valid CubeRoot session and current WCA binding → reserves from the site-wide 1000-question daily allowance → calls the model. The question API needs no browser CAPTCHA; regular search has no account requirement
- The homepage Chat assistant link opens the chat page. Sending a question still requires sign-in and a linked WCA account.
- AI eligibility is not decided by the model or a browser-supplied WCA ID. Unlinking, deletion and merges are checked again; rejected access consumes no question allowance. Independent conversations run concurrently without shared active-user, per-minute request or IP caps. Per-account burst limits, the daily allowance and ordering within a conversation remain
- Country menu pin → guests sign in and return to the original URL and filters; any signed-in account can pin, without membership or a WCA ID
- When a lesson requires sign-in, sign in on the account page and return to the course or lesson with the selected lesson and playback position preserved. When using a redemption code, sign-in returns to the redemption page before opening the corresponding course.
- To save content or register for an online competition, sign in on the account page and return to the content or registration page with the selected event and session preserved.
- Signed-in defaults are WCA country first, then IP country, without duplicates; without a WCA link or login, use the IP country. Manual choices are saved per account in this browser and unpinning is retained; signing out shows only the IP country, and lookup failure leaves menus usable
- Hiding a homepage card affects its visibility, not direct URL access.

## 会话与外部授权

### 中文

- 会话、跨端回跳与外部授权
- 功能返回路径随浏览器历史条目保存，按实际入口逐层返回；跨页交接使用当前标签页的一次性会话存储，不再把返回链写入 URL。仅保留经校验的站内路径及白名单界面状态，不保存登录票据或订单参数；旧链接中的导航来源参数会被清理，登录和支付的业务 next 保持原义。直接访问时使用页面默认返回位置。
- 历史记录里保存的旧视频复盘入口会返回到「视频工具」的复盘视图。
- 浏览器会话与登录凭据
- 登录态界面通过 useAuthUser / useIsAdmin 订阅会话：服务端与浏览器首次接管页面使用相同的游客快照，随后显示当前账号；后续客户端挂载直接读取当前会话。登录、退出等命令使用 authActions，异步回包仍核对实时账号。ESLint 和 CI 限制 React 源码导入底层状态，回归测试覆盖首屏及账号、角色变化；API 权限继续由服务端验证。
- 登录验证成功 → 同源服务端验证长期会话并写入 HttpOnly Cookie → 浏览器内存仅保留最长 15 分钟的访问令牌；本地存储只保存会话标识和展示资料
- 刷新页面或短令牌临近到期 → 校验同源请求和当前会话标识后换取访问令牌；保留最初验证时间，不重置邮箱或短信的敏感操作窗口
- 恢复会话返回 401 → 清除对应的本地会话标识与展示资料，显示登录入口。网络故障或服务暂不可用时保留会话供重试。迟到的响应不得清除更新的登录
- 公开列表直接加载。部分公开页面可为登录用户补充个人信息，恢复登录失败时按访客权限读取。私有数据和写入继续验证登录及权限
- 普通业务请求使用短令牌；账号修改、绑定合并和跨端换票通过同源账号接口读取 HttpOnly 凭据。短令牌不能直接续签长期会话或签发登录票据
- 首次身份待确认 → 真实票据保存于最长 15 分钟的 HttpOnly Cookie；标签页只保存无独立授权能力的随机标识。取消、到期或完成后不可继续确认旧流程
- 退出或换号 → 立即废弃内存凭据和旧会话标识；迟到回包不得恢复旧身份。旧版浏览器 JWT 经服务端验证迁移后从本地存储移除
- WCA 授权状态使用密码学随机数；App 内嵌网页使用独立分区 Cookie。原生 App 继续使用宿主安全存储，登录与换票的真实设备验收单独确认
- 上述会话修复已在源码实现；自动检查、服务端部署和真机验收分别记账。
- ChatGPT 只读授权
- ChatGPT 发起 OAuth → 校验客户端、回调地址、资源与 S256 PKCE → CubeRoot 管理员登录并明确同意或拒绝；角色测试会话不能授权。
- 同意后签发 5 分钟单次授权码 → 核对 PKCE 后换取 10 分钟访问令牌和轮换刷新令牌；授权最多 30 天。数据库只存凭据摘要。
- 每次调用重查原账号管理员权限，只提供汇总和数值诊断。账号合并或降权后失效；注销通过外键级联删除授权。
- 从管理后台的「AI 聊天」打开「ChatGPT 只读连接」并撤销授权，访问及刷新令牌立即失效。网站退出不会撤销授权。
- 连接页和协议实现属于源码证据；部署成功与 ChatGPT 真人连接须另外验收。
- 管理我的连接
- 登录回调首屏：小程序网页同步入口 /auth/miniprogram 使用中文，普通 /auth 回调使用英文；服务端与浏览器初次渲染保持相同语言。源码已实现，未完成真机验收。
- WCA 授权返回 → 显示登录进度或错误 → 成功后回到原站内页面。回调不预载原页面的 iframe，离开回调后只显示目标页面。此修复已在本地实现，尚未部署或完成真实授权验收。

### Sessions and external authorization

- Sessions, handoffs and external authorization
- Feature return paths are stored with each browser history entry and follow the actual entry sequence. Cross-page handoffs use one-time storage in the current tab rather than putting return chains in URLs. Only validated local paths and allowlisted UI state are retained, excluding sign-in credentials and order parameters. Legacy navigation provenance is removed from links while business next targets for sign-in and payment retain their meaning. Direct visits use the page’s default return destination.
- Saved return paths to the former Video Reconstruction page open the reconstruction view in Video Tools.
- Browser sessions and login credentials
- Auth UI subscribes through useAuthUser / useIsAdmin: the server and initial browser hydration share the guest snapshot, then show the current account; later client mounts read the live session immediately. Commands such as sign-in and sign-out use authActions, while async responses still check the live account. ESLint and CI restrict raw state imports in React source, and regression tests cover hydration and account or role changes. API permissions remain server-verified.
- Successful sign-in → the same-origin server verifies the durable session and sets an HttpOnly cookie → browser memory holds access tokens for at most 15 minutes; local storage contains only a session marker and display profile
- Reload or near-expiry access → verify the same-origin request and current session marker before exchanging access; preserve the original authentication time and email or SMS sensitive-action windows
- If session restoration returns 401, discard the matching local session marker and display profile, then show sign-in. Network failures and service outages leave the session available for retry. A late response cannot clear a newer sign-in
- Public lists load directly. Some public pages add account-specific details for signed-in visitors and fall back to guest access if session restoration fails. Private data and writes continue to verify sign-in and permissions
- Business requests use short access tokens. Account changes, linking, merging and platform handoffs use same-origin account endpoints backed by HttpOnly credentials. Short tokens cannot directly renew durable sessions or issue sign-in tickets
- Pending first identity → the real ticket stays in an HttpOnly cookie for at most 15 minutes; the tab stores only a random handle that cannot authorize by itself. Cancellation, expiry or completion prevents the old flow from continuing
- Sign-out or account switching → immediately discard in-memory credentials and the old session marker; late responses cannot restore the old identity. Legacy browser JWTs are removed from local storage after server-verified migration
- WCA authorization state uses cryptographic randomness; embedded App pages use separate partitioned cookies. Native apps retain host secure storage, with physical-device sign-in and handoff verification recorded separately
- The session changes above are implemented in source; automated checks, server deployment and physical-device acceptance are recorded separately.
- ChatGPT read-only authorization
- ChatGPT starts OAuth → validate client, callback, resource and S256 PKCE → a CubeRoot administrator signs in and explicitly approves or declines; role-preview sessions cannot authorize.
- Approval issues a single-use code valid for 5 minutes → PKCE verification exchanges it for a 10-minute access token and rotating refresh token; the grant lasts at most 30 days. Only credential hashes are stored.
- Every call rechecks the original account’s administrator access and exposes only aggregates and numeric diagnostics. Merging or demotion invalidates access; account deletion cascades to grants.
- Open ChatGPT read-only connection from AI chat in Administration and revoke the grant to invalidate access and refresh tokens immediately. Signing out leaves the grant active.
- The connection page and protocol implementation are source evidence; deployment and a real ChatGPT connection require separate acceptance.
- Manage my connections
- Auth callback first render: the Mini Program web synchronization entry /auth/miniprogram uses Chinese, while regular /auth callbacks use English. Server and initial browser rendering use the same language. This is implemented in source and has not been verified on a physical device.
- Return from WCA authorization → show sign-in progress or an error → return to the original on-site page on success. The callback does not preload the original page in an iframe; only the destination remains after navigation. This fix is implemented locally, pending deployment and a real authorization check.

## 资料、同步和认证

### 中文

- 个人资料、同步与实名认证
- 账号页卡片顺序由管理员拖动设置，所有用户共用；每个账号仍只显示其有权使用的入口。排序不改变登录、绑定或会话。
- 微信小程序从「我的空间」进入 App 共用的账号详情，沿用一次性票据交接当前会话。抖音小程序在原生账号页切换「我的空间」和「账号与安全」，两个入口共用当前登录账号。
- 账号页 /account 与聊天左下角头像菜单的设置共用一套界面。我的空间保留个人入口、当前桌宠、关注比赛及管理员工具。关联了学员档案时显示学习中心。会员、管理员和已有可访问资料的账号会看到资料库卡片。账号与安全提供资料、绑定、合并、注销和资料库入口。通用设置复用全站偏好。切换通用保留已打开的账号表单，关闭聊天设置不保存未提交资料、不退出登录。原有 OAuth、App PKCE 和小程序继续使用 /account；聊天内的失败重试也支持其设置地址，身份、凭据与权限校验不变。
- 桌宠选择通过现有账号资料接口保存；登录、回到页面或恢复联网时同步。离线修改按账号缓存，换号后忽略旧请求；旧浏览器选择仅在账号尚无选择时迁入一次。合并时保留 A 的选择，A 未设置才使用 B；注销随账号删除。此增量已本地实现，尚未部署或完成真实跨设备验收。
- Google 日历备份授权
- 已登录用户在日历设置点击连接 Google → 使用现有 GIS 组件单独请求 calendar.readonly，不把登录权限扩大为日历权限
- Google 确认只读范围 → 浏览器直接分页读取所选日历及颜色、设置和原始活动 → 下载备份；令牌只在页面内存，关闭或取消后清除，不发送本站服务器
- 上传备份 → 显示支持范围与可能损失 → 用户确认后调用已有日历导入接口；不登录或绑定新的 CubeRoot 身份，也不邀请原活动参与人
- 本地实现，未发布。本地授权来源已配置，真实授权与导出验收仍待完成；普通登录与账号绑定流程保持不变。
- 首页新手指南
- 游客首次进入首页 → 按当前浏览器记录显示；不将游客记录当作账号记录
- 登录后进入首页 → 查询当前账号；未看过才直接进入第一步，不显示欢迎页；查询失败不自动弹出
- 关闭、跳过或完成 → 保存账号已看标记；同一账号的并发保存共用一次请求，换设备也不再自动显示。保存失败按账号暂存，下次进入首页重试
- 联系方式 → 新手指南 → 回到首页手动重看。合并账号时保留任一账号的已看标记。
- 本地实现；账号跨设备同步须部署 API 与数据库迁移后生效。登录、绑定和回跳流程不变。
- Platform 学习、收藏和订单继续使用同一个 CubeRoot 账号；账号切换时重建工作区并清空旧账号页面状态，公开内容搜索不读取私人数据。讲师和后台入口仍由服务器核对角色，证书验证链接只验证证书，不授予登录或课程访问权限。
- 学习空间账号菜单按讲师或机构资格显示相应工作台。办赛、执场与主办资格申请从赛事中心 /competitions 进入；赛事审核也在赛事中心。未登录访问受限工作台时，经账号页登录后回到原入口。正式赛事的对阵可公开浏览。生成对阵要校验赛事管理权限，对战席只向对应报名的参赛账号开放。
- 有有效报名或未到期待付款名额的账号以选手身份进入本场赛事，不能管理、执场或审核本场成绩。测试赛管理限未报名的创建者。赛事大厅内切换工作台和直接打开工作台链接使用同一套服务端检查。
- 网站管理员可创建、提前开赛和清理测试赛。登录账号凭直链可查看测试赛与对阵并免费报名。执场仍要求分配到对应场次。报名名单仅本人、指定监督员和网站管理员可读，异议仅提交者和网站管理员可读。清理保留审计记录并轮换视频房凭据。
- 参赛账号可在场次开始前五分钟起检录。就绪状态记录于本人报名，发放打乱另有开赛条件。双败对局视频房向已检录选手与其指定且未参赛的监督员开放。
- 赛事审核记录随赛事保留。注销审核人账号时清空审核人引用；待合并账号存在赛事审核人引用时，按直接关联数据规则阻止合并。
- 学习推荐阶段按当前会话账号读写，不接受客户端指定账号；游客记录仅留在本机，本机旧账号记录只在服务器尚无选择时导入。换号取消旧请求并重建页面，注销账号级联删除阶段偏好；推荐阶段不授予课程或角色权限。网页会话桥仅为 PUT onboarding 接受空 JSON 请求体，仍校验同源、会话代次与操作白名单，其他操作继续拒绝非法 JSON。
- 讲师入驻审核只决定教学角色，不创建新账号；公开资料关联原讲师身份，仅 active 且选择公开的资料进入名录。课程与课时发布由管理员审核指定候选版本，待审核内容不替换线上版本；提交、撤回和审核均校验当前角色、课程归属及版本。账号注销后保留审核历史，并清空提交者和审核者的账号引用。
- 认证页采用简洁状态展示，身份与人脸信息处理说明默认折叠、可随时展开；仍须单独勾选同意后才能发起。重新开始仍结束当前流水且不退次数，成功后仅展示认证状态与证件尾号。仅本地界面调整，认证与账号流程不变。
- 本人刷脸实名认证
- 本人登录 → 设置 / 账号与安全 / 实名认证 → 已绑定 WCA 时预填姓名（优先中文，可修改）并填写大陆居民身份证 → 单独同意后加载设备认证脚本并前往阿里云。角色测试或代看会话不可发起。
- 服务端绑定账号与当前会话，先占用每日次数，再发起认证；回跳页面不采信结果参数，只查询服务器保存的当前流水。阿里云服务端返回通过后才记录认证成功。
- 实名状态独立于登录凭据与 WCA 绑定，不修改公开资料；账号合并不转移认证。完整证件号、姓名和原始人脸不在站内留存，认证记录随账号注销级联删除。
- 发起失败会刷新当前状态；进行中、1 分钟重试间隔、每账号滚动 24 小时 50 次限额和服务授权异常分别提示，服务端只记录安全错误码与请求编号。
- 结果明确未通过后结束本次认证；未完成仍可查询。切换设备后须回原会话查询，或主动结束原认证再重试；结束操作只作用于本人指定的未完成流水，不退回次数，旧结果不能再写入通过。过期后恢复发起入口。
- 前往实名认证
- 页面顶部头像位于姓名左侧，点击头像打开更换窗口；窗口内选择 WCA、上传图片或宠物头像，先预览，确认使用才上传和保存，关闭或取消不保存。头像选择复用宠物图鉴全部形象和公开状态，包含 Clawd 第 31–50 段故事的 20 个新增头像；仅公开且未移除的宠物可保存为头像，保留旧 Clawd 头像标识。WCA 官方头像和上传图片仍可使用，切换头像不影响登录或绑定。会话校验仅加载同源生成的头像 ID 清单，展示数据按需使用，头像有效性与访问权限规则保持不变。
- WCA 登录或绑定 → 仅请求公开资料授权 → WCA 返回有效性别时同步；未返回时保留原值。不请求或同步出生日期。
- 已绑定账号打开基本资料 → 未填写性别时从 WCA 公开选手资料补全；出生日期继续手动填写，省市仍手动选择。此改动仅本地实现，未部署。
- 邮箱验证码、邮箱密码或手机验证码登录成功后，在当前浏览器保存该邮箱或手机号，下次打开对应登录表单时预填；仅输入或验证失败不会保存。清除按钮同时忘记该方式的账号，退出登录仍保留此提示。它不保存密码或验证码，也不授予登录权限；有效会话继续复用现有 HttpOnly 恢复机制，失效后仍须验证。旧版本未保存的账号不能追溯预填。本地实现，未部署。
- 智能魔方地址按账号私有保存，连接前复用现有会话读取，修改通过已登录账号同步；退出或换号后不再读取旧账号的缓存，也不接收旧请求结果。离线修改留在本机，稍后重试；旧访客地址仅迁移一次。注销会级联删除服务端地址，本机按账号隔离的缓存不等于已被远程擦除。

### Profile, sync, and verification

- Profiles, sync and identity verification
- Administrators set the account card order for everyone. Each account still sees only its permitted entries; ordering does not change sign-in, linking, or sessions.
- WeChat My space opens the same account detail as the installed App using the existing one-time session ticket. The Douyin Mini Program uses the same signed-in account across My space and Account & security on its native account page.
- The /account page and the chat avatar menu share one settings interface. My space retains personal resources, the selected companion, followed competitions and administrator tools. Learning Center appears for accounts with linked learner profiles. Members, administrators, and accounts with accessible vault items see the vault card. Account & security provides profile, linking, merging, deletion and a vault link. General reuses site preferences. Switching to General retains open account forms. Closing chat settings does not save drafts or sign out. Existing OAuth, App PKCE and Mini Program entry remains /account; chat retry also supports its settings URL, with unchanged identity, credential and permission checks.
- Companion selection uses the existing account profile API and syncs on sign-in, foreground return, or reconnection. Offline edits are cached per account; old responses are ignored after switching accounts. The legacy browser choice is imported once only when the account has no choice. Merging keeps A’s choice, falling back to B only if unset; deletion removes it with the account. This increment is implemented locally, not deployed or verified on real devices.
- Google Calendar backup authorization
- A signed-in user clicks Connect Google in calendar settings → the existing GIS client separately requests calendar.readonly; ordinary sign-in does not request calendar access
- After Google confirms read-only scope, the browser paginates selected calendars, colors, settings and raw events into a downloaded backup. Tokens stay in page memory, are cleared on close/cancel, and never reach CubeRoot servers
- Uploading a backup shows supported fields and limitations before confirmation invokes existing calendar import endpoints. It neither signs in or links a new CubeRoot identity nor invites original attendees
- Implemented locally, not deployed. The local authorized origin is configured; live authorization and export validation remain pending. Normal sign-in and identity linking are unchanged.
- Homepage beginner guide
- A guest’s first homepage visit → use browser-local status; guest status never substitutes for account status
- Visit the homepage signed in → read the current account’s status; start at step one without a welcome screen only if unseen, and do not auto-open after a failed lookup
- Close, skip, or finish → save the account’s seen status; concurrent saves for the same account share one request, and other devices no longer auto-open the guide. Failed saves remain pending for that account and retry on the next homepage visit
- Contact → Beginner guide → return to the homepage to replay. Merging retains either account’s seen status.
- Implemented locally; cross-device account sync requires the API and database migration to be deployed. Sign-in, linking, and handoff flows are unchanged.
- Platform learning, favorites and orders use the same CubeRoot account; switching accounts resets workspace state, and public content search does not read private data. The server still checks instructor and administrator roles. Certificate links verify a certificate without granting sign-in or course access.
- The Learning Space account menu shows instructor and organization workspaces by role. The competition center at /competitions provides organizer and supervisor workspaces, organizer applications and competition review. Signing in on the account page returns a visitor to the requested restricted workspace. Official brackets are public. Generation requires competition management access, and match seats are restricted to the registered participants.
- An active registration or unexpired seat hold makes the account a competitor and blocks management, judging and result review for that competition. Test competition management is reserved for the creator without an active entry. The inline workspace and direct workspace links use the same server checks.
- Site administrators can create, start early, and clean up test competitions. Signed-in accounts can follow a direct link to view a test competition and its bracket and register for free. Supervision still requires a session assignment. Registrations are visible to the entrant, the assigned supervisor, and site administrators. Disputes are visible to the submitter and site administrators. Cleanup retains audit records and rotates video room credentials.
- Entrants can check in from five minutes before their session. Readiness belongs to the entrant’s registration, and scramble release has separate start conditions. Duel video rooms admit checked-in entrants and their assigned independent supervisors.
- Competition review records stay with the competition. Deleting a reviewer’s account clears the reviewer reference. A reviewer reference to the source account blocks a merge under the existing linked-data rule.
- Learning recommendation stages belong to the current session account; a client cannot select another account. Guest choices stay local, and a legacy account choice is imported only when the server has no preference. Switching accounts cancels old requests and resets the page; deletion cascades to the stage preference. Recommendations grant no course or role access. The web session bridge accepts an empty JSON body only for PUT onboarding while retaining same-origin, session-generation and operation-allowlist checks; other operations still reject invalid JSON.
- Instructor admission grants a teaching role without creating another account. Public profiles retain the existing instructor identity and enter the directory only while active and visible. Administrators review a specific candidate course or lesson revision; pending content does not replace the live revision. Submission, withdrawal and review validate current roles, course ownership and revision state. Account deletion retains review history while clearing submitter and reviewer account references.
- The verification page uses concise states with expandable identity and facial data details. Separate consent is still required to start. Restart still ends the current attempt without restoring quota; success shows only the verified state and ID suffix. This is a local UI update; verification and account flows are unchanged.
- Personal identity and liveness verification
- Sign in personally → Settings / Account & security / Identity Verification → review the prefilled WCA name (Chinese name preferred, editable) and enter a Mainland China ID → separately consent before loading the device script and continuing to Alibaba Cloud. Preview and impersonation sessions cannot start verification.
- The server binds the account and current session, reserves a daily attempt, then starts verification. Return URL parameters are not trusted; the server queries its own attempt and records success only after the provider confirms it.
- Identity verification is separate from login credentials and WCA linking and does not change public profile data. Merging does not transfer verification. Full identity numbers, legal names and raw facial data are not stored by CubeRoot; verification records cascade on account deletion.
- Failed starts refresh the current status. Pending attempts, the one-minute retry interval, the 50-attempt per-account rolling 24-hour limit and service permission failures have separate messages. Server diagnostics contain only safe error codes and request IDs.
- An explicit failure ends the attempt; unfinished results remain queryable. After changing devices, check in the original session or end the old attempt before retrying. Ending affects only the owner’s selected unfinished attempt, does not restore quota, and prevents late results from granting verification. Expiry restores the start form.
- Open identity verification
- The avatar appears to the left of the name in the page header; clicking it opens the change dialog. The dialog offers WCA, image upload or pets, previews the choice, and uploads/saves only on confirmation; closing or cancelling discards the draft. Avatar choices reuse all pet-gallery artwork and its public visibility, including 20 new avatars from Clawd stories 31–50. Only public, non-removed pets can be saved, with legacy Clawd preset IDs preserved. WCA avatars and image uploads remain available; avatar changes do not affect sign-in or linking. Session validation loads only the avatar IDs generated from the same gallery; display data is loaded where needed, with the same avatar validity and access rules.
- WCA sign-in or linking → request public profile access only → synchronize valid gender returned by WCA; absent values preserve existing data. Birth dates are neither requested nor imported.
- Linked account opens basic profile → fill missing gender from public WCA person data; birth date, province and city remain manually entered. This change is local and not deployed.
- Successful email-code, email-password or phone-code sign-in remembers that address or number in this browser for the corresponding form. Typing alone or failed verification never saves it. Clearing also forgets that sign-in hint; signing out retains it. This stores no passwords or codes and grants no access. Valid sessions use the existing HttpOnly restoration; expired sessions still require verification. Accounts not saved by older versions cannot be prefilled retroactively. Implemented locally, not deployed.
- Smart-cube addresses are private to each account. Connections read them with the existing session, and edits sync under the signed-in account. Sign-out or account switching stops reading the previous account’s cache and discards its pending responses. Offline edits stay local for retry; legacy guest addresses migrate once. Account deletion removes server addresses through a foreign-key cascade; it does not remotely erase isolated browser caches.

## 团队、管理员和开发设备

### 中文

- 员工、管理员与开发设备接入
- 超级管理员可在用户资料页输入目标用户 ID 后删除该账号；不能在此删除自己或超级管理员账号。接口重查权限并复用现有注销流程，机构所有权或自动续费合约未处理时拒绝删除。私密资料库只允许所有者合并自己未分享的资料，原条目仍可从列表打开并恢复。移入回收站会撤销好友授权。所有者可以恢复资料，也可以清空回收站。注销账号会删除本人全部资料，包括回收站中的条目。
- 用户管理页顶部单独列出全部管理员，不受用户搜索或分页影响，已合并账号不列入。仅超级管理员可以沿用原有接口撤销普通管理员权限；超级管理员名单由服务端配置控制，不能在此撤销。列表调整不改变登录、会话或接口权限校验。
- 后台版本管理仅对管理员开放，发布接口每次重新验证管理员登录，不接受通用管理员 API key。GitHub 发布凭据仅在 API 服务端使用，签名凭据仅在受保护的 CI 环境使用；网页只提交平台、源码提交和更新说明，不获取密钥。任务状态显示“任务完成”仅表示 CI 执行成功，可能只是构建，不代表已发布，也不改变管理员权限或会话。
- 工作台使用 CubeRoot 登录。管理员自动获得员工权限并保留管理能力，其他员工按 CubeRoot ID 开通；自动权限随管理员资格撤销，手工员工授权独立保留。每次请求重查员工状态；停用后立即拒绝后续访问。Mira 的员工账号、会话和数据独立，共享包只复用界面与规则。
- 工作报告管理权限仅授予服务端确认的超级管理员，可查看全部报告及版本、为有效成员新建报告，以及修改或删除报告。普通员工和管理员仍只能修改、删除自己的报告。接口返回每条报告的编辑和删除权限；保存、删除均校验版本并记录审计，已有报告不能更换作者。角色测试会话仍不能使用工作台。
- 员工和管理员可从账号页进入工作台，在工作台侧栏打开团队手册。待入职人员可通过入职链接申请权限。网站管理位于 /admin，仅管理员可访问。页面和接口继续验证各自的权限。
- 工作日历仅普通管理员及超级管理员互相查看；服务端使用当前登录用户 ID 保存本人安排，即使超级管理员也不能代改。写入检查版本、整点时段与时区并记录审计，撤销管理员资格后不再显示或允许修改其安排，账号注销级联删除。清单与排期对有效员工共享，报告保留草稿和可见范围限制。
- 清单删除沿用编辑权限；排期删除另需负责人或管理员身份。两者均重新校验员工资格及记录版本，删除与审计在同一事务内完成。界面二次确认后才提交整份删除，不新增登录方式或权限；角色测试会话不能操作工作台。
- 「我的工作」的项目任务卡仅对指定员工及超级管理员可见。超级管理员约定金额与验收标准，指定员工确认约定并提交验收，超级管理员通过验收后确认奖金。服务端逐次验证角色、归属和版本，记录审计。账号注销级联删除本人的项目任务卡。
- 月度报酬仅本人和超级管理员可见。员工可提交本人的线下出勤，超级管理员确认后计入月度报酬。合同草稿归档时使用合同归属员工记录日薪及有效期。已验收项目按验收月份计入，系统生成次月15日的发放日。超级管理员可在实际付款后登记已付，已付月份的出勤锁定。账号注销级联删除本人的日薪、出勤和付款记录。
- 超级管理员角色测试与指定用户查看
- 本地实现，尚未部署
- 角色测试：超级管理员选择预设角色 → 服务端创建与真实账号隔离的测试身份；允许验证该角色的正常写入，写请求记录实际操作者、方法和路径
- 指定用户查看：超级管理员从用户管理页选择具体账号并填写理由 → 在新标签页建立该账号的只读会话，原管理员标签页不变
- 两类数据库会话与 JWT 都限制为 30 分钟；指定用户查看中的所有非只读请求由服务端先拦截并记录，不执行正文、账号或业务数据写入
- 两类会话都不能签发凭据、绑定身份、更改认证信息、授权 OAuth 或使用管理员密钥绕过；主动结束或任一层到期后令牌立即失效
- 员工手册入口为 /admin/team?section=onboarding，离职与开发规范分别使用 offboarding 和 sop section；原 /account/get-started、/account/offboarding、/account/sop 和 /dev/team 转到同语言的新入口。未登录时只显示工作台登录按钮 → 点击后复用账号页的注册、验证和已有账号选择 → 按 next 返回原手册栏目。登录后可查看手册并用本人账号申请员工权限；管理员在「成员与权限」审批，配置电脑使用一条指令完成本地环境和必做的开发预览接入，申请与进度入口在该步骤内；开发网址仍需真实负责人审批并验证连通，接入码仅供当前账号的本机申请使用；远程操作电脑使用 UU远程。手册访问不授予员工或管理员权限。
- 超级管理员可将本人名下标为合同或协议模板的受限协作文档复制为私有合同草稿。草稿只对超级管理员开放，归属员工在发布后才能读到 Word 归档。角色预览账号不会成为新合同的归属员工。账号注销会级联删除本人的员工权限申请、合同草稿、私有合同及其历史版本。
- 访问管理后台 → 未登录时直接跳转同语言登录页，不显示权限提示中间页，并保留后台返回地址
- 登录完成 → 返回管理后台 → 管理员进入；已登录但无管理员权限时显示权限提示，不重复跳转登录
- 开发网址接入
- 已登记设备域名不能重复申请，旧设备替换须明确撤销旧接入。工作服务安全同步后重新加载代码，保留断点；失败时显示具体阶段，审批和独立密钥要求不变。
- 姓名标识不设个人保留名，ruimin 也可申请；姓名与设备组合须唯一，每个账号最多 10 个申请。格式错误、重名和数量上限分别提示，列表刷新不会清除提交错误。
- 本人登录申请 → 一次性接入码交给本机 AI → 本机生成公钥并绑定申请。
- 仅真实负责人可批准，角色预览及普通管理员不能批准；独立工作服务令牌只执行已批准队列。
- 批准后临时网络故障自动退避重试，权限或配置冲突留给负责人处理；同事端持续等待并复用原密钥，取得配置后自动启动现有 cuberoot 服务与隧道，不需要再复制指令。
- 接入后 cuberoot 使用统一启动器：核实并结束本项目旧服务、清理开发缓存，再启动服务与隧道；日志留在终端，Ctrl+C 或关闭终端结束本次会话。只有显式 --reuse 才复用。此操作不重新申请、不更换设备密钥或审批。
- 仅独立工作服务通过 HTTPS、网页、全部启动资源与 API 验收后显示可用；设备接入码不能自报成功。验收失败或成功证据超过 5 分钟则显示等待接入，审批与凭据权限不变。
- 开发隧道仅可转发分配端口，不授予服务器命令权限。停用电脑须由负责人执行现有 revoke；网站账号注销不代替服务器隧道撤销。

### Team, administrators, and development devices

- Staff, administrators and development access
- A superadministrator can delete a target account from its profile after entering the target user ID, but cannot delete themselves or another superadministrator here. The API rechecks authority and reuses account deletion, refusing unresolved organization ownership or automatic-renewal contracts. Private-vault merging is limited to the owner’s unshared items. The owner can open the original from the list and restore it. Moving an item to Trash revokes friend access. The owner can restore items or empty Trash. Account deletion removes all owned vault items, including those in Trash.
- User administration lists all administrators above the statistics, independently of user search and pagination, excluding merged accounts. Only superadministrators can revoke ordinary administrator access through the existing endpoint. The superadministrator allowlist is controlled by server configuration and cannot be revoked here. This list does not change sign-in, sessions or API permission checks.
- Release management in the administration hub is available only to administrators. Every release API request verifies the administrator session and does not accept the general admin API key. GitHub credentials remain on the API server and signing credentials in the protected CI environment. The page submits platform, source commit and release notes without receiving secrets. Completed means the CI task succeeded and may describe a build-only run; it does not establish publication or change administrator permissions or sessions.
- Workspace uses CubeRoot sign-in. Administrators automatically receive employee access alongside management capabilities; other employees are granted access by CubeRoot ID. Derived access ends when administrator status is removed; explicit employee grants remain independent. Every request rechecks employee status; revocation denies subsequent access. Mira identities, sessions and data remain separate; packages share only UI and rules.
- Only server-verified superadministrators can manage all work reports: view reports and revisions, create reports for valid members, and edit or delete reports. Other staff and administrators can edit or delete only their own reports. The API returns edit and delete permissions for each report. Saving and deletion check the version and record an audit; existing reports cannot change authors. Role-test sessions still cannot use the workspace.
- Employees and administrators can open Workspace from the account page and access the handbook in the workspace sidebar. New hires can request access from the onboarding link. Site management is under /admin and requires administrator access. Pages and APIs enforce their own permissions.
- The work calendar is shared among administrators and superadministrators. The server saves schedules for the signed-in user only; even superadministrators cannot edit others. Writes validate versions, whole-hour intervals and timezones and record an audit. Revoking administrator status hides that schedule and prevents updates; account deletion cascades. Checklists and schedules are shared with eligible employees; draft and visibility restrictions still apply to reports.
- Checklist deletion uses the existing editing permission; schedule deletion also requires a manager or administrator. Both recheck employee access and the record version. Deletion and audit share one transaction. The interface submits a whole-list or whole-schedule deletion only after confirmation, without adding a sign-in method or permission; role-test sessions cannot use workspace operations.
- In My work, project task cards are private to the assignee and super administrators. Super administrators set the amounts and criteria, the assignee agrees to the terms and submits delivery, and a super administrator confirms the bonus on acceptance. Every request checks the role, owner and version and records an audit for writes. Account deletion cascades to the user’s project task cards.
- Monthly pay is private to the employee and super administrators. Employees can submit their own onsite attendance, and a super administrator approves it before it counts toward pay. Filing a contract draft records the daily rate and effective period for the assigned employee. Accepted projects count toward the month of acceptance, with a pay date on the next month’s 15th. A super administrator records actual payments and closes attendance edits for paid months. Account deletion cascades to daily rates, attendance and payment records.
- Superadministrator role testing and specific-user viewing
- Implemented locally, not deployed
- Role testing: a superadministrator selects a preset role → the server creates a test identity isolated from the real account; ordinary writes for that role remain testable and record the real actor, method, and path
- Specific-user viewing: a superadministrator selects an account in user administration and enters a reason → a read-only session opens in a new tab while the original administrator tab stays unchanged
- Both database sessions and JWTs are limited to 30 minutes; during specific-user viewing the server blocks and records every non-read-only request before it can change account or business data
- Neither session can mint credentials, link identities, change authentication, authorize OAuth, or bypass checks with an admin key; explicit exit or expiry at either layer immediately invalidates the token
- The staff handbook opens at /admin/team?section=onboarding, with offboarding and sop sections for offboarding and development standards. Former /account/get-started, /account/offboarding, /account/sop and /dev/team links redirect to the new entry in the same language. Signed-out visitors see the workspace sign-in button → use the existing account registration, verification and account-choice flow → return to the original handbook section via next. Signed-in users can read the handbook and request employee access for their own account. Administrators review requests under Members and access. Computer setup uses one prompt for both the local environment and required development preview, with requests and progress in that step. Preview access still requires the real owner’s approval and connection verification; tickets belong only to the current account’s computer request. Remote desktop access uses UU Remote. Reading the handbook grants no employee or administrator permissions.
- Super administrators can copy a restricted collaborative document they own and have named as a contract or agreement template into a private contract draft. Drafts are visible only to super administrators. The assigned employee can read the archived Word file after publication. Role-preview accounts are excluded from new contract recipients. Account deletion cascades to employee access requests, contract drafts, private contracts, and revisions.
- Open administration → signed-out visitors go directly to sign-in in the same language, with the administration return address preserved and no intermediate access notice
- Complete sign-in → return to administration → administrators enter; signed-in users without administrator access see an access notice without another sign-in redirect
- Development preview enrollment
- Registered device domains cannot be requested again; replacement requires explicit retirement. The worker reloads after safe code updates and preserves checkpoints. Failures show their stage; owner approval and independent device keys remain required.
- No personal name is reserved: ruimin can apply too. Each name/device pair must be unique, with at most 10 requests per account. Invalid identifiers, duplicate pairs and request limits have separate errors; list refreshes do not clear submission errors.
- Sign in → pass the scoped enrollment ticket to local AI → generate and bind the device public key.
- Only the real owner can approve; role previews and other admins cannot. A separate worker credential processes only approved requests.
- After approval, temporary transport failures retry with backoff; permission or configuration conflicts require the owner. The device keeps waiting with its original key and automatically starts the existing cuberoot runner after receiving its profile, without another copied command.
- After enrollment, cuberoot uses the shared launcher to verify and stop this checkout’s old service, clear the development cache, and start the service and tunnel. Logs stay in the terminal; Ctrl+C or closing it ends the session. Only explicit --reuse reuses a session. This does not create another request or change device keys or approval.
- Only independent worker verification of HTTPS, page, all startup assets and API marks the preview available; device tickets cannot self-certify. Failed checks or evidence older than five minutes return to waiting. Approval and credential boundaries are unchanged.
- The tunnel can only forward its allocated port, with no server shell. The owner uses the existing revoke command to retire a computer; website account deletion does not replace tunnel revocation.

## 小程序能力与交接

### 中文

- 小程序原生能力与网页交接记录
- 小程序联系页现为无需登录的原生页面。抖音旧网页入口按实际路径映射到原生联系、协议、计时或工具页；不签发网页换票，未支持的路径与参数明确提示，不再静默丢弃。账号管理、其他登录方式和退出网站流程仍走原有受限网页入口，不修改身份绑定、认证或会话规则。本次仅本地实现。
- 微信和抖音小程序登录前的协议入口已改为原生离线页面，与网站共用协议全文；不请求会话换票，不改变同意、登录、绑定与注销规则。账号管理及邮箱之外的登录方式仍使用网站统一流程。本次仅本地构建，未部署或真机验收。
- 微信内置浏览器仍是网站入口。会员与订单页面仅在小程序标识或 SDK 环境查询确认后采用小程序购买限制；识别期间先等待。账号页共用同一判断，登录、绑定、回跳与会话流程不变。
- 每日训练入口（本地实现，未发布）：小程序「训练」复用已有登录门禁和一次性网页会话交接 → 学习中心 → 已绑定学员的每日任务与打卡。分享固定入口不会自动加入班级；服务端核对学员绑定、任务目标和当前班级关系后才展示同班排名。未完成真机验收。
- 原生账号安全页支持用户手动填写邮箱或大陆手机号、同意用途后发送验证码，再验证绑定；已有同类身份时走换绑接口，不先解绑。密码设置复用共享长度校验，修改已有密码要求当前密码并重复新密码。所有请求锁定加载时的会话，不自动重试写入；离页清除账号输入、验证码和密码。手动手机号验证码不调用抖音手机号授权能力。
- 原生解绑先确认，服务端保留最后一种登录方式保护，换号或离页后的响应不安装会话。退出仅清除本机小程序登录，不删除本地成绩、不退出网站及其他设备；存储失败不伪装退出成功。注销使用共享 primaryHandle，要求填写账号标识、已有密码及二次确认；沿用组织和会员合约限制。确认前换号或离页不提交，已确认请求完成后仅清除同一会话；失败不自动重试，离页清除密码，未调用真实账号删除进行验收。
- 我的页可按需原生查询已绑定登录方式及密码设置状态，仅携带当前会话请求身份列表；离页清空，换号或失效响应不展示。邮箱、手机号与 WCA 显示可识别标识，其他三方不向视图传递 OpenID 等内部标识；抖音多种身份合并显示一行。查询不执行绑定或解绑。
- 微信从「我的」打开空间、安全和外观时进入独立原生子页。微信导航栏提供标题与返回，回到首页时恢复底栏。空间和安全仍要求已登录，外观可直接打开。
- 我的页支持原生修改展示名，复用共享字符校验和账号资料接口；绑定 WCA 的账号仍使用认证姓名。保存前后核对原会话，离页或切换账号后的响应不得安装会话。保存结果无法确认时提示刷新核对，不自动重试写入。解绑、退出本机小程序和注销已有原生入口；账号安全入口与旧账号链接均转到原生页面，不再内嵌网站；未支持的链接参数明确提示。
- 原生邮箱验证码、邮箱密码或短信验证码取得的临时会话仅用于带 expectedUid 签发一次性登录码，不写入小程序登录状态、不自动绑定身份；离开页面清除验证码和登录码，过期停止展示与复制，离页后的请求响应不会回填或继续签发。抖音端不再提供第三方网页授权入口；已有第三方身份保留展示和解绑，网站仍支持原有授权。计时分享链接通过 App 内存传递项目和打乱，用户确认后才修改计时设置，不涉及账号换票。均为本地实现，邮件送达及真机流程尚未验收。
- 外接计时器：网页入口 → 原生连接页检查已有会话 → 未登录时复用“我的”登录并恢复设备连接页 → 用户启动蓝牙或麦克风 → 连接后切回计时页。桥接令牌只关联本次设备会话，不签发账号身份；麦克风权限不属于账号登录授权。本地源码已接入，尚未部署或完成真机验收。
- 小程序切换语言或外观会同步原生导航和页面；后台网页需要刷新时，使用已有会话重新申请一次性票据，不重放旧票据、不改变登录身份。偏好参数不包含账号凭据，分享时会移除。本地实现与自动检查不等于已发布或真机验收。
- 旧版小程序不支持透明背景偏好时，网页沿用外观与语言消息同步，不打开偏好中转页，避免反复重载与登录同步限流。支持协议 3 的新壳继续即时保存完整偏好；网站不改写用户背景选择，账号与票据校验保持不变。网站兼容修复与新版小程序发布、真机验收分别记录。
- 切换小程序导航或暂时离开时保留已有网页与滚动位置，不重复消费票据。返回时核对本机会话与偏好；仅身份或偏好变化才重新同步，退出后先清除网页会话。账号管理的返回按钮回到“我的”，普通 Web 仍回首页；计时导航只承载计时器，其他工具切到工具导航。本轮为本地实现与自动回归，尚未发布或真机验收。
- 点击微信工具首页的账号按钮 → 切换到原生「我的」标签，登录状态由该标签处理。
- 微信工具首页和计时页直接打开 → 后台同步登录状态 → 独立检查 IP 额度 → 验证已有账号会话 → 按账号检查签票额度
- 签发 90 秒一次性票据 → 网页用独立兑换额度原子核销 → 恢复同一账号；普通业务请求不占用同步额度
- 公开标签首页同步失败时可继续使用，无需点重试。需要前台交接的工具链接可重试并重新签票。已兑换成功时，重试仅重新保存已收到的会话。
- 达到额度 → 返回 429 和实际剩余等待秒数；停止本次同步，不以游客替代已登录账号
- 同步限流使用 60 秒滑动窗口：签票每个已验证账号 60 次，每个 IP 600 次；兑换每个 IP 单独 600 次。关注比赛读取另设每账号 120 次、每 IP 600 次，关注写入仍使用原有保护。限额由各 API 进程在内存中执行；部署状态与真机恢复证据单列，不把自动检查当作用户设备验收。
- 抖音工具版：教程、课程、班级任务及专项训练对全部用户下线，基础计时和公开比赛信息查询无需登录。原生入口和网页使用同一范围限制，旧训练链接不再打开。抖音容器标记仅控制产品内容，不是身份或权限凭据；账号登录、一次性网页会话票据、绑定、退出及蓝牙隐私授权仍沿用现有流程。

### Mini Program capabilities and handoffs

- Mini Program native capabilities and web handoffs
- Mini Program contact details now use a native page without sign-in. Legacy Douyin web entries map exact destinations to native contact, policy, timer or tools pages without a web-session ticket. Unsupported paths and options show an explicit message instead of being silently discarded. Account management, other sign-in methods and website sign-out retain their restricted web flows; identity linking, authentication and session rules are unchanged. Implemented locally only.
- The agreement entry before Mini Program sign-in now opens a native offline page using the same full policy as the website. It requests no session handoff and leaves consent, sign-in, linking and deletion rules unchanged. Account management and sign-in methods other than email still use the unified website flows. Built locally only, without deployment or device acceptance.
- The WeChat in-app browser is still a website entry. Membership and order pages apply Mini Program purchase restrictions only after an explicit marker or an SDK environment check confirms the container; checkout waits during detection. The account page uses the same check, with sign-in, linking, handoff and sessions unchanged.
- Daily training entry (local, not released): the Mini Program Training tab reuses the existing sign-in gate and one-time website session handoff → learning center → daily assignments for the linked learner. A shared room link does not enroll a learner; the server verifies account binding, assignment targets and current class membership before showing class rankings. Real-device acceptance is pending.
- Native account security accepts a manually entered email or mainland China phone number, sends a code after consent, and verifies it for linking. Existing credentials use replacement endpoints without unlinking first. Password changes use shared length validation, require the current password when already set, and repeat the new password. Requests remain bound to the loaded session and never retry writes automatically. Leaving clears identifiers, codes and passwords. Manual SMS verification does not invoke Douyin phone authorization.
- Native unlinking requires confirmation and retains the server guard against removing the last sign-in method; stale or hidden-page responses cannot install sessions. Sign-out clears only this Mini Program session, keeping local solves and website or other-device sessions; storage failure is not reported as success. Deletion uses shared primaryHandle, a matching identifier, an existing password and a second confirmation, preserving organization and membership-contract restrictions. Switching accounts or leaving before confirmation prevents submission; a completed confirmed deletion clears only the same session. Writes are not retried automatically and leaving clears passwords. No real account was deleted for verification.
- Me can load linked sign-in methods and password status natively on demand, using only the current session. Leaving clears the list; stale or switched-session responses are not displayed. Email, phone and WCA show recognizable handles; other providers do not pass internal identifiers such as OpenID into the view. Multiple Douyin identities appear as one row. Loading never links or unlinks identities.
- WeChat opens My space, Account & security, and Appearance as native detail pages. WeChat provides their title and Back control, and restores the tab bar on return. Space and security still require a session. Appearance is available signed out.
- Me supports native display-name editing using shared validation and the account profile endpoint; WCA-linked accounts retain their verified name. The original session is checked before and after saving; responses after leaving or switching accounts cannot install a session. Unconfirmed saves ask users to refresh rather than retrying writes automatically. Unlinking, local Mini Program sign-out and deletion have native entries; account security and legacy account links open native pages without embedding the website; unsupported link parameters are reported explicitly.
- The temporary session from native email-code, email-password or SMS verification is used only to issue a one-time sign-in code with expectedUid. It never replaces the Mini Program session or links an identity automatically. Leaving clears verification and sign-in codes; expiry stops display and copying, and late responses cannot refill the page or continue issuance. Douyin no longer offers third-party web authorization. Existing third-party identities remain visible and unlinkable; the website retains its authorization methods. Shared timer event and scramble options travel through App memory and change settings only after confirmation, without account handoff. Implemented locally; email delivery and device flows remain unverified.
- External timers: web entry → native setup checks the existing session → signed-out users go through Me and return to setup → the user starts Bluetooth or microphone input → return to the timer tab after connection. The relay token identifies only this device session and does not issue an account identity; microphone permission is separate from sign-in. Implemented locally, not deployed or verified on real devices.
- Mini Program language and appearance changes update native navigation and pages. When a background web page needs refreshing, it requests a new one-time ticket using the existing session, without replaying old tickets or changing identity. Preference parameters contain no account credentials and are removed from shares. Local implementation and automated checks do not imply release or real-device acceptance.
- When an older Mini Program cannot accept transparent background preferences, the website uses appearance and language messages without opening the preference adapter page, avoiding repeated reloads and sign-in throttling. Protocol 3 shells still save full preferences immediately. Saved background choices, account identity and ticket validation are unchanged. Website compatibility deployment, new Mini Program publication and physical-device acceptance are recorded separately.
- Switching Mini Program tabs or briefly leaving keeps the current document and scroll position without replaying tickets. On return, compare the native session and preferences; synchronize again only when either changes, and clear the website session after sign-out. Account management returns to Me, while the regular website returns home. The Timer tab only hosts the timer; other tools open in Tools. Locally implemented and regression-tested, not released or verified on a physical device.
- Tap the account button on WeChat Tools → open the native Me tab, which handles sign-in.
- Open the WeChat Tools home or Timer immediately → synchronize the signed-in session in the background → check the dedicated IP allowance → verify the existing account session → check the account ticket allowance
- Issue a 90-second single-use ticket → redeem atomically under a separate allowance → restore the same account; ordinary business requests do not consume synchronization allowances
- Public tab pages remain usable if synchronization fails. Tool links requiring a foreground handoff can request a fresh ticket on retry. After a successful exchange, Retry saves the session already received.
- Allowance exhausted → return 429 and the actual remaining wait in seconds; stop synchronization without substituting a guest for the signed-in account
- Synchronization uses a rolling 60-second window: 60 ticket requests per verified account and 600 per IP; redemption has a separate 600-per-IP allowance. Reading followed competitions uses separate limits of 120 per account and 600 per IP, while follow writes retain their existing protection. Each API process enforces these limits in memory. Deployment and physical-device recovery are recorded separately; automated checks are not device acceptance.
- Douyin tools: tutorials, courses, class assignments and specialized training are unavailable to all users. Basic timing and public competition information require no sign-in. Native and web entry points share the same scope, including old training links. The Douyin container marker selects product content, not identity or permissions; sign-in, one-time web-session tickets, linking, sign-out and Bluetooth privacy authorization retain their existing flows.

## 会员与付款归属

### 中文

- 会员、付款与账号归属
- 微信小程序账号页提供佣金提现入口。绑定和确认收款时，服务端核对微信身份与当前 CubeRoot 账号；未完结的微信转账会阻止清除对应的收款资料快照。源码中的保护不代表真实转账和注销流程已完成验收。
- 公开署名与会员回跳
- 能登记 WCA 师生关系或已有学生的账号，在自己的学生名单设置教师署名。保存时核对当前会话与提交账号，只更新关系中显示的姓名与机构偏好。
- 功能要求有效会员 → 保留原站内地址及有效会员条件 → 未登录时先登录，再进入会员页
- 付款返回 → 同一账号向服务端查询会员状态 → 满足原条件才返回；临时记录两小时过期，换号不沿用旧账号记录
- 微信自动续费与账号归属
- H5 纯签约：当前登录账号确认方案、价格与条款 → 服务端锁定账号归属并记录同意 → 前往微信 HTTPS 签约页
- 浏览器返回不证明签约或付款 → 服务端核验合约，再通过验签查单核对商户、订单、金额和账号归属 → 幂等发放权益
- 开放签约须满足对应渠道批准、商户模板和上线开关；H5 纯签约另需 H5 批准，首付并签约须启用对应 NATIVE 或 MWEB 渠道及合约同步、扣款开关。源码已实现，部署成功不等于真实商户闭环验收通过。
- 企业续费方案仅向已认证企业的有效负责人或管理员开放，服务端在展示方案、签约和创建首付订单时核验。
- 网站首付并签约
- 已登录账号明确同意当前价格与条款版本 → 服务端锁定当前账号，保存合约归属与首期订单；重试复用同一订单，不新增首期扣款
- 电脑显示微信付款二维码，手机打开核验过的微信 HTTPS 收银台 → 返回后仍由同一账号查单；换号或退出清除订单、同意状态和旧轮询，不接纳迟到结果
- 付款和签约分别确认 → 服务端验签查单并核对商户、金额及订单归属后发放已付款权益；续费还须合约有效且完成核验，回跳不能证明成功，首付未确认前不发起周期扣款
- 此流程不把付款人的微信身份绑定为 CubeRoot 登录方式；权益归属于创建订单时的账号。已安装客户端仍遵守各自商店与发行渠道的付款限制。
- 首笔订单未付款时可申请关单，等微信确认后便可重新购买。已签约的方案通过微信解除扣款授权，已付款权益保留至服务期结束。
- Android 发行渠道与付款账号
- 原生壳报告发行渠道 → Google Play 版只启用 Google 购买与恢复同步；直接下载 APK 版使用网页付款。渠道读取失败时不开放网页付款，两个版本仍共用原登录与会话流程
- 直接下载版网页付款 → 仅接收可信来源和对应内嵌页面的请求 → 核对网页目标 UID 与 App 当前账号；原生端在打开前和返回后再次核对安全存储中的账号，换号或退出时停止
- 系统浏览器打开本站中转页，再进入允许的支付宝或微信 HTTPS 收银台；收银台链接通过网址片段传递，CubeRoot 登录令牌不进入网址
- 返回 App 只表示浏览器已返回，不表示付款成功 → 保持同一账号并向服务端查单确认；换号会停止旧订单轮询，不能凭回跳授予会员或转移订单归属
- 此处记录源码中的渠道与账号边界；签名安装包、渠道发布、商户配置及真机付款验收须分别确认。付款渠道不新增登录方式，也不改变账号绑定、合并或注销规则。
- 私测签约仅允许服务器指定账号在有效期内访问，仍须同账号微信验证与明确同意；默认只签约及取消，不扣款。首期真实扣款另需开关，私测不申请第二期。私测预览可由指定账号登录后现场签发短期票据，其他账号拒绝；入口不开放公开套餐，也不绕过正式版发布门槛。
- 会员签约的账号校验
- 网站登录 → 选择套餐 → 生成有效期 10 分钟、绑定账号及套餐的签约票据；票据不能作为登录会话
- 微信小程序打开链接 → 复用“我的”登录并返回签约页 → 服务器核对同一账号；过期或账号不符则重新从网站进入
- 明确同意价格与协议 → 微信登录 code 再次核对 UnionID 所属账号 → 服务器生成官方签约参数；切换账号或离开页面后不使用迟到响应
- 进入微信官方签约页 → 返回后向服务器查询 → 仅已验证到账授予会员，客户端跳转成功不能开通权益
- 此流程不创建第二套账号，不自动绑定或合并账号；原 WebView 会员销售限制保留，抖音构建不包含签约页。接口和页面已实现，仍须微信正式版本发布及真实签约、扣款和取消验收后开放。
- iOS 或 Mac App Store 版购买与恢复 → 原生应用核对当前账号与发起时的账号 → 服务端验证 Apple 签名交易及归属 → 原生应用完成交易
- Google Play 购买：App 与网页当前 UID 一致 → 服务端创建随机混淆账号标识 → 原生商店购买 → 服务端向 Google 查询当前状态、核对归属后保存权益并确认购买
- 恢复与续费沿用原购买归属；主动确认的账号合并在同一事务迁移所有 Google 标识，不通过恢复购买转绑
- 注销前到 Google Play 取消续费；注销时清空购买标识的账号归属，保留交易凭据，禁止新账号认领；不影响其他渠道独立会员权益
- Google Play 接入尚待商家与商品配置、服务账号授权、生产部署和内部测试真实购买验收；源码接线不是支付已开通。

### Membership and payment ownership

- Membership, payments and account ownership
- The WeChat Mini Program account page links to commission payouts. When binding or confirming a payout, the server checks the WeChat identity against the signed-in CubeRoot account. An unresolved WeChat transfer prevents its recipient snapshot from being cleared. These source protections do not establish real-transfer or account-deletion acceptance.
- Public attribution and membership return
- Accounts that can add WCA teacher–student relations or already have students can edit their teacher signature from their own roster. Saving checks the current session and expected account and updates only the name and organization display preferences for those relations.
- A feature requires active membership → retain the original product URL and active-membership requirement → sign in if needed, then open membership
- Return from payment → the same account queries membership status on the server → return only after the original requirement is met; temporary records expire after two hours and are not reused by another account
- WeChat renewal and account ownership
- H5 signing alone: the signed-in account confirms the plan, price and terms → the server reserves account ownership and records consent → continue to the WeChat HTTPS enrollment page
- Returning in the browser proves neither enrollment nor payment → the server verifies the contract, then checks signed payment results against the merchant, order, amount and account ownership → grant benefits idempotently
- Enrollment requires channel approval, approved merchant templates and the release switch. H5 signing alone also requires H5 approval; payment with enrollment requires the relevant NATIVE or MWEB channel plus contract synchronization and debit switches. Implemented in source; successful deployment does not prove real-merchant end-to-end acceptance.
- Enterprise renewal plans require an active owner or administrator of a verified enterprise; the server checks eligibility when listing plans, enrolling and creating the first-payment order.
- Website payment with enrollment
- The signed-in account explicitly accepts the current price and terms version → the server locks the current account and saves contract ownership and the first-cycle order; retries reuse that order without creating another first payment
- Desktop shows a WeChat payment QR code; mobile opens a validated WeChat HTTPS cashier → the same account queries the order on return. Account changes or sign-out clear the order, consent and old polling, and discard late results
- Confirm payment and enrollment separately → the server grants paid benefits only after a signed query matches the merchant, amount and order owner. Renewal also requires a verified active contract; a return does not prove success, and recurring debits cannot start before the first payment is confirmed
- This flow does not bind the payer’s WeChat identity as a CubeRoot sign-in method; benefits belong to the account that created the order. Installed clients retain their store and distribution-channel payment restrictions.
- An unpaid first order can be submitted for closure. A new purchase can start once WeChat confirms it. An active authorization is revoked through WeChat, and paid benefits remain through the end of the service period.
- Android distribution channels and payment accounts
- The native shell reports its distribution channel → the Google Play build enables Google purchases and restore synchronization; the direct-download APK uses website checkout. A failed channel lookup does not enable website checkout. Both builds retain the same sign-in and session flow
- Website checkout in the direct build → accept only requests from the trusted origin and matching embedded frame → match the requested website UID to the current App account. Before opening and after returning, the native handler rechecks the securely stored account; switching accounts or signing out stops the handoff
- The system browser opens the site checkout relay, then an allowed Alipay or WeChat HTTPS cashier. The cashier link is carried in the URL fragment; CubeRoot sign-in tokens never enter the URL
- Returning to the App means only that the browser returned, not that payment succeeded → keep the same account and query the server for order status. Account changes stop the old order polling; a return cannot grant membership or transfer order ownership
- These are source-level channel and account boundaries. Signed builds, channel releases, merchant setup and real-device payment acceptance require separate confirmation. Payment channels add no sign-in method and do not change identity linking, merging or account deletion rules.
- Private acceptance admits only the server-designated account before expiry and still requires same-account WeChat verification and explicit consent. It defaults to signing and cancellation without debits. A real first payment requires a separate switch; no second cycle is requested. The designated signed-in account can obtain a short-lived ticket in the preview; other accounts are rejected. Private access does not open public plans or bypass the production-release gate.
- Account checks for membership authorization
- Website sign-in → select a plan → create a 10-minute authorization ticket bound to the account and plan; it cannot be used as a sign-in session
- Open the link in the WeChat Mini Program → reuse Me sign-in and return to authorization → the server checks the same account; expired or mismatched links must be reopened from the website
- Explicitly accept the price and agreement → a fresh WeChat login code verifies the UnionID account → the server generates official signing parameters; late responses are discarded after switching accounts or leaving
- Open the official WeChat authorization page → query the server on return → grant benefits only for verified payment, never for successful client navigation
- This flow creates no separate account system and does not link or merge accounts automatically. Existing WebView membership restrictions remain; the Douyin build excludes this page. APIs and pages are implemented, but public access requires the WeChat production release and real authorization, debit and cancellation acceptance.
- Purchase or restore in the iOS or Mac App Store app → the app checks that the initiating account is still signed in → the server verifies the signed Apple transaction and its ownership → the app finishes the transaction
- Google Play purchase: match the current App and website UID → server creates a random obfuscated account identifier → native store purchase → server queries Google, verifies ownership, persists benefits and acknowledges the purchase
- Restores and renewals retain purchase ownership; a confirmed account merge moves all Google identifiers in the same transaction, never by restoring to another account
- Cancel renewal in Google Play before deletion; deletion clears account ownership while retaining transaction evidence and prevents another account from claiming it. Other channels retain their independent membership grants
- Google Play integration still needs merchant and product configuration, service-account authorization, deployment and real internal-track purchase acceptance. Source wiring does not mean payments are enabled.

## AI 问答与账号数据

### 中文

- AI 问答、附件与监控
- Agent 赛事查询读取公开赛程和 WCA 报名状态。查询“我上次参加的比赛”时，服务端用当前账号已验证的 WCA ID 查正式赛果。打开官方报名页由用户完成，Agent 不提交报名。
- 回答朗读：音色查询和合成沿用当前会话与真实 WCA 绑定校验；服务端只合成本人已完成且文本匹配的回答，按模型校验音色。音频私有且禁止缓存，内存缓存按账号隔离，断开连接取消上游合成。音色与语速偏好仅保存在本机，不新增身份或授权；处理过程的单行展示也不改变任务权限。生产可用性与真实语音验收另行确认。
- 游客 Agent 续程：文字草稿在当前标签页保存两小时；普通登录只恢复草稿，只有“登录并发送”或“绑定 WCA 并发送”才记录发送意图。文字预选问题使用同一发送入口。需要图片的问题先完成账号验证，返回后选图发送。登录流程完成后返回原页面与位置并展开对话，仍须绑定 WCA；未绑定时保留问题。返回取消登录或编辑内容取消旧发送意图；回调核对账号与站内目的地，恢复前先核销自动发送标记，刷新不自动重发，发送失败保留文字供重试。图片和引用不进入这条续程，跨浏览器或清除存储无法恢复。已完成本地模拟登录与模型端点验证；真实第三方登录待验收。
- 持久聊天：提交、读取、停止和恢复均校验当前账号及会话归属；后台每次执行重新确认账号与 WCA 绑定，再处理额度和模型调用。刷新或断网不会撤销已接收的任务，停止会暂停当前任务及队列，恢复沿用同一消息。执行中补充按顺序应用；已成功的工具结果仅在同一任务及有效期内复用，检查点不返回浏览器。消息、引用和检查点按账号私有保存，闲置 30 天清理，注销通过外键级联删除。换号会卸载旧界面并丢弃迟到响应，不会把上一账号的记录显示给新账号。
- 会话记忆：摘录保存在原有私有上下文中，不返回浏览器或公开分享，不接受客户端自带的记忆图。恢复时校验账号、会话及成功父请求，最多沿当前分支读取五轮，不混入重新生成的旁支。摘录保留发言角色与省略标记，复用现有凭据脱敏；它们不是已验证事实或新增授权。复制记忆沿用原快照的 30 天到期时间，继续对话不会续期；数据库清理和故障补写均清除过期上下文，注销后补写不会重建已删除的聊天。
- AI 服务选项根据服务端配置公开服务名称。当前源码按配置选择默认服务，模型额度耗尽时可回退到其他已配置服务。发送与恢复仍校验当前会话、真实 WCA 绑定及相关内容归属，再处理模型调用与额度。OpenAI 请求经服务端签名转发，供应商密钥保存在服务端。
- 从计时复盘打开 Agent：已绑定 WCA 的账号可把选中一局的时间、步数和阶段摘要放入本人新对话的可编辑草稿。原回放保持打开，只有按发送才提交草稿；原始动作、打乱和其他局的记录不随草稿发送。换号后草稿不会出现在另一个账号的工作区。
- 站内问答读取公开索引或页面 → 服务端为固定自有内容域名签发 60 秒、绑定完整路径与查询串的服务凭证 → 网关校验后读取。服务凭证不发给浏览器或模型，不签发账号会话；私人内容仍须各自授权。此接入仅本地实现，未部署。
- 问答的自动、快速与深入思考模式只改变回答策略和时限，浏览器仅保存模式偏好，不授予账号权限。旧接口返回参数校验错误时，前端依次移除思考、新会话或时区字段做有限兼容重试，保留原认证头和取消信号，不丢弃本轮问题或图片；参数拒绝发生在资格和额度检查之前。发送前按实际 JSON 字节裁剪较早的完整历史，仍超限则明确报错。账号或 WCA 绑定变化仍清空当前界面并取消客户端请求；已接收的持久任务由后台重新核验资格。
- 通用聊天与联网查询：普通问答、写作和翻译沿用同一有效会话、实时 WCA 绑定、额度和监控门槛。模型按原用户与助手角色接收有限历史；历史、附件和网页内容不能授权私有数据访问或账号写入。联网工具只提交独立的公开搜索关键词，不直接转发完整历史或图片；额外拦截已识别的身份、凭据与敏感格式，但不能保证识别所有敏感内容。外部引用仅来自通过校验的来源元数据，正文里的任意链接不会直接变成可点击引用，外链不携带本站认证头。
- 图片问答：浏览器压缩后先保存为当前账号的私有附件，再随问题发送附件引用。服务端校验有效会话、当前 WCA 绑定和附件归属后，才记录请求、预留额度或调用模型；读取和删除附件同样核对本人身份。图片不进入公开图库或知识库。新对话、退出和换号清空当前附件草稿并取消未完成处理，不删除已保存的历史附件，也不允许迟到回包恢复上一账号内容。删除附件先标记为不可读取；注销账号会连同已软删除记录物理清除图片。
- AI 聊天监控：通过实时身份校验后先持久记录，再预留额度和调用模型；记录不可用时不进入付费调用。长问答、思考模式和搜索用量沿用同一私有记录，费用为估算；完成日志按字节限制结果元数据和检索明细，不保存图片或完整对话历史。费用汇总和服务商余额沿用管理员鉴权接口，密钥只保留在服务端，响应禁止缓存。评价和页面点击只允许本人最近 30 天的问答，管理员读取与复核留审计。正文和复核备注保留 30 天、个人明细 90 天、无身份日汇总两年；注销删除个人记录，重试日志不能恢复已删除数据。
- 聊天追问会在有限历史中保留当前会话已显示的表格、图表和经校验的来源链接，用于识别“第二位选手”等指代；历史仍以助手角色发送，不作为新事实或授权，超出长度的内容明确标记省略。会话及置顶记录按账号隔离；切换账号会清空独立聊天状态或重新挂载对应账号的工作区，并取消旧请求。服务端仍核对当前登录、真实 WCA 绑定和图片所有权，再处理额度与模型调用；不新增账号字段、登录票据或访问权限。
- 公式卡片沿用聊天的登录、WCA 绑定和额度校验；卡片格式协商不授予权限。服务端核验账号、会话和成功父请求后才恢复未过期的已核验上下文；浏览器计时仅写入本人已完成请求，与服务端指标分开保存。小程序会话按账号保存，切换账号或离页后丢弃旧响应；响应头只提供请求编号，不安装会话。卡片内切换保留当前选择，公开分享须确认并生成独立版本，旧链接保留旧快照；PDF 本地生成，不创建公开分享。开发模式可单独指定问答 API，认证头仅发送到该配置来源的问答路径，登录和其他接口仍使用原地址；生产环境忽略此开发配置。
- 助手只在用户明确询问自己的公式复习时读取当前已绑定 WCA ID 的账号记录。工具参数不能指定账号，也不会把复习信息传给联网搜索。单局复测的用时由用户自行填入，暂存于打开的复盘视图。
- 来源与维护
- 此页只解释流程，不执行登录、绑定、合并或注销。实现事实源：AuthPanel、account_auth、account_merge、account_delete、InstalledAuthClient 与小程序 auth；发布状态以路线图为准。
- 维护约定：修改账号流程时同步更新此图。源码指纹守卫会检查是否完成文档复核；纯重构须记录流程不变的原因。通过检查不等于已部署或真机验收。
- Apple 内购验收可仅启用沙盒。原生测试包确认 Apple 沙盒环境，服务端核对登录账号及测试白名单，收到沙盒签名交易后才同步权益。购买和恢复均绑定发起时的 CubeRoot 账号；网页旧订阅在管理页按需查询。

### Assistant and account data

- AI answers, attachments and monitoring
- Agent competition queries read public schedules and WCA registration status. For “the last competition I attended”, the server looks up official results using the current account’s verified WCA ID. The user opens the official registration page to complete entry.
- Answer read-aloud: voice discovery and synthesis reuse the current-session and canonical WCA-link checks. The server only synthesizes matching completed answers owned by the caller and validates voices against the model. Audio is private and not HTTP-cacheable; in-memory caches are account-scoped, and disconnecting cancels upstream synthesis. Voice and speed preferences stay on this device and grant no identity or access. Single-line activity display does not change task permissions. Production availability and real speech acceptance are verified separately.
- Guest Agent continuation: text drafts stay in the initiating tab for two hours. Ordinary sign-in restores a draft only; only Sign in and send or Link WCA and send records send intent. Suggested text questions use the same send action. Image questions require account verification before choosing and sending a photo. Completed sign-in returns to the original page and position and opens the conversation. WCA linking is still required; unlinked accounts keep the question. Returning from cancelled sign-in or editing disarms the previous send intent. Completion checks the account and local destination, and claims the send intent before dispatch, so refreshing does not automatically resend. Failed sends retain text for retry. Images and quotes are excluded; changing browsers or clearing storage cannot restore the draft. Validated locally with mocked authentication and model endpoints; real third-party sign-in acceptance remains pending.
- Durable chat: submission, reads, stop and resume verify the current account and conversation ownership. Each worker execution rechecks the account and WCA link before quota and model work. Refreshing or disconnecting does not cancel accepted tasks. Stop pauses the task and queue; resume continues the same message. Updates apply in order. Successful tool results are reused only within the same task and validity period; checkpoints are never returned to the browser. Messages, quotes and checkpoints are private to the account, expire after 30 idle days and cascade on account deletion. Switching accounts unmounts the old view and discards late responses without exposing its records to the new account.
- Conversation memory: excerpts stay in the existing private context, are not returned to the browser or public shares, and cannot be supplied as a client memory graph. Restoration checks the account, conversation and successful parent request, following at most five rounds on the current branch without sibling regenerations. Excerpts retain speaker roles and omission markers and reuse credential redaction; they are neither verified facts nor new authorization. Copies retain the original snapshot’s 30-day expiry, which further messages do not renew. Database cleanup and recovery replay remove expired context; replay cannot recreate chats after account deletion.
- Public AI provider discovery lists names from server configuration. The current source defaults to a configured provider and can fall back to another configured provider when model quota is exhausted. Sending and resuming still validate the current session, canonical WCA link and ownership before quota and model work. The server signs and relays OpenAI requests and keeps provider credentials server-side.
- Opening Agent from a timer replay: the current WCA-linked account can put the selected solve’s time, turn count and stage summary in an editable draft in its own workspace. The replay stays open. The draft is sent only when the user sends it. Raw turns, the scramble and other solves are omitted. The draft does not appear in another account’s workspace.
- Assistant reads public index/pages → the server signs a 60-second proof for the fixed self-hosted content origin and exact path/query → the gateway verifies it before reading. Proofs never reach the browser or model and create no account session; private content still requires its own authorization. This integration is local only, not deployed.
- Auto, quick and deep modes change response strategy and deadlines only. The browser stores the mode preference without granting account access. On an input-validation rejection, bounded compatibility retries remove thinking, conversation or time-zone fields while retaining authentication headers, cancellation and the current question and images. Input rejection precedes eligibility and quota checks. The client removes older whole history messages to fit the actual JSON byte budget, or reports an explicit size error. Account or WCA-link changes clear the current view and cancel client requests; accepted durable tasks recheck eligibility in the worker.
- General chat and web lookup retain the same valid-session, current-WCA-link, quota and monitoring checks for ordinary questions, writing and translation. The model receives bounded history with the original user and assistant roles; history, attachments and web content cannot authorize private-data access or account writes. Web search receives separate public keywords rather than full history or images. Recognized identities, credentials and sensitive formats are additionally blocked, but detection is not guaranteed for every sensitive detail. External citations come only from validated source metadata; arbitrary prose links are not promoted to clickable citations, and external links receive no site authentication headers.
- Image questions: the browser compresses images, saves them as private attachments of the current account, then sends attachment references with the question. The server verifies the session, current WCA link and attachment ownership before recording a request, reserving quota or calling a model. Reading and deleting attachments also require their owner. Images never enter public galleries or the knowledge index. New conversations, sign-out and account changes clear attachment drafts and cancel pending processing without deleting saved historical attachments or allowing late responses to restore another account’s content. Deleting an attachment makes it unreadable; account deletion physically removes its image data, including soft-deleted records.
- AI monitoring records admission after current identity checks and before quota or paid model work. If recording is unavailable, no paid call is started. Longer questions and answers, thinking mode and search usage remain in the same private records; costs are estimates. Completion journals bound result metadata and retrieval details by bytes without storing images or full conversation history. Cost summaries and provider balances use the existing administrator authorization; keys stay server-side and responses are not cacheable. Feedback and destination clicks require ownership of a chat from the last 30 days. Admin reads and reviews are audited. Text and notes: 30 days; individual records: 90 days; anonymous daily totals: two years. Account deletion removes individual records, and replay cannot recreate deleted data.
- Follow-ups retain already-displayed tables, charts and validated source links from the current conversation in bounded history so references such as the second competitor can be resolved. History remains assistant-role context, not new evidence or authorization; omitted content is explicitly marked. Conversations and pinned records remain owner-scoped. Switching accounts clears standalone chat state or remounts the owner-specific workspace and cancels old requests. The server still verifies the current session, canonical WCA link and image ownership before quota and model work. No account fields, sign-in credentials or access privileges are added.
- Formula cards retain chat session, WCA-link and quota checks; format negotiation grants no privileges. The server restores unexpired verified context only after matching the account, conversation and successful parent request. Browser timing is recorded only for the owner’s completed request, separately from server measurements. Mini Program conversations are account-scoped, and responses are discarded after account changes or navigation; response headers supply request IDs without installing sessions. In-card changes retain the current selection. Confirmed public sharing creates independent versions while old links retain their snapshots; local PDF export creates no public share. Development can configure a separate assistant API: authentication headers are sent only to that configured origin and assistant path, while sign-in and other APIs keep their existing destinations. Production ignores this development setting.
- The assistant reads synced reviews only for the current linked WCA account when the visitor explicitly asks about their own practice. Tool arguments cannot select an account, and review details are not sent to web search. User-entered retest times stay in the open replay view.
- Sources and maintenance
- Documentation only: no sign-in, linking, merging, or deletion. Source: AuthPanel, account_auth, account_merge, account_delete, InstalledAuthClient, and Mini Program auth. Release evidence remains in the roadmap.
- Maintenance: update this diagram when account flows change. A source-fingerprint guard requires documentation review; refactors must explain why flows remain unchanged. Passing does not prove deployment or device acceptance.
- Apple purchase acceptance can run in sandbox-only mode. The native test build checks the Apple sandbox environment, and the server checks the signed-in CubeRoot account and test allowlist before accepting signed sandbox transactions. Purchases and restores stay bound to the initiating account. Existing website subscriptions are queried on request.

## 历史验收

### 中文

- 历史核对与待验收事项
- 源码核对：2026-09-21。「源码已实现」不等于所有平台真人测试或商店发布完成；「目标方案」尚未接入。此页不执行账号操作。
- 邮箱发送状态与账号事务已通过隔离数据库验证；短信发送受理状态、手机号账号操作及合并码核销完成聚焦本地检查。短信与合并仍待隔离数据库验证，短信另待真实服务商和设备验收；本轮均未部署。
- 还需要补什么？
- 微信手机号实时授权已本地接入，仍须后端和网站部署、新版小程序上传、后台能力及隐私声明核验，以及授权成功/拒绝/旧号绑定的真机验收。Apple IAP 已有本地接线，商店配置、沙盒及正式环境验收仍未完成；各平台真人登录回跳、绑定、合并、退出和注销矩阵须分别验收。不能把这张说明图当成功能完成清单。

### Historical acceptance

- Review history and pending acceptance
- Source reviewed: 2026-09-21. Implemented in source does not mean real-account testing or store release is complete on every platform. Proposals are not implemented. This page performs no account actions.
- Email delivery state and account transactions passed isolated database checks. SMS provider acceptance, phone account actions, and merge-code consumption passed focused local checks. SMS and merging still need isolated database checks; SMS also needs real-provider and device acceptance. None of these changes are deployed.
- What remains to be done?
- WeChat real-time phone authorization is locally integrated. Backend and website deployment, a new Mini Program upload, platform capability and privacy checks, and real-device authorization/decline/existing-account linking acceptance are still required. Apple IAP has local wiring; store configuration, sandbox and production acceptance are incomplete. Real-account handoff, linking, merging, sign-out and deletion need per-platform acceptance. This diagram is not a completion checklist.

## 迁移前的源码复核记录

复核指纹 c7875f2adaf7a798b4181648995752bf41642c7fb44b03ba68f7f85eccd5ed5b。

Reviewed authenticated site settings reads and writes, session proxy paths, and settings transfer during account merge. They use the existing session and do not introduce a sign-in or verification step. Reviewed WeChat My space presentation and native session handoff, silent Tools and Timer ticket exchanges, and the removed payout shortcut. Reviewed the separate competition results proof, its seven-day lifetime, the distinct-competition limits across source IPs, and compatibility until existing v2 proofs expire. In combined protection mode, results keep global verification and other pages retain their configured regional handling. Reviewed the combined homepage notice row. The banner editor still uses the existing administrator checks and entry point, and the featured notices remain public homepage content. Reviewed the homepage shortcut color effect. Its passive scroll and resize listeners only set color progress CSS properties on the grid, leaving the account entry, onboarding, and authorization unchanged. Reviewed the homepage record highlights and pinned reconstruction layout against the account flows. The welcome tour trigger and sign-in and account entry points are unchanged. Competition shortcuts remain scoped to the signed-in user and loaded follow state. Homepage pin controls require administrator edit mode and the write route retains its administrator check. The database constraint only limits the reconstruction pin collection. Reviewed Agent follow-up state and composer changes. Scenario edits persist in the existing conversation context. Model and mode controls use the existing submission handler, and the worker authorizes the conversation owner before passing their WCA ID to the answer engine. Reviewed assistant queue submission, Markdown rendering and public-rule warmup. The chat checks the signed-in WCA-linked account before sending, scopes queue updates to the current user, and the worker rechecks account eligibility before answering. Only public regulation text is warmed. Reviewed the shared iOS and Mac App Store purchase and restore handler. The host matches the active account to the initiating UID and finishes a StoreKit transaction only after server verification. Reviewed assistant follow-ups using the active conversation and public attendance records. Existing session, WCA binding and account-scoped history checks still apply. Reviewed public teacher signatures and strict membership continuation. Profile updates require the current session, matching expectedUid, one validated profile field, and a live WCA-linked account; signatures affect public attribution only. Membership return destinations remain same-origin product paths, tab-local and uid-bound with a two-hour expiry; requireActive survives payment redirects and requires server-confirmed active membership. LandingSearch only reorders the public team badge. Sign-in, binding, merging, deletion and session installation remain unchanged; browser/device and real-payment acceptance are separate. Reviewed Mini Program records compatibility: the old allowlisted key resolves to the canonical same-origin results tab, reusing the existing session-handoff rules and publicPageSharePath validation; directory search aliases do not install sessions or change authentication destinations. Reviewed the release changes: schema additions hold career application fields and per-document sharing roles, without altering account/session tables; The earlier release added a shop link and updated the architecture link and retired-route handling. Sign-in, identity binding, merging, deletion, session installation and onboarding behavior are unchanged. Retired public URLs now use config rewrites instead of Proxy rewrites to avoid self-hosted TLS self-proxy failures; they still bypass language redirects and resolve to the root 404. Retired-route handling does not change authentication routes, sessions or permissions. Reviewed the shop preview restriction: LandingClient and Platform hide shop links from non-admins; Proxy verifies the server-written page-session cookie with the existing auth/me endpoint before any shop HTML or RSC response, including locale and file-like paths. Only server-confirmed isAdmin grants access; missing, expired, malformed or unavailable verification returns 404 with private/no-store and noindex. ShopShell also hides the open shop on logout or role preview. Added the shop gate to this source inventory and documented the bilingual request flow. Login, identity linking, merging, deletion, cookie issuance and ordinary public-page delivery remain unchanged. Reviewed the release navigation and analytics changes against their owning sources. Validated entry provenance now uses history.state and tab-local one-time handoffs, removes legacy URL provenance, and preserves business next targets. Default analytics includes anonymous and authenticated visits without creating consent records; existing-token-only sending, identity queue isolation, DNT/GPC exclusions, 30-day expiry and aggregate-only admin reports are documented in both languages. Added these navigation and analytics identity boundaries to the source inventory. Timer clock forwarding and dialog motion do not change sign-in, linking, merging, deletion or session installation. Reviewed competition inbox subscriptions: preferences are session-owned with app_users ON DELETE CASCADE and registered in the deletion inventory; merged source accounts are excluded from competition and record dispatch. Added the bilingual deletion-flow note. Sign-in, identity linking, sessions and native push authorization are unchanged. Reviewed competition push API: explicit opt-in defaults off, version 2 device capability gates competition delivery, capability changes reset bound_at to prevent replay, and existing device secrets/session ownership and cascading deletion remain unchanged. Added the bilingual capability/consent note; native navigation ships separately. Reviewed Android/iOS version 2 notification adapters and the shared navigation queue: payloads carry only public destinations and recipient routing IDs, wait for restored auth, discard signed-out/foreign-account taps, deduplicate cold/warm callbacks and defer during active attempts. The Tools surface retains the canonical website/account bridge; no login ticket or long-lived credential is introduced into notification URLs. Updated bilingual push and logout flows and added the new destination/isolation sources to the guard. Reviewed the push acceptance fixture: a separate entry uses ephemeral accounts and memory-only device credentials, never production auth, Keychain or WebSurface. The production lifecycle and notification listener now share one tracked RecordPush plugin proxy; consent, payload and account rules are unchanged. Fixture delivery is disabled; native registration can contact vendors only after an explicit test action in a debug/sandbox host. Reviewed the forum and skeleton updates since the push-acceptance review: LandingClient only replaces loading placeholders with the shared shimmer skeleton, and entry-navigation adds the public forum filter to its bounded query allowlist. Same-origin path validation, excluded auth/API routes, session handoff and uid binding are unchanged; no account lifecycle diagram nodes change. Reviewed homepage resilience: public visibility and order are prerendered from validated public API data and refreshed without blocking the page. The snapshot contains no session or personal data; visitor link visibility remains distinct from page authorization. The existing user-bound onboarding check, account links and guide-completion write are unchanged. Personal data still uses the current account; sign-in, linking, merging, deletion and session installation are unchanged. Reviewed production prerender isolation: the existing guide query, user-bound completion check, replay and completion write move together into a local Suspense boundary. Their behavior and personal-loading gate are preserved; only the surrounding public navigation remains server-rendered. Reviewed the proxy matcher exclusion for /_origin/_next/static: this contains only generated public assets, mapped to the self-hosted static directory; authentication routes and session handling remain unchanged. Reviewed PasswordInput: Eye now denotes show and EyeOff denotes hide, matching the existing bilingual action labels; controlled/uncontrolled visibility, input type, value, Enter submission and authentication requests are unchanged. Mobile settings only rearranges navigation into an icon row while retaining accessible labels and existing account forms. Onboarding reuses the workspace checklist and documents ~/Developer setup; staff authorization, SSH approval, preview enrollment, sign-in, binding, merging, deletion and session installation remain unchanged, so their flow nodes are preserved. Reviewed preview enrollment: ruimin now follows the same identifier validation as other owners; duplicate owner/device pairs and the ten-request account limit remain enforced with distinct errors. The UI separates refresh failures from persistent submission errors. Personal-session requirements, independent device keys, real-owner approval and worker-only provisioning/verification are unchanged. Reviewed worker recovery and legacy device retirement: enrollment rejects registered hosts, worker updates before running, preserves unknown commits, and reports only allowlisted failure stages through existing events. Owner approval and device-key binding remain required; old MacBook Pro FRP routing is retired by explicit owner request with port reserved. Reviewed deployment recovery: a later successful job can satisfy a failed checkpoint only if it descends from that checkpoint and leaves all device artifacts unchanged. This changes retry bookkeeping, not approvals, identity or device credentials. Reviewed the Nov 9 admin changes: billing remains under the existing requireAdminOrApiKey middleware with private/no-store responses, provider keys stay server-side, and only validated balance fields and aggregated costs are returned. Added this boundary to the bilingual AI-monitoring note. The product-analytics change only rewrites the administrator aggregate query; collection, identity isolation and retention are unchanged. Workspace navigation labels and its keyed fade wrapper, plus removed admin intro text, do not change sign-in, role checks, linking, merging, deletion or return paths. Reviewed subsequent native viewport geometry, administrator destination layout, workspace links and release-manager presentation against their owning sources. These changes retain current auth/role gates, release submission handlers, account forms and return-path validation; native viewport messages contain geometry only. Sign-in, linking, merging, deletion and session installation are unchanged. This documentation reorganization preserves all existing lifecycle and technical statements, with anchored reference sections for implementation and historical acceptance records. Reviewed the 2026-11-10 changes to DevPreview, Onboarding and enroll.ts: both bilingual setup prompts now describe fresh checkout-scoped restarts; enrollment registers local-dev.mts and starts the existing runner with --restart, treating its clean exit as completion. Device ticket binding, independent keys, personal-session checks, owner approval, retry classification and worker-only connectivity verification are unchanged. Added the bilingual post-enrollment launcher step; sign-in, identity linking, merging, deletion and session installation remain unchanged. Reviewed the SSR-safe auth migration: React consumers now subscribe through the existing server-snapshot hooks, commands resolve the current store action when invoked, and asynchronous identity checks and bridge/cache subscriptions preserve live account isolation. Added the bilingual rendering boundary and ESLint/CI regression coverage. Sign-in, linking, merging, deletion, session installation and server permission validation are unchanged. Reviewed the concurrent recent-scramble navigation change: only bounded public filter values for /scramble/recent join the existing allowlist; excluded auth paths, same-origin validation and credential handling are unchanged. Reviewed the complete administrator list: the existing admin-only user endpoint returns active administrator identities independently of pagination, including configured root accounts and excluding merged users. The UI reuses the existing superadministrator-only role endpoint, keeps root accounts immutable, and updates both lists after revocation. Added this behavior to the bilingual staff reference; authentication and session lifecycles are unchanged. Reviewed the existing root-admin deletion endpoint and account UI added since the prior review: explicit target ID, root/self protection, and existing deletion blockers; documented these bilingual boundaries. Vault schema changes only raise the encrypted item size bound to 4 MiB; owner checks, recipients, login, sessions, account merging and deletion are unchanged. Vault item merging is owner-only, unshared and recoverable, not account merging. Reviewed formula cards and native assistant ownership: no sign-in, WCA-link or quota gate changes. Development-only assistant routing trusts the exact configured origin/path; auth and other APIs retain their destinations. Mini Program response headers only expose request IDs; account changes and navigation discard stale work. Confirmed public shares preserve immutable versions, and local PDF export creates no share. Artifact negotiation preserves older clients without granting access. Added the native assistant to this inventory and documented these boundaries bilingually. Reviewed concurrent assistant integration: restored context is server-only WeakMap metadata, queried by current UID, conversation and successful parent request with expiry validation. Browser timings are owner-checked untrusted measurements stored separately from server metrics. Progress events expose execution stages only and do not install sessions. These integrated boundaries are documented and the context owner query is tracked. Reviewed teaching class-session extraction: organization and assigned-teacher checks remain in the access module; CubeRoot sign-in and sessions are unchanged. WCA multi-team schema and display changes do not alter identity linking. Workspace report management grants verified superadministrators access to all reports and revisions, creation for valid members, and edits/deletion including archived projects. Other actors retain own-report and project restrictions. Per-report permissions, immutable authors, version checks, transactional audit and role-preview rejection remain enforced. Documented these boundaries in Chinese and English and removed the now-deployed Platform additions status. Reviewed the administrator work calendar: current server identity owns every write, both administrator tiers can read eligible peers, superadministrators cannot write for another user, version checks and audit remain transactional, revocation hides schedules and account deletion cascades. Added schedule services and migrations to this inventory and account-deletion coverage. Workspace project restrictions are superseded by company-wide checklists and schedules; report draft, visibility, immutable-author and self/root editing rules remain. Removed project APIs, storage and selection UI while preserving reports, revisions, comments and planning content. Documented these boundaries bilingually; sign-in, identity binding and sessions are unchanged. Review fingerprint covers the committed/staged sources only, excluding concurrent unrelated work. Reviewed Windows MSIX foundation: the package manifest registers the existing me.cuberoot.app callback as one quoted argument, the native store feature skips runtime registry registration, and PKCE/state, account identity and keyring remain shared. Added the manifest generator and Cargo feature configuration to the inventory and documented cold/warm handoff and cross-channel coexistence as awaiting Windows acceptance. Store channel only removes website EXE update controls; membership settlement and credentials are unchanged. Reviewed changes since b5237695d0: membership payment enrollment adds authenticated first-cycle checkout and owner-only polling, canonical-account locking, explicit price/terms consent, enterprise eligibility, channel/release gates, signed merchant/amount/order checks and separate payment/contract confirmation. PayModal clears consent, order and old polling on account changes and rejects late results; payment does not bind a WeChat login identity. Retries retain cycle zero and automated debits cannot duplicate the first payment. Added bilingual payment-enrollment steps and guarded checkout, enrollment, policy, contract/reconciliation, PayModal and its existing migration. App.tsx changes in this interval only replace solo layout spacing props and do not change installed authentication, PKCE, session storage or account ownership. Also reviewed the existing anonymous timer-live capability boundary: separate hashed host/viewer tokens, read-only viewers, four-hour expiry and host revocation, tab-session restoration independent of sign-out; documented that this is not account login or cloud sync and added its route, relay, shared protocol, runtime and existing migration to the inventory. Schema changes only add membership payment enrollment fields, not identity/session semantics. These are source-level reviews, not merchant or cross-device acceptance. Reviewed the regional OpenAI provider: public provider discovery returns capability names only, never identity or credentials. Paid requests retain live session/WCA-link, attachment ownership, monitoring and quota checks; after authentication, server-owned GeoIP must allow the visitor before quota or model work. Vercel receives a short-lived signature bound to the body and country; OpenAI keys remain in its US runtime. Explicit OpenAI requests never silently fall back. Sign-in, linking, merging, deletion and session installation are unchanged. Added the bilingual boundary note. Reviewed statistics metadata release monitoring: answerRejections stores at most eight static validation reason codes and emits the existing request ID plus code, without question, draft, source text or new identity fields. Admission, session/WCA-link checks, ownership, quota, redaction, retention, sign-in, linking, merging and deletion are unchanged; no flow-node update is required. Reviewed durable assistant ownership: all inbox reads and controls authenticate and scope by uid, workers recheck account/WCA eligibility, successful tool checkpoints stay server-private and expire, foreign/late browser responses are discarded, and account deletion cascades through conversations and messages. Updated bilingual lifecycle and deletion notes. Sign-in credentials and session installation are unchanged. Fingerprint covers the committed release sources, excluding other tasks in progress. Reviewed guest Agent continuation: tab-local text drafts expire after two hours, ordinary sign-in only restores, explicit sign-in/send or WCA-link/send arms one automatic submission. Account completion and WCA callbacks retain same-origin next destinations and bind the continuation to the current uid. Returning opens the existing workspace on the original product URL; the server WCA/session gate is unchanged. Claims precede dispatch, stable message IDs survive failed-delivery retry, cancellation or edits disarm old intent, and transferred guest text is cleared. Images and references are excluded. Updated bilingual AI flow; local validation uses mocked authentication and model endpoints, not real OAuth acceptance. Reviewed upstream main integration: composer/provider presentation and PLL training-session selection do not change account sessions. Remote-access enrollment preserves account ownership and explicit owner approval while rejecting duplicate device types and retired keys; coordinated preview workers add expiring worker leases without granting approval rights. The fingerprint uses staged release sources and excludes concurrent local progress, quote-toolbar and API edits. Reviewed SiteAssistantDialog changes since 8553dedac7: integer elapsed times, text-only active progress shimmer, completed-answer quote toolbar timing and GFM table rendering affect presentation only. Guest sign-in/send and WCA-link/send handlers, tab-local draft continuation, current-user ownership, session credentials and server eligibility checks are unchanged. Markdown still skips raw HTML and uses the existing verified-link resolver, including table cells. The existing bilingual AI admission and guest-continuation flow nodes remain accurate; no authentication flow-node changes are needed. Reviewed removal of shared-IP, global request and active-conversation caps in site_assistant routes and worker; updated bilingual AI admission flow. Session/WCA eligibility, per-account throttles, daily quota, ownership checks, per-conversation leases, cancellation and steering remain enforced. Independent users no longer wait for four worker slots. Reviewed the Mini conversation-memory integration: route restoration remains after session, live WCA-link and attachment-ownership checks; recursive history is restricted to the same uid, conversation, successful parent chain and 30-day window. Added the bilingual private-memory and inherited-expiry flow; database and outbox cleanup prevent continued chat or recovery replay from extending old context retention or recreating deleted accounts. Registered the extracted memory/redaction modules in this existing guard. Context metrics store counts and budgets, not extra user content. Sign-in, binding, merging, session issuance and account deletion authorization remain unchanged. Reviewed removal of the employee SSH enrollment UI, browser key generator and staff SSH walkthrough. Onboarding now directs remote desktop assistance to UU Remote; offboarding no longer links to the removed enrollment controls and still requires existing tool grants and sessions to be revoked by the lead. Existing server authorization, host synchronization, keys, sign-in and account lifecycle behavior are unchanged. Reviewed the role-class migration in Onboarding, QualityStandards, Sop, TeamAnnouncement and their lifecycle styles: only control class names and matching CSS selectors changed. Copy actions, announcement authorization, handbook sign-in/next routing and administrator-granted access remain unchanged. The AuthTokenRefresher diff changes only the separate admin toolbar glass surface; session refresh code is unchanged. The bilingual sign-in, handbook access, linking, merging and deletion flows therefore require no node changes. Reviewed assistant speech route mounting and compact activity display: voice discovery and synthesis reuse requireAssistantUser, completed-answer ownership and exact text checks; per-account audio caching and model-specific voice validation do not issue credentials or alter sign-in, binding, merging, deletion or session destinations. Added bilingual read-aloud flow documentation. Local voice/speed preferences grant no access. Reviewed workspace access and private contracts. Requests are bound to the verified account and can be submitted before employee access. Existing administrators review requests and only grant the default employee role. Contract files and revisions require the contract owner or a super administrator, and role-preview sessions cannot use workspace APIs. The handbook documents the approval flow; the homepage navigation update changes presentation only. The account deletion inventory records the existing cascades for applications, contracts, and file revisions. Reviewed the contract draft flow: current super administrators copy document content from their own restricted source, employee ownership is fixed at creation, and draft reads, edits, deletion and publication require the same server role. Publication uses the workspace contract ACL. Draft rows cascade with the assigned account. Reviewed structured onboarding contract fields. The selected employee name is filled from the authorized contract recipient list. Optional identity, education, contact and payment values are entered in the existing super-admin draft and inherit its access controls; the account itself is not modified. Reviewed the standalone contract details page. The contract list and detail page share the existing session-authenticated workspace adapter. Page metadata is generic and private content loads only when the server-authorized list includes the contract. Version history, preview and downloads use the existing owner or super administrator server checks, and account changes remount the detail state. Reviewed formatted contract previews. Original DOCX bytes travel through the existing private file route to the current browser. The preview uses a sandboxed frame with scripts and external resources blocked. It has no access to account credentials or the parent page. Reviewed the contract revision selector labels. Labels display the revision date, and selection, preview and download still use the same internal revision numbers and session checks. Reviewed the contract selectors. Dates and employee names are shown without visible version or account numbers. The selected identifiers still drive API requests, and the version selector retains an accessible name. The server excludes dedicated role-preview profiles from new contract recipients. Only documents owned by the current super administrator, kept restricted and named as contract or agreement templates, are listed and accepted when creating a draft. The initial contract title comes from that template and can be edited. Reviewed the full-width contract reader. Workspace navigation and site overlays are omitted on its route. It still uses the signed-in account key, the authorized contract list and the existing authenticated revision requests. Signed-out readers retain the standard sign-in action. Reviewed the assistant close control. It now uses the shared accessible button without a hover caption and calls the same close callback. The assistant admission, account continuation and session flow are unchanged. The shorter employee label retains the same authenticated recipient selection. When one eligible contract template is available the form submits its ID without a visible picker. Multiple templates still require a selection, and the API validates the selected ID as before. Reviewed the private contract draft editor page. It mounts within the account-keyed workspace provider and uses the existing super-admin draft endpoints for load, save, deletion and publication. The shared document canvas and formatting toolbar are presentational. Drafts have no document sharing or realtime session. Save uses the returned revision and publication still requires explicit confirmation. Reviewed employee-scoped project tasks. Verified workspace sessions can list only their own cards unless the server confirms superadministrator access. Only the assignee agrees to terms and submits delivery. Superadministrators set terms and review submissions. Versioned transitions preserve fees and bonuses and share a transaction with their audit. Private cards cascade on account deletion. The existing contract editor can add a project payment clause independently of the fixed compensation field. Reviewed monthly payroll and contract publication. Each workspace request checks an active account; only the employee and server-confirmed super administrators can read payroll. Staff submit their own attendance. Rate edits, approvals and payment confirmation require a super administrator. Version checks guard individual and bulk approval, and payment confirmation locks the paid month. Contract publication uses the draft’s stored recipient for pay terms within the same transaction. Account deletion cascades to rate, attendance and payment records. Reviewed the three changed authentication-inventory sources since 14d6f62ba: LandingClient only defers the public contact footer; DeskPet changes search-chunk warmup to pointer/focus intent on desktop while retaining touch prewarming; entry-navigation permits only the bounded pageSize filter for /platform/courses and keeps private-share, credential, payment and nested-continuation exclusions. Sign-in/send, WCA linking/send, tab-local guest drafts, account ownership, session refresh, same-origin next validation, sign-out and deletion are unchanged. The existing bilingual lifecycle flow nodes remain accurate, so no node changes are required. Homepage recommendation settings use the existing independent administrator gate; anonymous production GET was verified as 401. This records source and isolated/browser checks, not new real-account OAuth or device acceptance. In the combined homepage, the public contact block remains deferred and the logo uses the shared theme-aware image. The private contract reader now styles the version selector through its own class. Its version value and change handler, authorization checks, and document download flow are unchanged. Reviewed rejected web session restoration. A 401 in the durable cookie restore clears only the matching local marker and display profile. Legacy migration, transient failures, generation checks and the server-side cookie logout path retain their existing behavior. Reviewed public-resource reads and optional viewer transport. Confirmed public reads omit credentials. Explicit guest-capable GETs may downgrade only if obtaining a browser access token fails; the fallback keeps cancellation and origin checks, carries no credentials, and does not override a server access denial. Protected requests, writes and same-origin account bridges retain required authentication. Reviewed the iOS first-release embedded surfaces. The frame policy stops assistant sign-in continuation, model submission and public answer retrieval in iOS while retaining ordinary search. Existing account sign-in and short-lived native web session handoff keep the same provider, origin and request checks. Reviewed the Mac App Store channel and the mainland forum restriction. The Apple store frame identifies the store payment view without exposing web subscription checkout. Desktop keeps the same PKCE, deep link, secure storage and installed account session; the regional forum check sends no account credentials. Reviewed regional publication restrictions for the Apple store builds. The same anonymous region check gates public controls and routes, with no added identity fields or credentials. Removing public feedback entry points leaves the existing login providers, credential exchange, profile ownership, logout and deletion paths intact. Private editing and named access use existing account permissions. Reviewed domestic third-party linking. Starting a link requires the authenticated account and signs state for that account. Callbacks reject a different account or sign-in intent, while ordinary provider login remains a separate intent. Reviewed WeChat cancellation and notifications. Pending first checkout requests order closure, settled payments remain account-scoped, and confirmation from WeChat governs order closure and cancellation. Notification rows commit alongside settlement and retry deduplication. The vault export reads only saved, unlocked, owner-scoped entries and runs in the browser. Reviewed the video reconstruction resource path in the language proxy. Its exception only matches /vendor/video-recon and its descendants. Requests for the sign-in routes, callbacks and session APIs continue through their existing handlers. Reviewed the release merge. The Douyin Mini Program endpoint chooses the configured app credentials before exchanging a code, preserves legacy OpenIDs, scopes company OpenIDs to their app, and uses the raw app OpenID for AlliedID lookup. The diagram records the credential selection and legacy fallback. Mobile shell changes add host navigation and appearance handoff within the verified account frame. The frame continues to use the existing session bridge and server-side permissions. Browser autofill changes leave field values and submission handlers intact. Homepage announcement editing uses the existing administrator checks and endpoints. The homepage CI repair assigns styling classes to the two administrator edit menu buttons. The permission check and edit actions remain as reviewed above. Reviewed unified instructor profiles and publication review. The instructor UUID and canonical account remain stable; only active visible profiles enter the public directory, while hidden drafts and private application contacts remain protected. Course owners submit or withdraw candidates; administrators decide the exact base/candidate revision under the parent-course lock, rechecking active ownership and preserving live content while pending. The new review table uses nullable submitter/reviewer account references with ON DELETE SET NULL, and the account-deletion inventory includes it without deleting review history. Added the bilingual lifecycle boundary note. The proxy diff only preserves canonical SEO ownership for native Platform directory routes and does not change session installation, same-origin authentication callbacks, PKCE, linking or sign-out. Reviewed native navigation, Douyin account sections and installed session refresh. Embedded account views use the same credential bridge. Identical validated profiles no longer trigger a storage write. Vault backup revisions remain owner-scoped. Reviewed the learning hub release: stage preferences use the session user, initialize-only import never overwrites an account choice, account changes cancel requests and key the workspace, and app_users deletion cascades to preferences. The deletion inventory records this policy. Onboarding deduplicates in-flight saves by captured account storage key; only PUT onboarding accepts zero bytes through the same-origin generation-bound account bridge, while nonempty malformed JSON and the request-size limit remain enforced. PlatformAccountMenu only displays existing destinations; private APIs independently authorize them. Admin and assistant edits add labels, and WeChat sharing avoids repeated public title branding; none mint or replace sessions. Added bilingual stage and empty-body boundaries and updated the onboarding step. Reviewed the homepage chat link and legacy video return paths, and updated their bilingual flow notes. The link opens the existing chat workspace using the same sign-in and WCA eligibility checks. Saved legacy video entries resolve to the canonical Video Tools view through the existing validated history handoff. The calendar schema adds only the event confirmation status, and Google backup conversion preserves its tentative value after authorization. Neither change touches session issuance, Google scopes, or account ownership. Reviewed installed web-link routing and localized system labels. Manage account switches to the existing My account surface. Ordinary web windows accept validated HTTP(S) destinations from the active trusted frame, and the macOS window has nonpersistent storage and no native bridge. Training URLs remain in Tools when recognized. Dedicated OAuth launch, callback, token exchange and storage continue through their existing entry points. Documented the user-visible navigation in both languages. Glass optics and system display names do not affect authentication. Reviewed Agent replay drafts and durable chat routing. The active WCA-linked account owns the draft and explicitly decides when to send the selected summary. The source replay, raw turns and other solves stay separate. Standalone WCA results queries may run without a model provider while retaining account, WCA-link and quota checks. Provider region policy still applies to model calls. Reviewed the Learning Space account menu: instructor, organization, organizer and supervision links follow the current account roles, with dedicated competition workspaces and a separate administration entry. Documented the account-page return targets for favorites, lesson selection and playback position, redemption, and competition registration with event and session. Server permission and resource ownership checks still apply. Reviewed iPhone paired previews, older Android WebView navigation and camera replay integration. Debug previews now use the existing trusted loopback WebView origin. Platform sorting still preserves canonical links; the removed video timer mode only changes the public replay query snapshot. The onboarding change removes a tooltip style override. Existing sign-in, session handoff, identity and permission rules continue to apply. Reviewed model-independent public result routing, assistant monitoring, and durable event streams. Conversation snapshots remain owner-scoped and the stream revalidates the authenticated session before sending content. Existing login, account binding and quota checks continue to govern requests. Reviewed delivery of owner-scoped SSE snapshots and patches. The browser rejects stale revisions and checks the active account before applying updates. The initial fetch and legacy wake-only protocol remain supported. Reviewed local timer diagnosis and formula practice within the existing replay handoff. Only verified selected-stage measurements enter an editable draft after the user opens it. Recent solves and raw moves stay local. Reviewed Apple subscription account authorization. Sandbox mode requires an explicit sandbox request and an allowlisted CubeRoot UID, verifies StoreKit sandbox on device, and applies sandbox transaction signatures only to the authenticated account. Apple and Google Play views use their own purchase channels. Website agreement management remains available only when requested and checks the current account. Reviewed website registration consent for verified credentials and unlinked providers. The account-choice endpoint requires an affirmative value for creation; existing-account linking remains separate. The registration preview is development-only and uses the same consent component. The User Agreement joins Privacy as a public verification exemption. The assistant now uses the resolved provider for both direct and queued availability checks; session, ownership and quota checks are unchanged. Competition retries and loading indicators preserve the separate traffic and account authorization boundaries. Reviewed the competition migration on the synchronized main. API bootstrap mounts the bracket router and starts generation and timeout processing. Generation verifies competition management access and match seats use the existing actor to verify the participant registration. The Learning Space menu keeps /account as its sign-in destination; competition entry points now use the independent competition center, current-role checks and the existing same-origin account return with selected project and session. The competition review foreign key clears on deletion and blocks source-account merges through the existing linked-data rule. The bilingual notes cover these access and lifecycle boundaries. Also verified the documented Mac Keychain namespaces and configured AI provider discovery and quota fallback against the current source. The upstream registration consent, terms exemption and traffic verification notes are preserved. Reviewed the homepage and search glass migration and the public credits footer link. Search still sends login-required and WCA-link-required responses to the same account action, and homepage onboarding still uses the same account-bound completion checks. The public credits link is separate from the membership link. Sessions, role checks and authentication return paths are unchanged. The homepage text and dictation fields now share an optical material attribute; sign-in continuation, WCA eligibility, and assistant submission paths are unchanged. Reviewed the creator gallery admin link, local notice dismissal, and WCA standings schema. They update a navigation destination, browser display preferences, and public results history. Existing login and account permissions still apply. Verified that public schedules require no identity, personal competition history and formula reviews use the authenticated account only, and starter questions, attachments and replay retests preserve the explicit sign-in and send flow. Reviewed the five installed clients’ inline email, phone and password sign-in. The existing Account form completes verification and sends a request-bound PKCE ticket to the trusted host, which installs the native session. Third-party Browser authorization and callback remain available, and legacy hosts retain Browser handoff. Also reviewed the concurrent homepage notice placement and onboarding presentation edits. They do not change the account flow. Superseded the unreleased iframe credential handoff with bundled account home and first-party sign-in across the installed clients. The website and app share credential forms and registration consent. Installed clients call the existing account API and retain the session in secure storage. Web tickets remain for authenticated website subpages, and provider browser authorization retains the current callback and PKCE flow. Reviewed focus in the installed sign-in forms. Fields wait for user selection, email fields request the email keyboard layout, and Enter during IME composition does not send a code or submit a password. The same verification and session flows apply. Reviewed the combined release against the existing account API and installed session store. Shared credential forms keep verification, account choice and registration consent together. Direct app sign-in stores the authenticated session under the app account; website subpages receive a short-lived web ticket and third-party sign-in retains its PKCE and state validation. The browser and app documentation now distinguish direct first-party sign-in from third-party callbacks and website ticket handoff. The signed-in competition arena and lesson review changes preserve their existing access checks. After navigating back from an embedded account subpage, the app retains that trusted frame out of view so explicit sign-out can still send the existing AuthClear message. Hidden account pages cannot initiate navigation or a new sign-in. The bridge still checks the sending window and origin and cancels an in-flight web ticket on clear. Reviewed restoring the website Tools homepage. The bundled account form, first-party session save, third-party authorization, signed-in subpage ticket exchange and hidden-frame sign-out safeguards remain in place. Reviewed competition administration and the test-mode permission boundary. The admin hub links to the existing management, review and assigned supervision workspaces. Test creation, early start and cleanup require a site administrator. Signed-in entrants may access shared test links. Site administrators, entrants and assigned supervisors retain their scoped registration reads, while an organization role alone grants no test registration or dispute access. Added the bilingual permission note. These changes reuse the existing sign-in, session and return flow. Verified the homepage shortcut scroll effect in environments without ResizeObserver. The window event listeners still update the grid presentation. Sign-in entry links, onboarding, administrator card editing, and account-scoped competition visibility follow the same conditions. Shared sign-in now explains registration before verification, displays provider marks and identifies the selected account before linking. Recovery opens a dedicated form and returns to its originating method. Closing recovery clears pending UI callbacks. The installed keyboard hides account navigation while typing. Verification, consent and account linking still use the same services. The shared registration hint now addresses first-time visitors directly and retains the choice to register after code verification. Reviewed My space visibility and relocated links. Workspace uses existing employee access, Learning Center uses the account’s linked learner profiles, and vault availability uses the existing membership and per-item access rules without transferring item contents. Switching accounts discards pending results. The handbook remains reachable from Workspace and the direct onboarding link, and the account settings vault link supports first-time recipients. Reviewed the documentation for guide replay and ChatGPT grant management against the new Contact and Administration links. Reviewed Account & security presentation in the browser. Profile controls retain their labels, native or shared pickers, and the existing dirty-state save checks. Identity verification and Private vault still point to the same routes. Only form material, control styling, and link layout changed. Reviewed the left-column Account & security layout in the standalone page and chat settings. Profile and teacher signature retain their separate submit handlers and draft checks. Verified the optional organization field appears before the signature save button and verified the existing identity verification and vault links. Moved teacher signature to the owner’s student management page. The roster uses its existing eligibility check or an existing student relationship to show the editor. The current account must own the WCA roster, and the profile save still verifies the account and WCA binding. Verified the editor is absent from Account & security and another user’s roster, and present on the eligible owner’s roster. Reviewed their combined checkout. The homepage flip fade and glass class change presentation while keeping account entry and admin destinations intact. The last-connected smart cube ID remains scoped to the authenticated account, is removed with the device record on account deletion, and does not change sign-in or recovery. Reviewed the Mini Program Tools sign-in retry. When no session was received, the retry validates the destination with the public page sharing rules and asks Tools to reopen it for a fresh ticket. A received session is retried locally without redeeming the ticket again. The focused tests cover both outcomes. Reviewed account detail handoff. The app loads the iframe and issues its single-use ticket in parallel. A failed handoff retries once with a fresh ticket and preserves the native session. Explicit in-page sign-out or confirmed deletion clears the native session. Reviewed presentation of account details. The app keeps one loading screen until the ticket exchange and account content are ready. For a legacy website reload, the replacement document must report account content before it is shown. Reviewed signed-in account and Pro document reuse. An account or membership document is retained only for the same native session and locale. A switch inside the account document waits for the correct view. Pro waits for the configured store catalogue or unavailable state before revealing content. Reviewed WeChat My space. It opens the bundled profile first and uses the existing authenticated account route only when the user requests the full space. Reviewed WeChat renewal confirmation. A previously validated plan and account can appear immediately for the same session and entry. Checkout enables only after current verification succeeds. Reviewed account restore recovery. An unreadable local session shows an error and can be read again without clearing it. The app waits for a successful read before treating a missing session as signed out. Reviewed native WeChat account detail navigation. The new non-tab route reuses the account view and checks the same local session. It accepts only the three supported sections and does not handle authentication callbacks. Native back restores the account tab. Reviewed the Tools account button. The avatar and guest entry prefer WeChat SDK switchTab and fall back to the existing native-tab adapter when the SDK does not support the switch. Neither path forwards a sign-in destination or changes session handoff. Reconciled the separately reviewed remote homepage and local account updates. The merged walkthrough retains the App session recovery and the WeChat native account navigation without changing login, exchange or permissions. Reviewed the existing browser history calls. Password recovery stores the Back entry in history state at the same URL. The Mini Program tab listener clears a single-use ticket from the fragment before exchange and leaves the document mounted. Reviewed the competition lobby and entry pass. The signed-in entrant checks in within the five-minute lead window or the active session. Readiness is stored on the registration, with a separate scramble release check. Match video admission checks the active seat or its assigned independent supervisor, and competition staff permissions are rechecked before replaying protected writes.
