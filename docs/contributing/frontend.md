# 前端组件与交互规范

根 [AGENTS.md](../../AGENTS.md) 细则（2026-11-05）。当次指令优先。路径相对仓库根，命令在 `core/` 执行。授权见[发布规则](release.md)。

## 移动端布局检查记录

竖屏、横屏的复现、修复和验收待办见 [2026-11-09 布局清单](../design/history/mobile-web-layout-audit-2026-11-09.md)。

## 屏幕镜像与外屏验收

用户要求“把手机或平板上的画面投到电视”时，优先沿用系统屏幕镜像，让设备上正在运行的页面持有计时和播放状态。只有产品明确需要独立观众屏时，才设计第二个展示页面，并定义它如何订阅同一份状态。2026-12-09 的 iPad 故障中，电视能画出完整计时器，却因另开了一个页面而一直停在 `0.000`。

- **改 iOS 窗口或启动流程时**，普通应用窗口的配置由 `Info.plist` 声明。系统恢复旧会话时，[SceneDelegate](../../core/apps/mobile/ios/App/App/SceneDelegate.swift) 在创建窗口或 WebView 前检查会话角色，遇到外屏会话即解绑窗口并返回。针对这条路径，从 `core/` 运行 `pnpm --filter @cuberoot/mobile exec vitest run tests/ios-screen-mirroring.test.ts`。
- **改全屏或视频时**，先列出电视上需要一起显示的内容。图表全屏应包含图例、统计和播放控件，并按实际尺寸重绘。复盘的线框、网页字幕和水平翻转都由页面绘制，使用系统屏幕镜像才能保留这些效果。网页全屏复用 [page-fullscreen](../../core/packages/client/lib/page-fullscreen.ts)，带叠层的播放器复用 [inlineReviewVideoProps](../../core/packages/timer-ui/src/video/TimerMoviePlayer.tsx)。普通视频可继续单独投送。
- **验收看两块屏幕上的连续变化**。计时器在 iPad 上开始、等待几秒、停止，观察电视上的数字持续走动且最终成绩一致。旋转设备、断开再连接后重复一次，并检查中央黑条。视频用播放和拖动进度验证线框、字幕跟随同一帧。交付时分别写明检查过的代码、模拟器和实际接收设备；只有截图或模拟器时，将对应电视型号列为待实测。

## 代码风格

### 复用与验证

