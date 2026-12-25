# 五端 App 适配避坑与排障手册

本文沉淀 CubeRoot 已安装客户端在 Apple（iOS、iPadOS、iPhone Duo、macOS）、Android（直板机、折叠屏、Chrome 103 老 WebView）与 HarmonyOS NEXT（ArkWeb、ArkTS）多轮排障与重构中反复出现的根因与防错准则。修改共享层 `@cuberoot/app-ui`、`@cuberoot/timer-ui`、`@cuberoot/shared` 或任一原生宿主前，请先核对相关条目。

相关合同：[五端 App 单一来源合同](cross-platform-app-contract.md)、[五端三栏产品合同](mobile-three-tab-contract.md)、[路线图](mobile-app-roadmap.md)。

## 1. 顶部安全区、全屏弹窗与折叠屏稳定布局

- **弹窗打开时不得撤掉页面全出血布局**：iPhone Duo 等带有顶部原生状态胶囊的设备，`embedded-top-row.js` 不可因 `dialog[open]`、`[aria-modal="true"]` 或 `inert` 出现而发送 `top: false`，否则页面整体下移并在顶部露出空白条。应当保持底层页面不动，由弹窗遮罩与卡片通过 `--tools-safe-top` 自行避让顶部安全区。
- **不把会挡在网页弹窗之上的 UIKit 子视图挂到带遮罩的网页页**：`HomeToolbar.m` 中 `cubeRootSegmentScope` 仅保留 `'timer'`，不覆盖带网页弹窗的比赛详情页；UIKit 浮层位于 `WKWebView` 之上，弹窗出现时切换回网页控件或恢复时重挂都会引发肉眼可见的闪烁。
- **折叠屏大屏判定必须结合宽度阈值**：Android `ViewportLayoutPlugin` 的 `expanded()` 不可仅凭存在 `FoldingFeature` 返回 `true`，竖向小折叠（如 Galaxy Z Flip8）也会上报铰链特征，必须同时满足 `smallestScreenWidthDp >= 600`（或实际可用宽 `>= 600dp`）。
- **iOS 分屏判定用权威视口信号，不靠像素偏移猜**：`PrimaryNavigationPlugin` 判断半折 Duo 约束时，直接读取 JS 传入的 `constrainedPane`（来自 `HostViewportLayout`），禁止根据胶囊 `midX` 偏移推断，否则计时器底部避让或搜索按钮都会导致普通 iPhone 误切胶囊实现。
- **Android 系统栏内边距归单一宿主管理**：`capacitor.config.ts` 保持 `SystemBars: { insetsHandling: 'disable' }`，由 `ViewportLayoutPlugin` 统一负责安全区，且不叠加 `mandatorySystemGestures()`（否则在手势导航机型上造成多余底部留白）。

## 2. Chrome 103 老 WebView 与跨端 CSS 兼容

OPPO `PFDM00` 等机型的系统 WebView 停留在 Chrome 103，不支持 `:has()`、`dvh`、`color-mix()`、Popover API 及新版媒体查询范围语法。

- **Mobile 与 Harmony Vite 构建必须同步锁定兼容目标**：`core/apps/mobile/vite.config.ts` 与 `core/apps/harmony/vite.config.ts` 均须保留 `target: 'chrome103'` 与 `cssTarget: ['chrome103', 'safari15', 'ios15']`，由 `mobile-css-compat.test.ts` 与 `apps/harmony/scripts/check-native-config.mjs` 守卫。
- **禁止在逗号选择器列表中混写 `:has()` 与普通选择器**：Chrome 103 解析到未知的 `:has(...)` 会整条丢弃整个逗号分组，导致同一规则下的正常样式一并失效。必须拆分为独立规则，或使用容错选择器 `:is(...)`。
- **每条 `dvh` 声明前必须紧跟 `vh` 回退**：如先写 `max-height: 100vh;` 再写 `max-height: 100dvh;`；`mobile-css-compat.test.ts` 已自动扫描 `@cuberoot/app-ui` 与 `@cuberoot/timer-ui` 中的所有 CSS 文件。
- **每条 `color-mix()` 前必须有合法主题 Token 回退**：遵循 `theme-tokens` 规范，优先使用 `var(--border-default)`、`var(--muted)`、`var(--signal-warning)` 等已有 Token 作为降级值；自定义属性中的 `color-mix()` 或 `dvh` 放在 `@supports` 块内渐进增强。
- **Popover API 调用前必须特性检测**：`showPopover()` / `hidePopover()` / `matches(':popover-open')` 及 CSS 选择器字符串中的 `[popover]:popover-open`（用 `CSS.supports('selector(:popover-open)')` 判断）在老内核上会直接抛异常。

