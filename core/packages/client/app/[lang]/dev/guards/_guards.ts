// Data for /dev/guards, shared with tests/dev-guards-drift.test.ts (which keeps this
// honest: every guard test must carry a `guard-registry` marker comment, and every test
// filename referenced below must carry that same marker — see that test file for the
// exact contract). Edit this file, not duplicated data in page.tsx.

export interface PairedGuard {
  id: string;
  scope: 'project' | 'user';
  hook: string;
  test: string;
  baseline: string;
  zh: { title: string; desc: string };
  en: { title: string; desc: string };
}

export const PAIRED_GUARDS: PairedGuard[] = [
  {
    id: 'unprotected-memory-compute',
    scope: 'project',
    hook: 'block-unprotected-memory-compute.mts',
    test: 'codex_hook_adapters.test.ts',
    baseline: '0',
    zh: { title: '大内存计算防交换启动检查', desc: '默认拦截尚无系统级防交换保护的已登记计算入口，包括双底 ZBLL、H48 大表生成、大表分析器（含半槽）、打乱统计和 Reconer 视觉模型训练/批量推理、视频帧处理和观测搜索。Reconer 的 doctor、audit、help 与视频入口 --plan 仍可只读运行。H10 求解按 2026-10-12 授权持续监控；Opt1–9、Rust H10 和泛化 H0–H10 研究仅经 cube48opt-rust/guard.mts 启动。泛化 solve-h48/query-h48 要求 CUBEOPT_BACKEND=h48、CUBEOPT_H=0..10 与 CLI、实际表大小和表头一致，沿用资源锁、时限、Swapouts 基线及至少 2 GiB 余量，触线停止且不得重设基线续跑。此次泛化不新增建表或其他批量、长期任务授权。CubeRoot Opt11 当前仅编写代码，CLI 与 guard 均拒绝运行，不接受 Opt10 的运行凭据。除 2026-11-10 已授权日常 Egg 现有表求解外，H11 仅允许代码、静态检查和不接触其表文件的小数据算术测试；本机禁止建表、文件加载或映射、查表、求解和基准，经过 guard 也不豁免。按命令段检查，前一个 guard 不放行后续直接计算。AUF 保留精确命令、代码 hash 与期限限制。2026-11-10 的 MBP 完整统计仅以一次性凭据放行固定提交的精确 SSH 入口，保留资源监控，失败不自动重试；未使用凭据于 11 月 12 日 00:00 UTC 到期。静态查看、小表校验及普通开发可用。CI 验证分类与注册；修改后仍需新会话信任并验证真实拦截，不证明系统禁用 swap，也不覆盖手动终端、已运行进程或任意间接脚本。' },
    en: { title: 'No-swap startup check for large computations', desc: 'Blocks registered double ZBLL, H48 table generation, large-table analyzers (including half slots), scramble statistics and Reconer vision training/batch inference, video frame processing and observation search without verified OS swap protection by default. Reconer doctor, audit, help and video-entry --plan remain available for inspection. H10 solving uses monitoring under the 2026-10-12 authorization; Opt1–9, Rust H10 and generic H0–H10 research must use cube48opt-rust/guard.mts. Generic solve-h48/query-h48 require CUBEOPT_BACKEND=h48 and CUBEOPT_H=0..10 matching the CLI, actual table size and header. Resource locks, deadlines, Swapouts baselines and at least 2 GiB headroom remain mandatory; protection stops must not be bypassed by resetting baselines. Generalization grants no new table-generation, batch or long-running task authorization. CubeRoot Opt11 is currently source-only: both the CLI and guard reject execution, including with Opt10 receipts. Except for the authorized daily Egg solving with existing tables from 2026-11-10, H11 permits code, static checks and small arithmetic tests without accessing its table files; local generation, file loading or mapping, queries, solving and benchmarks are prohibited, including through the guard. Each shell segment is checked separately. AUF retains exact-command, code-hash and expiry restrictions. The 2026-11-10 full MBP statistics run has a one-use receipt for an exact SSH entry and pinned revision, with resource monitoring and no automatic retries; unused approval expires on November 12 at 00:00 UTC. Static inspection, small-table checks and ordinary development remain available. CI checks classification and registration; changed hooks still need trust and live interception verification in a new session. This does not establish OS swap enforcement or cover manual terminals, existing processes or arbitrary indirect scripts.' },
  },
  {
    id: 'decorative-middot',
    scope: 'project',
    hook: 'block-decorative-middot.mts',
    test: 'decorative-middot-guard.test.ts',
    baseline: '0',
    zh: { title: '用间距分组', desc: '检查中英文界面、样式和服务端展示文本里的装饰性中间点。保留指法记号与数学运算。必要的特殊用法可在同一行写 allow-middot 并注明原因。' },
    en: { title: 'Group fields with spacing', desc: 'Checks display strings, styles and server labels for decorative middle dots. Finger notation and mathematical products are allowed. Document exceptional uses inline with allow-middot and a reason.' },
  },
  {
    id: 'puzzle-menu-label',
    scope: 'project',
    hook: 'block-puzzle-menu-label.mts',
    test: 'puzzle-menu-label-guard.test.ts',
    baseline: '0',
    zh: { title: '项目菜单短名', desc: '项目菜单名称不得含「魔方」，三维尺寸省略乘号（233、334），左侧文字标签同样遵守。Hook 检查已登记项目目录的新增名称，含 Web 与安装版共用的计时器目录及 nameZh/nameEn 字段；CI 扫描完整目录并检查统一菜单展示规则。新增目录时同步登记，正文不受此限制。' },
    en: { title: 'Short puzzle menu names', desc: 'Chinese puzzle menu names omit the generic cube suffix; three-dimensional sizes use 233 or 334, including text badges. The hook checks added names in registered catalogs, including the shared Web/app timer catalog and nameZh/nameEn fields. CI checks full catalogs and shared menu formatting. Register new catalogs when adding them. Article text is unrestricted.' },
  },
  {
    id: 'css-position-cascade',
    scope: 'project',
    hook: 'block-css-position-cascade.mts',
    test: 'css-position-cascade-guard.test.ts + codex_hook_adapters.test.ts',
    baseline: '0',
    zh: { title: '共享控件定位与偏移复位', desc: '拦截已纳管共享控件的单 class 定位覆盖，避免 CSS 加载顺序改变按钮位置；absolute/fixed 改 relative 时显式重置偏移，改 static 时重置 transform/translate。Hook 重建完整多文件补丁，CI 共用扫描器检查 Web、app-ui、timer-ui 和 shared。规则内 allow-css-position 必须写具体理由；复杂选择器、CSS Modules、动态 class 与真实视口仍需浏览器验收。' },
    en: { title: 'Shared control positioning and offset resets', desc: 'Blocks single-class positioning overrides for registered shared controls so CSS load order cannot change control placement. Reset offsets when moving from absolute/fixed to relative, and transform/translate when moving to static. The hook reconstructs complete multi-file patches; CI uses the same scanner for Web, app-ui, timer-ui and shared. A rule-local allow-css-position exception needs a reason. Complex selectors, CSS Modules, dynamic classes and actual viewport behavior still require browser verification.' },
  },
  {
    id: 'manual-search',
    scope: 'project',
    hook: 'hook-detect-manual-search.mjs',
    test: 'manual-search-guard.test.ts',
    baseline: '0',
    zh: { title: '搜索随输入更新', desc: '检查可识别搜索框的回车、表单提交和搜索按钮绑定，提示复用 SearchInput 随输入更新。附加导航或重计算须在标签前写 allow-manual-search 及具体理由。Hook 检查补丁应用后的源码，CI 全量复查；静态检查不能证明任意回调确实更新结果，也不覆盖间接绑定。' },
    en: { title: 'Search as you type', desc: 'Checks Enter, form submission and search-button handlers around recognizable search fields, directing edits to live SearchInput updates. Extra navigation or expensive computation needs an allow-manual-search reason before the tag. The hook checks proposed source and CI scans all source; static checks cannot prove arbitrary callbacks update results or cover indirect wiring.' },
  },
  {
    id: 'site-material',
    scope: 'project',
    hook: 'hook-detect-site-material.mjs',
    // Includes the 11 scenery-content policies for formula/reconstruction
    // reading sections; CI also requires their transparent adapters to remain.
    // Real write rejection verified 2026-10-15; see docs/design/glass/glass-menu-regression.md.
    test: 'site-material-guard.test.ts',
    baseline: '0',
    zh: { title: '背景材质统一复用', desc: '玻璃材质在 glass-material.css 定义，公共适配放 site-surfaces.css。底框规则仅针对 site-surface-policy.mts 中已确认的布局容器，标题只约束分隔边线；复用现有 Hook 和 CI 扫描，不增加独立检查任务。audit:surfaces 和菜单巡检按需运行，不作为日常提交门槛。新候选先人工确认，正常卡片、控件和焦点边界不禁用。承载菜单的外层不能直接加模糊，短提示复用 Tooltip。静态检查不覆盖任意动态样式，例外沿用同一行 allow-site-material 及具体理由。' },
    en: { title: 'Shared background materials', desc: 'Define glass materials in glass-material.css and adapters in site-surfaces.css. Frame rules cover only reviewed layout containers in site-surface-policy.mts; headings only prohibit separator borders. Reuse the existing hook and CI scan without a separate job. Surface and menu browser audits run on demand, not on every commit. Review new candidates manually; preserve normal cards, controls and focus outlines. Do not filter menu hosts; reuse Tooltip for short hints. Static checks do not cover arbitrary dynamic styles. Exceptions use an inline allow-site-material reason.' },
  },
  {
    id: 'modal-dismiss',
    scope: 'project',
    hook: 'hook-detect-modal-dismiss.mjs',
    test: 'modal-dismiss-guard.test.ts',
    baseline: '0',
    zh: { title: '弹窗外部点击关闭', desc: '识别 backdrop、scrim、dialog-layer 和带 dialog 的 overlay,拦截未接关闭事件的遮罩。新改弹窗复用 useModalDismiss / useModalBackdrop,内部点击和拖出不误关。CI 全量扫描接线,交互测试验证共享行为;静态检查不能证明任意自写回调真的关闭弹窗。' },
    en: { title: 'Outside-click modal dismissal', desc: 'Detects backdrops, scrims, dialog layers and overlays containing dialogs without dismissal wiring. New or edited modals use useModalDismiss / useModalBackdrop to avoid inside-click and drag-out dismissal. CI scans wiring and interaction tests verify shared behavior; static analysis cannot prove arbitrary callbacks actually close a dialog.' },
  },
  {
    id: 'architecture-boundaries',
    scope: 'project',
    hook: 'check-architecture-boundaries.mjs',
    test: 'architecture-boundary-guard.test.ts + codex_hook_adapters.test.ts',
    baseline: '192 个旧债指纹（206 次出现）+ 34 条人工契约',
    zh: { title: '架构边界与公开入口', desc: 'Hook 与 CI 共用 AST 扫描器,检查跨包私有依赖、公开入口及子进程契约。package.json 的 build / build:* 直接声明的包顶层 scripts/ 入口按构建工具处理,生产代码不得导入这些 CLI。测试中的纯路径样本不算依赖;真实 import、路径构造、文件读写及进程调用仍受检查。其他子进程继续使用准确的人工契约,旧债只允许减少。' },
    en: { title: 'Architecture boundaries and public entry points', desc: 'The hook and CI share an AST scanner for private cross-package dependencies, public entry points and subprocess contracts. Package-local scripts/ CLIs directly declared by build or build:* use package.json as their build contract; production code cannot import them. Inert test path fixtures are data, while imports, path construction, file access and process calls remain checked. Other subprocesses still require exact manual contracts; legacy debt may only decrease.' },
  },
  {
    id: 'browser-regexp-lookbehind',
    scope: 'project',
    hook: 'block-browser-regexp-lookbehind.mts',
    test: 'browser-regexp-compat.test.ts',
    baseline: '0（6→0）',
    zh: { title: '浏览器端正则后行断言', desc: '浏览器会执行的 client、platform、shared、visualcube 源码禁用正则后行断言,避免 iOS 16.4 之前的 WebKit 在解析 chunk 时整页启动失败。改用捕获边界或显式前字符判断;Codex 写入即拦,CI 全量扫描。' },
    en: { title: 'Browser RegExp lookbehind', desc: 'Browser-delivered client, platform, shared, and visualcube source may not use RegExp lookbehind because WebKit before iOS 16.4 rejects the whole chunk while parsing. Use captured boundaries or an explicit previous-character check; Codex blocks writes immediately and CI scans the complete browser source surface.' },
  },
  {
    id: 'workspace-reparse-links',
    scope: 'project',
    hook: 'block-workspace-reparse-links.mts',
    test: 'workspace-reparse-links-guard.test.ts',
    baseline: '0',
    zh: { title: '临时目录链接正式工作区', desc: '临时验证目录和 worktree 禁止通过 Junction 或 SymbolicLink 复用正式 node_modules / packages。每个验证树独立 pnpm install --offline --frozen-lockfile,由 pnpm store 安全去重;Codex 命令写入前拦截,CI 锁定危险命令与安全替代路径。' },
    en: { title: 'Disposable trees linking into the live workspace', desc: 'Temporary verification trees and worktrees may not reuse live node_modules or packages through junctions or symlinks. Each tree runs its own pnpm install --offline --frozen-lockfile and relies on the pnpm store for safe deduplication; Codex blocks link creation before execution and CI pins both dangerous commands and the safe replacement.' },
  },
  {
    id: 'toggle-side',
    scope: 'project',
    hook: 'block-toggle-side.mts',
    test: 'toggle-side-guard.test.ts',
    baseline: '0',
    zh: { title: '开关在右', desc: '共享 BoolToggle 与计时设置行文字在左、开关在右；禁止 CSS reverse/order/rtl 反转。覆盖 Web、timer-ui 与 app-ui，CI 检查完整源码，Hook 检查新增片段。' },
    en: { title: 'Switch on the right', desc: 'Shared boolean labels precede switches. No CSS reverse/order/rtl overrides across Web, timer-ui or app-ui. CI checks full sources; the hook checks added fragments.' },
  },
  {
    id: 'checkbox',
    scope: 'project',
    hook: 'hook-detect-raw-checkbox.mjs',
    test: 'no-raw-checkbox.test.ts',
    baseline: '0（113→0）',
    zh: { title: '裸 checkbox', desc: '禁 <input type="checkbox">,布尔开关统一走 BoolToggle（左文字 + 右滑钮）。表单提交选项（记住设备、同意协议等）和多选列表使用勾选框,行内 allow-checkbox 豁免。' },
    en: { title: 'Raw checkbox', desc: 'No bare <input type="checkbox"> — boolean toggles go through BoolToggle (left label + right switch). Use checkboxes for form choices (remembering a device or accepting terms) and multi-select lists. Document them with inline allow-checkbox.' },
  },
  {
    id: 'date-input',
    scope: 'project',
    hook: 'hook-detect-raw-date-input.mjs',
    test: 'date-input-reuse-guard.test.ts',
    baseline: '0（18→0）',
    zh: { title: '日期输入重复造轮', desc: '日期单值统一走 DateInput,日期范围统一走 DateRangeInput,固定显示 yyyy-mm-dd 并使用站内双语日历。Codex 写入即拦裸 type="date" 和 text + yyyy-mm-dd 冒充控件,CI 全量扫描。' },
    en: { title: 'Date-input reimplementations', desc: 'Date-only values use DateInput and ranges use DateRangeInput, with fixed yyyy-mm-dd display and the site-localized calendar. Codex blocks raw type="date" and text lookalikes at write time; CI scans all app code.' },
  },
  {
    id: 'component-reimplementation',
    scope: 'project',
    hook: 'hook-detect-component-reimplementation.mjs',
    test: 'component-reuse-guard.test.ts',
    baseline: '关闭按钮 79 ↓;项目选择器 0;选手选择器嵌套 label 0;BackHome 根节点 14 ↓',
    zh: { title: '组件复用与放置契约', desc: '规则表拦高置信度的重复造轮子和错误放置。WcaPersonPicker 禁嵌入原生 label，避免 Safari 将选中点击转发给清除按钮；hook 重建完整补丁结构，CI 共用 AST 扫描 Web、app-ui 和 timer-ui。手写关闭/清除叉号统一复用 ClearButton;页面内项目选择统一复用 PuzzlePicker(/wca 展开式项目行用 WcaEventSelector);BackHome 必须位于与正文同宽的 header/topbar/wrap。Codex apply_patch 写入即拦,CI 对零存量规则保持为零、对旧存量只降不升;确有例外时行内写 allow-component-reimplementation 和理由。' },
    en: { title: 'Component reuse and placement contracts', desc: 'A rule registry blocks high-confidence reinventions and unsafe placement. WcaPersonPicker cannot be nested inside native labels: Safari can forward selection clicks to the new clear button. The hook reconstructs complete patches; CI shares the AST scanner across Web, app-ui and timer-ui. Close/clear crosses use ClearButton; page-local puzzle selection uses PuzzlePicker (expanded /wca event rows use WcaEventSelector); BackHome stays in the same-width header/topbar/wrap as the body. Codex apply_patch is blocked at write time; CI keeps zero-debt rules at zero and ratchets legacy debt down. Real exceptions need an inline allow-component-reimplementation reason.' },
  },
  {
    id: 'puzzle-image-state-parity',
    scope: 'project',
    hook: 'hook-detect-puzzle-image-state-parity.mjs',
    test: 'puzzle-image-state-parity-guard.test.ts',
    baseline: '0',
    zh: { title: '魔方图状态一致性', desc: '实时预览与 SVG/PNG 导出必须来自能完整表达当前状态的同一来源。PuzzleImageStudio 宿主显式声明 staticFallbackExact;静态渲染器无法表达阶段、遮罩或实时局面时等待 engineSvg,禁止冷启动静默退回完整魔方。Codex 写入即拦,CI 扫全站宿主和核心回退顺序。' },
    en: { title: 'Puzzle-image state parity', desc: 'Live previews and SVG/PNG exports must share a source that fully represents the visible state. Every PuzzleImageStudio host declares staticFallbackExact; when the static renderer cannot encode a stage, mask, or live position, exports wait for engineSvg instead of silently falling back to a full puzzle. Codex blocks invalid writes and CI scans every host plus fallback ordering.' },
  },
  {
    id: 'nested-links',
    scope: 'project',
    hook: 'hook-detect-nested-links.mjs',
    test: 'no-nested-links.test.ts',
    baseline: '0',
    zh: { title: '链接嵌套链接', desc: '禁 <a> / Link / AppLink / PersonLink 互相嵌套；浏览器会生成非法 <a> 套 <a>，React 只在运行时抛 hydration error，而 typecheck 仍会绿。hook 在内存中还原待写文件即时拦截，CI 用同一 AST 检测器全量兜底。' },
    en: { title: 'Links nested inside links', desc: 'No nesting among <a>, Link, AppLink, and PersonLink. Browsers receive invalid <a> inside <a>; React reports it only at runtime while typecheck stays green. The hook reconstructs the proposed file in memory before blocking, and CI scans all TSX with the same AST detector.' },
  },
  {
    id: 'ssr-volatile-state',
    scope: 'project',
    hook: 'hook-detect-ssr-volatile-state.mjs',
    test: 'ssr-volatile-state-guard.test.ts',
    baseline: '0（2→0）',
    zh: { title: 'SSR 首屏状态不可复现', desc: 'useState 首次渲染禁调用 Math.random、Date.now 或浏览器存储读取，否则服务端与客户端生成不同 HTML 并触发 hydration error。使用固定初值，hydration 后再更新；外部存储走带服务端快照的 useSyncExternalStore。确定不参与 SSR 的子树可写 allow-hydration-volatile-state 并说明理由。Codex 写入即拦，CI 全量扫描。' },
    en: { title: 'Non-reproducible SSR initial state', desc: 'A useState initializer may not call Math.random, Date.now, or browser storage because server and client would emit different HTML and trigger a hydration error. Use a fixed initial value and update after hydration, or use useSyncExternalStore with a server snapshot for external storage. Subtrees proven not to participate in SSR may use allow-hydration-volatile-state with a reason. Codex blocks writes and CI scans all TSX.' },
  },
  {
    id: 'static-onclick',
    scope: 'user',
    hook: 'block-static-onclick-button.ps1',
    test: 'no-static-element-onclick-button.test.ts',
    baseline: '45 ↓',
    zh: { title: '假按钮（静态元素 onClick）', desc: '<div>/<span> 挂 onClick 当按钮 —— iOS Safari（实测 iOS 26）不可靠把 tap 合成 click,选择器点不动,:hover 还伪装成"已选中"。必须真 <button> 或 role="button" + tabIndex + onKeyDown。' },
    en: { title: 'Fake buttons (onClick on static tags)', desc: '<div>/<span> with onClick as a button — iOS Safari (tested on iOS 26) doesn’t reliably synthesize tap→click, leaving pickers untappable while :hover fakes "selected". Must be a real <button> or role="button" + tabIndex + onKeyDown.' },
  },
  {
    id: 'button-nav',
    scope: 'user',
    hook: 'block-button-navigation.ps1',
    test: 'no-button-navigation.test.ts',
    baseline: '0',
    zh: { title: '按钮当链接', desc: 'onClick 里直接 router.push/replace 当导航 —— 中键/Ctrl 点开新标签页失效,复制链接、SEO、爬虫可达全丢。站内跳转一律真 <a> / AppLink。' },
    en: { title: 'Buttons as links', desc: 'onClick calling router.push/replace as navigation breaks middle-click/Ctrl-click new-tab, copy-link, SEO and crawlers. Internal navigation must be a real <a> / AppLink.' },
  },
  {
    id: 'raw-history',
    scope: 'user',
    hook: 'block-raw-history-url-state.ps1',
    test: 'url-state-no-raw-history.test.ts',
    baseline: '0',
    zh: { title: '裸 history.pushState / popstate', desc: '页内 URL 状态一律走 nuqs（useQueryState）,禁手写 history.pushState/replaceState + popstate 监听。maplibre / canvas / zustand 等重组件走 ALLOWLIST 豁免。' },
    en: { title: 'Raw history.pushState / popstate', desc: 'Page-level URL state goes through nuqs (useQueryState) — no hand-rolled history.pushState/replaceState + popstate listeners. Heavy components (maplibre, canvas, zustand stores) are exempted via an ALLOWLIST.' },
  },
  {
    id: 'ime-input',
    scope: 'user',
    hook: 'block-nuqs-ime-input.mjs',
    test: 'ime-safe-search-input.test.ts',
    baseline: '0',
    zh: { title: 'IME 不安全的搜索框', desc: '<input>/<textarea> 的 value 直接绑 nuqs 状态,每次按键写回 URL 会打断中文/日文输入法合成。统一走 <SearchInput>(已内置 composition 处理)。' },
    en: { title: 'IME-unsafe search input', desc: 'An <input>/<textarea> with its value bound directly to a nuqs state writes back to the URL on every keystroke, breaking CJK input-method composition. Use <SearchInput> (composition handling built in).' },
  },
  {
    id: 'anchored-panel',
    scope: 'project',
    hook: 'hook-detect-unclamped-anchored-panel.mjs',
    test: 'anchored-panel-clamp.test.ts',
    baseline: '21 ↓',
    zh: { title: '锚定下拉面板未钳视口', desc: '挂在触发钮下方的浮层(position:absolute + top:~100%)在触发钮靠右时右缘越出视口被裁(issue #29 首页两个 picker 手机端被切)。新面板必须挂 usePanelClamp 并在 CSS 注明 anchored-panel: clamped,或确证安全注明 anchored-panel: safe;两侧钉死 / width:100% 的形态自动豁免。运行时实测走 audit:overflow 的 popup pass。' },
    en: { title: 'Anchored panel without viewport clamp', desc: 'A panel anchored under its trigger (position:absolute + top:~100%) gets clipped at the right viewport edge when the trigger sits near it (issue #29: both homepage pickers on phones). New panels must wire usePanelClamp and declare anchored-panel: clamped in the CSS (or anchored-panel: safe with a reason); left+right-pinned / width:100% shapes are auto-exempt. Runtime verification via the audit:overflow popup pass.' },
  },
  {
    id: 'raw-localstorage',
    scope: 'user',
    hook: 'block-raw-localstorage-setitem.ps1',
    test: 'no-raw-localstorage-setitem.test.ts',
    baseline: '0（95→0）',
    zh: { title: '裸 localStorage.setItem', desc: '禁裸 localStorage.setItem / window.localStorage.setItem —— 线上源的 ~5MB 配额常被 timer 自动备份塞满,裸写在事件处理器里抛 QuotaExceededError 会把后续状态更新一起炸掉(2026-07 trainer 全选线上点了没反应就是这个)。一律走 lib/safe-storage 的 persistItem(捕获配额错、驱逐可再生缓存后重试、永不抛)。自带驱逐-重试循环的兜底行内 allow-raw-localstorage 豁免。' },
    en: { title: 'Raw localStorage.setItem', desc: 'No bare localStorage.setItem / window.localStorage.setItem — the origin’s ~5MB quota is routinely packed by timer auto-backups, so a raw write throws QuotaExceededError inside an event handler and takes the following state update down with it (that’s exactly why trainer select-all silently did nothing on prod in 2026-07). All writes funnel through lib/safe-storage’s persistItem (catches the quota error, evicts regenerable caches, retries, never throws). Fallbacks with their own evict-retry loop are exempt via inline allow-raw-localstorage.' },
  },
  {
    id: 'traditional',
    scope: 'project',
    hook: 'hook-detect-traditional.mjs',
    test: 'i18n-removal-guard.test.ts + i18n-no-isz-text-ternary.test.ts',
    baseline: '0（419→0）',
    zh: { title: '手写繁体 / 内联语言三元', desc: '全站只服 en + 简体。禁手敲繁体字(繁体走 OpenCC 生成器),禁残留 zh-Hant 标识符,禁新写 isZh 驱动的内联中英文案三元(一边中文一边英文那种写法)—— 一律 tr() / <T> / useT() / t() 收口。' },
    en: { title: 'Handwritten Traditional / inline language ternary', desc: 'The site serves only en + Simplified. No hand-typed Traditional characters (generated via OpenCC), no leftover zh-Hant identifiers, no new isZh-driven inline ternary that branches directly between a CJK string and an English string — all text funnels through tr() / <T> / useT() / t().' },
  },
  {
    id: 'forwarded-for',
    scope: 'project',
    hook: 'hook-detect-server-forwarded-for.mjs',
    test: 'server-no-forwarded-for.test.ts',
    baseline: '0（21→0）',
    zh: { title: '可伪造 X-Forwarded-For 作 IP', desc: '禁在 server 源码读取 X-Forwarded-For 头作请求 IP 来源 —— XFF 由客户端自填,谁都能伪造 → IP / visitor_id / 国家 spoofing、绕限流、污染统计。请求 IP 统一走 getIp(c)(utils/analytics_helpers.ts 单一源,只读 nginx 写入的可信 x-real-ip);原来 21 个 route 各抄一份带 XFF 回退的本地 getIp,已收敛成这一份。确有正当用途(仅记录原始 XFF 链、绝不用于身份判定)行内 allow-forwarded-for 豁免。' },
    en: { title: 'Forgeable X-Forwarded-For as IP', desc: 'No reading the X-Forwarded-For header as the request IP source in server code — XFF is client-set and anyone can forge it → IP / visitor_id / country spoofing, rate-limit bypass, polluted analytics. Request IP funnels through getIp(c) (utils/analytics_helpers.ts, the single source, reads only nginx’s trusted x-real-ip); 21 routes each had their own local getIp with an XFF fallback, now collapsed to this one. Genuine uses (logging the raw XFF chain, never for identity) are exempt via inline allow-forwarded-for.' },
  },
  {
    id: 'comp-name-year',
    scope: 'project',
    hook: 'hook-detect-comp-year-regex.mjs',
    test: 'comp-year-single-source.test.ts',
    baseline: '0（3 份手抄 → 1 份）',
    zh: { title: '比赛名年号各剥各的', desc: '全站规则:比赛年份已经写在页面上(同行日期列 / 卡片日期 / 年份分组标题)时,比赛名里不再重复年号 —— 人物页成绩表原先是「夹江公开赛2026」压着「2026-07-25」(issue #65)。这条规则曾被三处各抄一份正则实现(CompCard、OngoingComps、CompDetailPage),口径互不相同还漏了人物页。现在唯一实现是 lib/comp-localize.ts 的 stripCompYear,调用点走 localizeCompName(…, { date }) 或 <CompCell date={…} />;CompCell 的 date 是必填(string | null),逼每个调用点表态 —— 页面没显示年份的地方(搜索下拉、无日期列的榜单)传 null 保留年号。再手搓「尾部四位年」正则直接红。' },
    en: { title: 'Comp-name year stripped ad hoc', desc: 'Site-wide rule: when the competition year is already on the page (same-row date column, card date, year group header), the comp name must not repeat it — the person page used to stack "夹江公开赛2026" right on top of "2026-07-25" (issue #65). The rule had three separate hand-written implementations (CompCard, OngoingComps, CompDetailPage), none of them agreeing and none covering the person page. The single implementation is now stripCompYear in lib/comp-localize.ts, reached via localizeCompName(…, { date }) or <CompCell date={…} />; CompCell’s date prop is required (string | null) so every call site takes a position — pass null where no year is shown (search dropdowns, tables without a date column) and the year stays. Hand-rolling a trailing-year regex turns CI red.' },
  },
  {
    id: 'recon-ground-truth',
    scope: 'project',
    hook: 'recon-ground-truth-gate.mts',
    test: 'recon-ground-truth-gate.test.ts + recon_ground_truth.test.ts + recon-ground-truth-display.test.ts',
    baseline: '当前集合全量',
    zh: { title: '复盘 Ground Truth 未验证', desc: '管理员管理器维护人工确认样本，真实计时记录仅在用户明确说“收录到回归测试”并确认原始记录及答案后参加统一检查；待确认样例退出正式检查，历史保留，修改记录或答案会使确认失效。统一检查遍历已确认样本，覆盖公式匹配到最终显示的动作、标签、色块、图示和链接。安装依赖时自动启用 Git pre-commit；涉及复盘的提交自动检查全部样本，同一份内容通过后才复用结果。失败或检查期间改动会阻止提交，暂存与工作区不一致也会拦截。Codex 只做准备检查，测试由 Git 执行，CI 再独立验证。每次运行保留成功或失败记录，现有 ground-truth 页可查看历史、逐例实际显示与具体复盘；管理员集中同步失败时本机记录继续保留。' },
    en: { title: 'Unverified reconstruction ground truth', desc: 'The admin manager maintains manually confirmed cases. The existing unified check runs only explicitly user-approved real timer regressions (pending cases keep their history but are excluded; changes to the recording or answer invalidate approval) through library matching and final displayed moves, labels, color chips, diagrams and links. Dependency installation enables Git pre-commit automatically. Relevant commits run the full suite unless the exact content already passed. Test failures, edits during verification and staged/worktree differences block commits. Codex only preflights readiness; Git owns the test run and CI verifies independently. Each run retains passes or failures for the existing ground-truth page, with per-case output and replay links. Failed administrator cloud synchronization preserves local history.' },
  },
];

