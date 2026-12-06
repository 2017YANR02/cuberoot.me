---
name: theme-tokens
description: "Use whenever editing 颜色、background、border、text color、dark/light mode, theme tokens, color-mix, hex, rgba, or hard-coded grays such as #888. Reuse the site's token system and dark-locked page rules."
---

# Theme tokens — Codex 风 hex + color-mix

Web 与安装端共用的 token 定义在 `core/packages/app-ui/src/appearance.css :root`，公开入口为 `@cuberoot/app-ui/appearance.css`；Web 的 `globals.css` 只保留页面暗锁等站点策略。完整色值表 + 决策树见下方表格 + 决策树小节(原 `client-vite/DESIGN.md` / `client-vite/src/pages/THEMING.md` 未随 Vite 退役迁过来)。

## 写新 CSS 必查 token 表

| 用途 | Token |
|---|---|
| 页面主背景 | `var(--background)` |
| 卡片 / panel 背景 | 先查下方全站材质契约；无场景背景时使用 `var(--card)` / `var(--popover)` / `var(--muted)` |
| 主文字 | `var(--foreground)` |
| 副信息文字 | `var(--muted-foreground)` |
| 弱化 / disabled / 占位文字 | `var(--faint-foreground)` |
| 默认边框 | `var(--border-default)` |
| 强边框 | `var(--border-strong)` |
| 输入框边框 | `var(--input)` |
| 品牌强调 (terracotta) | `var(--accent)` |
| accent 上文字 | `var(--accent-foreground)` |
| accent tag/badge 弱化背景 | `var(--accent-soft)` |
| 主按钮背景 | `var(--primary)` |
| 主按钮文字 | `var(--primary-foreground)` |
| 危险/删除 | `var(--destructive)` / `var(--destructive-foreground)` |
| 成功 | `var(--signal-success)` |
| 警告 | `var(--signal-warning)` |
| 信息 | `var(--signal-info)` |
| 开关「开启态」(iOS 绿,PillToggle/switch) | `var(--toggle-on)` |

## 衍生色:一律 color-mix

```css
/* 半透明叠加 */
background: color-mix(in srgb, var(--foreground) 8%, transparent);
border: 1px solid color-mix(in srgb, var(--foreground) 20%, transparent);

/* hover / 提亮 */
background: color-mix(in srgb, var(--accent) 88%, black);    /* 压一档 */
background: color-mix(in srgb, var(--accent) 12%, transparent); /* tag 弱化 */
```

**禁** 手算 `rgba(255, 235, 220, 0.08)` 这种。Anthropic CDS 也是 `color-mix(in srgb, ...)` 644 处实战。

## 决策树

1. **品牌强调?** → `--accent`
2. **状态色?** (success/warning/danger/info) → `--signal-success/-warning/-info` / `--destructive`
3. **文字层级?** → `--foreground` (主) / `--muted-foreground` (副) / `--faint-foreground` (弱)
4. **面板背景?** → 复用全站材质角色；默认主题色用 `--card` / `--popover` / `--muted` / `--secondary`
5. **边框?** → `--border-default` / `--border-strong` / `--input`
6. **都不是?** → 多半想多了,选 `--muted-foreground` 或 `--border-default`

## 页面主题策略 (写 CSS 前先确认是哪类)

| 页 | 模式 | 处理 |
|---|---|---|
| `/wca/calendar` `/wb` `/memo/colpi` `/alg` `/trainer` (含 `/trainer/3bld/*`) `/battle` `/recon` `/mosaic` `/site` | 双主题 | 走 :root token,自动 light/dark 翻 |
| `/wca/*` 统计页面 (含 records/wse/t10h/fun-stats/result-watch/comp/stats) | 双主题 | 继承全站 token，跟随系统明暗、用户选择与配色预览；禁止重新加页面级暗色锁 |
| `/calc` | **palette-inert light** | `html:root:has(.calc-page)`(0,2,1 outrank 配色块)钉 light + `--background/--foreground`,所有配色都不渗入(art-directed 奶油纸) |

### 配色主题 × 锁页(2026-06-16)
- 选配色 → `<html data-palette=x data-palette-scheme=light|dark>`(scheme 由 lib/theme.ts + theme-bootstrap.ts 写,元数据源在 `@cuberoot/shared/appearance` 的 `scheme` 字段，Web `lib/palettes.ts` 仅转导出)。
- 暗锁页用 `:not([data-palette-scheme=dark])` 只放行暗配色(暗页暗配色、低风险);浅配色回退经典暗。新增暗配色自动生效,**无需改 globals.css**。
- 仍保留暗锁的本地 pin token 组件要 scheme-aware:`html:not([data-palette-scheme=dark]) .xxx { --background:...; }`(别裸 `.xxx{--background}`,否则暗配色被它盖回经典暗)。
- 想让某 art-directed 页对所有配色免疫:用 `html:root:has(.xxx-page)`(0,2,1)钉 token,outrank 配色块 `:root[data-palette]`(0,2,0)。
- canvas 不能吃 `var(--token)`:从容器 `getComputedStyle` 解析 token 值(带 fallback),见 `WrHistoryChart.tsx`。

## 全站透明材质

