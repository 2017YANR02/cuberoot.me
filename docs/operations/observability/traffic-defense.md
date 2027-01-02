# 网络异常流量防护与费用止损

## 自有程序访问本站

2026-12 的 WCA 发布校验使用了 Node 默认的 `User-Agent: node`，在静态站入口触发 `crawl=bulk` 并收到 403。选手搜索索引和后续统计快照都需要从公网读回文件。新增脚本、修改防爬规则或排查 403 时，按下列约定处理。

- 独立的定时同步、批量读取、发布校验和离线构建复用下方的签名入口。普通服务端页面渲染和单次公开读取，网页端复用 `core/packages/client/lib/api-base.ts` 的 `SITE_READER_HEADERS`，API 端复用 `core/apps/api/src/utils/site_reader.ts` 的同名常量。开发预览、远程连接等使用各自的业务凭据，保留 `User-Agent: CubeRoot/1.0 (任务名)`。任务名用 1 到 48 个小写英文字母、数字或短横线。不要放入凭据、账号、设备名或用户输入。
- 此标识公开且可伪造，只用于识别调用方和查日志。不得仅凭标识授予权限、豁免限流或跳过验证码。涉及账号、后台和服务间操作，照常校验会话、令牌或签名。登录、注册、验证码使用各自的频率限制，不能因为浏览公开资料触发限制就连带封锁这些入口。
- 浏览器自己发出的请求保留浏览器标识。代转访客的比赛验证或恢复会话等与浏览器绑定的请求，保留绑定时的原始标识。不要把外部请求统一改写成自有程序，也不要整体放行 `node`、`curl`、服务器 IP 或整个 API。
- localhost 开发代理不能直接套用线上 `competitionOnlyUntil`。本地 `/v1/competition-access/check` 会先签发回环凭证，再由比赛代理把凭证转发到 API。新增服务端标识时，必须保留这条本地验证流程，并覆盖无凭证、验证后重试和线上保护状态三种情况。
- 排查时先按时间、域名、路径、标识和拦截原因核对日志与任务记录。单凭 `node` 或 `CubeRoot` 不能判断来源。修调用端时同时检查第二阶段校验、重试和已安装的任务副本。更新脚本后再核对实际运行版本及日志，避免旧副本继续发出匿名请求。

临时命令和 AI 复查也遵守相同约定。只读检查可用 `curl --user-agent 'CubeRoot/1.0 (site-check)' -fsS https://api.cuberoot.me/v1/health`。检查 WCA 统计用 `node scripts/wca-data/check-public.ts`，需要核对批次时追加运行编号。

独立的 Playwright 桌面检查优先用 [headless.mjs](../../../core/packages/client/scripts/headless.mjs) 的 `withPage`。自行创建浏览器上下文时传入 `userAgent: 'CubeRoot/1.0 (site-check)'`，让页面、后续接口及静态资源都有标识。localhost 页面也可能访问线上接口。真实登录、验证码转发、设备模拟和专门测试匿名拦截的请求保留各自原貌。不要把登录凭据加入标识或给其他站点统一设置请求头。

CI 在主分支推送和拉取请求中使用[自有请求检查器](../../../scripts/check-site-requests.mjs)检查常见遗漏。本地可在仓库根目录运行 `node scripts/check-site-requests.mjs`。临时命令、运行时拼接的地址、外部脚本和已安装的旧副本仍需单独核对。

更换执行机器或更新后台任务时，在对应机器用 `launchctl print` 核对启动项实际加载的入口和最后退出码。开发预览可能从独立目录加载，远程连接使用[单独打包的脚本](../remote-access-enrollment.md)，轨迹影片使用[固定版本的节点副本](../../../core/jobs/trail-film/README.md)。按各自安装规则更新，保留原有授权与停用状态。至少核对一次后续请求的路径、标识和状态码。

修改规则时在本地同时验证正常浏览、自有任务和未授权采集。阿里云入口运行 `node ops/nginx/scanner-ban.integration.ts`（需要带 Lua 的 Nginx），Vercel 运行 `node --test ops/vercel-ban-relay/relay.test.mjs`。两端都要覆盖混入未获准机器人名称的请求。入口放行后还需由业务服务核验身份。统计校验的离线检查见 [WCA 发布说明](../../../scripts/wca-data/README.md)。

### 独立任务的读取签名

[共享模块](../../../core/packages/shared/src/site-automation.ts)统一登记任务和允许读取的地址。新增任务先限定所需的 HTTPS 主机和路径，再通过 `automationFetch` 调用。每次重试都重新调用，不缓存签名，不跨重定向转发。WCA 独立发布脚本在服务器上直接使用随包复制的同一份源码。两个入口和告警都优先识别 `CubeRoot/`，任务名里出现 `meta-` 等词也不能获得平台待遇。

```ts
import { automationFetch } from '@cuberoot/shared/site-automation';
const response = await automationFetch('recon-backup', 'https://api.cuberoot.me/v1/recon/list');
```

只签独立的 GET 或 HEAD。禁止为访客传入的任意路径代签，禁止对带登录态、验证码、管理操作或写入请求使用该入口。WCA 代理仍要单独核对自己的凭据。只在受控服务端或构建进程注入密钥，不打包进网页、客户端或发布数据。临时探活和模拟访客的浏览器无需密钥。

- 运行时变量 `CUBEROOT_AUTOMATION_KEYS` 是按任务名索引的 JSON 对象。每项使用独立的 32 字节随机密钥，编码为 64 位小写十六进制。每个任务只提供自己的项，验签端只配本站对应任务。不要复用会话、管理或比赛验证密钥。比赛更新与复盘备份分别从 Actions 的 `WCA_UPCOMING_AUTOMATION_KEYS` 和 `RECON_BACKUP_AUTOMATION_KEYS` 注入，WCA 发布校验可从服务器受限的 `/etc/cuberoot-wca-reader.env` 读取。
- 每次请求的 `X-CubeRoot-Automation` 包含版本、时间、随机数和 HMAC-SHA256 签名，绑定任务标识、方法、主机、路径与查询串。有效期 60 秒，最多允许快 5 秒。入口清除签名，日志只记录判定。阿里云 Nginx 经过本机 API 验签，同一台主机的工作进程共享去重记录。Vercel 代理只在当前实例内去重，不保证跨实例或跨区域防重放。
- 默认观察。先核对实际任务副本、时间、访问路径、状态码及 Nginx 的 `automation=verified` 和 Vercel 代理日志。对未签名、无效或验签超时的请求保留普通访问限制。日志统计仍包含已验签任务的请求量、字节和报错。现场核对无误后才分别切换，阿里云读取 `/etc/nginx/cuberoot-automation-mode` 首行的 `enforce` 并重载，Vercel 通过 `CUBEROOT_AUTOMATION_MODE=enforce` 随部署生效。改为 `observe` 并重新加载对应服务可撤销分组调整。
- 启用后，只有标识和签名均通过的读取才能与普通访客的分布式遍历分开计数。阿里云每任务每分钟最多分开计算 240 次相关读取，超出后回到普通防护。Vercel 防火墙先于代理执行，原有来源封禁、频率限制和业务鉴权继续生效。无签名的访客不需要为此额外验证。

## Cloudflare Turnstile 人机验证