export interface CiGuard {
  id: string;
  test: string;
  zh: { title: string; desc: string };
  en: { title: string; desc: string };
}

export const CI_GUARDS_UI: CiGuard[] = [
  {
    id: 'auth-render-imports',
    test: 'auth-render-imports.test.ts',
    zh: { title: '登录态首屏一致性', desc: 'ESLint no-restricted-imports 限制页面、组件与 hooks 导入 useAuthStore / isAdmin，统一使用 useAuthUser / useIsAdmin。命令走 authActions，异步账号核对用 getAuthUser；这些命令接口不能用于渲染。lint:auth 接入 CI，首屏回归验证游客、用户、管理员及会话变化。' },
    en: { title: 'Auth hydration consistency', desc: 'ESLint no-restricted-imports prevents pages, components and hooks from importing useAuthStore / isAdmin; render with useAuthUser / useIsAdmin. Use authActions for commands and getAuthUser for async identity checks, never for rendering. CI runs lint:auth; hydration tests cover guests, members, admins and session changes.' },
  },
  {
    id: 'wca-record-filters',
    test: 'wca-record-filters.test.ts',
    zh: { title: '纪录统计筛选与数据一致性', desc: '按生成器源码自动发现使用 recordScope、record_scopes 或旧 Continental 分区模式的纪录统计。CI 同源检出其 JSON，逐个验证非空、唯一且可达的筛选组合，并检查地区、级别、项目与类型取值。缺少生成数据也会失败；新数据形态仍需扩展发现规则及语义审查。' },
    en: { title: 'Record-statistic filters match data', desc: 'Discovers record generators using recordScope, record_scopes or legacy Continental sections. CI checks out the same JSON files and verifies every nonempty, unique, reachable filter bucket and its region, tier, event and type. Missing generated data fails; new data shapes still need discovery and semantic review.' },
  },
  {
    id: 'cubing-term-blacklist',
    test: 'i18n-cubing-term-blacklist.test.ts',
    zh: { title: '魔方术语错译', desc: 'AI 写双语文案按通用语感直译魔方黑话(Overwork≠劳累义直译、Commutator≠通用数学直译、Finger Trick≠逐字直译),语法全对但社区不这么说 —— 正确译法依次为「复用 / 换位子 / 指法」。权威译法单一源 = /wiki 的 glossary.json(713 条中英对照);本守卫锁已修正错译的黑名单,发现新错译修完即加入。豁免行内 allow-cubing-term。' },
    en: { title: 'Cubing term mistranslations', desc: 'AI-written bilingual copy tends to translate cubing jargon literally (Overwork, Commutator, Finger Trick rendered as generic Chinese) — grammatical but not what the community says; the approved terms are 复用 / 换位子 / 指法. The single source of approved translations is the /wiki glossary.json (713 EN/ZH entries); this guard locks a blacklist of corrected mistranslations, growing as new ones get fixed. Inline allow-cubing-term to exempt.' },
  },
  {
    id: 'results-url-null',
    test: 'wca-results-url-params.test.ts',
    zh: { title: 'URL 参数写 null 表示非默认值', desc: '/wca/results 有个 effect 把缺省的筛选参数补成派生值,而派生值不一定等于「写 null 想表达的意思」—— 实际踩过:「显示」toggle 的成绩态写成 show:null,派生规则却是缺省=选手,于是 toggle 点了立刻弹回、看着点不动。守卫从 effect 里现推受管键(show/type/country/gender/basis/year/month/q),禁止任何一个被写成 null,并锁死 update() 不做 `|| null` 折叠。' },
    en: { title: 'URL param set to null to mean a non-default', desc: '/wca/results has an effect that backfills missing filter params with their derived values — and the derived value isn’t necessarily what writing null was meant to express. Hit for real: the Show toggle wrote show:null for the Results state while the derivation defaults an absent param to Persons, so the toggle snapped straight back and looked dead. The guard re-derives the managed key set from the effect itself (show/type/country/gender/basis/year/month/q), forbids null for any of them, and pins update() against `|| null` collapsing.' },
  },
  {
    id: 'sort-arrow',
    test: 'sort-arrow-unified.test.ts',
    zh: { title: '自造排序箭头', desc: '禁 JSX 渲染 <ChevronsUpDown>(双向 ^v),表头排序指示统一走 SortArrow(↑/↓ 贴文字右侧,仅当前排序列显示)。' },
    en: { title: 'Hand-rolled sort glyph', desc: 'No JSX rendering of <ChevronsUpDown> (the bidirectional ^v) — table header sort indicators go through SortArrow (↑/↓ beside the label, shown only on the active column).' },
  },
  {
    id: 'css-bare-interactive',
    test: 'css-no-bare-interactive-descendant.test.ts',
    zh: { title: '容器后代裸交互选择器', desc: '禁 .容器 button/input/select/textarea {} 这类选择器 —— 特异性 0-1-1 压过共享组件自身的 0-1-0,塞进 ClearButton / PillToggle / Picker 会被无声压变形(本仓两次实际踩坑)。目标元素须加专属角色 class。' },
    en: { title: 'Bare-interactive descendant selectors', desc: 'No `.container button/input/select/textarea {}` selectors — specificity 0-1-1 silently crushes a shared component’s own 0-1-0 class the moment one is dropped inside (hit twice for real here). Target elements need a dedicated role class instead.' },
  },
  {
    id: 'pilltoggle-fit',
    test: 'pilltoggle-default-fit.test.ts',
    zh: { title: '布尔开关保留', desc: '二选一改用原生菜单后，确认 BoolToggle 仍保留左侧标签与右侧纯开关，开启和关闭状态语义不变。' },
    en: { title: 'Boolean switches preserved', desc: 'After two-choice controls move to native menus, verifies that BoolToggle still has a left label and a plain switch on the right, preserving both boolean states.' },
  },
  {
    id: 'fixed-width-dropdown',
    test: 'no-fixed-width-dropdown-root.test.ts',
    zh: { title: '下拉 root 死宽无 max-width', desc: '下拉 / 选择器 / 触发器的 root(类名以 -picker / -trigger / -dropdown / -combobox 结尾)禁写死宽 width ≥ 120px 而不配 max-width —— 塞进能被压窄的筛选栏 flex 列会窄屏溢出、压到相邻控件(国家框 .region-picker 220px 实测踩过)。root 应 width:100% / fit-content,或同规则块补 max-width:100%;真定尺小部件行内 allow-fixed-width 豁免。全机制经验式检查走 pnpm audit:overflow。' },
    en: { title: 'Fixed-width dropdown root without max-width', desc: 'A dropdown/picker/trigger root (class ending in -picker / -trigger / -dropdown / -combobox) can’t set a fixed width ≥ 120px without max-width — dropped into a squeezable filter-bar flex column it overflows on mobile and overlaps the next control (hit for real with the 220px .region-picker country box). Use width:100% / fit-content, or add max-width:100% in the same rule; genuinely fixed-size widgets exempt via inline allow-fixed-width. The full-mechanism empirical check is pnpm audit:overflow.' },
  },
  {
    id: 'solver-shared-base',
    test: 'scramble-solver-shared-base.test.ts',
    zh: { title: 'scramble/solver 复制粘贴求解器页', desc: '/scramble/solver 的单行 puzzle-optimal 求解器页(28 个)一律走共享基座 PuzzleSolverPage(config 驱动的 SolverSpec + 一行渲染),禁再各自手搓 SolveState / reqRef / renderSingle 那套 ~130 行样板。新写的 _*Solver.tsx 没 import PuzzleSolverPage → 集合变化直接红;真异形(自定义 UI,现只剩 Cube3 / Sq1)加进 BESPOKE 白名单当 review 信号。' },
    en: { title: 'scramble/solver copy-paste solver pages', desc: 'The single-line puzzle-optimal solver pages under /scramble/solver (28 of them) go through the shared PuzzleSolverPage base (config-driven SolverSpec + one-line render) — no more hand-rolled SolveState / reqRef / renderSingle (~130 lines each). A new _*Solver.tsx not importing PuzzleSolverPage changes the set and turns CI red; genuinely bespoke ones (custom UI — only Cube3 / Sq1 remain) join the BESPOKE allowlist as a review signal.' },
  },
  {
    id: 'owner-key-not-wca-id',
    test: 'owner-key-not-wca-id.test.ts',
    zh: { title: '归属键当 WCA id 拼链接', desc: '站内「作者 / 贡献者 / 投稿者」字段存的是归属键 ownerKey:绑了 WCA 的账号是真 wca_id,没绑的是合成 `u<uid>`。拿它直接拼档案页 = 死链(issue #45:/recon 详情页把复盘者 u144 拼成 worldcubeassociation.org/persons/u144,WCA 官网 404;站内 /wca/persons/u144 同样查无此人)。出链判定收敛在两个入口 —— 站内走 PersonLink(非 WCA id 自动降级成纯文本),WCA 外链走 Discussion 的 AuthorName;谁再拿 authorId / addedById / reconerId 这类变量手搓 persons 链接直接红。' },
    en: { title: 'ownerKey used as a WCA id in links', desc: 'Author/contributor/submitter fields store the site-wide ownerKey: a real wca_id for WCA-linked accounts, a synthetic `u<uid>` otherwise. Formatting that straight into a profile URL yields a dead link (issue #45: the /recon detail page turned reconstructor u144 into worldcubeassociation.org/persons/u144, a 404 upstream — and /wca/persons/u144 is equally unknown here). Link decisions funnel through two entry points: PersonLink for internal links (non-WCA ids degrade to plain text) and Discussion’s AuthorName for the outbound WCA link; hand-rolling a persons URL from authorId / addedById / reconerId turns CI red.' },
  },
  {
    id: 'hash-nav-single-source',
    test: 'hash-nav-single-source.test.ts',
    zh: { title: 'hash 锚点滚动+高亮各写一份', desc: '「点某项 → URL 片段 → 滚到它并高亮」原本六处各手搓(/wiki 词条、person 两张成绩表、/alg 公式卡、/wca/prediction 项目段、论坛帖子),ByCompList/ByEventView 更是逐字复制。已抽成 useHashHighlight(差异点 resolve / reveal / linger / highlightClass / onScroll / deps 全作 options)。除该 hook 外任何文件再挂 hashchange 监听 = CI 红,指回 hook;OAuth 回调等另类用途走 ALLOWLIST + 理由。' },
    en: { title: 'Hand-rolled hash-anchor scroll+highlight', desc: '"Click a thing → URL fragment → scroll to it and highlight" was hand-rolled in six places (wiki entries, the two person result tables, alg cards, prediction event sections, forum posts) — ByCompList/ByEventView near-verbatim copies. Unified into useHashHighlight (differences are options: resolve / reveal / linger / highlightClass / onScroll / deps). Any file other than that hook adding a hashchange listener turns CI red and points back to it; genuinely different uses (OAuth callback, global infra) go through the ALLOWLIST with a reason.' },
  },
  {
    id: 'alg-thumb-corner-mask',
    test: 'alg-thumb-corner-mask.test.ts',
    zh: { title: '手搓顶层公式集缩略图遮罩', desc: '顶层公式集(COLL / CMLL,以及 ZBLL / 1LLL / OLLCP 那批同样用 coll 遮罩的二级选择卡)的图,视角 / 遮罩 / 侧环删灰(hideGreySides)一处定在 alg_thumb_plan 的 cubeThumbParams —— 列表、训练器选择面板、/recognize 题图、PDF 导出全从它取。谁再手写一个 <VisualCube view="pll" mask="coll">(训练器里真出现过一份),那张图就绕开删灰:同一个 case 列表里侧面干净、选择面板里却挂一圈灰格。alg_thumb_plan 之外写死 coll / cmll 遮罩 = CI 红;特例行内 allow-corner-mask 豁免。' },
    en: { title: 'Hand-rolled corner-LL thumbnail mask', desc: 'Last-layer sets (COLL / CMLL, plus the ZBLL / 1LLL / OLLCP second-level picker cards that use the same coll mask) get their view / mask / hidden grey rim (hideGreySides) from one place — cubeThumbParams in alg_thumb_plan — which the library list, the trainer picker, the /recognize prompts and the PDF export all read. Hand-rolling a `<VisualCube view="pll" mask="coll">` (one really did exist in the trainer) skips the grey-rim pass: the same case shows clean sides in the list and a ring of grey squares in the picker. A literal coll / cmll mask outside alg_thumb_plan turns CI red; exceptions take an inline allow-corner-mask.' },
  },
  {
    id: 'alg-thumb-render-plan',
    test: 'alg-thumb-render-plan.test.ts',
    zh: { title: '网页与 PDF 共用公式图渲染计划', desc: '公式库网页缩略图与 PDF 图统一先走 alg_thumb_plan:它一处决定拼图渲染器、视图、遮罩、SQ1 阶段与黑顶配色,CaseThumb 和 case_svg 只负责把同一个计划适配成 React 或 SVG。两个适配器里再次按 puzzle 分叉直接 CI 红;测试同时逐字比对 SQ1 各阶段的网页计划 SVG 与 PDF SVG。' },
    en: { title: 'Catalog and PDF share one case-image plan', desc: 'Catalog thumbnails and PDF images first go through alg_thumb_plan, the one place that chooses the puzzle renderer, view, mask, SQ1 stage and black-top scheme. CaseThumb and case_svg only adapt that same plan to React or SVG. Branching on puzzle again in either adapter turns CI red, while the test also byte-compares the planned and PDF SVG for every SQ1 stage.' },
  },
  {
    id: 'alg-case-detail-layout',
    test: 'alg-player-placement.test.ts',
    zh: { title: '公式库 case 详情另造结构或漏掉静态主图', desc: 'PG 公式库的标准 case 详情统一由 AlgCaseView 承载：CaseThumb 是稳定辨识图，AlgPlayer 固定在公式左侧；meta case 的关联图与打乱仍在播放器上方，训练弹窗保持紧凑。写入 Hook 会拦回行内播放器、条件隐藏主图和只给部分公式集启用的布局，CI 同时钉住共享路由与响应式结构。' },
    en: { title: 'Rebuilt formula-library case detail or missing identity image', desc: 'Canonical PG formula-library case details go through AlgCaseView: CaseThumb remains the identity image and AlgPlayer stays fixed beside the alg list. Meta-case relations and scramble remain above it, while training modals stay compact. The write hook blocks inline players, conditional thumbnails, and set-specific layout gates; CI pins the shared route and responsive structure.' },
  },
];

