# 发布授权与部署契约

本文件承接根 [AGENTS.md](../../AGENTS.md) 中的对应细则（2026-11-05 整理），是当前维护规则，不是历史归档。涉及本主题时先读；当次用户指令优先。代码路径除明确标注外均相对仓库根目录，core 命令在 `core/` 执行。发布授权统一见[发布规则](release.md)。

双机并行开发、交接及顺序发布见[两台电脑同时开发](multi-machine.md)。

商店 App 提审或发布前按[商店截图清单](../compliance/app-store-screenshots/README.md)核对当前版本的各语言和设备图组。正式送审按[审核通过后自动发布规则](../compliance/README.md#正式-app-审核通过后自动发布)执行。

## 部署

- 提交发布不等待或跟进 CodeQL；其他必要 CI 和部署正常确认。

> **团队提交政策（2026-10-11，2026-12-01 更新）**：Agent 默认只改本地。提交和推送按当次任务授权执行；要求推送并跟到全绿时，授权覆盖本次发布所需的修复、提交和再次推送。已有仓库写入权限的成员及使用其已授权账号、且获得当次发布指令的 AI 可直接推送 main，无需 PR、他人审批或个人豁免。PR 可按需使用。推送前同步最新 main、解决冲突并完成必要验证，推送后确认适用的 CI 和部署结果；GitHub 不再以 PR 或检查通过作为普通推送的前置门槛。保留禁止强推、禁止删除主分支的保护，不夹带他人改动。当次指令优先。

- **推送前本地快检**：含代码的推送先在 `core/` 运行 `pnpm check:push`。提交到本地 main 后会后台预检，推送 main 时钩子核对实际提交范围。新增、移动脚本自动跑 Knip，高风险网页改动用独立构建目录验证，详见[预检与复用条件](../../core/scripts/ci/README.md#local-push-checks)。失败先在本地定位、修复、复跑，保留有效约束，区分其他任务的既有问题。纯文档可跳过手动快检，用户当次明确“不用检查”时才可对该次命令设置 `CUBEROOT_SKIP_PUSH_CHECKS=1`，不关闭其他钩子或远端验证。
- **远端失败复盘**：获授权跟到全绿时，先查同一提交最早失败的前置任务和分片摘要，按摘要命令本地复现。检查上次预检是否缺少输入、测试关联或构建步骤。对可稳定复现的漏检，补进共享路径或对应的预检规则，用旧失败样例及修复后结果验证。不要靠反复推送、修改断言或跳过必要检查消除红灯。

- 小改动不单独提交；同一功能积累较多代码改动后再集中提交，明确要求立即提交时除外。
- 当次明确指令优先：用户说“仅本地/不 push”“只建 PR/先别合并”“不要部署”等时按当次范围执行；仅要求分析或评审的任务不自动变成修改与发布任务。
- 发布授权以本节和当次任务为准；Skill 中的常规 push/上传/workflow 提示不替代提交授权，也不另设发布确认关卡。沿用平台和工具实际提供的权限与交互要求；本授权不授予新账号访问权，也不替代必须由用户完成的安全交接。
- 充分使用用户已经授予且实际可用的仓库写入权限，不擅自扩大账号权限。没有写入权限的贡献者仍通过 PR 交付。需要用户亲自操作或缺少必要信息时，说明具体原因和所需的一步。
- 推送、合并会按当前 workflow 和 Vercel 路径规则触发构建与部署；先核对实际范围，完成后据实报告。纯文档等未触发应用构建的变更不要求手动制造部署。
- 云工作区的终端 `git push` 缺凭据时，先核对已授权 GitHub 连接器的实际写入能力；可用则按团队直推政策或用户指定的 PR 流程继续。流程见 [GitHub 提交通道](../operations/troubleshooting.md#github-提交通道)。新会话重新核对能力，分别报告终端认证、远端提交和正式部署状态。
- Next standalone:`deploy_next.yml`(push client/shared/visualcube 触发)CI build→同一提交的 `Web checks`→scp→原子换+健康检查+失败回滚;unit `ops/systemd/cuberoot-next.service`。门槛范围及 Vercel 独立配置见 [CI 实现说明](../../core/scripts/ci/README.md#production-release-boundary)。
- Vercel 用 `VERCEL=1` gate 跳过 standalone;`app/{stats,tools}/[...slug]/route.ts` 在 Vercel fallback 拉 static.cuberoot.me。
- Vercel 日志优先使用已授权连接器；使用 `vercel logs https://www.cuberoot.me` 前核对当前机器的 CLI 安装和登录状态，不沿用旧机器的登录结论。控制台要求两步验证时由用户在浏览器完成，不传递验证码或复制令牌。
- CORS allowlist:server `src/index.ts`,函数式放行 `*.vercel.app` + 主域。
- 后端 Hono 服 api.cuberoot.me(nginx→127.0.0.1:3001)。
- `core-api` 用 PM2 cluster 单实例。常规发布只用 `pm2 reload core-api --update-env`，由新进程先监听，旧进程收到 SIGINT 后最多用 10 秒完成在途 HTTP 请求。WebSocket 和长连接需允许重连。保留求解器独立验证及恢复预热两次切换，避免同时加载两份大表。
- 在 `/root/core-api` 用 `pm2 describe core-api` 核对运行模式。首次启动使用 `deploy_core.yml` 中的 `start_core` 参数，指定单实例、60 秒监听等待、10 秒退出等待和绝对路径的环境文件。已有 fork 实例需先安排一次模式迁移，常规发布在切换版本前会检查配置。核对 `/v1/health`、求解器就绪和 Nginx 错误日志后执行 `pm2 save`。
- Deploy Core 仍会构建并运行测试。首次自动推送若与线上实际版本相比只改了 API 或客户端测试目录里的 `*.test.ts`，则保留当前 API，不写入生产配置或重启。若有尚未发布的业务改动、线上版本无法确认、手动发布或重跑，仍按原流程发布。
- DB 迁移随 push 自动跑(`deploy_core.yml` reload 前 `apply_migrations.sh`),禁说要手动 ssh。
- 主域 `/blog` redirect → blog.cuberoot.me(独立 repo)。

### 生产域名与直连线路

自 2026-12-16 起，CubeRoot 和 MiraFans 各自使用独立主机。维护者的 `mira-server` 只用于 MiraFans。CubeRoot 的旧入口转发及兼容域名仍需保留到各自的下线决定。不得从旧机启动 MiraFans 的生产写入进程。

证书按实际服务域名维护。主域、www 和博客由 acme.sh 续期，不能同时启用同名 Certbot 配置。Certbot 的 `dev-machines` 只覆盖 Mac mini 和 Alienware 当前使用的四个别名。MacBook Pro 使用独立证书。调整开发域名时同时核对 DNS、Nginx、证书域名列表和续期演练，已撤销解析的别名不能继续留在证书申请中。

日常访问和分享使用 `cuberoot.me`。主域通过 DNS 分流到阿里云自有服务器或 Vercel，两条生产线路独立构建和缓存。`next.cuberoot.me` 直连阿里云，与主域的阿里云线路共用 `cuberoot-next`（Nginx → `127.0.0.1:3002`）。它承载生产请求，不能当作闲置预览域名删除或整站跳转到主域。图解见站内 `/dev/dns-routing#origins`。

变更前核对三处依赖。若要下线直连域名，先迁移并验证这些请求。

- **页面资源**。Vercel 按 [Next 重写规则](../../core/packages/client/next.config.ts) 将 `/_origin/_next/static/*` 转到 `next.cuberoot.me/_next/static/*`。直连域名只查自有构建，缺失时返回 404，避免两条线路循环回源。[双线路设计与验收](../operations/history/homepage-loading-2026-11-08.md)
- **缓存刷新**。API 通过 `RECON_REVALIDATE_URLS` 分别通知 `next.cuberoot.me`（阿里云）和 `google-api.cuberoot.me`（Vercel）。两次都请求主域可能只更新同一份缓存。首页、复盘、论坛和公式共用[刷新逻辑](../../core/apps/api/src/utils/recon_revalidate.ts)。
- **站内 AI 助手**。[内容读取](../../core/apps/api/src/utils/site_assistant.ts)和[知识索引任务](../../core/apps/api/src/tools/index_assistant_knowledge.ts)通过直连域名读取已发布的页面和 `/assistant/pages.json`。

共享工具和统计文件由 `static.cuberoot.me` 分发，公开资源支持跨域。排查 Worker、WASM 等同源资源 404 时，对照[直连配置](../../ops/nginx/next.cuberoot.me.conf)和[主域配置](../../ops/nginx/www.cuberoot.me.conf)中的 `/tools/`、`/stats/`。Nginx 配置通过 [deploy_nginx.yml](../../.github/workflows/deploy_nginx.yml) 发布，Vercel 由推送自动触发构建。

## 发布验证范围

维护者要求（2026-11-05）：避免把网页发布扩大成全平台构建，避免无关验证拖延交付。

- “提交所有人的改动”“全部 push”“全部全绿”分别约束提交范围与本次受影响的必要检查，不表示授权主动启动所有平台、所有测试或原生安装包构建。
- 以本次 diff、真实依赖关系和当前 workflow 条件确定验证范围。Web/API 修改不自动要求 Windows、macOS、Android、iOS 原生打包；涉及宿主、打包、签名、原生依赖或确有跨端回归风险时，再运行对应平台的必要检查。共享代码也须按实际影响判断，不一律扩大到全部原生构建。
- **调用 `gh workflow run` 或其他手动触发入口前，必须读其 inputs 和每个 job 的 `if`。** 特别检查 `github.event_name == 'workflow_dispatch'` 是否绕过 push 的路径过滤、强制启动全部 jobs；不能把“手动重跑 Test”当成“只重跑本次失败项”。
- 优先复用自动触发的受影响检查。同一提交的暂态失败只重跑对应失败任务；代码修复必须验证新提交，不能用旧提交重跑冒充。自动触发延迟时先核对远端 SHA、已有 runs 和部署状态，避免重复派发。确需补触发时选择范围明确的已有入口；若只有全量入口，先补最小范围选择能力，不直接启动无关平台任务。
- 必要检查和目标部署通过后及时交付。误触发的无关任务不作为网站发布的阻塞项；可单独取消时只取消无关任务，不连带停止必要检查。无法单独取消时如实报告它仍在运行，不继续追加检查或无限等待。区分“相关检查已通过”“整轮 workflow 完成”和“无关任务运行中/已取消”，不能把跳过、取消或未运行写成通过，也不能为追求绿色而关闭真正必要的检查。