## 3. 路由跳转、弹窗速度与返回栈一致性

- **同页轻量详情弹窗禁止走整页路由跳转**：例如比赛成绩详情弹窗（`CompDetailPage.tsx`），点击打开若走 `router.push`，会触发 Next.js 重绘与黑屏闪烁且打开延迟明显；应使用浅层 `window.history.pushState` / `replaceState` 同步 URL，并监听 `popstate` 回收状态。
- **iframe 历史桥接必须镜像浅层写入并做好卸载守卫**：`MobileEmbedBridge.tsx` 包装 `history.pushState` / `replaceState` 与 `popstate` 时，所有回调开头检查 `if (!active) return;`，且 `popstate` 中不得用同路径分支覆盖新 `#hash` 压栈，避免宿主的返回深度漂移。
- **通知深链直达目标页签，不经过工具页中转**：比赛推送路由走独立的 `competitionEntryRoute`，直接挂载在比赛页签；Android 实体返回与 iOS 侧滑返回在深度为 0 且处于深链入口时，统一先回到该页签首页再退回计时页。
- **不要把加载骨架写死成无关页签标题**：`.installed-page-skeleton` 仅展示纯视觉占位条，不在顶部渲染「工具」等固定文字，防止从通知或图标切页时闪现错误标题。
- **原生与网页多步异步返回必须保序**：`back-gesture-motion.ts` 在不支持 View Transition 的老 WebView 上遇到快速连按两次返回时，须先同步冲刷第一次返回回调再执行第二次，并在卸载 `remove()` 时清空挂起回调。
- **Segment 切换避免来回弹跳**：`LiquidGlassChips` 点击切换使用同步乐观态 `{ from, to }`，已选中或禁用项点击不写入 pending，外部受控值更新或超时后自然对齐。

## 4. 冷启动竞态、原生生命周期与权限安全

- **冷启动 `appUrlOpen` 必须由单一模块接管并在所有异步初始化前注册**：Capacitor 仅在首个监听器挂载前保留冷启动事件。`core/apps/mobile/src/native/app-url-open.ts` 须在 `main.tsx` 最早同步启动，同时对 `App.getLaunchUrl()` 与 `appUrlOpen` 双向去重（无论事件是否已被早期订阅者消费），避免深链或 OAuth 回调重复触发。
- **推送授权区分「启动自动同步」与「用户主动开启」**：绝不可用 `performance.now() > 30_000` 这类启动时长阈值猜测用户意图，否则 30 秒后台轮询会在用户点过「稍后再说」后再次弹出授权框。应从 `RecordPushController.sync(session, explicit)` 显式透传布尔意图，原生端先判断 `deferred` 再清理持久化 `stopped` 标记。
- **第三方 App 跳转登录（微信 / 抖音）的返回兜底定时器必须绑定暂停周期**：Android `NativeAuthPlugin` 与 HarmonyOS `WechatLogin` 仅在真正观察到进入后台后再于回到前台时启动超时取消；再次进入后台、页面销毁或真正回调到达时必须立刻取消定时器，防止误判取消。
- **iOS 线程与 KVO / 观察者纪律**：
  - `ReviewCamera` 的 `RotationCoordinator` KVO 与 `NativeAuthPlugin` 回调均须切回主队列再碰 UIKit。
  - `TimerVideoReviewPlugin` 拷贝大体积录屏文件必须放在后台工作队列，拷贝完成后再主线程 dismiss `UIImagePickerController`，失败时清理临时残留文件。
  - `HomeToolbar.m` 强持有被观察的 `UIScrollView` 并在 `-dealloc` 移除 KVO；`BackPreviewPlugin` 在 `deinit` 移除 `NotificationCenter` 监听；`HomeMenu.m` 先置空引用再回调 `select` 避免重入。
- **Android 蓝牙扫描与相册导出**：API 29 至 30 蓝牙扫描必须检查 `ACCESS_FINE_LOCATION`（粗略定位会导致静默扫不到设备）并校验系统定位开关；页面 `handleOnStop()` 立即停扫；应用内文件导出配置 `FileProvider` 与 `file_paths.xml`，全屏 HTML5 视频退出时恢复 `BEHAVIOR_DEFAULT`。

## 5. HarmonyOS NEXT（ArkTS / ArkWeb）专属坑点