export const CI_GUARDS_DRIFT: CiGuard[] = [
  {
    id: 'catalog-sync',
    test: 'dev-catalog-sync.test.ts',
    zh: { title: '/dev/components + /dev/utils 登记表漂移', desc: 'hooks/ 里每个导出的 use* hook 必须在 /dev/utils 登记表里出现;两个登记表写的 import 路径必须在磁盘上真实存在。漏登记或路径改名各自直接红。' },
    en: { title: '/dev/components + /dev/utils registry drift', desc: 'Every exported use* hook in hooks/ must appear in the /dev/utils catalog; every import path either catalog references must resolve on disk. Forgetting to register or a stale renamed path both turn CI red.' },
  },
  {
    id: 'tokens-drift',
    test: 'dev-tokens-drift.test.ts',
    zh: { title: '/dev/tokens 数值漂移', desc: '/dev/tokens 页面手工抄了 globals.css 的颜色值做展示,这条测试逐条重新对比 —— globals.css 改了令牌却忘了同步页面,直接红。' },
    en: { title: '/dev/tokens value drift', desc: '/dev/tokens hand-mirrors color values from globals.css for display. This re-diffs every value — change a token in globals.css without updating the page and CI goes red.' },
  },
  {
    id: 'recon-open-prefetch',
    test: 'recon_open_prefetch.test.ts',
    zh: { title: '复盘打开路径:同一页 + 懒加载漂移', desc: '复盘报告必须渲染在成绩详情这一页上,不许退回「查看复盘」那第二次点击。同时守瀑布:整条链曾是三级串行的动态 import(1473ms),现在在详情挂载时并行预取 —— 复盘路径上任何 import() 出去的模块都必须在预取清单里,新加一个忘了预取直接红。' },
    en: { title: 'Reconstruction open path: same page + lazy-load drift', desc: 'The report must render on the solve detail page itself, never back behind a second «View reconstruction» click. It also guards the waterfall: the chain was once three serial dynamic imports (1473ms) and is now prefetched in parallel when the detail page mounts — every module the open path import()s must appear in the prefetch list, so adding one without prefetching it turns CI red.' },
  },
  {
    id: 'timer-solve-recap',
    test: 'timer_solve_recap.test.ts',
    zh: { title: '拧完那把的复盘 + 计时中的实时魔方', desc: '智能魔方停表后复盘就摊在计时页上(判据 shouldAutoRecap:只对录到动作流的成绩,开下一把即收起),报告仍是懒加载且魔方一连上就预取整条链。同一条还守住「计时中那颗实时魔方不被专注模式淡掉」——「隐藏全部界面」仍一票否决,以及那半屏不许把计时区挤出视口。' },
    en: { title: 'Post-solve reconstruction + the live cube while timing', desc: 'After a smart-cube solve the reconstruction opens right on the timer page (gated by shouldAutoRecap: turn-stream solves only, dismissed when the next solve starts), still lazily loaded with the whole chain prefetched as soon as a cube connects. The same file pins that the live cube is NOT faded out by distraction-free mode while timing (the explicit "hide all UI" setting still wins), and that the panel can never push the timing area out of the viewport.' },
  },
  {
    id: 'recon-report-layout',
    test: 'recon_report_layout.test.ts',
    zh: { title: '复盘报告的顺序 + 打乱只出现一次', desc: '报告先给回放和按步还原步骤(默认展开),质量分 / 分步分析表 / 四个总量整块排在后面 —— 不知道自己拧了什么之前,一张 5×7 的表读不出东西。打乱是还原步骤的第一行且用视角归一化后那条(和复制导出的逐字相同);智能魔方那把不再另摆一遍打乱和打乱图,手动计时的成绩照旧两样都有。' },
    en: { title: 'Reconstruction report order + the scramble appears once', desc: 'The report leads with the replay and the per-step move text (expanded by default); the quality score, step table and totals come after as one block — a 5×7 grid reads as nothing until you know what you turned. The scramble is the first line of that move text, in the normalized viewing frame (byte-identical to what the copy button exports); the smart-cube solve page no longer repeats the scramble or draws the scramble picture, while manually-timed solves keep both.' },
  },
  {
    id: 'schema-api-drift',
    test: 'dev-schema-api-drift.test.ts',
    zh: { title: '/dev/schema + /dev/api 快照漂移', desc: '/dev/schema 的迁移台账与迁移文件比对。/dev/api 的请求方法和路径与 Hono 挂载、工作台操作及 FMC 转发配置比对，检查缺漏和过期条目。' },
    en: { title: '/dev/schema + /dev/api snapshot drift', desc: 'The schema ledger is checked against migration files. API methods and paths are checked for missing and stale entries against Hono mounts, workspace actions and FMC proxy configuration.' },
  },
  {
    id: 'solvers-fleet-sync',
    test: 'dev-solvers-fleet-sync.test.ts',
    zh: { title: '/dev/solvers 舰队表漂移', desc: '/dev/solvers 的 NONWCA_TS 表必须与 CSTIMER_SOLVABLE_IDS(真实“已可解”集合)完全一致;还没做的 PLANNED 列表不能跟已可解的撞车。' },
    en: { title: '/dev/solvers fleet table drift', desc: '/dev/solvers’ NONWCA_TS table must exactly equal CSTIMER_SOLVABLE_IDS (the real "already solvable" set); the not-yet-built PLANNED list must be disjoint from it.' },
  },
  {
    id: 'param-shell-sentinel',
    test: 'dynamic-param-shell-sentinel.test.ts',
    zh: { title: '无界客户端壳 [param] 页哨兵', desc: '无界 id 的纯客户端壳 [param] 页(数据全在浏览器拉)禁用老的 on-demand 模型(dynamicParams=true),必须走单一预生成哨兵壳(dynamicParams=false + generateStaticParams 返 [\'_\'] + next.config rewrite),否则爬虫 / 部署后扫全量按 id 逐个现跑 Function(2026-07-10 comp[slug] 真炸过 Function Invocations spike)。allowlist 只放真 SEO 页 + bounded id 页。' },
    en: { title: 'Unbounded client-shell [param] page sentinel', desc: 'An unbounded pure client-shell [param] page (all data fetched in the browser) can’t use the old on-demand model (dynamicParams=true) — it must ship as ONE prerendered sentinel shell (dynamicParams=false + generateStaticParams -> [\'_\'] + a next.config rewrite), or a crawler / post-deploy sweep renders a Function per id (comp[slug] caused a real Function Invocations spike on 2026-07-10). The allowlist holds only real-SEO and bounded-id pages.' },
  },
  {
    id: 'page-metadata-coverage',
    test: 'page-metadata-coverage.test.ts',
    zh: { title: '路由缺页面标题', desc: '每个含 page.tsx 的路由必须在**自己目录**里有 metadata 来源(layout 调 pageMetadata、layout/page 自带 generateMetadata),祖先的不算;pageMetadata 的 key 必须真在 PAGE_META 里,PAGE_META 也不许留孤儿条目。漏配是静默的 —— 新页面会被 sitemap 自动扫进去(等于请爬虫来看),标题却不会自动有,当初全站 0 个 <title> 就是这么攒的。真拿不到 param 的哨兵壳走 ALLOWLIST(每条带理由)。' },
    en: { title: 'Route without a page title', desc: 'Every route with a page.tsx must declare metadata in its OWN directory (a layout calling pageMetadata, or generateMetadata in its layout/page) — inheriting from an ancestor does not count; a pageMetadata key must exist in PAGE_META, and PAGE_META may not keep orphan entries. Missing one fails silently: app/sitemap.ts auto-discovers the new route (inviting crawlers) while the title does not appear on its own — which is exactly how the site ended up with 0 titles site-wide. Sentinel shells that genuinely cannot see their param are exempted via an ALLOWLIST with reasons.' },
  },
  {
    id: 'guards-drift',
    test: 'dev-guards-drift.test.ts',
    zh: { title: '/dev/guards 自身漂移', desc: '这页也是一份手工快照,所以也有自己的漂移守卫:每个带 guard-registry 标记注释的 CI 测试必须在这页列出,这页列出的每个测试必须真的存在且带标记。新增一对守卫忘了登记 → 直接红。' },
    en: { title: '/dev/guards self-drift', desc: 'This page is itself a hand-maintained snapshot, so it gets its own drift guard: every CI test carrying a guard-registry marker comment must be listed here, and every test listed here must actually exist and carry that marker. Add a new guard pair and forget to register it → CI red.' },
  },
];