- 已迁移首页听写、WcaEventSelector 图标提示、LessonVideoPlayer 按钮提示和复盘列表截断文本提示；后者使用 `onlyWhenOverflow`，播放器全屏由组件自动选择 Portal 容器。写入 Hook 与 CI `site-material-guard.test.ts` 共用 `scanSiteMaterial`，禁止重新引入 `content: attr(data-tooltip/data-tip/title)` 气泡。原生 title、图表坐标提示与点击说明属于不同用途，不做机械替换。
- 按钮/链接的短悬停提示统一使用 `components/Tooltip`（`<Tooltip content={tr({zh,en})}>{(tip) => <button {...tip}>…</button>}</Tooltip>`），禁止另写页面级提示气泡或用 native `title` 代替需要设计样式的提示。触发属性放在实际按钮上；已有同名事件须组合调用。组件负责 hover/focus、Escape、可移入提示、Portal 和视口钳制，页面不再定义 blur/透明度。可交互内容不放 Tooltip，点击展开的说明继续用 InfoTooltip。Portal 继承全站主题；局部配色预览须单独核验。

- Web 端 Liquid Glass的折射、反光边、浓度和回退源在 `@app-foundation/ui-controls/glass-surface.css`。CubeRoot 在 `appearance-material.css` 绑定主题色并兼容现有材质变量，由 `@cuberoot/app-ui/appearance.css` 引入。网页根布局以 `body[data-site-scenery="transparent"]` 启用全站材质，`SiteBackground` 有图片时临时写入底图 ID，旧样式集中接入 `site-surfaces.css`。
- 新面板/菜单/吸顶头在实际表面声明 `data-site-surface="panel|popover|heading"`（选一个值）；复用已有元素，不加包装组件、不标遮罩、不用内联实底盖它。
- ListSelect、CompactSelect、成绩浮层已接材质；标准表格沿用 `<table className="sticky-thead">`，非标准表头声明 `heading`，禁止页面重复定义玻璃色值、透明度或 blur。
- 浮层和表头共用 `--glass-popover-bg` + `--glass-filter` 保可读；普通面板用 `--glass-surface-bg`；在 App Foundation 调整共享浓度。需要让内层内容独立采样背景时，用 `af-glass-surface` 将材质画在控件后面的独立层。
- 保留 hover/选中/危险状态、纪录标记、魔方色块和媒体画布；原生 option/optgroup 无法透出页面，保留系统实底。
- 网页在纯色底图和图片失败时仍使用同一毛玻璃；不支持 backdrop-filter、减少透明效果及打印沿用统一回退；内层实底或父级 backdrop-filter 会遮挡场景，须实测。
- 承载非 portal 菜单的工具栏不能直接加 `backdrop-filter`，也不能在该容器上标记会加 blur 的表面角色；它会成为 backdrop root，菜单超出工具栏的部分无法模糊底下页面。比赛、成绩汇总和分布图工具栏外层保持透明，不加额外底框。确实需要底色时，玻璃画在不承载菜单的 `::before` 层，并检查菜单高于后面的图表；参考 `site-surfaces.css` 的计时器工具栏。全屏遮罩和菜单完全处于其内的对话框不等同于这种越界问题。
- 写入与 CI 共用 `scripts/hook-detect-site-material.mjs`，测试 `tests/site-material-guard.test.ts`；hook 重建完整 CSS 后检查，包含单行编辑。静态守卫覆盖已登记的工具栏类；新容器、动态样式仍需浏览器复核。
- 多余底框：仅将已确认的问题登记到 `scripts/site-surface-policy.mts`，复用现有 Hook/CI；容器约束装饰底框，标题仅约束分隔边线。`audit:surfaces` 为按需排查工具，不加日常检查门槛、不自动扩充规则；范围、例外与用法见 `docs/design/glass/glass-menu-regression.md`。
- 展开菜单回归：复用运行中的预览服务，在 `core/` 运行 `pnpm --filter @cuberoot/client exec node scripts/audit-glass-menus.mts`。遍历全部 fixture 的主题四格、390px、图片背景和图片加载失败，检查实际模糊、祖先 backdrop root、遮挡与横向溢出；报告和截图写系统临时目录。另验滚动吸顶、无背景及减少透明效果，详 `docs/design/glass/glass-menu-regression.md`。

## Light/dark 反盖 (写新 :root token 才用)

```css
:root { --background: #FAF9F5; --foreground: #181716; }

/* 跟系统 dark + 显式 data-theme=dark */
@media (prefers-color-scheme: dark) {
  html:not([data-theme=light]) {  /* 禁 :where() 包裹,会让 specificity 变 0 */
    --background: #1c1917;
    --foreground: #f0ebe3;
  }
}
html[data-theme=dark] {
  --background: #1c1917;
  --foreground: #f0ebe3;
}
```

## 禁区

- ❌ 硬码 `#888 #aaa #fff #f0ebe3` 等灰阶 → 用 token
- ❌ 手算 `rgba(255,255,255,0.08)` → 用 `color-mix(in srgb, var(--foreground) 8%, transparent)`
- ❌ `:where(html:not([data-theme=light]))` 包反盖块 → 直接 `html:not([data-theme=light])`,否则 specificity=0 被 :root 压死
- ❌ 用 oklch / hsl 写新色 → 全栈 hex
- ❌ 给 WCA 统计页硬锁 dark 或复制局部 light/dark token → 直接继承全站主题；canvas 同时监听系统变化和根主题属性变化，预览过渡结束时也重绘
- ❌ legacy 老 token (`--bg-primary --text-primary --accent-glow --border-dark`) 用在新代码 → 留给旧页

## 测试矩阵 (改主题相关 CSS 必跑 4 cell)

DevTools → F12 → Ctrl+Shift+P → "Emulate CSS prefers-color-scheme"

| ThemeToggle | OS pref | 期望 |
|---|---|---|
| system | light | light 视觉 |
| system | **dark** | dark 视觉 (**最容易漏的格子**) |
| light | dark | light 视觉 (用户强切 light) |
| dark | light | dark 视觉 (用户强切 dark) |