- **Cookie 与深色模式必须显式开启**：ArkWeb 在 `.onControllerAttached` 中显式调用 `WebCookieManager.putAcceptCookieEnabled(true)` 与 `putAcceptThirdPartyCookieEnabled(true)`，并在 `<Web>` 上设置 `.darkMode(WebDarkMode.Auto)`。
- **安全区改用原生容器内边距而非 JS 注入**：合并 `TYPE_SYSTEM`、`TYPE_CUTOUT`、`TYPE_NAVIGATION_INDICATOR` 三者最大值并经 `this.getUIContext().px2vp(...)` 换算（键盘弹出时底部归零），施加在外层 `Column`，并监听 `avoidAreaChange`、`windowSizeChange`、`display.on('change')` 且在 `aboutToDisappear` 解绑。
- **单机 `setWindowBackgroundColor` 兼容性**：部分手机设备或版本对该 API 有限制，必须独立 `try/catch` 包裹，禁止因该调用抛错导致后续 `setWindowSystemBarProperties` 被跳过。
- **BLE 连接必须等待 MTU 协商收敛**：`HarmonyBle.connect()` 发起 `setBLEMtuSize(517)` 后应限时等待 `BLEMtuChange`（超时回退 23 字节）再 resolve，避免首包写入被截断或触发 GATT `2900011` 忙错误。
- **ArkWeb 文档脚本与多窗口约束**：`embedded-layout.js` 通过 `javaScriptOnDocumentStart` 仅注入 `https://cuberoot.me`；`onWindowNew` 必须调用 `event.handler.setWebController(null)`（ArkTS 严格类型下直接传 `null`，不强转），防止渲染进程阻塞；`PrintTask` 结束或超时后解绑所有事件监听。
- **支付渠道合规隔离**：网页版 `webMembership` 当前会将订单标记为 `android-direct`，在鸿蒙拥有独立渠道标识与 AppGallery 支付合规结论前，不得复用该桥。

## 6. 性能与首屏包体守则

- **计时器 60/120 Hz rAF 必须隔离在叶节点**：`useTimerController` 只在状态机跃迁时更新 `machine`，禁止在根 `App` 持有每帧 `setNowMs` 状态；数字读数（`LiveTimerDigits`）与目标时间（`LiveTimerTargetTime`）各自订阅 `useLiveTimerNow`，目标超时样式改用单次 `setTimeout`，确保计时中主 `App` 零重渲染（由 `use-timer-controller.test.tsx` 守卫）。
- **重型非首屏模块必须拆出 `app-shell` 且避免桶文件重导出回流**：`timer-ui/src/index.ts` 属于 `sideEffects` 入口，且带有 CSS 副作用的子模块一旦被桶文件静态重导出就会被全部拉回首屏包。历史、统计、打印文档、外观设置、账号页、视频复盘等应走独立子路径 `lazy(() => import(...))`；动态导入后的组件（如 `TimerPrintController`）须加 `mountedRef` 防卸载竞态。
- **守住已验证的包体卫生线**：
  - 国旗样式只引入 `flag-icons-4x3.css`，不打入全站未使用的 1×1 `.fis` SVG（节省约 2 MB）。
  - 共享 `alg` 入口不静态引入 `sanitize-html` / `postcss`（防止漏进 `analysis.worker`）。
  - 锦标赛标题翻译 `comp_championship_localize` 自持精简地名表，不静态引入 188 KB 的全球城市字典（`place_zh` / `cn_region`）。
  - `build-cubing-worker.mjs` 启用 `minify: true`，`copy-stage-solver-assets.mts` 过滤 `LICENSE` / `README.md`，HarmonyOS 复用系统字体（不打包 1.97 MB PingFang / SF 字体）。
  - 以上不变量由 `mobile-bundle-hygiene.test.ts` 与 `apps/harmony/scripts/check-native-config.mjs` 轻量守护。

## 7. 验收与流程纪律

- **把验证前置到推送前**：`core/scripts/ci/check-push.mts` 在改动触及 `core/apps/mobile/` 或 `core/apps/harmony/` 时，自动追加对应宿主的类型检查、配置守卫与单测。
- **真编译、真模拟器与真机证据分层记录**：`tsc` 通过不等于 ArkTS / Gradle / Xcode 编译通过；未签名 HAP / Simulator `.app` / Debug APK 运行通过不等于真机 BLE、厂商推送、签名与商店审核通过。
- **后台无打扰测试**：模拟器验证使用 `xcrun simctl` + 后台 WDA、Android `emulator -no-window` 与 HarmonyOS `Emulator -noWindow`，不抢占桌面焦点，临时截图放入 `.tmp/png/` 并在交付前清理。
- **重要跨端重构后必须安排独立审查**：至少使用独立只读视角复核共享前端与三端原生 diff，专门排查生命周期泄漏、异步竞态、权限边界与老内核退化。