export const CI_GUARDS_API: CiGuard[] = [
  {
    id: 'cache-headers',
    test: 'server-cache-headers.test.ts',
    zh: { title: 'API 缓存头分层', desc: '可变数据端点禁止给浏览器层发 > 600s 的 max-age(2026-06-10 真撞过:重灌窗口的暂态 null 被浏览器钉了一天)。要长缓存只能走 s-maxage(nginx 共享层),例外须进 IMMUTABLE_ALLOWLIST。' },
    en: { title: 'API cache header layering', desc: 'Mutable-data endpoints can’t ship a browser-layer max-age > 600s (hit for real on 2026-06-10: a transient null during a reload window got pinned by the browser for a day). Long caching only via s-maxage (the nginx shared layer); exceptions must join IMMUTABLE_ALLOWLIST.' },
  },
  {
    id: 'one-credential-per-account',
    test: 'one_credential_per_account.test.ts',
    zh: { title: '一个账号只能绑一个邮箱 / 一个手机号', desc: '两条凭据同一套规矩,各铺三层:0078 / 0103 偏唯一索引(唯一真保证,挡并发)+ addIdentity 先行检查回 has-email / has-phone + 前端已有该凭据时不给绑定入口(改走「更换」)。重点守跨包字面量耦合 —— 服务端错误串和前端 authErrorText 的 includes() 靠同一句英文对上,改一边措辞前端就静默退化成把英文糊给用户。换绑那条出口也一并钉住:唯一的登录方式不许解绑,少了原地 UPDATE,只有手机号的账号就永远换不了号。' },
    en: { title: 'One email and one phone per account', desc: 'Both credentials follow the same rule, each enforced in three layers: the 0078 / 0103 partial unique indexes (the only real guarantee — they stop concurrent double-binds), an addIdentity pre-check returning has-email / has-phone, and the panel hiding the link entry once that credential exists (you use “Change” instead). Mainly guards a cross-package literal: the server error string and the client authErrorText includes() match on the same English sentence, so rewording one side silently degrades the UI into showing raw English. The change-in-place escape hatch is pinned too: your only login method cannot be unlinked, so without that in-place UPDATE an account holding just a phone number could never change it.' },
  },
  {
    id: 'wca-link-onboarding',
    test: 'wca_link_onboarding.test.ts',
    zh: { title: '注册后引导绑 WCA 只问新人', desc: '登录与注册合流后,只有服务端知道账号是不是刚建的 —— loginWithIdentity 回 isNew,四条合流的登录路(邮箱码 / 手机码 / Google / 国内三方)透传,前端只在 isNew && 还没绑 WCA 时插一步引导。两种坏法都不会有人报 bug:isNew 丢了 → 新人再也不被问;条件写成只看有没有绑 WCA → 老用户每次登录都被问一遍。另守两条:isNew 不进 365 天的 JWT(它只描述这一次请求),引导不给手填 WCA ID 的输入框(手填没有所有权证明,等于让人认领别人的成绩)。' },
    en: { title: 'WCA link onboarding asks new users only', desc: 'With sign-in and sign-up merged, only the server knows whether an account was just created — loginWithIdentity returns isNew, the four merged routes (email code / phone code / Google / Chinese socials) pass it through, and the client inserts the “do you have a WCA ID?” step only when isNew && not yet linked. Both failure modes are silent: lose isNew and new users stop being asked; key the check on hasWca alone and every unlinked returning user gets asked on every sign-in. Also guards two invariants: isNew never enters the 365-day JWT (it describes one request, not the session), and the prompt offers no free-text WCA ID field (typing one proves no ownership — it would let anyone claim someone else’s results).' },
  },
  {
    id: 'account-delete-coverage',
    test: 'account_delete.test.ts',
    zh: { title: '注销账号删干净', desc: '用户数据按归属键散在二十多张表里,彼此没有外键串起来 —— 漏一张,用户以为删干净了其实没有。守卫双向钉:两张清单(私有数据硬删 / 公开内容换墓碑键 deleted:<uid>)里的每个 (表, 列) 必须真实存在;反过来,schema 里**每张**带归属列的表都得表过态 —— 进清单,或进写明理由的豁免名单,新建一张带 wca_id 的表就会在这里红。另守三条:墓碑键塞得进最窄的 VARCHAR(20)(超了注销时事务直接抛)、注销不认 amr=email_code 的 grant(那口子是给重设密码开的,不给不可逆操作放行)、公开内容匿名化时姓名快照跟着清空(只换 id 不清名字等于没匿名)。' },
    en: { title: 'Account deletion actually deletes', desc: 'User data lives under the ownerKey across two dozen tables with no foreign keys tying them together — miss one and the user believes they are gone when they are not. The guard is bidirectional: every (table, column) in the two manifests (purge private data / swap public content to the tombstone key deleted:<uid>) must exist in the schema, and conversely every table in the schema carrying an owner column must have taken a position — in a manifest, or in an exemption list with a written reason, so adding a new wca_id table turns this red. It also pins three invariants: the tombstone key fits the narrowest VARCHAR(20) column (overflow would abort the deletion transaction), deletion does not honour the amr=email_code grant (that door exists for password resets, not for irreversible actions), and anonymizing clears the name snapshot alongside the id (swapping only the id anonymizes nothing).' },
  },
  {
    id: 'video-bitrate-sync',
    test: 'video-bitrate-sync.test.ts',
    zh: { title: '视频码率两处一致', desc: '视频通话的单路码率有两个副本:服务端 video_rooms.ts 的 PER_STREAM_MBPS 用来守带宽预算,客户端 video-room-api.ts 的 VIDEO_MAX_BITRATE 用来真发流,分属两个包谁也不 import 谁。分叉后失败是静默的 —— 客户端偏大则服务端低估占用、放进来的房间推爆实例峰值(全体卡顿而监控显示预算未满);客户端偏小则服务端高估、明明有带宽却回「视频带宽已满」。顺带钉住第三处:共用的 LIVEKIT_ROOM_OPTIONS(components/video/video-call.ts,/timer 对战房与 /meet 会议室同一份)的 videoEncoding 必须引用那个常量而不是就地写数字(写死了改常量不生效)。' },
    en: { title: 'Video bitrate agrees on both sides', desc: 'The per-stream bitrate for video calls exists twice: PER_STREAM_MBPS in the server’s video_rooms.ts guards the bandwidth budget, VIDEO_MAX_BITRATE in the client’s video-room-api.ts is what actually gets published — different packages, neither imports the other. Divergence fails silently: too high on the client and the server under-counts, admitting rooms that blow past the instance’s peak bandwidth (everyone stutters while the budget looks unused); too low and the server over-counts, refusing tokens with “video capacity full” while the server sits idle. It also pins a third site: videoEncoding in the shared LIVEKIT_ROOM_OPTIONS (components/video/video-call.ts, one copy for both the /timer battle room and /meet) must reference the constant rather than an inline number, since a hardcoded value makes changing the constant a no-op.' },
  },
  {
    id: 'meet-code-format',
    test: 'meet-code-format.test.ts',
    zh: { title: '会议码统一为 4 位数字', desc: '/meet 的客户端归一与校验、服务端分配与校验必须都只接受正好 4 位数字,包括带前导零的 0000。守卫从服务端源码读取正则,钉住客户端字符表与码长,并覆盖裸码、邀请链接和无 room 参数链接的粘贴路径。新建会议由服务端避开活跃房与刚分配的号码;短码便于口述,但不应当作秘密。' },
    en: { title: 'Meeting codes stay four-digit numeric', desc: 'The /meet client normalizer and validator and the server allocator and validator must all accept exactly four decimal digits, including leading-zero codes such as 0000. The guard reads the server regex from source, pins the client alphabet and length, and covers pasted bare codes, invite links, and links without a room parameter. New meetings are allocated server-side around active and recently issued codes; the short code is easy to share but is not a secret.' },
  },
  {
    id: 'meet-prejoin-join-button',
    test: 'meet-prejoin-join-button.test.ts',
    zh: { title: '进会议的按钮不能被自家 CSS 藏掉', desc: '/meet 入会前那一屏用的是 @livekit/components-react 的 PreJoin,而它把「进入会议」这个 submit 按钮和用户名输入框放在**同一个 <form> 里**。meet.css 想藏掉输入框(名字取自账号,改了不算数),写成了藏这个 form —— 于是按钮跟着一起没了。后果不是难看:join() 全站只有 PreJoin 的 onSubmit 一个调用方,按钮没了等于任何人在任何设备上都进不了会议,而 typecheck / eslint / vitest / knip 全绿,功能照常「部署成功」,只有真去点一次才发现。守卫从库的产物里认出按钮的父容器类名,再扫 meet.css 里所有 display:none 的选择器,落在祖先链任何一环上就红;库升级换了结构也会一起红。' },
    en: { title: 'Our CSS must not hide the button that enters a meeting', desc: '/meet’s pre-join screen is @livekit/components-react’s PreJoin, which puts the “Join” submit button and the username input inside the *same* <form>. meet.css meant to hide the input (the display name comes from the account, so editing it changes nothing) but targeted that form instead — taking the button with it. The consequence is not cosmetic: join() has exactly one caller, PreJoin’s onSubmit, so with no button nobody can enter a meeting on any device, while typecheck, eslint, vitest and knip all stay green and the feature still “deploys fine”. Only clicking it once reveals anything. The guard reads the button’s parent container class out of the library’s shipped bundle, then scans every display:none selector in meet.css and fails if one lands on any link of that ancestor chain — so a library restructure trips it too.' },
  },
  {
    id: 'meet-production-guards',
    test: 'meet-production-guards.test.ts',
    zh: { title: '会议上线的四条硬约束', desc: '/meet 的人数硬上限必须随 token 在首个参与者真正连接时原子建房,不能让只请求 token 的人批量停放零带宽空房;手机聊天和参与者面板必须相对 visualViewport 已缩小的会议台定位,不能被软键盘、全局通知条或安全区盖住;侧栏打开后控制条要提前切成图标档;连接、重连和断开提示必须全部走中英双语。四处跨越服务端、第三方组件 DOM 和响应式 CSS,任何一处退化都能在 typecheck 全绿时直接破坏线上使用。' },
    en: { title: 'Four hard constraints for production meetings', desc: '/meet must carry its hard participant cap in the token and create a room atomically only when the first participant really connects, rather than letting token-only requests park zero-bandwidth rooms; mobile chat and roster panels must be positioned against the visual-viewport-sized meeting stage so the keyboard, notice bar and safe area cannot cover them; opening a side panel must move the control bar to icon-only mode earlier; and connecting, reconnecting and disconnected states must all use the bilingual UI. These invariants cross the server, third-party component DOM and responsive CSS, so each can break production while typecheck remains green.' },
  },
];

