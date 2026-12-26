# 网址、渲染与 URL 状态

本文件承接根 [AGENTS.md](../../AGENTS.md) 中的对应细则（2026-11-05 整理），是当前维护规则，不是历史归档。涉及本主题时先读；当次用户指令优先。代码路径除明确标注外均相对仓库根目录，core 命令在 `core/` 执行。发布授权统一见[发布规则](release.md)。

## 路由与交付约束

- **网址迁移（维护者要求，2026-11-04；2026-11-05 更新）**：页面移动或网址改名后，旧网址默认直接返回 HTTP 404，不自动添加重定向、兼容页面或别名；只有用户明确要求保留跳转时才例外。同步更新站内入口、元数据、站点地图及文档中的有效网址。技术决策已嵌入 `/dev/architecture#decisions`，旧 `/dev/architecture/decisions` 直接 404。代码语言历史已嵌入 `/dev/architecture#code-history` 概览，更新日志位于 `/dev/changelog`；旧 `/dev/code-history`、`/dev/architecture/code-history`、`/dev/architecture/history`、`/dev/architecture/log`（包括语言前缀形式）直接 404。
- 前端调 API 必用 `apiUrl()`(client `lib/api-base.ts`),禁硬编码 origin;`/stats/*.json` 走 `statsUrl()`,禁相对路径。
- API 缓存头:可变数据浏览器 `max-age≤3600`,长缓存只给 nginx `s-maxage`;空/暂态 `no-store`;改响应 shape 必 bump `v=`。CI `tests/server-cache-headers.test.ts`。
- Pattern B:英文裸 URL,中文 `/zh`;内部链接用 `components/AppLink`;非 Link 导航手动 `${lang==='zh'?'/zh':''}`,禁硬编码 `/${lang}`;新路由免登记。
- dev/prod API base 用 `process.env.NODE_ENV === 'development'`（见 `core/packages/client/lib/api-base.ts`），禁 `hostname === 'localhost'` 判断（LAN / 隧道域名会错走 prod 被 CORS 拦）。
- 只对需要跨源隔离的求解文档和视频工具文档发 COOP/COEP。求解页的 Next `headers()` 与 nginx map 需同步维护。视频工具使用 `/frame-count`，旧入口 `/video-recon` 返回 HTTP 404。视频工具的响应头由 Next `headers()` 声明，nginx 反代透传。跨文档导航按新地址重新加载响应头，同页模式切换保留当前文档。
- client 页面默认 SSG:根 layout 禁动态 API(cookies/headers),全局组件禁 render 调 `useSearchParams`;语言归属在 `[lang]/layout`。
- 首页入口与排序以服务端验证后的公开快照预渲染，复用 ISR 和既有认证刷新 webhook；附加数据不得阻塞整页。独立构建的双线路仅对缺失 `/_next/static/*` 做同源补取，standalone-only 别名不得再向 Vercel 兜底。实现边界、缓存取舍与发布验收见[首页加载修复记录](../operations/history/homepage-loading-2026-11-08.md)。
- 省 Vercel 配额:①高基数/响应式 href/离开本页的 `<Link>` 必 `prefetch={false}`;②无 SEO 的动态 `[param]` 页走静态哨兵壳(`dynamicParams=false` + `generateStaticParams` 返 `['_']` + beforeFiles rewrite + client 读 `window.location`);③`public/` 大资产必设 `Cache-Control`;④取证看 `/www/wwwlogs/www.cuberoot.me.log`(全 IP+UA)。

## 页面标题 / SEO metadata

WCA 通用统计页面的有效 ID 与分类统一定义在 `core/packages/shared/src/wca-stat-catalog.ts`（公开出口 `@cuberoot/shared/wca-stat-catalog`）。索引生成器、页面、404 规则、搜索和目录共同消费，禁止另建退役名单。新增/合并统计时同步其公开页面或仅数据状态；生成器会校验统计注册表的完整归属并在不一致时失败。远程 `stats/index.json` 只提供已登记页面的展示数据，不能自行创建页面入口；数据与 Web 发布先后不同也不得放出未知或退役链接。回归覆盖 `stat_catalog.test.ts`、`wca-stat-index.test.ts`、`wca-stat-routes.test.ts` 和语言路由测试。