- 新增或复刻前全仓查组件、数据、工具、交互及资源。同职责复用，内嵌逻辑按职责抽取并保留原行为。优先改旧文件，跨端只加必要适配。禁复制、依赖原业务入口或擅加功能。
- 保留他人改动；可读 Git 状态、差异及历史；typecheck 见[开发与验证](development.md)。排障或修复 bug 时先找根因、做最小修复，禁症状补丁及多余抽象；性能、502、OOM 先 profile，未证实标假设。简单可逆改动按[开发与验证](development.md#测试)直接审阅差异，不强行补测。
- 网页测试和移动端选机按 [development.md 的设备测试入口](development.md#设备测试入口) 执行，fixtures 查全集。新路由查重，改名或合并不加旧路由 redirect。
- 浏览器源码禁正则后行断言，用捕获边界或前字符判断（Hook + CI）。`browserslist` 跟随 Next 官方基线，旧 WebView 和开发工具走启动失败提示。顶层 `ssr:false` 用 `ClientLoadStatus`（`browser-support-policy.test.ts`、`timer-bootstrap.test.ts`）。
- 整页等待客户端初始化或首批数据时，直接渲染 `@/components/StartupStatus` 的 `ClientLoadStatus`。它与路由加载共用 CubeRoot Logo 流光，内含读屏提示和超时重试。
- 可复用组件或 hook 登记到 `/dev` 的 `_catalog.tsx`（`dev-catalog-sync`、`dev-tokens-drift`）。

### 数据与首屏

- 格式化、隐藏步骤、本地化只用于渲染和复制。播放、计算、校验、保存、API 及派生用原值。登录和管理态只增操作权限。
- **日期**中英文均 `yyyy-mm-dd`，含时间的提示同样适用。字符串保留原日历日，`Date` / 时间戳用 `@cuberoot/shared/iso-date` 的 `toLocalIsoDate`，禁 `toLocaleDateString()` 或截 UTC。WCA 区间见 [comp-date-range](../../.agents/skills/comp-date-range/SKILL.md)。
- WCA 时间序列默认从 2003-08-22 起步，第 0 帧为 1982 快照。统计聚合含 1982 场。
- SSR 首次 render / `useState` 禁读随机、当前时间和浏览器存储，固定首屏后用 effect 更新。外部存储用 `useSyncExternalStore` 服务端快照。
- **登录态**React 统一从 `@/lib/auth-store` 用 `useAuthUser()`、`useIsAdmin()`、`useOwnerKey()`（服务端快照，挂载后读当前会话）。登录、退出、刷新用 `authActions`。`getAuthUser()` 用于事件、effect 或异步返回后的核对，`subscribeAuthUser()` 用于会话桥接和缓存，均不派生首屏。`useAuthStore` / `isAdmin()` 仅供认证实现及非 React 命令。API 独立鉴权。
  - `eslint.auth.config.mjs` 限制 `app/`、`components/`、`hooks/` 的 TS/TSX 和 `lib/` 的 TSX（含别名、命名空间、转导出）。CI 跑 `pnpm --filter @cuberoot/client lint:auth`。`auth-hydration.test.ts` 覆盖游客、用户、管理员首屏、后续挂载及账号、角色变化。
- **标题**用 metadata / `useDocumentTitle`。弹窗、嵌入保留外层标题，`AlgCaseView` 传 `embedded`。一个监听器协调标题，关闭时恢复仍挂载的拥有者（`tests/recon-case-dialog-title.test.ts`）。
- Observer（`MutationObserver` / `ResizeObserver`）和 effect 检查写入重触发。相同值不重写，共享 DOM 单写入，卸载清订阅。嵌套页面或弹窗须跑有硬次数上限的隔离回归，覆盖挂载、关闭及重挂载，禁以单组件或延时代替。

### 布局与交互

- **界面（2026-10-19）**信息只显示一次，去掉常驻提示和套话。必要说明放设置、按需帮助或短反馈。列数、宽度、间距随内容和屏幕调整，优先留白与排版，分隔线只标实际边界。
- 展开箭头等行内图标按钮只显示图标，悬停、按下和展开时也不加底色、边框或阴影，保留键盘操作。
- **触控热区（2026-12-23）**。参照 [Apple 人机界面指南的布局章节](https://developer.apple.com/design/human-interface-guidelines/layout)，可点控件在触屏上至少 44×44。视觉上更小的图标按钮、开关和触发器加共享类 `touch-target`（`@cuberoot/timer-ui/touch-target.css`），只在 `pointer: coarse` 下用 `::after` 扩大点击区域，外观和布局不变。返回、项目选择、布尔开关和标题问号已接入（`touch-target-guard.test.ts`）。若控件自身的 `::after` 画了图形，就地设 `position: static` 退出扩展。相邻控件间距不足时改用 `min-height` 或调整布局，避免热区重叠。页面不再手写 `::after { inset: -12px }` 之类的热区。
- 全站控件和容器获得焦点时不额外画框、光圈或底线。键盘定位可用文字或图标变色。
- **滚动容器（维护者要求，2026-12-03）** 页面、弹窗、侧栏和设置面板仅在内容超出可视区域时滚动。相邻条目优先用 `gap` 或相邻选择器控制间距，末项不再追加条目间距，底部安全区只计一次。
  - 调整滚动区域或其外层板块的尺寸后，在实际滚动容器上按受影响的方向验收。内容刚好放下时，横向应满足 `scrollWidth === clientWidth`，纵向应满足 `scrollHeight === clientHeight`。缩窄或缩矮窗口至内容确实溢出时，应能滚到并操作最后一列或最后一项。
  - **触摸方向锁定**。页面负责纵滚，宽表在自己的容器内横滚。复用 `.sticky-scroll` 或 `.sticky-scroll-mobile`，自定义单轴表格容器用 `data-table-scroll`。网页与 App 共用 [手势实现](../../core/packages/app-ui/src/embedded-layout.table-scroll.js) 和 [滚动样式](../../core/packages/app-ui/src/embedded-layout.css)，阈值在共享实现维护。单指起拖方向不明确时优先纵滚，明确横拖后仅移动当前表格，抬手或取消后重新判向。保留点击、选词、双指缩放和系统纵向惯性。地图、画布等自由平移区域独立处理。
  - 修改上述滚动或触摸锁定时，验收须覆盖超过手机断点的触屏平板。竖拖带轻微横偏时，页面和表格横坐标保持不变。横拖带轻微竖偏时，页面纵坐标与其他表格保持不变，能到达最后一列。再从最后一列竖拖，列位置保持不变。
  - 表头与数据行等元素需要同宽时，优先由 CSS 共用列宽；确需测量并回写时，保留 `getBoundingClientRect()` 返回的小数 CSS 像素。纵向滚动条占位后也要按容器实际可用宽度核对。即使只多出 1px，也要查末项外边距、容器内边距和尺寸取整，避免用隐藏滚动条或裁切内容掩盖问题。
- **并排面板（2026-11-25）**独立两栏必须可拖动调宽。复用 `@app-foundation/navigation-ui/resize-divider` 的 `ResizeDivider` 和 `resize-divider.css`，保留计时器热区及左右键。页面设栏宽上下限，窄屏单栏隐藏分隔线。表格列线和装饰线除外。见[计时器](../../core/packages/timer-ui/src/TimerWorkspace.tsx)、[API 目录](../../core/packages/client/app/[lang]/dev/_shared/ReferenceCatalog.tsx)。
- **学习空间（2026-12-19）**。Platform 各页面不再新增点击后向下撑开正文的选项或表单。常用操作直接显示，详细设置、完整列表和历史记录优先使用共享弹窗，关闭后恢复焦点与阅读位置。页头菜单和独立侧栏按各自的导航规范处理。
- **展开（2026-10-30）**用状态对应的线性 Chevron，禁原生 marker 和字符或 CSS 三角。`details/summary` 保留键盘和语义。`@cuberoot/timer-ui/MoreToggle`（Web `@/components/MoreToggle`）的 `as="summary"` 默认 220ms 高度过渡，缺 `interpolate-size` / `::details-content` 时立即展开。按钮用 `MoreTogglePanel expanded={open}`，禁外层 `open &&`。首次展开挂载后保留，`keepMounted` 提前挂载。触发器、面板均支持 `animate={false}` 和减少动态效果。加载更多、切视图不自动套面板。例见 `/dev/components`。
- **弹窗**点按遮罩关闭，内点或向外拖不关闭。遮罩接 `useModalDismiss` props，已有生命周期用 `useModalBackdrop`。关闭即取消，无隐式保存或提交，仅提交中可禁用（Hook + CI）。
- **切换动效**。设计和验收切换控件时参考苹果系统中对应的交互，同时检查起始画面、过渡和结束画面，包括连续点击、横竖屏、折叠屏和系统「减少动态效果」。相机切镜头时先保留并虚化当前取景帧，待新镜头送达有效画面后再恢复清晰。选中态随切换更新，拍摄按钮保持稳定，过渡只作用于预览。减少动态效果时保留防闪屏的静帧交接，缩短或省略位移、缩放动画。参见 [Apple 人机界面指南的动效章节](https://developer.apple.com/design/human-interface-guidelines/motion)。
- **过渡**大弹窗用 `@cuberoot/timer-ui/dialog-motion` 的 `useDialogMotion`（Web `hooks/useModalDismiss`）。`motionRef` 挂遮罩，按钮和 dismiss 接 `close`，退出后回调。嵌入 `enabled: false`，手机日程底窗 `sheet: true`，下拉幕布 `curtain: true` 用 `height` + `overflow: hidden` 裁切。玻璃祖先禁 `opacity`、`filter`、`clip-path`、`mask`（都会创建 backdrop root 导致动画期间毛玻璃失效），不留入场填充态。支持减少动态效果和卸载取消。跨模块用语言 layout 的 `PageTransition`，查询参数、换题、同模块详情不加全页动画。
- **按钮**用去 UA 样式的 `<button>` 或 `AppLink`，图标可用 lucide-react。禁 div/span 点击（iOS Safari），特例 div 加 `role="button"`、`tabIndex`、`onKeyDown`、`allow-static-onclick`（Hook + CI ratchet）。
- **返回（2026-10-20）**页面不新增返回按钮，wizard 步骤除外。已有或确需的导航仅显示箭头，保留 `aria-label` / `sr-only`，暂不加 Hook。恢复内容操作除外。回首页用 `BackHome`，放正文同宽容器，禁直挂 full-bleed root。其余复用现有返回组件。
- **共享控件**。选择、搜索框非空用 `components/ClearButton`。密码字段见[密码保存与自动填充](#密码保存与自动填充)。切换默认下拉，≤4 项且需横比才用 chip。chip、tab、下拉项不显示计数。答题对错用 `components/TrainingFeedbackOverlay` 的绿 ✅、红 ❌。
- **开关**。立即生效的布尔设置用 `BoolToggle`，含独立标签的 DOM 一律左文右开关，禁 `row-reverse` / `order` 反转。同组纵向设置行撑满，开关右齐。折叠显示的二选一设置用原生 `<select>`，同时展示的互斥分段见下节，`PillToggle` 仅作无文字开关底层。随表单提交的选择（如登录或解锁时记住设备、注册时同意协议）和列表多选用原生 checkbox，在控件旁标 `allow-checkbox: <理由>`（Hook + CI ratchet）。`block-toggle-side.mts` 和 `toggle-side-guard.test.ts` 共用扫描器覆盖 client/timer-ui/app-ui，Hook 查增量，CI 查全集及共享 DOM 顺序。
- **菜单与表格**。下拉宽度 `fit-content`，列 flex 加 `align-self:flex-start`，禁固定 `min-width`。absolute + `top:100%` 锚定面板用 `hooks/usePanelClamp`，标 `anchored-panel: clamped`。确证安全标 `anchored-panel: safe (<理由>)`（Hook + CI ratchet，`audit:overflow` popup 已通过）。表头排序用 `components/SortArrow`，只在当前列文字右侧显示（CI）。吸顶表头用 `components/sticky-table.css` 的 `.sticky-scroll`、`.sticky-thead`，契约见文件头。
- **CSS 定位**。共享控件用 `.共享class.角色class` 等明确作用域，禁止同优先级单 class 覆盖。absolute/fixed 改 relative 重置原 inset/top/left 等。改 static 重置 transform/translate，未生效的 inset 无需修。全局固定按钮右沿用 `right: max(16px, calc((100vw - <content-max-width>) / 2))`。定位守卫为 `block-css-position-cascade.mts` 和 `css-position-cascade-guard.test.ts`（共用扫描器）。规则内 `allow-css-position: 具体理由` 可豁免，动态 class 或复杂选择器须浏览器复核。
- **项目选择**统一 `components/PuzzlePicker`，禁自写菜单（Hook + CI `component-reuse-guard`）。WCA 选择器、内联例外和比赛表头按下文链接的 wca-event。
- **共享元素的位置稳定（维护者要求，2026-11-25）**：在相同视口下，同类页面或同一流程各状态共用的主图、导航、操作按钮等元素，应相对各自的容器保持稳定。随步骤出现、消失或改变长度的控件和文案，放在共享元素下方或独立区域。验收时对照切换前后的元素位置，同时检查外框尺寸。

### 苹果风格操作按钮

全站弹窗、表单和操作区按操作后果确定层级，以[计时器成绩详情](../../core/packages/timer-ui/src/solve-detail.css)的「删除 / 关闭」为样例。

- **主操作**。每组突出一个安全的主要动作，如保存、完成或关闭。使用实色胶囊、半粗体文字和主题色对 `--primary`、`--primary-foreground`。
- **次要操作**。取消、稍后等使用纯文字或以 `--muted` 为底的浅色胶囊。
- **破坏性操作**。删除、清空等使用 `--destructive` 红色纯文字。确认删除时仍按删除处理，安全退出操作保留清晰的视觉层级。
- **实现**。优先复用[通用按钮样式](../../core/packages/client/app/globals.css)中的 `.btn-primary` 和 `.btn-secondary`。胶囊采用 `border-radius: 999px`，操作按钮采用 `border: 0`，用留白和间距分组。保留按压反馈、禁用状态和键盘焦点，兼顾深浅主题、中英文窄屏和触控热区。
- **其他控件**。图标按钮、工具栏、分段选择器和筛选项沿用各自的共享组件与选中态。

### 密码保存与自动填充

- 网站新增或修改密码入口时，账号登录、设置和重置优先复用现有账号表单。独立口令（如资料库解锁、课程预览）复用 [PasswordInput 模块](../../core/packages/client/components/PasswordInput.tsx)导出的 `PasswordInput`、`CredentialUsername` 和 `rememberBrowserPassword`。页面只负责校验和业务提交，禁止另写密码输入框、显隐按钮或密码存储逻辑。
- 桌面和手机网页共用原生表单。可见账号字段标记 `autocomplete="username"`；账号已知时用 `CredentialUsername`。账号密码和独立口令使用各自稳定的凭据标识。当前密码标记 `current-password`，新密码和确认密码标记 `new-password`，提交时读取表单实际值，以接收密码管理器填入的内容。
- 登录、解锁、设置或重置成功后才请求密码管理器保存或更新；移除密码和注销确认仅使用自动填充。保存由用户和浏览器控制，浏览器不支持或用户拒绝保存时，原操作仍可完成。禁止将明文密码写入网页存储。一次性验证码和恢复密钥不作为可保存密码。

### 分段选择器

同一处并排展示几个选项、同一时间选中一项、选中后切换同一内容区的视图、模式或筛选条件，统一用 **分段选择器（segmented control）**。复盘详情的「复盘 / 原始 / 求解」是参照。网站从 `@/components/LiquidGlassChips` 导入，计时器共享 UI 从 `@cuberoot/timer-ui/liquid-glass-chips` 导入，两者使用同一个上游 Glisse `SegmentedControl`。

传入受控的 `value`、`onChange`、带双语标签的 `items` 和整组的 `ariaLabel`。页面继续负责 URL、筛选、权限和持久化。短标签沿用上游默认尺寸，长标签和窄容器由共享入口适配。使用 Glisse 自带的选中滑块、按住/拖动透镜和键盘操作；避免再画一层边框、滑块或 hover 效果。

独立操作（复制、下载）、多选筛选、布尔开关、下拉表单和跳转页面的导航有各自语义。判断依据是选项之间的关系，不能只看胶囊外形。


### 身份、品牌与公式

- **选手身份（2026-11-04）**用 `PersonLink` 或 `WcaPersonIdentity`，传 `flag`，保留姓名模式、曾用名、历史国籍与点击行为。表格国旗跨行对齐，禁止单页改 logo 尺寸或加外边距。组件选择、链接嵌套和对齐细则见 [cuber-name-display](../../.agents/skills/cuber-name-display/SKILL.md)。
- **厂商与培训机构 logo（2026-10-26）**。统一 `CubingBrandLabel` 和 `public/images/brands/`。保留品牌原色及轮廓，含有意义的内部白色图形。去掉装饰描边、外框、光晕，自带白边换无边素材。优先真实 SVG，禁嵌 PNG 冒充矢量。
- **公式详情**。`/alg` case 用 `AlgCaseView`、静态主图 `CaseThumb`、动画 `AlgPlayer`。多朝向保留主图与共享结构，桌面一行一朝向、左动画右公式。普通、编辑、F2L 入槽行共用 `AlgFormulaRow` / `AlgFormulaReadRow`。行尺寸只由 `components/alg-formula-row.css` 管理，编辑模式不加补偿。标签图标、工具图标和菜单文字（含 Portal）共用 `--alg-ui-size`，图标用 `1em`。详情、F2L 分组只传 `tags`，共享行定位、去重（`alg-row-tags.test.ts` 验渲染和调用边界）。展开工具、输入聚焦保持行尺寸，切换模式保留选中。
  - 改公式行组件或布局 CSS 时运行 `pnpm --filter @cuberoot/client test:alg-layout`。实测宽窄屏、触屏、分组、长公式和加粗坐标。本地 Chrome，CI Playwright Chromium，无需 Next 或数据库。
- **魔方静态图（2026-10-16）**。`/alg`、`/recon`、`/timer` 及同类页复用 `CaseThumb`、`VisualCube` 或计时器绘图器。少量图用 `local`，长列表、选择网格、旧成绩加 `loading="lazy"`。参数、回归及网络图例外见 [visualcube](../../.agents/skills/visualcube/SKILL.md)。

## 图片压缩

- 网页保存照片或截图时优先复用 [image-compression.ts](../../core/packages/client/lib/image-compression.ts) 的 `compressImage(source, options)`。传入 Canvas、File 或 Blob，返回压缩后的 Blob。默认长边最多 2048 像素，等比缩小，质量 0.90，优先 WebP，浏览器不支持时用 JPEG。文件名后缀和上传类型跟随返回的 `blob.type`。
- 数帧纯画面用质量 0.90，整页截图用 0.86。需要 Base64 和预览地址的上传表单复用 [image-upload.ts](../../core/packages/client/lib/image-upload.ts) 的 `prepareImageUpload`。两条路径共用缩放和格式检测，选择一条即可，避免重复压缩。
- 需要透明通道、动画或逐像素保真的素材保留对应格式。压缩工具只处理本地像素，上传、可见性和授权由业务入口管理。

## 主题/颜色

- 写 CSS 色值前读 [theme-tokens](../../.agents/skills/theme-tokens/SKILL.md)，禁硬码灰阶。
- **设备图**。`/dev/expenses`、`/dev/infrastructure` 新设备同次配齐准确型号、配色的产品图。`infrastructure-costs.ts` 的 `imageSrc` 保持必填。保留用户给出的完整型号（含屏幕版本，普通屏不可代替 PROLED XDR）。优先官方或用户素材，复用 `.infra-equipment-art` / `.infra-equipment-image` 的尺寸、比例、留白和对齐。禁通用图标及其他型号或空白占位。
- **图片透明与缓存**。用真实透明抠图，禁烘焙底色（含棋盘格）。验产品外像素透明度并预览深浅背景。`next/image` 保留 `unoptimized`（曾输出白底 JPEG）。替换浏览过的同名图须换 URL。见[素材记录](../design/equipment-images.md)。
- **材质命名**按 Apple 的两类材质区分：标准材质（standard materials）和 Liquid Glass。中英文文案均使用 Liquid Glass，描述模糊效果时统一用“背景模糊”（background blur）。Foundation 的 `frosted`、`lens` 是 Web 实现的光学参数；Apple 为 Liquid Glass 定义的两种变体是 `regular` 和 `clear`。见 [Apple 材质指南](https://developer.apple.com/design/human-interface-guidelines/materials)。
- **玻璃**定义在 `@app-foundation/ui-controls/glass-surface.css`，经 `@cuberoot/app-ui/appearance.css` 接入。本站 `appearance-material.css` 绑定主题并兼容旧变量，`site-surfaces.css` 适配旧页面。新表面用 `data-site-surface="panel|popover|heading"`，独立绘制层用 `af-glass-surface`。页面负责布局和状态色，共享材质负责折射、反光边、无障碍回退。多余底框只约束已确认位置，候选不自动扩大范围，复用材质 Hook/CI。截图巡检按需，不作日常开发或提交门槛。见[玻璃回归](../design/glass/glass-menu-regression.md)。
- 既有页面的玻璃选择器通过 `@reference` 引用 `components/glass-utilities.css`，按用途使用 `site-glass-panel/menu/dialog/heading`，保留页面作用域。分段选择器沿用 [Glisse 共享组件](#分段选择器) 的轨道、滑块和透镜。全站从首屏启用共享毛玻璃，使用纯色底图、切换配色或底图加载失败时也保持同一材质。
- **提示**。按钮或链接的短悬停提示用 `components/Tooltip`，如 `<Tooltip content={tr({zh,en})}>{(tip) => <button {...tip}>…</button>}</Tooltip>`。触发 props 挂实际元素，合并同名事件。组件处理 hover/focus、Escape、移入提示、Portal、视口钳制。页面禁自写气泡、blur/透明度或以原生 `title` 代替设计提示。Hook/CI 共用材质扫描器拦截 `content: attr(data-tooltip/data-tip/title)` 伪元素，范围不含任意 JSX 或动态样式。可交互内容避开 Tooltip。点击说明用 InfoTooltip。Portal 继承全站主题，局部配色预览单独核验。

## 项目菜单短名

### 项目图标先进入图标库（维护者要求，2026-10-20）

按 [wca-event](../../.agents/skills/wca-event/SKILL.md) 先入共享 SVG 库、生成映射并核验图标库，再用同一键接入各端。新增模拟器同次交付图标。源文件、图形要求、双语别名、例外及验证命令见该技能。

项目目录直接写双语短名。分组、选中项及提示均省「魔方」，三维尺寸省乘号（`233`、`334`、`335`），左侧文字与提示一致。保留 ID、计算及保存值，正文用词照常。新数据源纳入 wca-event 所列守卫。

## 圆角

网站和独立工具页共用 [site-corners.css](../../core/packages/client/public/tools/shared/site-corners.css) 中的 `--lg-corner-shape`，尺寸沿用组件的 `border-radius`。开关轨道、面板、分段选择器和玻璃透镜都继承这一设置。浏览器原生绘制，旧引擎回退到普通圆角。真圆用 `border-radius: 50%`，内联样式同时标记 `data-corner-shape="round"`。独立 SwiftUI 曲线研究样本见 `/dev/continuous-corners`。

## 导航

先查 `@app-foundation/navigation-ui` 的 README 和导出。通用布局、动画及圆角归共享包，业务菜单与权限归本站。内部工作台和联系页侧栏均复用该包，入口为 `core/packages/client/app/[lang]/{workspace,contact}/page.tsx`。