export interface ProcessGuard {
  id: string;
  scope: 'project' | 'user';
  hook: string;
  matcher: string;
  zh: { title: string; desc: string };
  en: { title: string; desc: string };
}

export const PROCESS_GUARDS: ProcessGuard[] = [
  {
    id: 'persistent-temp', scope: 'project', hook: 'block-persistent-temp.mts', matcher: 'apply_patch',
    zh: { title: '持久文件不得放临时目录', desc: '写入守卫限制临时目录用途，拒绝新增未登记的临时路径依赖；提交前与 Local artifact lifecycle CI 复用检查器。逐行例外必须说明可丢弃性或历史定位用途。不能阻止任意外部程序写盘，新会话须信任 Hook 配置。' },
    en: { title: 'Keep durable files out of temporary directories', desc: 'The write hook restricts temporary destinations and unregistered temporary dependencies. Pre-commit and Local artifact lifecycle CI share the checker. Exact-line exceptions explain disposable data or historical locators. External programs are outside this guard; new sessions must trust the hook configuration.' },
  },
  {
    id: 'banned-words',
    scope: 'project',
    hook: 'block-banned-words.mts',
    matcher: 'apply_patch',
    zh: { title: '站内违禁词', desc: 'Codex 新增文本命中 .codex/banned-words.json 时立即拦截,并给出统一替代词;确有必要时用行内 allow-banned-word 说明原因。' },
    en: { title: 'Site-banned wording', desc: 'Codex writes are blocked when newly added text matches .codex/banned-words.json, with the approved replacement shown; genuine exceptions require an inline allow-banned-word reason.' },
  },
  {
    id: 'browser-launch',
    scope: 'user',
    hook: 'guard-browser-launch.mjs',
    matcher: 'Bash',
    zh: { title: 'Ad-hoc Playwright 起浏览器', desc: 'AI 自起的 WebKit/Firefox/Chromium 脚本(不走 MCP)起浏览器前必须先禁 WebRTC,没禁直接拦。' },
    en: { title: 'Ad-hoc Playwright browser launch', desc: 'AI-launched WebKit/Firefox/Chromium scripts (not via MCP) must disable WebRTC before launching — blocked if they don’t.' },
  },
  {
    id: 'webkit-webrtc',
    scope: 'user',
    hook: 'block-webkit-no-webrtc.ps1',
    matcher: 'apply_patch',
    zh: { title: '写入态 WebRTC 检测', desc: '写入 .launch( 调用时静态扫描,没带 WebRTC 禁用同样拦 —— 与上面的运行态检测同一份 kill,双保险。' },
    en: { title: 'Write-time WebRTC check', desc: 'Statically scans a written .launch( call — missing the WebRTC kill is blocked the same way, a belt-and-suspenders pair with the runtime check above.' },
  },
  {
    id: 'next-build-dev',
    scope: 'user',
    hook: 'block-next-build-while-dev.ps1',
    matcher: 'Bash',
    zh: { title: 'dev 时禁 next build', desc: 'dev server 在跑时 build 和 dev 共用 .next/,并发写会撕裂 manifest JSON → 全站 500。dev 活着就拦 build。' },
    en: { title: 'No next build while dev runs', desc: 'build and dev share .next/ — concurrent writes tear the manifest JSON and 500 the whole site. Blocked whenever dev is alive.' },
  },
  {
    id: 'repo-image-write',
    scope: 'user',
    hook: 'block-repo-image-write.ps1',
    matcher: 'Bash',
    zh: { title: 'AI 产物落仓库根', desc: 'AI 自己生成的截图 / 调试图 / 对比图写进仓库根或其他工作区路径直接拦,必须落 .tmp/png/。' },
    en: { title: 'AI artifacts landing in the repo', desc: 'AI-generated screenshots / debug images / comparisons written to the repo root or other workspace paths are blocked — they must land in .tmp/png/.' },
  },
  {
    id: 'trash-only-delete',
    scope: 'user',
    hook: 'block-rm-use-trash.ps1',
    matcher: 'Bash',
    zh: { title: '源码删除必须进回收站', desc: 'Codex 命令直接删除源码或执行高危 Git 覆盖操作时立即拦截;源码文件统一走 trash.ps1,垃圾构建目录仍可直接清理。' },
    en: { title: 'Recoverable source deletion', desc: 'Codex commands that directly delete source or run destructive Git overwrites are blocked; source files go through trash.ps1 while disposable build directories remain removable.' },
  },
  {
    id: 'redirect-screenshot',
    scope: 'user',
    hook: 'redirect-screenshot.ps1',
    matcher: 'mcp__playwright__browser_take_screenshot',
    zh: { title: 'Playwright MCP 截图重定向', desc: '不是拦,是改:playwright MCP 的截图调用自动重写输出路径到 .tmp/png/,不用等写入态规则去抓。' },
    en: { title: 'Playwright MCP screenshot redirect', desc: 'Not a block — a rewrite: playwright MCP screenshot calls have their output path silently redirected to .tmp/png/ before the write-time rule would even need to catch it.' },
  },
];