2026-12-12 新增可选的自动验证。使用 [Turnstile 免费版](https://developers.cloudflare.com/turnstile/plans/) 的 Managed 组件，为 `cuberoot.me` 启用全球服务，不启用预放行。无需调整 DNS 或代理。免费版不含中国大陆专用节点，脚本加载失败或超时、验证服务异常时可继续使用原图片验证。图片验证始终是独立可选路径，原有限流与成绩访问额度仍生效。

将同一个组件的 `TURNSTILE_SITE_KEY` 和 `TURNSTILE_SECRET_KEY` 配在 API 运行环境，重新加载 API 进程。只将公开的 sitekey 下发到验证页。两项缺少任一项或使用官方测试密钥时仅提供图片验证。回退时移除配置并重新加载 API，无需关闭成绩保护。验证页及 API 可分别升级，旧页面仍请求原图片接口。

验证页先检查访问状态，仅在需要验证时请求 `/v1/competition-access/challenge?v=2`。API 使用 [Siteverify](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/) 核验令牌、页面域名、用途和一次性随机编号，成功后沿用现有浏览器凭证。上线时在主域及 next 线路确认自动回跳、跨比赛通行、禁用第三方脚本时的图片验证，以及未通过验证时拒绝读取。官方测试组件只用于隔离预览，不能证明生产密钥、真实风险判断或大陆网络可用性。

新版验证页在自动验证未完成时提供重试和手动切换图片的选项。遇到 503 或直接出现图片，按[Turnstile 故障排查](request-observability.md#turnstile-故障排查)用查询编号或时间查服务端记录。

2027-01-01 19:58 PST 本地调整。为减少快速验证时的干扰，自动验证只显示一行状态，开始 3 秒后才提供图片验证码，自动验证失败或超时立即提供。预留按钮高度，原有 20 秒超时不变。`core/packages/client/tests/competition-verify-page.test.ts` 的 8 个用例通过，含 2999 毫秒和 3000 毫秒边界。未发布，未实测线上验证。

## 比赛成绩验证

2026-11-27 对 03:53–04:08（洛杉矶时间）日志中确认要封的 425 个来源，阿里云按连接 IP 加入 `/etc/nginx/cuberoot-permanent-comp-bans.conf`。Vercel 原有 WAF 名单接近容量上限，这批地址另外存放在项目 CDN 的三条 `Competition source denial 2026-11-27` 路由中。路由在成绩回源规则前按平台写入的客户端地址精确匹配，拒绝比赛详情和成绩相关路径并返回 403。核对两端名单时，Vercel 侧合并 WAF 与已发布的 CDN 路由后去重。两端各覆盖 20,587 个地址，当中 5 个在本批追加前已封。

2026-11-27 已在生产启用长期验证。轮换 IP 的请求曾在一小时验证到期后继续取走成绩。Vercel 和阿里云共用到期时间，所有地区的动态成绩、实时成绩流和历史成绩 JSON 均校验凭证。首页、计时器、比赛介绍页仍公开。普通浏览器验证一次后可查看不同比赛，签名凭证有效 7 天。Googlebot 按可信入口提供的连接 IP 与 Google 官方网段验证。

运行期文件 `/etc/nginx/cuberoot-comp-only-until.conf` 当前设为 `default 9999999999;`，对应 2286-11-20 UTC。部署流程保留已有文件。公网 `/v1/traffic-defense` 应返回 `enabled: 0` 和该 `competitionOnlyUntil`。下列操作会替换长期设置，分别改为一小时验证和立即关闭：

```bash
ssh cuberoot 'node /opt/cuberoot-vercel-bans/traffic-defense.ts competition-on --apply'
ssh cuberoot 'node /opt/cuberoot-vercel-bans/traffic-defense.ts competition-off --apply'
```

可先省略 `--apply` 查看计划。公开状态接口 `/v1/traffic-defense` 的 `competitionOnlyUntil` 为 Unix 秒数，超过该时间自动放行。`enabled` 仍代表原有全站防护。启用后的验收覆盖两条线路、不同地区、手机浏览器、已验证的 Googlebot、同一凭证跨比赛访问，以及关闭后的旧验证链接。监测成绩回源、数据库慢查询及正常浏览器的验证比例，使用现有日志。

按正常流量和数据库余量确认容量后，可在 API 设置 `COMPETITION_WCA_REBUILD_CONCURRENCY`，限制单个 API 进程内不同比赛的 WCA 数据重算。相同比赛共用重算，快照直接服务，后台预热有余量才重算。重算满额时，HTTP 通过 `429` 和 `Retry-After` 返回等待时间，SSE 通过事件传递等待时间。前端按等待时间重试一次。该配置缺省时沿用原有重算策略。

## 2026-11-27 比赛成绩防护

成绩 JSON、历史快照和实时流在读取或命中缓存前检查权限。普通页面延用现有索引策略。浏览器停留在比赛链接上不预取完整成绩；正常查看同一场比赛的不同轮次、切换网络或刷新共用一个比赛标识。

验证码签发的新凭证带独立随机会话编号，有效期最长 7 天。一个会话在滚动 60 秒内可请求 30 场不同比赛，滚动 24 小时内可请求 240 场。超过额度的请求返回 `429` 和 `Retry-After`；验证服务不可用时成绩接口返回可重试的 `503`。在到期前，旧 v2 浏览器凭证继续按原有签名校验，不按共享的浏览器标识合并计数。操作系统和国家均不单独触发这套额度。即使同时开启全站应急开关，只要比赛验证时限仍有效，成绩入口继续在所有地区验证，其他页面沿用原有地区策略。Googlebot 和 Google-InspectionTool 须同时匹配 Google 官方来源。

### 上线顺序与回滚

1. 先应用会话表迁移，在 API 临时设置 `COMPETITION_ACCESS_ISSUE_LEGACY=1`。发布能同时验证 v2/v3 的 API、Next 两条线路和 Nginx；新 API 与旧网关混跑期间不要开启新凭证签发。旧网关传递服务签名与新网关传递内部请求标记的差异须单独验收。
2. 两条线路均就绪后，移除兼容开关并重新加载 API。用同一新凭证跨两条线路、跨缓存命中、历史快照和实时流验证额度。验证独立凭证彼此隔离，Google 的测试工具和普通的 Linux 浏览器可访问公开页面。
3. Vercel 的原有桌面 Linux 条件存储在项目防火墙。服务器运行 `node /opt/cuberoot-vercel-bans/traffic-defense.ts public-browser-policy` 可预览，另加 `--apply` 才修改生效规则。此操作移除桌面 Linux 条件，保留 Lightpanda 和精确来源名单，增加明确自报 Scrapy 或 HTTrack 的全站拒绝。CDN 中三个比赛来源拒绝规则须保留在成绩回源规则之前。现有成绩外部重写会让阿里云看到 Vercel 出口；若要恢复 Vercel 自身识别 Google 的成绩请求，先在候选部署验证已加固的 Next 成绩处理程序，再移除该单条外部重写。不要让公开请求头声明 Google 身份。
4. 核对普通无凭证访问、持证成功、超额、已撤销凭证、身份检查故障、公开页面与搜索资源。验证代理返回的成绩对下游为 `private, no-store`，原站内部共享缓存前仍执行身份检查。如需回退签发，恢复兼容开关，保留已有会话表与 v3 验签能力，直到最后一批 v3 过期。

### 撤销已核实的滥用会话

按最近受限时间排查。单次达到配额也可能来自正常观众，须结合其他行为证据核实归属。只在数据库内操作随机编号；整个 Cookie 属于持有者凭证，不应写入日志或通知。

```sql
SELECT session_id, last_limited_at, expires_at
FROM competition_result_sessions
WHERE last_limited_at IS NOT NULL AND expires_at > now()
ORDER BY last_limited_at DESC
LIMIT 30;
```

在 psql 中把已核实的随机会话编号赋给变量 `sid`，执行下列语句。已有记录沿用签名的到期时间；尚无记录的编号按签名最长有效期处理。撤销后，原凭证不能再读取成绩，访客可以重新完成人工验证。

```sql
INSERT INTO competition_result_sessions (session_id, expires_at, reads, revoked)
VALUES (:'sid'::uuid, now() + interval '7 days', '{}'::jsonb, true)
ON CONFLICT (session_id) DO UPDATE SET revoked = true;
```

## 2026-11-22 全站 Lightpanda 拒绝

Vercel 和阿里云的 CubeRoot 生产入口按不区分大小写的 User-Agent 匹配拒绝 Lightpanda，返回 403。规则在地域豁免与临时事故防护之前执行。Vercel 开放模式通过专用规则跳过后续事故防护，防护模式停用该跳过规则。两种模式均保留全站 Lightpanda 拒绝。

## 2026-10-11 开放状态核验与验证码回跳修复（本地，未发布）

12:00 UTC 左右只读核验：服务器开关为 `open`、维护模式关闭，Vercel `firewallEnabled=false`、版本 288；公网状态返回 `{"enabled":0}`，无验证码 Cookie 的访问检查返回 204。Vercel 主域与自有 `next` 线路的 `/zh` 均返回 200，浏览器打开旧验证链接后成功返回首页。本轮没有切换生产配置；这些结果只表示访问状态，不能证明当前没有攻击。

旧 Next 逻辑在状态读取超时、HTTP 错误或无效响应时默认开启验证码，而已开放的 API 又允许验证码页返回原页面，存在循环回跳条件。本次未在生产复现截图中的停留，不能认定那次一定由超时引起。源码改为只有明确 `enabled:1` 才开启临时流量验证；读取失败时保持公开访问，账号及 API 鉴权独立执行。开放模式下旧 `/competition-verify` 链接由服务端返回经过既有安全校验的站内地址，响应 `private, no-store`，不依赖浏览器脚本加载。此修复尚未部署。

## 2026-10-06 统一开放 / 防护开关

运行入口：服务器 `/opt/cuberoot-vercel-bans/traffic-defense.ts`，源码 `ops/vercel-ban-relay/traffic-defense.ts`。本轮先发布实现，再执行开放并记录实测；下面旧事件记录不是实时配置。

```bash
ssh cuberoot 'node /opt/cuberoot-vercel-bans/traffic-defense.ts status'
ssh cuberoot 'node /opt/cuberoot-vercel-bans/traffic-defense.ts open --apply'
ssh cuberoot 'node /opt/cuberoot-vercel-bans/traffic-defense.ts protect --apply'
```

省略 `--apply` 只读取当前状态与计划。写入由服务器 `flock` 串行执行；Vercel 专用令牌继续留在原 root-only 配置，不写入 Mac 快捷指令、网页或日志。该令牌目前有到期时间，切换若失败必须按错误处理，不能把点击当成功。

开放模式：Vercel `firewallEnabled=false`，保留完整规则；nginx 原 `/etc/nginx/cuberoot-comp-verification-state.conf` 统一设为 `default 0;`，关闭全站验证码、计算器拒绝、事件限流/并发预算、扫描与未验证请求封禁及自动维护。既有封禁账本保留，开放时不参与拦截。切换时先停止两个 timer 和正在执行的任务；开放后仅保留封禁同步器的原有令牌到期提醒，其采集与写名单步骤跳过，自动停站 timer 停止。脚本本身检查开关，后续部署重新启用 timer 也不会恢复限制。API 读取同一运行期文件；Next 从不受维护和扫描封禁影响的 nginx 只读 `/v1/traffic-defense` 获取模式，进程内缓存 5 秒、合并并发请求，不需要每次切换重新构建。

防护模式：恢复 Vercel 保存的规则及 nginx 原阈值、CN 豁免、验证码与自动封禁/停站；清除旧维护状态后启动 timers，遇到新异常可再次停站。历史账本的绝对到期时间保留，重新启动采集游标避免把开放期间的间隔当同步故障。此次开关不自动开启有时限的 Attack Mode，不改变 DNS、项目暂停、账号认证、业务写入限流、预算暂停或 Analytics 收集设置。

每次操作先保存 root-only 快照，读回 Vercel 与 nginx 状态并核对规则未被改写；nginx reload 必须有新 worker。中途失败返回非零并保留快照与实际本地状态，可重试同一目标。该版本在公网状态不可读取时默认启用 Next 访问验证；2026-10-11 本地修复改为仅明确开启才启用，发布前线上仍可能受状态服务故障影响。恢复开放后仍需核对两个页面线路与独立 API；平台基础 DDoS 保护与原有账号权限不属于本次事件开关。

Mac 点击入口调用上述正式命令，不复制策略。本机快捷指令与 SSH 配置不进入仓库，换电脑需重新安装。

## 2026-10-05 App 内嵌验证码 Cookie（本地，未发布）

安装端工具页在本地 App origin 下用 iframe 加载网站。验证码答案正确后原 `SameSite=Lax` Cookie 无法在跨站 iframe 中回传，页面因此显示“浏览器未保存验证凭证”。验证码页现在随提交报告是否嵌入；API 仅在 `embedded === true` 时签发 `SameSite=None; Partitioned`，普通网页保留 Lax。Domain、HttpOnly、Secure、7 天期限、来源检查、一次性验证码、UA 绑定和所有入口验签保持原有规则；该标记不授予豁免。成功提交已消耗图片，即使后续 Cookie 检查失败也要求换图，避免重复提交已核销的 challenge。

本机 macOS 27 WKWebView 隔离探针使用 `tauri://localhost` 嵌入本地 HTTPS 页：旧 Lax Cookie 未回传，分区 Cookie 在后续请求中回传。API 验证码与访问权限 10 项专项通过，覆盖普通/嵌入策略、错误来源、错误答案、重复核销及不同 UA。Android 所用 Capacitor 原生 Cookie manager 已开启第三方 Cookie；旧引擎忽略 Partitioned 时可使用 SameSite=None，但此轮未作 Android 真机验收。WebKit 的分区 Cookie 支持起点见 [Safari 18.4 官方说明](https://webkit.org/blog/16574/webkit-features-in-safari-18-4/#networking)，更旧的 iOS/macOS 不承诺此方案有效。五端实机验收、网站/API 发布仍待完成；这次修改不涉及 App 打包代码，受支持引擎的既有安装包可使用更新后的线上页面。

## 2026-09-29 联系页公开访问（本地待发布）

保留远端对 `/privacy` 和 `/account` 的精确放行，补入 `/contact` 的裸路径、`/en` 与 `/zh` 版本（含尾斜杠）免图片验证码。Next 校验范围与 Vercel 未验证请求计数规则同步排除这三个精确页面；同名前缀和子路径仍受原规则保护。其他页面、受保护 API、扫描封禁与既有流量防护保持原样。

本地源码修改不代表线上放行。发布时除 Next/Vercel 应用部署，还需更新 active WAF 中对应规则，使其路径条件与 `ops/vercel-ban-relay/competition-rule.json` 一致；保留原有 cookie、国家、阈值与封禁时长。两条线路均需用无验证 Cookie 的 GET/HEAD 核对上述页面及中文页面直接可达，并确认普通受保护页仍进入验证码。未推送、未修改线上 WAF 时不得标记上线完成。

面向普通读者和开发者的完整复盘：[2026-09-22—25 事件日志](../history/traffic-incident-2026-09-22-25.md)，页面 `/zh/dev/traffic-incident-2026-09`；含真实 Vercel 截图、可视化与判断纠正。本文件保留操作细节与历史状态。

2026-09-25 增加阿里云本地 `cuberoot-traffic-guard.timer` 自动止损，规则、恢复方法与 Vercel 覆盖缺口见 [traffic-monitor.md](traffic-monitor.md)。守护程序按分钟检查主站、公开预览和独立 API 的日志；异常时三者进入维护/503，并通过 Bark 告警。Vercel 独立线路仍由其平台防护、WAF 与预算暂停保护，本地守护程序无法代替 Vercel 线路的实时流量判断。

最新恢复记录：2026-09-25 19:20 PDT（2026-09-26 02:20 UTC）。后续操作先重新读取平台状态，不能把本文件当作永久有效的配置。

## 09-26 Vercel 名单写入失败后的运行预算

11:40 UTC 复查：23 条规则中有 13 条精确名单，实际下发 24,000 个 IP。扩大第 13 条到 1,700 或 1,875 个 IP，以及另增 1,500 个 IP 的规则，均返回 `FIREWALL_INTERNAL_ERROR`（HTTP 500）；原内容更新和第 13 条 1,500 个 IP 写入成功。尚未确定平台内部限制的具体原因，不能把此前按槽位计算的 52,500 当作可用容量。

同步器默认使用已验证的 24,000 个 IP 运行预算，超出记录保留排队；它不是平台公布的统一 IP 上限。过期记录移除后按原顺序补入。root-only 配置 `maxManagedIps` 可在平台写入恢复并验证后调高；无验证不扩容，不再因持续尝试扩容而阻止正常同步。指纹/扫描拒绝规则与验证码独立生效，但排队记录不代表已经完成 30 天精确 IP 封禁。没有新增付费服务。

## 09-26 验证通行期延长至 7 天；名单按容量排队

用户要求一次验证后通行一周。浏览器凭证和 Cookie 的最大期限改为 604,800 秒，固定到期、不按访问续期；服务间精确路径凭证仍为 60 秒。旧的 30 分钟签名仍按原到期时间处理，不自动延长。中国大陆豁免、全站验证码覆盖及封禁规则保留。账号文档同步说明访问凭证不代表账号登录。

滚动发布时 API 的 `COMPETITION_ACCESS_ISSUE_TTL_SECONDS=1800` 暂时维持旧签发期限；等 Vercel、Next、API 都支持 7 天后，将该值改为 604800 并 reload API。Cookie 的 Max-Age、响应 expiresIn 和签名到期秒使用同一值。源码默认最大期限为 7 天，该环境项只用于缩短签发期。

容量核实（2026-09-26 10:20 UTC）：active 共有 23 条规则，13 条管理名单实际包含 23,830 个去重 IP，账本已有 67,847 个 IP。5 万是此前同步器自行设的保护线，不是平台统一的 IP 数上限；直接超限抛错造成整批同步和到期清理停住。Vercel Pro 的 [自定义规则上限是 40 条](https://vercel.com/docs/vercel-firewall/vercel-waf#limits)，项目级独立 IP Blocking 为 100 条，不能代替大规模名单。此前 API 已确认每个条件 75 个值、每条 25 组，因此每条名单规则最多放 1,875 个 IP。

同步器改为按实际剩余规则分批写入，预留两条规则给后续防护调整；现有其他规则为 10 条时，28 条名单规则可容纳 52,500 个 IP。已分配的名单槽位保留，过期记录先移除，空位按账本顺序补入；超出的完整记录排队，不能算作已获得 30 天持久封禁。同步输出分别报告已下发、排队、容量及观察总数，容量告警每 6 小时最多一次。容量不再阻止已下发名单的到期解除；平台 API 写入失败仍保留账本并告警。现有指纹拒绝、原生封禁和全站验证码独立运行。不扩大到未命中的 IP 或网段，不启用新的收费服务。

发布后发现积压事件单分钟超过 1,000 条时，旧读取器仍会停住。读取改为自动缩小时间窗口，并只推进已完整读取的区间；每轮最多 30 次请求、45 秒，后续继续补读。读取失败保留进度，已观察记录仍落盘，现有名单同步和到期解除继续执行。日志另外报告采集延迟，不能将名单同步成功当作事件已经追平。

7 天版本 `96857d6817` 的 API、Next、运维和测试均通过，Vercel 生产部署 READY 后已将签发期限切为 604800 并 reload API。阿里云页面实测无凭证 307、7 天签名凭证 200；API 健康与数据库连接正常。

## 09-26 全站页面统一手动验证

本次将保护范围从比赛页扩展至主站所有内容页面，包括首页、计时器、选手、公式、论坛、开发文档及工具 HTML。中国大陆继续豁免；其他来源在无有效签名凭证时先跳到六位字符输入页，通过一次后通行 30 分钟。沿用原有 cookie 与验证码服务，已签发且未过期的凭证继续有效。验证码不是账号登录，登录回调与独立 API 的认证规则不变。

验证码页、验证码接口、两个 OAuth 回调、站点声明和实际静态资源保留通路，防止验证循环。Next 在语言改写和缓存内容之前校验，RSC/预取和带伪造 cookie 的请求仍须验证；任意页面路径不会仅因带图片扩展名而放行。直接由 nginx 提供的 tools/blog HTML 在访问阶段校验，含 static 工具源；Vercel 工具代理使用 60 秒、限定上游路径的服务签名回源，不把服务密钥发给浏览器。独立 blog.cuberoot.me 属于另一仓库，本次未改动。

未验证反复请求的 10 次/分钟、封禁 1 小时策略同步扩展至所有受保护页面与原有比赛 API，验证页停留、关闭和资源加载不计数。Vercel WAF 仍只能判断 cookie 是否存在，应用负责签名；伪造 cookie 不能读页面，但不能声称这条 WAF 计数规则能识别伪造签名。大陆豁免仍适用于自动访问。现有扫描封禁、指纹封禁、费用保护及临时计算器拒绝保留。

本地验证：客户端 12 项专项及类型检查通过；隔离 nginx 验证 HTML 拒绝/放行、静态资源、查询串回跳、CN 豁免、服务签名传递、API 403 与 static 回跳均通过。发布：`0a4dc67dd5` 的 [Next 部署](https://github.com/2017YANR02/cuberoot.me/actions/runs/36233829272)成功，Vercel `dpl_81dv3JWihsZBsfY9pKtp5joaRWcu` READY。阿里云生产进程实测首页、计时器、选手、开发页无凭证 307、有签名凭证 200；真实 Chrome 访问 next 与主域的计时器均进入六位字符页，空输入禁止继续。static 工具 HTML 无凭证返回 307 + private,no-store。Vercel active v274 的全站 1 小时规则已读回 valid，CN bypass 仍第一。

首轮 nginx 发布被既有 30 天名单同步器的 50,000 IP 容量保护挡住，未应用新配置；`c7358516d4` 将两个独立部署步骤解耦，保留 timer 和明确告警，[nginx 发布](https://github.com/2017YANR02/cuberoot.me/actions/runs/36234081493)成功。nginx 语法检查通过、Next 与 timer active。该成功不等于 Vercel 30 天名单同步恢复：09:53 左右账本已有 58,377 个不同 IP，新增记录仍保存，但超过本地 5 万上限，既有规则保留，新增封禁和到期解除同步可能延迟。对账本做无损连续地址合并仍需 57,615 条条件值，不能靠合并解决容量，不扩大封禁到未命中的地址。全站手动验证、原生扫描/指纹规则与 1 小时规则继续独立运行。此容量问题待单独处理，不声称全部新 IP 已获得 30 天持久封禁。

首轮客户端 CI 的唯一失败是稀疏检出未包含新读取的 WAF JSON；`c2701360da` 补齐配置文件及触发范围，随后同步 workflow 路径契约的精确预期，相关 21 项本地检查通过；继续观察对应 CI，未放宽或跳过校验。

## 09-26 扫描来源自动封禁 30 天

用户要求命中后封禁一个月，本次按 **30 天（2,592,000 秒）** 实现，中国大陆继续豁免。首次探测 `.env`、`.git/.svn/.hg`、`.ssh/.aws/.kube/.terraform`、`wp-config.php`、`phpinfo.php`、`/etc/passwd`、`/etc/shadow` 或 `/proc/self/environ` 等路径，即拒绝当前请求并封禁来源 IP。只匹配路径；查询串中讨论这些文件不触发。高访问量、普通 404、输错密码或验证码不是这条规则的依据；命中表示疑似敏感文件扫描，不证明入侵成功或法律意义上的违法。

Vercel 扫描规则通过 REST API 发布到 active 配置 v13，`actionDuration: "30d"`、`valid: true`，位于 CN bypass 之后。但随后新抓取规则的真实事件显示 `startTime` 至 `endTime` **只有 24 小时**。因此 API 接受值不等于执行了 30 天，不能按规则名称报告成功。当前匹配特征持续拒绝，原生 IP 封禁观察值为 24 小时。阿里云原生扫描封禁为独立的 30 天。

补足 Vercel 30 天的实现是 `ops/vercel-ban-relay/relay.ts`：既有阿里云服务器每分钟读取上述两个规则的封禁事件，按首次事件保存 30 天的绝对到期时间，再维护独立精确 IP 拒绝规则；到期移除，重复事件不延长，CN 仍排除。状态在 root-only `/var/lib/cuberoot-vercel-bans/state.json`，专用令牌在 `/etc/cuberoot-vercel-bans.json`。只修改自己的规则，更新后读取 active 核对，不启用付费监控。Vercel 每个条件最多 75 个值、每条规则最多 25 组，名单按 1,875 个 IP 分规则；不扩大为未命中的网段。最多保留 50,000 个 IP，另检查项目规则总数不超过 40。更新前先落盘事件，写入失败不丢证据；容量、事件截断风险或超过 24 小时的采集缺口会保留现有规则并通过原有 Bark 提醒。提醒每 6 小时最多一次，不启用新服务。令牌到期前 7 天开始提醒。同步故障期间，新增与到期解除可能延迟。

2026-09-26 07:53 UTC 已经用户确认，在 Vercel 创建仅限 `cuberoot-me` 的专用令牌，60 天有效，控制台显示 2026-11-25 到期；只存阿里云 root-only 配置。首次实际同步暴露了单条件 75 个值的限制，已分组修正。07:59 UTC，timer 为 active，补录 17,695 个不同 IP。08:01 UTC active v72 读回 10 条有效规则、18,024 个去重 IP，所有条件组保留 CN 排除、CN bypass 仍第一。原生事件 07:56:32–08:01:32 UTC 的抓取特征规则记录 842 个不同 IP、842 次拒绝；这不是全站请求数。

阿里云 `ops/nginx/02-scanner-ban.conf` 使用现有 nginx Lua 模块；覆盖主域、www、next、api、static，其他站点不在范围内。请求前检查共享封禁表；16 MiB 有界存储采用 `safe_add`，不驱逐仍有效的封禁。首次命中将 IP 与绝对到期秒写入 `/var/lib/cuberoot-scanner/bans.tsv`，目录 0700、文件 0600、属主 www；部署保留文件，nginx 完整重启读取剩余期限，reload 不延长期限。日志上限 64 MiB；满额或磁盘写失败仍拒绝本次扫描并记录错误，但不能承诺新增 IP 的持久封禁。维护时需在停止写入后备份并清理过期记录，不能在线直接截断文件。现有 IP 豁免来自连接地址和 GeoIP，不接受客户端伪造国家头。

隔离 nginx 验证已通过 162 项：26 种探测路径、普通页面、查询串误报、CN/loopback 豁免、多个域名、IPv6、伪造转发头、reload 及完整重启后封禁保留、过期记录不再封禁。测试只访问独立 loopback mock，不扫描生产文件。发布 workflow 在应用完整配置之前执行相同检查；生产部署状态需结合对应 workflow 结果确认。

### 分布式比赛抓取的额外规则

2026-09-26 05:47–06:47 UTC 的 Vercel 查询中，同一 IP 出现 Edge 120 与 Firefox 121 的轮换声明、同一 JA4 `t13d1516h2_8daaf6152771_d8a2da3f94cd`、多个比赛结果页和验证码页；多个国家来源复用该组合。UA 与指纹本身不是身份认证，但这些组合为本次临时防护提供依据。抓取规则同时匹配该 JA4 和已观察到的精确桌面 UA（首轮八种，08:08–08:09 UTC 补齐 Mac Chrome 119 与 Mac Firefox 121，共十种），排除 CN，命中拒绝并触发原生 IP 封禁。active v15 已确认规则位于普通比赛 challenge 之前。06:51:56–06:53:06 UTC，原生事件记录到 192 个不同 IP、194 次拒绝，实际到期为次日，30 天需上述同步器补足。它不因为 IP 在 Top 列表就封禁，也不单凭 JA4 封禁所有浏览器。仍有误伤使用相同组合的真实访问者的可能；可在 Firewall 规则中停用并检查持久封禁记录。匹配不到的新指纹不受这条规则保护，仍保留验证码与既有限流。

## 09-26 未验证反复请求：封禁 1 小时

用户提出不输入验证码就封 IP。本次以**重复请求行为**触发：非 CN、未验证时，同一 IP 每分钟请求比赛页面或比赛 API 超过 10 次，封禁 1 小时；仅停留或关闭验证码页不触发。中英文验证页提示阈值、时长与共享网络的影响。它不是“拒绝输入”的主观判定，也不把一次访问判成攻击。

- Vercel：`Repeated unverified competition requests - 1 hour ban` 在比赛 challenge 前执行。条件为比赛路径 + 缺少 `__Secure-cuberoot_comp_manual` cookie + 非 CN，60 秒固定窗口、10 次/IP，超出 deny，`actionDuration: 1h`。active v50 读回 valid。WAF 只能检查 cookie 是否存在，签名仍由应用验证；伪造 cookie 不能获取比赛内容，但会跳过这条“缺少 cookie”的计数。保留原比赛/接口限流与抓取特征规则，不声称这条规则单独防住所有自动化。08:11:55–08:16:55 UTC 已出现真实命中：1 个 IP、17 次拒绝；事件 endTime − startTime 为 3,599.998 秒，确认平台执行约 1 小时。
- 阿里云：只计 Next 返回验证拒绝标记或受保护 API 返回的 403；计数跨主站、next 与 API 共用。第 11 次拒绝后记录 3,600 秒封禁，此后的请求在 nginx 进入应用前返回 403 + Retry-After。已通过验证的请求、验证码页、静态资源、中国大陆 IP 不计数。签名无效的 cookie 仍被识别为未验证。沿用扫描封禁的共享表与磁盘日志，reload/完整重启保留剩余期限。
- 隔离验收：162 项 nginx 检查，包括十次拒绝尚未封、混合页面/API 第十一次触发、其后普通路径被拒、1 小时时长、验证码页 15 次不计数、CN 例外、重启保留。客户端签名与路由专项 6 项通过，新增拒绝标记已验；类型检查通过。生产发布：`2af555da0e` 的 [Next 部署](https://github.com/2017YANR02/cuberoot.me/actions/runs/36228647294)、[CI](https://github.com/2017YANR02/cuberoot.me/actions/runs/36228647288) 与 [nginx 部署重试](https://github.com/2017YANR02/cuberoot.me/actions/runs/36228647287)成功。首轮 nginx 发布在 Vercel API 500 时停在同步步骤，下一轮 timer 自行恢复，重试部署成功；未将失败算作上线。Vercel `dpl_BaSRUXxoAMaVqkLbnXEty3EhKQBj` 为 READY，主域别名已绑定。阿里云生产浏览器已看到阈值与封禁时长提示，API/Next 健康检查 200。

补查持续进入验证码页的请求发现首轮漏列两种 UA：Mac Chrome 119 与 Mac Firefox 121。分别按 UA 查询 JA4，各约 52K 次请求集中于本次指纹，其他指纹只数十次；仅将两种精确 UA 加入同一指纹条件，未扩大为所有 Mac 浏览器。08:06:56–08:11:56 UTC 原生事件记录 1,757 个不同 IP、1,759 次拒绝。08:11 UTC 的 30 天精确名单为 21,529 个去重 IP，12 条有效分组规则，CN 仍置顶。同步器使用插入顺序分组，新来源只更新末尾分组，避免每分钟重写全部名单；到期仍移除。优化提交 `c3a19de648` 的 [部署](https://github.com/2017YANR02/cuberoot.me/actions/runs/36229157941)成功，线上源码哈希与仓库一致；一次同步由约 30 秒降至 7 秒。08:17:23 UTC 已同步 23,036 个不同 IP，timer 为 enabled/active。08:11:55–08:16:55 UTC，抓取特征规则另外记录 1,286 个不同 IP、1,287 次拒绝；两类规则数分别报告，不等同全站访问量。

用户提供的 `hg2z2-1790405072556-3b40385744c2` 是 06:44:32 UTC 的历史请求，早于抓取指纹规则启用：Firefox 121 声明，Firewall Allowed，应用 307 跳到验证码页，No outgoing requests；这条详情未显示来源 IP。不能拿它证明后来的规则失效或比赛内容已被读取。

## 09-26 手动输入图片验证码（实现与发布记录）

用户明确要求必须手动输入，并再次确认中国大陆 IP 继续豁免。Vercel Challenge 可以自动通过，不能把它描述为手动验证码；日志中出现请求也不等于已经获取比赛内容。截图中的计算器、选手页不属于本轮比赛验证码范围。

本次改为本站生成的六位图片字符验证，两个 delivery line 共用独立 API 验证服务，不依赖 Cloudflare。中国大陆之外的比赛列表、详情、子页在 Next proxy 中检查签名凭证，没有凭证先跳转到验证码页；同源比赛代理返回 403，不再先签服务凭证。独立 API 继续在 nginx 缓存之前与 Hono handler 之前校验。CN 豁免仍按各线路可信的国家标记判断；中国来源的自动访问也可能被豁免。

服务端使用密码学随机数生成六位字符与 192 位 challenge ID，图片仅含字体轮廓，不包含答案文本。答案摘要仅留在 API 进程中，绑定发起挑战的连接来源和 User-Agent，两分钟过期、最多三次尝试、成功后立即核销；答案提交限制为 512 字节。每个来源每分钟最多获取六张、提交十次，challenge 与计数器有容量上限；进程重启使未完成挑战失效。图片字符仍可能被 OCR 或人工代答，不能承诺消灭机器人。

正确提交后签发 30 分钟 HttpOnly/Secure cookie，绑定 User-Agent，使用 v2 browser proof 与新 cookie 名；旧的自动验证 v1 cookie 不再接受。页面通过 API 确认 cookie 生效后返回原地址；回跳只接受站内地址。旧的自动签发入口 /api/comp/access 固定返回 403。服务凭证也升级至 v2，使旧版未检查手动凭证的代理签名失效；仍限 60 秒和精确上游 URL，原有限流继续保留。

本地验收：API 4 项、客户端访问与路由专项 30 项、账号文档 64 项通过，前后端类型检查通过。真实浏览器使用本地隔离挑战处理器验证错误答案被拒、正确输入后回跳；390px 视口无横向溢出，检查四种明暗组合。该浏览器过程是测试环境证据，生产部署与实际凭证验收另行记账。验证码页面不索引、不列入 sitemap；不改变账号登录流程。

生产记录（2026-09-26 05:20 UTC）：代码 `daaaa2596d` 的 [API 部署](https://github.com/2017YANR02/cuberoot.me/actions/runs/36220072897)、[Next 部署](https://github.com/2017YANR02/cuberoot.me/actions/runs/36220072861)成功，Vercel production 部署 `dpl_EPtYkwPEh7pJePVp6dCRx3A1GHbc` 为 READY。线上新挑战实测错误输入 400、正确输入 200 并签 cookie、同题重放 400、凭证检查 204、比赛数据 200、去掉 cookie 后同一缓存数据 403。真实 Chrome 访问阿里云 next 别名的比赛详情先 307 至输入页；输入图片字符后浏览器保存 Domain=.cuberoot.me 的 HttpOnly/Secure cookie，并返回原比赛页。中国出口访问 Vercel 比赛页与独立 API 均为 200。最新两分钟监控无维护、无 5xx、无停站原因；不能据此宣称后续没有自动访问。

首轮 CI 的一个样式守卫失败：新页面使用了后代 button/input 选择器，存在影响共享控件的风险。已改成控件专属 class 并通过对应守卫；修正提交 `a48c3c991f` 的 [CI](https://github.com/2017YANR02/cuberoot.me/actions/runs/36220587883) 与 [Next 部署](https://github.com/2017YANR02/cuberoot.me/actions/runs/36220587884)均成功，Vercel production `dpl_Aay3bMm6q7uCxGwy8We6FwZcCmdg` 为 READY。实际 Chrome 在 Vercel 主域通过原有 Security Checkpoint 后，显示六位字符输入页，空输入不能继续；阿里云真实浏览器的答题、跨子域 cookie 保存与回跳已通过上述验收。

## 09-26 Vercel 比赛入口验证（以下为手动验证码上线前的记录）

### 独立比赛 API 通行凭证（2026-09-26 04:49 UTC 已启用）

复用 Vercel Challenge，不引入 Cloudflare。`/api/comp/access` 也在现有 WAF 保护范围内，仅 Vercel production 的主域可签发 30 分钟通行 cookie（Secure、HttpOnly、SameSite=Lax，绑定 User-Agent）；独立 API 验签，不接受客户端自报验证成功。Vercel 比赛代理用同一服务端密钥签发有效期 60 秒、绑定准确上游路径和查询串的服务凭证，浏览器凭证不能充当服务凭证。密钥只在生产服务端环境中存储，不进入源码或 NEXT_PUBLIC 配置。不能将此机制说成所有通过者均为真人。

保护范围为 `/v1/cubing-live/*`、`/v1/cubing-live-stream/*` 及阿里云主域／next 别名的 `/api/comp/*` 数据代理。nginx `auth_request` 在缓存命中之前校验，Hono 路由再次检查；直播 EventSource 带 credentials，单轮刷新与比赛数据请求在 403 时补领凭证再重试。hover 预取不会自动跳验证页。中国大陆仍按 nginx 的连接 IP 豁免；Hono 仅信任来自 loopback nginx 的国家标记，伪造国家头和 X-Forwarded-For 不获豁免。登录、账号权限、其他 API 的规则不变。

部署开关：服务器 `/root/core-api/.env` 的 `COMPETITION_ACCESS_ENFORCE=1` 与 `/etc/nginx/cuberoot-comp-verification-state.conf` 的 `default 1;` 共同启用；首次配置均为 0，必须等 Vercel、Next 和 API 部署成功后再开启。只关闭 nginx 开关不能关闭 Hono 校验；回滚需先评估旧版网页是否携带凭证，并同步两个开关。`COMPETITION_ACCESS_SECRET` 在 Vercel production、API env 和 `/etc/cuberoot-competition-access.env` 中一致，Next systemd drop-in 读取后者。部署保留运行时开关。

校验结果：前后端专项 31 项通过，API 与客户端类型检查通过。服务器独立 loopback nginx 实测五种比赛／直播／代理路径：无凭证 403、有效凭证 200、缓存 HIT 后无凭证仍 403；服务凭证换路径被拒绝、伪造国家头被拒绝、CN 免验证、无关 API 不受影响。生产完整 nginx 配置校验通过。此次测试没有调用生产比赛数据接口。账号流程文档已说明浏览器验证不代表账号登录。

首轮发布 `7fc0cde9db`：Vercel、Next 与 nginx 成功；API 在切换前被历史 migration 校验拦下。只读比对生产 251 条迁移账本，发现 `0082_wso_whole_solve_index.sql`、`0094_lsll_cases.sql` 两份文件在自动化迁移提交 `c17e382bb9` 中改过注释，SQL 执行语句未变。恢复该提交之前的原始文件字节后，两份 SHA-256 与生产账本完全一致；没有修改账本、跳过校验或执行新的 schema 变更。历史迁移注释中的旧脚本名仅保留历史记录，不作为现行运行入口。

生产验收：修复提交 `3b58db480d` 的 [API 部署](https://github.com/2017YANR02/cuberoot.me/actions/runs/36218490846)与 [CI](https://github.com/2017YANR02/cuberoot.me/actions/runs/36218490854)成功；首轮 [Next 部署](https://github.com/2017YANR02/cuberoot.me/actions/runs/36218111241)、[nginx 部署](https://github.com/2017YANR02/cuberoot.me/actions/runs/36218111242)成功，Vercel production 为 READY。API 健康检查通过后，将两个强制验证开关改为 1，重载 API 与 nginx。线上实测如下：

| 请求 | 结果 |
| --- | --- |
| 境外直连比赛 API，无凭证 | 403，`competition_verification_required` |
| 携带生产签发的有效 cookie，User-Agent 相符 | 200，缓存 HIT |
| 同一已缓存地址去掉 cookie | 403 |
| 伪造 cookie、CN 请求头或 X-Forwarded-For | 403 |
| 单轮成绩、直播流，无凭证 | 403 |
| 中国出口直接访问比赛 API，无凭证 | 200 |
| 中国出口经过 Vercel 比赛代理 | 200 |
| 无关 API `/v1/nav/home-locks` | 200 |

有效 cookie 通过中国出口取得，用于验证签发、传递和验签链路；没有声称完成境外真人交互挑战验收。已打开的页面需刷新以加载携带凭证的新客户端。04:50 UTC 守护检查显示维护关闭、`reasons: []`；其中一个 API 日志窗口有 1 次 5xx，不能把发布期间说成零错误。

代理回源日志进一步确认：04:49:51 UTC，Vercel 的境外 Node 回源通过校验并得到 200。04:51:33 UTC，另一次 Vercel 缓存 MISS 得到 429，nginx error log 明确记录命中 `cuberoot_live_ip`，不是验签失败。原有单 IP 30 次/分钟限制仍作用于 Vercel 共享出口，繁忙时可能连带影响正常代理请求；本轮没有擅自放宽限流或将 Vercel IP 全部放行。通过验证不代表免限流，也不代表请求一定来自真人。

边界：浏览器凭证跨 `cuberoot.me` 子域使用。非 CN 的 localhost、跨站 preview 或直接访问阿里云的访客不能在那里签发凭证，应从 Vercel 主站完成验证；后台合法 HTTP 抓取需使用服务端签名，不应添加 User-Agent 白名单。服务器内部预热直接调用数据函数，不经过 HTTP 验证入口。

用户要求不封 IP，直接为比赛页加验证。已在 Vercel 发布并刷新核对启用 `Competition entry verification`（`rule_competition_entry_verification_dzBLG1`）：Request Path 匹配 `^/(?:(?:zh/|en/)?wca/comp(?:/.*)?|api/comp(?:/.*)?)$` → Challenge。覆盖比赛列表、详情、全部子页与同源比赛代理接口，不再等待每分钟 30 次阈值才验证。中国大陆 CN Bypass 仍置顶；原限流保留，没有新增 IP 封禁。配置直接发布，不需要应用重新构建。

最初发布 WAF 后实测：非 CN 出口指定 Vercel 地址访问 `/zh/wca/comp` 和 `/api/comp/SwedishChampionship2011` 均返回 429、`x-vercel-mitigated: challenge`，前者正文为 Vercel Security Checkpoint；杭州服务器指定同一 Vercel 地址访问比赛列表返回 200。这里的 429 是验证挑战，不能记成限流拒绝，也不能声称已完成真人通过验证后的浏览器验收。此规则使用 Vercel 浏览器验证，不是 Turnstile；上文的 30 分钟是后来新增的 API cookie 有效期，与 Vercel 自身的挑战会话分开。

最初仅有 WAF 时的覆盖缺口：阿里云 nginx 与独立 `api.cuberoot.me` 不执行 Vercel WAF，直连接口只有原有限流与 CN 豁免。上文的签名凭证现已覆盖比赛读取、单轮刷新和直播调用；验证复用 Vercel，没有接入 Cloudflare Turnstile。

## 09-26 02:20 UTC 恢复阿里云主站与 API

后续中国大陆 IP 豁免：按用户要求为 CN 来源配置流量豁免。阿里云以连接 IP 匹配 [DB-IP Country Lite](https://db-ip.com/db/download/ip-to-country-lite) 的 IPv4/IPv6 网段，使页面／详情／计算器／比赛代理／比赛数据／独立 API 的限流与并发计数键为空；中文计算器的临时 403 和维护 503 也豁免。CN 请求仍被记录，但不参与自动停站阈值。其他地区与未知归属继续使用原阈值。地理库每月更新、定时检查；不能通过 `X-Forwarded-For` 或国家请求头自行取得豁免。IP 归属可能有误差，代理回源按连接地址识别，不能保证还原原访客国家。此豁免针对本次流量防护，不改变账号认证、业务写入限制或云平台基础防护。

发布前验证：27 项专项检查通过；线上服务器的隔离 nginx 实例使用新配置，CN IPv4/IPv6 共 720 次测试请求全部为 200；非 CN 的 60 次详情请求为 11 次 200、49 次 429；伪造国家／转发请求头不能绕过计算器 403。隔离维护模式下非 CN 为 503，CN IPv4 计算器与 CN IPv6 比赛 API 均为 200。隔离测试没有调用生产应用。生产发布结果另行记账。

生产确认（2026-09-26 02:51 UTC）：代码 `574a1712b2` 的[守护程序部署](https://github.com/2017YANR02/cuberoot.me/actions/runs/36212650176)及[Test](https://github.com/2017YANR02/cuberoot.me/actions/runs/36212650290)成功。首轮 nginx 发布因 server-if 中的 `add_header` 不被允许而自动回滚；修正 `fe716cdbcc` 经完整服务器配置校验及 [nginx 部署](https://github.com/2017YANR02/cuberoot.me/actions/runs/36212871938)成功，新 worker 接管。四个 nginx 文件与监控、守护程序的线上 SHA-256 均与源码一致。运行时维护开关为 `default 0;`，流量守护及国家网段刷新 timer 均为 active。通过真实中国出口回访阿里云中文计算器和 API 均为 200；计算器访问日志带 `maintenance=0 cn_exempt=1`，外部直连主站亦为 200。

Vercel 同期已发布置顶的 `China mainland traffic exemption`（`rule_china_mainland_traffic_exemption_aOC64j`）：Country Equals CN → Bypass，执行在原有计算器拒绝、限流和 Bot Management 之前，控制台确认发布成功。从杭州服务器强制访问 Vercel 线路的 `/zh/calc` 得到 200。该规则不绕过 Vercel 系统 DDoS 防护、项目暂停或预算暂停；不能宣称中国访客在云平台层面永远无任何限制。[Vercel 官方规则说明](https://vercel.com/docs/vercel-firewall/firewall-concepts)。

用户已自行恢复 Vercel，并要求恢复阿里云。会话网络权限恢复后，通过 SSH 核对 Next 与 API 的本机健康请求均为 200、nginx 配置检查通过、自动停站 timer 为 active。备份运行时状态文件后，将 `/etc/nginx/cuberoot-maintenance-state.conf` 从 `default 1;` 改为 `default 0;`，检查 nginx 配置并 reload。

新 worker 接管后，服务器本机经 HTTPS/SNI 分别访问主站 `/zh`、`next.cuberoot.me/zh`、API `/v1/nav/home-locks` 均为 200；外部关闭本机代理、指定阿里云 IP 验证主站和 API，也均为 200。reload 刚发出时的首组请求仍返回旧 worker 的 503，后续验收确认已切换。没有修改 DNS、限流阈值或自动停站配置；中文计算器临时拒绝仍保留。中国 IP 豁免尚未实施，不能将本次恢复说成中国 IP 不受限制。

02:22:16 UTC 自动守护检查覆盖恢复后的完整 02:21–02:22 UTC 分钟：Web 收到 228 次、API 收到 361 次；API 限流 429 为 4 次，Web 限流为 0；两者维护响应与意外 5xx 均为 0。维护开关仍为关闭，`reasons: []`，随后主站和 API 再次返回 200。该短窗口证明恢复及部分限流命中，不代表后续流量不会变化，也不覆盖 Vercel。

## 09-25 22:34 UTC 再次暂停与小时告警修正

[小时监控运行 36195797022](https://github.com/2017YANR02/cuberoot.me/actions/runs/36195797022)报告的是 21:00–22:00 UTC：主站 187、API 41,384、预览入口 198 次请求。API 原始日志核对为 41,384 次 503，响应正文合计 16,736,708 字节；该时段阿里云已处于维护状态。小时监控原先将这些维护响应统一报成 server_errors_high，文字不能据此证明应用过载。

22:23–22:33 UTC 实测 API 6,000 次请求、1,050 个去重日志来源 IP，全部返回 503。同期读取 Vercel Live 显示约 6,700 次 Allowed。按此前异常时立即停止的授权，约 22:34 UTC 暂停 Vercel 生产项目；控制台显示已暂停，生产别名实测 503 DEPLOYMENT_PAUSED，阿里云继续返回维护 503。此举为费用止损，不是对全部访问者身份的认定。

小时告警修复从 nginx 逐请求维护标记入手。新通知明确统计时段、收到／确认拦截／成功响应数量，拆分维护、429、403；无标记旧 503 保留待核对，非维护服务错误继续报警。20 项监控与守护程序测试通过；独立 nginx 实测维护请求记录 maintenance=1、ACME 例外记录 maintenance=0。发布后的运行结果与日志标记需分别核实。

发布验收：修复提交 `48f31f43d2` 的 [nginx 部署](https://github.com/2017YANR02/cuberoot.me/actions/runs/36198167329)成功；自动停站中文通知补充提交 `12681da848` 的[守护程序部署](https://github.com/2017YANR02/cuberoot.me/actions/runs/36198305618)成功，相关检查共 22 项通过。线上 nginx、监控及守护程序的文件校验值与本地一致，真实 API 日志已带 `maintenance=1`。[小时通知验收运行](https://github.com/2017YANR02/cuberoot.me/actions/runs/36198349331)成功，Bark 返回 code 200；由于其统计 21:00–22:00 UTC 的旧日志，文案明确列出旧 503 待核对，没有猜测历史标记。

2026-09-26 00:00 UTC 又用线上程序读取刚结束的 23:00–24:00 UTC 完整窗口（北京时间 07:00–08:00）：主站收到／维护拦截 1,028／1,028 次，API 1,385／1,385 次，预览入口 319／319 次；合计 2,732 次全部有逐请求维护标记，成功响应 0 次。通知标题为「CubeRoot 访问量提醒」，不再误报服务器故障。此统计仍不覆盖 Vercel。全量客户端 CI 另有复盘与公式相关测试失败，不能把专项检查及部署成功说成全量 CI 通过。

## 09-25 页面总量保护与停站判断调整

阿里云主域与 `next.cuberoot.me` 的页面请求共用一个固定计数键，跨 IP、语言和 nginx worker 合计按 `600r/m` 持续速率限制，允许 30 次突发。比赛／选手详情及比赛子页继续受原有 `5r/s`、突发 30 的较低总速率约束，同时保留每 IP 限流。超额返回 429，额度随时间恢复，不需要重开网站。

这些是 nginx 漏桶速率，不是固定或滚动 60 秒的精确总数上限。页面预算排除已知静态资源后缀、`/_next`、`/_vercel`、`/api`、`/v1`、`/tools`、`/stats` 和独立博客入口；页面路径上的 RSC／预取仍计数。API 保留自己的限流。此配置不覆盖 Vercel 页面，也没有跨两条线路共享计数；未引入付费监控、共享计数数据库或新的流量代理。

自动守护程序保留 429 统计，但取消 `api_429_spike` 停站条件，并从请求总量停站判断中扣除 429。连续两分钟的页面紧急阈值由 350 调到 800，留出页面限流的突发空间；单分钟 1,000、非 429 请求量及真实 5xx 保护继续保留。维护期间明确输出 `maintenance: true`，不把维护页自身的 503 再判为新故障。限流不判断访问者身份，配额耗尽仍会影响正常访客。

发布前验证：守护程序与日志监控的 14 项检查通过。服务器独立 loopback nginx 实例中，70 个不同测试 IP 的页面请求跨两个监听入口共享额度，31 次返回 200、39 次返回 429；10 个静态／接口排除路径全部返回 200，等待 4.1 秒后页面恢复 200；比赛子页也命中总量限制。测试没有调用生产 Next 或 API。维护开关保持现状，不因发布自动恢复。

发布确认：提交 `9158c402b9` 已推送；[nginx 部署](https://github.com/2017YANR02/cuberoot.me/actions/runs/36195024413)与[守护程序部署](https://github.com/2017YANR02/cuberoot.me/actions/runs/36195024418)成功。nginx 于 22:07:49 UTC 确认启动新 worker，三个 nginx 文件及守护程序的线上 SHA-256 与本地一致。22:08 UTC 守护程序实测为 `maintenance: true`、`reasons: []`；22:09 UTC 绕过本机代理直连阿里云，主站返回维护 503。全量客户端 CI 另行运行，不把部署成功视为全量测试通过。

## 09-25 20:37 UTC 自动停站与比赛子页限流

20:35、20:36 UTC 独立 API 分别收到 1,419、1,057 次请求，其中 184、138 次返回 429。322 次 429 全部来自 `/v1/cubing-live/:slug`：251 次命中单 IP 限额，71 次命中比赛 API 总量限额。20:37:16 UTC，本地守护程序因 `api_429_spike` 将维护开关设为 `default 1;`。这是限流次数触发，不能直接等同于服务器过载或已确认的攻击。

同一窗口的比赛接口有 506 次 `node` 请求，涉及 379 场比赛、410 个不同请求路径及参数组合。Vercel 日志已对上 SwedishChampionship2011 的页面访问、`/api/comp/` 代理及返回 429 的阿里云回源链路。仓库 GitHub Actions 在流量上升至停站的窗口内没有任务运行；`node` 不能据此归因为 CI。非 `node` API 请求另有 388 个去重日志 IP，不等于人数或攻击者数量。

原 nginx 和 Vercel 详情页规则以比赛 slug 结尾，遗漏 `/result/...` 等子页。本次将比赛详情及全部子路径纳入原计数桶，英文与中文合并计数，仍保留比赛列表、`stats`、`sources` 页面；选手详情原范围不变。

- Vercel：每 IP 每 60 秒 30 次，超额 Challenge；控制台已确认发布成功。比赛代理 `/api/comp/` 原有每 IP 每 60 秒 20 次、超额 429 的规则继续保留。计数按 Vercel 区域执行，不是跨区域总量上限，也不能阻止大量 IP 各自低频访问。
- nginx：原共享区每 IP 30 次／分钟、突发 10，以及总量 5 次／秒、突发 30，新增覆盖比赛子页，超额 429。主域与 `next.cuberoot.me` 共用计数。提交 `dc753e48f9` 的 [Deploy Web Ops Config](https://github.com/2017YANR02/cuberoot.me/actions/runs/36193190977) 于 21:46:33 UTC 成功完成；线上已读到新表达式，nginx 新 worker 于 21:46:23 UTC 启动，主站仍实测为维护 503。
- 验证：服务器独立 loopback nginx 实例通过 6 个受限路径和 8 个排除路径检查，连续子页请求实际出现 429；未对生产应用做压力测试。

本次不恢复维护开关，也不修改自动停站阈值。Vercel Attack Mode 在本次读取时已到期（控制台显示 Enable），Bot Protection 和 AI Bots 规则仍启用。未添加付费监控服务。

## 09-25 受控恢复与初始观察

用户授权恢复访问，并要求流量再异常时立即停站。提交 `35aa69d8ac` 经 [Deploy Web Ops Config](https://github.com/2017YANR02/cuberoot.me/actions/runs/36112690515) 成功部署；直连阿里云主站 `/zh` 返回 200，`/zh/calc` 继续返回 403。Vercel 控制台于约 01:27 PDT 确认 `Project resumed`。暂停期间的 Blocked 构建不能直接 Redeploy；实际恢复后推送的提交 `8c62bcde6a` 已于 08:33:54 UTC 构建为 Ready，Deployment 详情的 Current Domains 包含 `cuberoot.me`，因此此前的 robots 与比赛代理校验已经进入 Vercel 当前生产代码。命令行访问 Vercel 入口仍得到 Challenge，不能用 curl 的状态码替代真人完成挑战后的页面验收。

08:34–08:44 UTC 自有主站 nginx 记录 1,503 次请求，其中 1,125 次为 `/_next/` 静态资源，比赛／选手详情 12 次，最高完整一分钟 271 次；48 次 403、14 次 502，后者全部是停用 Analytics 后仍代理 `/_vercel/insights/script.js` 的外部连接失败，未见 Next 页面 5xx。独立 API 同窗口 1,541 次请求，最高完整一分钟 223 次，无 429 或 5xx；约 19.6 MiB 响应量包含论坛视频分段下载。约 08:44 UTC 的 Vercel Firewall Live 十分钟窗口显示 781 Allowed、6 Denied、153 Challenged。这些是请求或动作，不是人数；阿里云与 Vercel 窗口可能有边界偏差，不能相加当全站独立访问量。

初始窗口未见高成本路径或业务回源错误异常，主站保持开放；费用报表存在延迟，本轮未用它判断新增账单。Attack Mode、Bot Protection、AI Bots、计算器拒绝、单 IP 限流、$10 超额预算暂停和停用 Analytics 的状态保持原样。Attack Mode 控制台当时约剩 7 小时 14 分，届时会自动到期；费用预算不是逐请求硬断路器。若后续发现持续异常，应立即 Pause Vercel 项目并将阿里云维护开关恢复为 `default 1`，分别验证生产别名 `DEPLOYMENT_PAUSED` 与阿里云主站维护 503。当前自动 Traffic Monitor 仍按小时运行，且 `vercel:not_connected`；本次人工分钟级观察不能承诺无人值守期间也能立即发现并自动停站。

## 09-25 防护加固

**主站仍暂停。** 00:48 PDT 已在 Vercel Firewall 发布两项调整：新增中英文比赛与选手详情路径的单 IP 30 次／60 秒限流，超额发起 Challenge（比赛统计与来源说明页除外）；原计算器 5 次／60 秒、超额 429 的规则扩展到 `/calc` 和 `/zh/calc`。原 `/zh/calc` Deny 排在限流之前，仍继续拒绝该路径。控制台显示规则启用并提示发布成功；由于生产项目暂停，尚不能用恢复后的真实流量证明命中率或正常用户影响。Attack Mode、Bot Protection、AI Bots、`/api/comp/` 规则和预算设置未在此次调整中更改。

本次仓库变更给自有 nginx 的比赛／选手详情、计算器、`/api/comp/` 代理、独立 `/v1/cubing-live/:slug` 设置分路径单 IP 与跨 IP 总量上限，并给独立 API 全站设置 30 次／秒、允许 100 次突发的保护；比赛数据接口另限制并发 20。`/api/comp/` 和 `/v1/cubing-live/` 缓存键按有效参数规范化，保留响应版本 `v`。Next 比赛代理在回源前拒绝未知、重复或畸形查询参数；`robots.txt` 补齐 `/zh` 详情路径，并禁止计算器的带参数 URL 被合作爬虫抓取。这些仓库变更的线上生效状态以对应提交的部署结果和实测为准。

提交 `52bafaee57` 的 [nginx 配置部署](https://github.com/2017YANR02/cuberoot.me/actions/runs/36109806721)、[Next 部署](https://github.com/2017YANR02/cuberoot.me/actions/runs/36109806719)和[测试](https://github.com/2017YANR02/cuberoot.me/actions/runs/36109806706)均成功。线上 nginx 配置哈希与仓库一致、`nginx -t` 通过；`next.cuberoot.me/robots.txt` 已含中英文新规则，非法比赛代理查询返回 400。阿里云主站仍为维护 503，Vercel 生产别名仍为 `DEPLOYMENT_PAUSED` 503，独立 API 普通请求返回 200。以上只证明配置发布和基础健康；限流实际命中及恢复后的正常用户影响尚待开放窗口观察。

Vercel 的[新 Web 提交](https://vercel.com/cube-root/cuberoot-me/7rHLrAmHw2RnG3aZEYNtCCz7PmnN)显示 `Deployment Blocked`，页面明确说明项目暂停导致无法构建；当前 Production Deployment 仍指向旧提交 `548aa0f8f5`。因此防火墙规则已经发布，但新的 robots 与比赛代理校验**尚未部署到 Vercel 生产**。恢复 Vercel 时必须先处理这个构建差异，不能把 GitHub push 或阿里云 Next 部署成功当作 Vercel 已更新。

后续监控变更使现有 [Traffic Monitor](traffic-monitor.md) 同时覆盖公开 `next.cuberoot.me` 和独立 API 的 nginx 日志，分别报告 API 的 429、5xx 与请求量突增；该监控不新增 Vercel Log Drain 或恢复 Web Analytics，也不能替代 Vercel Firewall 的实时窗口。

`next.cuberoot.me` 直达与主域相同的 Next 服务。本次补充让它复用主域的详情、计算器和 `/api/comp/` 限流共享区，并对 `/zh/calc` 返回 403；否则攻击者可绕开主域规则直接消耗同一后端。其他开发预览域名仍须按各自入口审计。

初次发布共享区时，[工作流 36111033832](https://github.com/2017YANR02/cuberoot.me/actions/runs/36111033832)虽然显示成功，实测 `next.cuberoot.me/zh/calc` 仍是 200；nginx error log 的 08:07 UTC `emerg` 说明同名共享区改了计数键，master 拒绝 reload，旧 worker 仍在运行。提交 `e044c598d9` 给变更了键的共享区更名，并让部署工作流确认新 worker 启动，未启动时回滚并报失败。[修复部署 36111530482](https://github.com/2017YANR02/cuberoot.me/actions/runs/36111530482)成功后，直连实测预览域名 `/zh/calc` 为 403、`/zh` 为 200，主域仍为维护 503，独立 API 普通请求为 200。最近 8 分钟日志抽查中 API 有 284 次请求、无 429 或 5xx；这只是短窗口验收，不代表未来不会误限流。

[手动监控运行 36110433177](https://github.com/2017YANR02/cuberoot.me/actions/runs/36110433177)成功，完整 06:00–07:00 UTC 窗口分别报告主站 nginx 5,055 次请求、独立 API 7,330 次请求，Vercel 标明 `not_connected`。这些是不同入口的请求数，不是访客数，不能相加推断独立用户。

[加入公开预览入口后的监控运行 36111796838](https://github.com/2017YANR02/cuberoot.me/actions/runs/36111796838)也成功，完整 07:00–08:00 UTC 窗口分别标明主站 nginx 1,428、`next` 238、独立 API 2,837 次请求，Vercel 仍为 `not_connected`。该窗口早于最新 nginx reload，不能作为新限流阈值命中效果的证明。

初始阈值来自阿里云线路的短暂开放窗口及独立 API 日志：比赛与选手详情合计最高约 69 次／分钟，直播比赛数据约 7 次／分钟；API 全站最高 81 次／秒、10 秒内 241 次。按日志秒级回放，API 30 次／秒、100 次突发未模拟出拒绝；该回放不能代替真实 nginx 毫秒级执行，也没有覆盖 Vercel 请求。恢复后需观察 429、Challenge、5xx、回源率和真实用户反馈，再调整阈值。主站不能仅因配置已发布就自动恢复。

### 对照 WCA 与粗饼公开证据

- [WCA robots 源码](https://github.com/thewca/worldcubeassociation.org/blob/main/app/views/static_pages/robots.txt.erb)限制搜索和带参数的排名／纪录页面；[API 限流源码](https://github.com/thewca/worldcubeassociation.org/blob/main/app/controllers/concerns/api_rate_limiting.rb)在生产环境为来源 IP 设置 60 次／分钟，但 Rails 默认按控制器分桶，不能视为全站总限额。[公开 WCIF 控制器](https://github.com/thewca/worldcubeassociation.org/blob/main/app/controllers/api/v0/competitions_controller.rb)使用 ETag、Last-Modified、短时 HTTP 缓存和对象缓存。[官方数据文档](https://docs.worldcubeassociation.org/knowledge_base/wca_data_overview)引导大批量使用者获取定期导出。公开源码无法证明 WCA 当前托管层的全部 WAF 规则。
- 2026-09-25 实测 `cubing.com` 响应表明它使用阿里云 ESA：比赛页为 `X-Site-Cache-Status: DYNAMIC`，静态资源可在边缘 HIT；[ESA 文档](https://www.alibabacloud.com/help/en/edge-security-acceleration/esa/user-guide/default-cache-rule)解释这两个缓存状态。其当前 `robots.txt` 对通用爬虫未禁路径；[公开 CubingChina 仓库](https://github.com/CubingChina/cubingchina/blob/master/README.md)仍是 Yii/PHP，而线上响应显示 Nuxt，不能把仓库里的旧限流或缓存代码当作线上配置。公开响应也不能证明它启用了哪些 WAF／验证码阈值。

## 前次暂停结论（历史）

**用户要求再次禁止主站访问。Vercel `cuberoot-me` 生产项目已重新 Pause；阿里云 nginx 维护开关已重新开启。** Vercel 控制台显示 `Project paused`，23:09 PDT 对 `cuberoot-me.vercel.app` 和公网 `cuberoot.me` 的同类页面请求均返回 `503 DEPLOYMENT_PAUSED`。提交 `82f96a3e06` 经 [Deploy Web Ops Config](https://github.com/2017YANR02/cuberoot.me/actions/runs/36101396673) 成功发布；23:08 PDT 直连阿里云 IP 请求 `/zh` 返回 503 和 `X-CubeRoot-Maintenance: 2026-09-24`。DNS 未更改：境外仍指向 Vercel，国内/默认线路仍指向阿里云。独立 `api`、`static`、`next` 域名和预览部署不由这两个暂停操作关闭。

**短暂开放期间有密集请求，但不能仅凭日志行频率判定异常或攻击。** 约 23:05 PDT 的 Vercel [Logs](https://vercel.com/cube-root/cuberoot-me/logs) 显示 `/wca/prediction/333/*`、`/zh/alg/3x3/vls` 等路径的连续 200 请求；随后抽查的章节和公式页请求详情均标记 `Prefetch: Yes`，带 `_rsc` 参数，Referer 指向站内上级页面。源码中相应页面使用未禁预取的 Next.js `Link`，可解释一个页面加载后出现多个后台请求。先前将这一序列直接称作异常遍历，证据不足。23:09 刷新时最新一行仍为 23:05:44，早于约 23:06 的暂停。暂停前读取的 Firewall Live 十分钟窗口约有 939 Allowed、125 Challenged、8 Denied；这是请求/规则动作数，不是人数，也不能仅凭这组数据确认操作者。阿里云现有 [Traffic Monitor 运行](https://github.com/2017YANR02/cuberoot.me/actions/runs/36101419183) 报告的是 **05:00–06:00 UTC 完整上一小时**：nginx 13,033 次请求、1,173 个页面候选、同小时七日基线 768、355 次 5xx，报警阈值未触发；它不覆盖 06:00 后刚关闭前的阿里云流量，也不覆盖 Vercel。

Vercel Attack Mode、计算器拒绝规则、Bot Protection、AI Bots 和两条单 IP 限流仍保留；Web Analytics 仍关闭，团队额外用量预算 $10、Pause On 仍保留。暂停后仍可能有请求到达边缘或进入日志，当前已实证的是上述生产页面不再返回应用内容；不能把“仍有访问尝试”当成“生产部署仍在服务”。

## 22:35 短暂恢复窗口（历史）

**应用户恢复访问的要求，Vercel 生产项目已 Resume，阿里云 nginx 维护开关已关闭。** Vercel 控制台显示 `Project resumed`；阿里云配置由提交 `f47c7890ac` 经 [Deploy Web Ops Config](https://github.com/2017YANR02/cuberoot.me/actions/runs/36099065986) 成功发布。22:35 PDT 直连阿里云 IP、指定 `cuberoot.me` Host/SNI 实测 `/zh` 返回 200、`/` 返回 307 到 `/en`，均不再是维护页。境外 DNS 仍为 Vercel，国内/默认线路仍为阿里云，本次未改 DNS。

用户要求暂时保留拦截：Vercel Attack Mode 和 `Emergency deny /zh/calc during traffic spike` 保持启用；Bot Protection Challenge、AI Bots Deny 和 `/zh/calc`、`/api/comp/` 两条单 IP 限流也保留。阿里云线路新增精确 `/zh/calc` 拒绝，含查询参数的请求实测返回 403；其他页面已开放。Vercel 解除暂停后，命令行 HEAD 请求得到 `x-vercel-mitigated: challenge`，不能据此判断普通浏览器未完成挑战后的页面状态。Attack Mode 约 2026-09-25 08:58 PDT 自动到期，具体以控制台为准；到期不撤销计算器拒绝规则。

团队费用预算仍为额外用量 $10、Pause On；Web Analytics 仍关闭。Vercel WAF 不覆盖阿里云 nginx 或独立 API；阿里云目前仅对 `/zh/calc` 有这次新增的精确拒绝，不能把 Vercel 的全站挑战和单 IP 限流当成阿里云线路的防护。长期防护尚未完成。原事件证据仅支持自动化程序批量遍历比赛及计算器链接，不能证明全部访客都是机器人，不能确定操作者及其目的，也不能断言网站存在数据泄露。

## 停站期间状态（历史）

**当时用户要求停止 Vercel 访问。`cuberoot-me` 生产部署曾暂停。** 控制台显示项目已暂停；09:25 PDT 对 `https://cuberoot-me.vercel.app/` 的实际 HEAD 请求返回 HTTP 503、`x-vercel-error: DEPLOYMENT_PAUSED`。

Vercel 的 Pause Project 仅停止生产部署，预览部署、配置和数据保留。自有服务器 nginx 和独立 API 不受此操作控制；不要描述为整个团队或全部互联网入口已经关闭。

### 09:49 境外转移已撤回；当时国内入口仍是静态维护

**09:48–09:49 PDT 用户担心阿里云承担境外流量，明确要求撤回。已将 `www` 和 `@` 的「境外」A 记录恢复为 Vercel `216.198.79.1`、TTL 30 分钟，www 权重 1 保留。Vercel 未恢复，09:48 实测仍为 `503 DEPLOYMENT_PAUSED`。** 此前指向阿里云的记录 TTL 为 10 分钟，递归 DNS 缓存可能在撤回后一段时间仍导向旧地址；不能宣称流量即时归零。原有国内/默认 A 记录和独立 API、static 等域名没有变更；nginx 的静态维护拦截保留，避免缓存与国内请求重新进入完整 Next 应用。未经新指令不得再次把境外流量转到阿里云。

以下为 09:36–09:43 的历史操作记录，境外 DNS 转移已经按上一段撤回：

用户随后要求主域显示自定义公告。09:36 PDT nginx 发布成功（[运行 36028329042](https://github.com/2017YANR02/cuberoot.me/actions/runs/36028329042)，提交 `8fdd9ab`），09:42 左右浏览器打开 `https://cuberoot.me/` 已实际显示中英文维护公告。文案说明大量异常自动化访问和暂时停站，不断言数据泄露或操作者身份。

- `ops/nginx/00-maintenance.conf` 是维护开关和独立 HTML 的单一来源；当时为 `default 1`。主域全部页面和 Next 代理路径直接返回约 2 KB HTML、HTTP 503、`Retry-After: 600`，不运行 Next、Analytics 或调用 API。证书 ACME 验证路径除外。
- 实测 `/zh/calc` 与 `/api/comp/maintenance-check` 返回 `X-CubeRoot-Maintenance: 2026-09-24`；`www` 返回 308 到裸域。独立 `api`、`static` 和 `next` 域名仍是独立入口，不能宣称全部停机。
- 阿里云 DNS 的 `@` 和 `www` 两条「境外」A 记录均从 `216.198.79.1` 改为 `47.97.30.181`，TTL 从 30 分钟改为 10 分钟；原 `www` 权重 1 保留，其他国内/默认 A 记录原本已指向该自有服务器。两条记录均已在控制台核实保存，Google DNS 查询也返回新 IP、TTL 600。旧缓存可能继续显示 Vercel 暂停页，不能保证所有递归 DNS 同时刷新。
- 09:39 再次实测 `cuberoot-me.vercel.app` 仍返回 `503 DEPLOYMENT_PAUSED`，未恢复 Vercel 项目，也未开通新增付费服务。公告由现有服务器承载，仍会消耗少量服务器带宽，不等于网络流量完全归零。

## 停站期间已执行措施（历史状态）

| 措施 | 已核实状态 | 作用与边界 |
| --- | --- | --- |
| Pause Project | 09:25 前已执行，HTTP 503 实测通过 | 停止 Vercel 生产访问；手动恢复前持续有效，预览部署不受影响 |
| Attack Mode | 约 09-24 08:58 PDT 开启 24 小时 | 浏览器挑战；约 09-25 08:58 PDT 自动到期，具体看控制台剩余时间 |
| Bot Protection | Challenge 已发布 | 对识别的自动化流量发起挑战，不能保证挡住所有浏览器自动化 |
| AI Bots | Deny 已发布 | 拦截平台识别的 AI 爬虫，不代表所有恶意程序 |
| `/zh/calc` 临时封页 | 自定义规则 `Emergency deny /zh/calc during traffic spike`，首条，Deny | 精确匹配路径，包含带查询参数的请求；正常用户也被拒绝；无自动到期，不覆盖 `/calc` |
| `/zh/calc` 单 IP 限流 | 5 次 / 60 秒，固定窗口，429 | Deny 在前时该限流不会继续命中；不是全站总上限 |
| `/api/comp/` 单 IP 限流 | 路径前缀，20 次 / 60 秒，固定窗口，429 | 保护经过 Vercel 的 Next 代理；不保护独立 API 域名和 nginx 入口 |
| Web Analytics | 控制台已显示 disabled | 停止新访客事件采集；不等于阻止网站请求，也不会撤销已有费用 |
| 团队费用保护 | Budget $10、Pause On，已保存核实 | 当前固定套餐 $20，加额外用量预算 $10，对应用户总额 $30 的目标 |

费用预算针对包含额度用完后的额外按量消费。达到预算会暂停团队所有生产项目。Vercel 每隔几分钟检查，可能超过阈值，不能承诺精确 $30 硬封顶。席位、月付附加包、Marketplace、自有服务器等费用不由此预算完整覆盖；AI Gateway 等独立用量也不能靠暂停生产部署全部停止。

截至本轮账单核查：项目 Usage 显示 Infrastructure Subtotal $8.13，其中 Web Analytics Events $4.90；团队 Billing 显示已使用包含额度 $8.91/$20，额外消费 $0，Upcoming Invoice $20。不同页面口径不同，Usage 可延迟一小时，不能说已经额外扣款 $8.13。

## 暂停前的流量快照

来源：[Firewall Traffic](https://vercel.com/cube-root/cuberoot-me/firewall/traffic?range=live)。以下全部是请求或规则动作，不是人数，不是本次事件的累计攻击次数。

| 读取时间与窗口（PDT） | Allowed | Denied | Challenged | Rate Limited |
| --- | ---: | ---: | ---: | --- |
| 约 09:14，近十分钟 | 约 8,300 | 727 | 约 7,600 | — |
| 约 09:23，约 09:13–09:23 | 约 7,100 | 约 2,000 | 约 8,300 | — |

第二个快照中放行较前次约少 14%，但窗口有少量重叠、数据会刷新，不能据此认定异常消失或精确衡量防护效果。Challenged 只表示触发验证，不能与 Denied 相加当作成功阻断数。

同次 live 页的规则/路径分组与顶部计数不一致（临时 Deny 规则约 2.7k），不拿它替代顶部 Denied，也不据此计算拦截率。随后用 Query Builder 固定 **2026-09-24 16:13:10–16:22:20 UTC**，过滤 `WAF Action = ALLOW`、`Request Path = /zh/calc`，返回 **No data in this time range**。这表示该查询窗口未查到计算器放行记录，不是保证所有时间与入口都零绕过。

上述数据均发生在整站暂停前。暂停后的确定证据是生产域名返回 `DEPLOYMENT_PAUSED`，不能把暂停前的 7,100 次放行称为暂停后的流量。

当时最新成功的 nginx [监控运行 36006184476](https://github.com/2017YANR02/cuberoot.me/actions/runs/36006184476) 创建于 2026-09-24 13:30:57 UTC（06:30 PDT）。它不是当前分钟的服务器状态证明。工作流虽配置每小时执行，但实际调度可能延迟；每次先核对 run 时间和报告窗口。

## 三条入口分别检查

### 请求来源国家快照

2026-09-24 约 09:35 PDT 查询 Firewall Query Builder：`Firewall Actions Count Sum`，按 `IP Country` 分组，未筛选动作；窗口从 09-23 09:30 PDT 到查询时（界面结束刻度为 09-24 09:45）。计数包含正常放行、验证、拒绝等动作，**不是独立 IP 数，也不是已确认的攻击次数**。IP 所在国家不代表操作者所在地。

| 国家 | 界面计数（约） |
| --- | ---: |
| 美国 | 142,000 |
| 孟加拉国 | 111,000 |
| 巴西 | 99,000 |
| 印度 | 95,000 |
| 巴基斯坦 | 71,000 |
| 越南 | 51,000 |
| 阿根廷 | 40,000 |
| 南非 | 32,000 |
| 印度尼西亚 | 32,000 |
| 阿联酋 | 23,000 |

### 入口覆盖

1. **Vercel 生产**：Firewall、Logs、Usage；停站期间曾暂停。预览部署另查访问保护，不自动视为关闭。
2. **自有 nginx → Next**：`ops/nginx/www.cuberoot.me.conf`、`/www/wwwlogs/www.cuberoot.me.log` 和现有监控；Vercel WAF 不能替它限流。
3. **独立 API**：`api.cuberoot.me` → Hono。Next `/api/comp/[slug]` 会代理到此处；只限制代理入口不等于独立 API 受保护。

Analytics 是浏览器上报的数据集，不能直接等同于 Vercel 页面线路。源码根 layout 无条件加载 Analytics；nginx 源码将 `/_vercel/insights/` 代理到 Vercel，所以自有线路也可能上报。具体线上覆盖需要核对当次部署脚本及实际 nginx 配置；不得将 nginx 请求数与 Analytics 访客数相加。

## 长期措施清单

- [x] 在独立 API 的 nginx 入口增加共享总请求量与比赛数据并发上限；单 IP 和跨 IP 限额均在 nginx shared zone 计数，不依赖 serverless 实例内存。若未来要按账号分配个人额度，需另行设计可信身份与数据层计数；匿名 Cookie 可重建，不能单独当安全边界。
- [ ] 核对 Vercel、nginx、独立 API、预览域名的全部入口；本次已覆盖三个生产入口及公开 `next` 别名的高成本比赛路径，开发预览域名与其他 API 高成本路径仍需审计。比赛代理参数已校验，两个比赛缓存键已规范化。
- [x] 已有重复比赛数据缓存与并发相同回源合并；本次规范化 nginx 缓存键，保留版本号。需在恢复后复核实际回源率与费用路径。可变数据浏览器缓存不超过仓库规定，暂态和空结果不得长缓存。
- [ ] 评估把计算器自动获取比赛/选手资料改为用户明确操作，降低只打开页面造成的负担。
- [x] 补齐 robots 的中文比赛/选手路径和计算器参数 URL 规则。成绩链接是否需要 nofollow 尚未决定；已有 `prefetch=false`，不能把这次问题直接归为预取故障。robots/nofollow 只约束合作爬虫。
- [ ] 用完整的措施后窗口检查 429、5xx、响应时间、回源次数、计费量和正常用户影响，再决定恢复访问。

单 IP 限流挡不住大量低频 IP 的合计流量。Vercel 限流按区域计数；常见浏览器共享 JA4，不能因一个指纹占比高就认定都是攻击者。也不能仅凭云厂商 IP、国家或浏览器声明封禁大片正常流量。

## 再次发生时的操作顺序

1. 记录时间、项目、入口和费用明细；查看同一窗口的 Firewall Allowed/Denied/Challenged 与错误，不只看访客曲线。
2. 对高成本且明确异常的路径实施临时边缘限制，说明正常用户影响；每次发布后确认规则处于启用状态。
3. 若需要立即停站止损，使用项目 Settings → General → Pause Project，确认项目名后执行；实测生产别名返回 `503 DEPLOYMENT_PAUSED`。不需要删除项目或改 DNS。
4. 检查 Billing → Spend Management 的 Budget 和 Pause；只填预算而 Pause Off 不会自动止损。
5. 需要细查来源时读取现有日志，使用聚合数据；不把原始 IP、完整 UA、敏感查询参数、凭据写入公开仓库，不新增收费 Log Drain 或 Analytics Plus。
6. 每次变更更新本文的状态和时间；规则配置、实际命中和已确认计费分别记账。

## 恢复步骤

2026-09-24 22:35 PDT 曾短暂恢复 Vercel 生产项目及阿里云其他页面；约 23:06–23:08 又按用户的新指令暂停。用户要求继续保留临时拦截。

维护公告已通过将 `ops/nginx/00-maintenance.conf` 的开关改为 `default 0` 并运行 `deploy_nginx.yml` 关闭；境外 DNS 已于 09:48–09:49 恢复原 Vercel 地址。以下保留此次恢复时的操作边界，未来再停站与恢复仍须先核对实时状态。

1. 先完成所需防护并检查实际接口负载。当前项目暂停导致新提交的 Vercel 构建被 Blocked；Resume Project 只会先恢复旧 Production Deployment。恢复时先核对 Attack Mode 是否仍有效及防火墙规则，随后为最新 `main` 提交重新触发 Vercel 生产构建，确认 Ready、提交 SHA 与新 robots／代理接口，再考虑对普通访客开放。不能把 Resume 当作自动部署新代码。
2. 如要恢复计算器，还需在 Firewall Rules 单独停用 `Emergency deny /zh/calc during traffic spike` 并发布；Resume 不会自动撤销这条规则。保留或调整已验证的限流。
3. Attack Mode 到期不会自动恢复暂停项目；恢复项目也不等于所有挑战被撤销。逐项核对。
4. Web Analytics 恢复是单独决策，重新启用会恢复事件采集和相应按量计费。
5. 恢复后核对正常浏览器和必要 API，查看完整时间窗口。预算触发暂停后，即使调高预算也需手动恢复项目。

## 参考

- [既有流量监控](traffic-monitor.md)、[09-22 事件证据](../history/traffic-incident-2026-09-22.md)
- [Vercel 暂停项目](https://vercel.com/docs/projects/managing-projects#pausing-a-project)、[费用保护](https://vercel.com/docs/spend-management)
- [Vercel WAF 限流](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting)、[WAF 拦截流量计费政策](https://vercel.com/changelog/web-application-firewall-mitigated-traffic-is-free-on-vercel)
- [停用 Web Analytics](https://vercel.com/docs/analytics/using-web-analytics)、[Analytics 价格](https://vercel.com/docs/analytics/limits-and-pricing)

## 2026-09-29 本地验证码图片误封排查（UTC）

05:34 本地验证码 challenge 实测为 nginx 403，带 X-CubeRoot-Scanner-Ban: active 和 Retry-After；验证码服务本身未报图片生成错误。日志显示 05:19–05:20 本地首页对两场比赛反复发起 Node 回源，收到未验证 403；同一时段浏览器 /competition-access/check 返回 204。根因是 /api/comp/[slug] 在开发环境缺少签名密钥时，没有向 API 转发已有浏览器凭证及绑定的 User-Agent，自动请求触发既有 10 次/分钟的一小时 IP 封禁。

修复：无签名密钥时只转发本站验证码 Cookie 和原始 UA，由 API 继续验签；不转发其他会话 Cookie；无凭证在本地拒绝，不反复访问上游。此分支返回 private, no-store。生产已有服务签名流程保留。验证码页面将 403 与普通加载失败区分，读取 Retry-After 显示等待分钟数。

运维仅清理本次已确认误封 IP 的计数、内存封禁与该条日志到期时间；日志固定宽度原位更新，保留其他 IP 与并发追加。原记录备份留在服务器 root-only 目录，临时 loopback 管理配置已移出加载目录并通过 nginx -t 后 reload。没有停用规则、扩大国家豁免或跳过验证码。05:39:31 本机同一路径返回 200，JSON 含 challenge 和图片；用户现有 Chrome 页已显示验证码。此次只验收图片加载，未代替用户完成验证码。

## 2026-10-05 维护者精确 IP 白名单与名单容量调整（UTC）

维护者出口命中 nginx 敏感路径扫描封禁，用户管理、会员列表与健康接口一起返回带 Scanner-Ban 的 403。确认归属后，`02-scanner-ban.conf` 在封禁查询、计数和新增封禁前跳过该精确地址；同步器排除该地址。范围只包括已确认的单 IP，登录、管理员权限和应用验证码验签保留。公开复盘不展示地址。

安全配置提交 `d5438bca6b`、`8326bfb9c6` 已部署；后者的 Test 与 Deploy Web Ops Config 均成功。同一出口健康检查恢复 200，未登录会员管理接口为正常 401；隔离 nginx 的 176 项验证通过。此证据不代替已登录管理页面的用户验收。

Vercel 对原 24,000 条历史名单配置的新增白名单请求返回 400：项目元数据镜像约 464,995 字节，超过 409,600 字节限制。用户明确批准下发预算改为 20,000；全部账本继续保留，其余记录排队。整份 PUT 返回 FIREWALL_INTERNAL_ERROR，active 仍为版本 284，没有把失败请求算作上线。最终使用控制台同源的 `config/draft` 分阶段保存首条白名单及第 11–13 个名单桶，核对非管理规则、Bot Protection、AI Bots、CRS 和 IP Blocking 配置不变后统一发布。

16:34 UTC 左右控制台确认发布成功，active 版本 285 读回：20,000 条已发布历史封禁，首条精确 IP 放行，全部规则 valid。16:34:59 自动同步成功：observed 505,014、banned 20,000、pending 485,014、eventLagSeconds 0，无白名单写入错误。这些是该时点快照，不是人数或永久健康保证。服务器 `maxManagedIps` 与源码默认预算均为 20,000，避免下一轮恢复超大配置。根目录只读备份保留在服务器受限状态目录；无新增收费监控。