新增路由或修改标题、SEO metadata、sitemap、hreflang、索引策略或长文结构化数据时使用 `document-title` skill，并必须读取其 [SEO 契约](../../.agents/skills/document-title/references/seo-metadata.md)；保留静态 metadata 单一来源与 SSG 边界。

## URL 状态(全站统一 nuqs)

### 入口来源与返回

- 站内前进链接复用 `AppLink`，程序式导航复用 `hooks/useEntryRouter`，整页跳转先经过 `currentEntryHref`。它们共同调用 `lib/entry-navigation.ts`，不另建页面来源状态或全局“最后访问页”。原生正文、地图弹出框链接由根入口 `EntryNavigationBridge` 在实际点击时接入同一契约；静态资源、外链、认证回调、下载和锚点不记录。
- 返回箭头复用 `PageBackLink`（默认首页可用 `BackHome`）：有来源时逐层返回真实入口，无来源时使用页面声明的 `fallback`。品牌与明确的主页链接仍使用 `HomeLink`。不要把返回箭头写成固定的主页或模块入口。
- 来源链只存每条浏览器历史记录的 `history.state`，刷新及浏览器前进/后退可恢复；实际导航用一次性 `sessionStorage` 交接支持整页跳转，登录/支付的 `next` 续程也在标签页内交接。不得把来源写入 query、hash、链接或分享地址。独立打开、分享给他人或无来源的新标签页使用页面 `fallback`。最多保留 8 层、4096 字符；只记录站内产品路径及源码白名单中的轻量筛选状态，不复制凭据、支付参数、嵌套来源或私密分享路径。旧 `navBack`、`accountBack/accountEntry`、`shopBack/shopEntry` 仅在进入时迁入本地历史并从地址清除。
- 同路径筛选、锚点与 `router.replace` 保留来源而不新增一层；链接指向已有祖先时收回对应层级，避免往返循环。真正的前进使用 `push`。登录的 `next` 继续保留其原业务目的，导航层补齐来源，登录回跳不作为新的产品入口。
- `AppLink navigation="return"` 只用于已经由共享返回函数算出的目标，`navigation="none"` 用于确实不参与来源链的入口。原生链接如需排除，声明 `data-entry-navigation="none"`。弹层关闭、沉浸式浏览器后退、小程序原生返回桥仍遵循各自契约。

- 页内状态进 URL 一律 `useQueryState`,禁裸 `history.pushState/replaceState` + 手写 `popstate`(maplibre/canvas/video 重组件例外加注释豁免)。CI `tests/url-state-no-raw-history.test.ts`(豁免加 ALLOWLIST + eslint-disable + 理由)。
- 大视图/大 tab/全屏浮层 → `.withOptions({ history: 'push' })`;筛选/排序/搜索 → 默认 replace;默认值 `.withDefault(x)`;枚举 `parseAsStringEnum`。
- 分页、列表/卡片布局、日历日周月显示、项目/轮次筛选、训练范围与练习内换题同样用 replace；URL 仍保留可分享状态，返回不应逐次撤销这些操作。真实内容导航（详情、课程章节、聊天会话、全屏浮层）才用 push。CI `tests/url-state-no-raw-history.test.ts` 用 AST 核对显式 `history: 'push'`（含条件分支及 setter 覆盖）；新增导航须在 `core/packages/client/scripts/navigation-history-allowlist.json` 按具体文件、调用和理由登记，禁止整页放行或为通过检查把筛选冒充导航。此守卫不替代对 router/AppLink 和间接动态配置的审阅。
- 沉浸浮层返回用 `history.back()`,`history.length<=1` fallback 硬导航父路由。
- `useQueryState` 只在页级 client 组件用,禁进全局 chrome;重排 query key 顺序走 `AppNuqsAdapter` 的 `processUrlSearchParams`。
- 范本:`app/[lang]/wca/comp/page.tsx` 的 `viewMode`。
