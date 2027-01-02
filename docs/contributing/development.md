# 开发、验证与本机环境

本文件承接根 [AGENTS.md](../../AGENTS.md) 中的对应细则（2026-11-05 整理），是当前维护规则，不是历史归档。涉及本主题时先读；当次用户指令优先。代码路径除明确标注外均相对仓库根目录，core 命令在 `core/` 执行。发布授权统一见[发布规则](release.md)。

## 实现与验收

- 新功能先搜索并复用已有组件、数据、工具、资源和契约；可共用内嵌逻辑先抽到职责合适的公共模块，禁止复制改名或增加无必要的层/package。
- 排障或修复 bug 时先定位根因再做最小实现；性能、502、OOM 先取证。涉及故障修复、复杂回归或跨端差异时，无实证不宣称修好，未证实标为假设；本地验证、提交、推送、部署和真机验收分别报告。简单、可逆的小改动按下方测试原则直接审阅差异，不强行补测。
- 新建或调整源码归属、依赖及 upstream/fork 前读[架构边界](architecture.md)；创建、移动或清理本地产物前读[本地文件生命周期](../data/artifacts/local-artifact-lifecycle.md)。

## macOS Dev.app 原生优先

维护者要求（2026-12-17）：开发 CubeRoot Dev 和 MiraFans Dev 时，能用苹果原生就优先用 SwiftUI 或 AppKit。窗口、工具栏、分段选择、搜索、菜单、表单、弹窗、列表、图表、按钮和进度等优先用系统控件。玻璃材质交给系统，兼顾旧版 macOS、键盘、辅助功能和深浅外观。不要在 Mac 宿主里用网页或 CSS 仿制已有原生控件。共享网站业务、需要 WebKit 的编辑器、交互终端或非 Mac 回退可保留 Web 实现，宿主导航和操作仍优先原生。沿用已有数据和任务接口，保持授权边界，避免重复入口。共享组件改动同步核对两个宿主。

两个 Dev.app 的设备页统一使用 App Foundation 的 `tools/desktop-workspace/WorkspaceDevices.swift`。搜索、筛选、分类卡片、设备列表和操作按钮只在该组件维护。各宿主提供设备数据和允许的操作。改完在 app-foundation 仓运行 `python3 scripts/sync-workspace-devices.py`，再加 `--check` 核对两边的安装器、版本和校验值。按需重新构建两款 Dev.app，保留正在运行的任务与网站。

## 常用工作流

[AI 办公室](../../core/scripts/dev-workbench/office/README.md) 可查看本机 Codex 工位、分配任务和复用多步流程。点击 CubeRoot Dev 或 MiraFans Dev 侧栏「协作」下方的「AI 办公室」，即可在当前窗口进入相应项目，无需启动网站。也可用 Spotlight 打开独立窗口，或从已登记的终端运行 `ai-office --reuse`。

打乱统计的日常一键入口在 `core/` 运行 `pnpm stats:scramble`：默认增量运行全部作业，成功后自动灌线上 PG、通过同一个 `wca-data-latest` Release 发布最新统计，并增量上传独立在线分片；统计产物不再提交 Git。明确只想本地计算时用 `pnpm stats:scramble:local`；仅跑指定作业用 `--jobs stages|333opt|puzzles`，只读查看路径与计划用 `pnpm stats:scramble:local --plan`。新 checkout 先运行 `pnpm stats:hydrate` 恢复校验后的数据及发布基线。运行日常一键命令即明确授权本轮统计发布；其他代码 push 仍遵守部署章节。

创建或修改 Mac 快捷指令用 [mac-shortcuts skill](../../.agents/skills/mac-shortcuts/SKILL.md)；本机「跑打乱统计」实例见 [docs/operations/mac-stats-shortcut.md](../operations/mac-stats-shortcut.md)。

改 `core/apps/miniprogram/src/` 后必须在 `core/` 运行 `pnpm --filter @cuberoot/miniprogram build` 刷新开发者工具读取的 `dist/`；该命令不跑测试。
WXML 表达式直接写 `&&` / `||`，禁 HTML 实体；改 WXML 后必须通过小程序 build 并在微信开发者工具关闭项目后重开做干净编译。
“不用检查”不跳过上述小程序构建或下述 shared 必要构建。

## 开发预览域名接入

维护者两台 Mac 的终端命令 `cuberoot` 共用仓库 `core/scripts/local-dev.mts`，登记在各机 `~/.config/devsite/projects.json`，快捷命令经通用 TypeScript `devsite` 调用。Mac mini 带 `--url https://dev.cuberoot.me`，MacBook Pro 带 `--preview ruimin-macbook-pro`。每次执行先停止本 checkout 的旧开发会话，清理 Next 开发缓存，再在当前终端启动资源生成与 Turbo watch；就绪后打开本机登记网址。

Mac mini 复用既有常驻 FRP；MacBook Pro 的 preview runner 管理独立 SSH 隧道。重复运行 `cuberoot` 会结束旧开发会话并重启，日志留在新终端；Ctrl+C 或关闭终端停止该会话创建的服务。在 Mac 上直接运行 `cuberoot` 时，当前用户的其他软件若占用 `127.0.0.1:3000`，启动器会核对进程身份和监听地址，先请求占用进程退出，仍占用时强制结束。真机预览可继续在独立的设备地址使用 3000。`cuberoot --reuse` 保留现有端口进程。此入口不负责 DNS、证书或设备申请。新增项目使用 `devsite add`，不要再复制一套 shell 启动函数。该工具属于本机配置，换设备或修改前先核对实际脚本、登记项及服务状态。

用户说“帮我配置 dev，名字是…电脑是…”、新增同事开发域名或撤销某台电脑时，读取 `.agents/skills/dev-preview/SKILL.md` 和 `docs/contributing/dev-preview-onboarding.md`。以 `ops/dev-preview/machines.json` 为唯一设备清单，使用 `core/scripts/dev-preview/cli.ts` 和 `client.ts` 完成登记、授权、DNS、证书、部署、电脑自启和验收；不能只改 DNS 就报完成。新增同事使用每设备独立 SSH 密钥，不分发现有 FRP 共用令牌。

`cuberoot` 发现本机依赖与锁文件不一致或启动依赖缺失时，按锁文件补装一次。启动器和 Web CI 共用同一项检查，从实际安装的 `@app-foundation/ui-controls` 验证全站布局依赖的组件和样式。更新公共接口时一起更新包和锁文件。

## 开发命令

- **代码量统计（维护者要求，2026-10-22）**：用户说“统计代码量”“看看代码统计”等时，AI 直接运行 `cloc` 并汇总结果，不只提供命令让用户自行执行。默认在仓库根目录用 `cloc --vcs=git` 统计 Git 跟踪文件的当前本地内容，按需补充语言和主要模块统计；明确区分代码、注释、空行，以及数据、资源、第三方和生成内容，不把总行数称为自研代码量。维护者 Mac 已通过 Homebrew 安装 cloc；换环境先检查可用性。

访问自有网站前先读[自有程序访问本站](../operations/observability/traffic-defense.md#自有程序访问本站)，包括手动复查、AI 临时命令、Playwright、服务端和定时任务。仓库根目录运行 `node scripts/check-site-requests.mjs` 检查常见遗漏。

流量异常排查先读 [`docs/operations/observability/traffic-monitor.md`](../operations/observability/traffic-monitor.md) 与 [`docs/operations/observability/traffic-defense.md`](../operations/observability/traffic-defense.md)（当前防护、费用保护、暂停及恢复步骤），2026-09-22 `/zh/calc` 峰值的证据见 [`docs/operations/history/traffic-incident-2026-09-22.md`](../operations/history/traffic-incident-2026-09-22.md)。先核对报表的 `coverage`：自动来源分析目前只覆盖自有服务器 nginx；Vercel 请求在现有 Firewall 和 Logs 中按时间与路径核查。Analytics 是浏览器事件，自有线路也可能上报，不能等同于 Vercel 页面线路；停用时不得为了监控自行重新开启。User-Agent 和浏览器名称不能证明是真人；不要把 nginx 请求数当作全站访客数，也不要为监控启用额外收费项。

使用 pnpm 12.6.0；运行 core 命令前核实 CWD，在仓库根时先进入 `core/`；`ERR_PNPM_NO_PKG_MANIFEST` 时先检查执行目录。
Cargo 命令在所属模块目录执行。
改 `core/packages/shared/src/**` 且影响 `package.json` 中导出到 `./dist/*` 的子路径时，完成前在 `core/` 运行 `pnpm --filter @cuberoot/shared build` 刷新 `dist`（纯 `./src/*.ts` 导出不读 `dist`，无需为此全量重建）；“不用检查”只跳过测试/校验，不跳过必要构建。

- shell 路径相对 `core/` 写(`packages/...`),禁加 `core/` 前缀(会变 `core/core/`)。含 `[lang]` 等方括号的路径一律单引号,必要时 `git add ':(literal)packages/.../[lang]/x.tsx'`。
- **禁止使用工作树（维护者要求，2026-11-11）**：所有项目均不创建、不使用 Git worktree，也不自动切换到已有工作树。直接在现有本地 checkout 开发和验证，提交与推送也使用同一目录。存在其他任务的未提交修改或远端同步冲突时，先备份并限定本次改动范围，在当前目录合并、恢复和核对其他修改；不以隔离需求作为创建工作树的理由，不覆盖、丢弃或夹带他人修改。
- 临时验证目录禁用 Junction / SymbolicLink 复用正式 `node_modules` 或 `packages`；各自运行 `pnpm install --offline --frozen-lockfile`。

```bash
pnpm check:push                                # 推送前按影响范围快检，--dry-run 查看计划
pnpm --filter @cuberoot/client dev            # http://127.0.0.1:3000/
pnpm --filter @cuberoot/client typecheck      # tsgo,日常用这个
pnpm --filter @cuberoot/client typecheck:tsc  # 怀疑 tsgo 漏报时
pnpm --filter @cuberoot/client build
pnpm --filter @cuberoot/client lint
```

- 禁 `tsc --noEmit` 走根 tsconfig(references-only 壳,typo 静默过)。
- 使用 dev 前先探测 `http://127.0.0.1:3000/`:已有服务则复用,未运行且资源允许时可在 `core/` 启动本任务 client dev(绑 127.0.0.1);不得擅自停止/重启他人服务;浏览器验证遵循全局可见窗口边界。Windows 关窗可能留孤儿 node,改 globals/layout/config 看 chunk hash 是否变。
- **dev 在跑时禁本地 `next build`**(共用 `.next/` 撕裂 manifest → 全站 500;PreToolUse hook 硬拦;坏了删 `.next` 重启)。验证走 `typecheck`。
- 本地 dev 调 `/v1/*` 走 rewrites 反代线上 api,不需要跑后端。
- 磁盘不够先 `df -h` 告诉我,别静默换方案。
- 凭据:给用户服务器/DB 命令时从 `.password.md`(gitignored)读真实密码嵌入,不写 `<password>` 占位;命令不 commit。
- 本地 PG:docker `pg13`(5433,pwd `dev`,db `cuberoot_db`);schema/load.sql 先本地验。
- 本地改某域 DB 数据并预览:`seed:local <表>` 拉那域的表进 pg13 + `dev:local` 跑本地 API + `$env:LOCAL_DOMAINS='<域>'` 起前端(只该域走本地,登录/别的域/WCA 大表仍反代线上);禁默认全局连本地。范本 alg,详 `apps/api/scripts/README.md`。

## 测试

**注册登录跨端回归** 在 `core/` 运行 [`pnpm test:auth`](../../core/scripts/auth-check.mts)。默认包含以下各组及本机 WebKit 设备入口自测。Mac 专项与局域网设备仅按需单独启动。选中项缺失或失败时退出码非零，其余组继续执行。失败场景保留在报告中。

**CubeRoot Dev** 左侧栏打开「登录测试」。顶部可选整组测试，或点「选择场景」，在「专项场景」和「登录组合」里搜索、多选，点「完成」再点「运行测试」。切换页面后任务继续运行，点「停止」将在当前组完成后结束。只有选择「局域网设备」才需要另一台设备扫码。

「历史记录」读取当前仓库在本机生成的报告，包含命令行运行的结果。点击刷新可载入新报告。选中一轮查看分组结果，展开场景查看操作步骤。可筛选失败项、单独复跑场景或重新运行整轮。右上方的文档和文件夹按钮分别打开报告、在访达中显示本轮目录。每次复跑都保留旧结果。

这套测试检查用户换设备、换登录方式后，是否仍回到同一账号，能否读到原有数据，以及操作失败时两个账号是否都保持原样。日常改登录界面先跑 `quick`，改注册、绑定、合并或数据归属先跑 `matrix`，涉及数据库事务再跑 `postgres`。发布登录相关改动前跑默认全套，涉及 Mac 登录时加跑 `mac`。

遇到失败，打开终端末尾的 `report.md`，复制失败行的复跑命令。例如 `pnpm test:auth matrix wca-unlink` 只检查解绑后原账号的计时成绩、备份和会员权益，以及旧会话的访问范围。修复后先复跑该场景，再跑全套检查其他路径。

| 命令 | 覆盖范围 |
| --- | --- |
| `pnpm test:auth quick` | 网站、API、App 和小程序单元与组件测试，包括平台能力配置、原生授权取消、不可用时回到浏览器 |
| `pnpm test:auth postgres` | 邮件投递、核销、账号选择、并发事务、合并和计时同步归属切换，分别在独立的空数据库运行 |
| `pnpm test:auth matrix` | [身份组合](../../core/scripts/auth-matrix.mts)与[跨端场景](../../core/scripts/auth-journeys.mts)。首种方式确认创建，第二种方式验证旧号并确认绑定，分别复登。对角线直接复登。另测小程序、浏览器回跳、换号、找回、身份冲突、历史账号、计时同步与备份、会员、合并和注销 |
| `pnpm test:auth --list` | 列出当前可用的测试范围和场景 ID，不启动测试数据库 |
| `pnpm test:auth matrix web-mini-app wca-unlink` | 按报告里的场景 ID 重跑一项或多项。每个场景开始前重置测试数据，场景内各端用独立存储和同一账号库 |
| `pnpm test:auth random` | 两个合成账号、三个独立 App 存储。两组固定种子和一组按 UTC 日期变化的种子，各 100 步。报告记录逐步操作，失败后可按种子重跑到失败步，如 `pnpm test:auth random 19 100`，可选 1 至 500 步 |
| `pnpm test:auth native` | 安装端共享客户端和小程序模拟运行时。单组可选 `installed`、`wechat`、`douyin`。模拟授权模块通过不能证明发行包已有入口 |
| `pnpm test:auth web` | 真实浏览器表单注册后接续微信小程序模拟和 App 客户端，再重新加载原页面核对会话。单组可选 `chromium`、`webkit`、`firefox` |

- 集成测试在 macOS 或 Linux 上需要 PostgreSQL 的 `initdb`、`pg_ctl`、`createdb` 和项目依赖。网页复用本机 3000 端口的 Next 开发站，空闲时自动启动和关闭。首次可用 `pnpm --filter @cuberoot/client exec playwright install chromium webkit firefox` 准备浏览器。
- 3000 端口正在编译或不可用时，已有 3040 端口的独立 Next 页面服务可用 `AUTH_TEST_WEB_PORT=3040 pnpm test:auth`。该模式只读取本机的 `/en/account`、`/zh/account` 和静态资源，不代为启动或停止工作台，认证请求仍发往测试进程。该轮不验证开发站的英文裸路径重写。
- 组合用例按登录方式计数，不能乘以 App 数当作真机覆盖率。验证码由账号服务生成并核销，在投递环节使用内存收件箱。第三方服务在隔离进程内模拟，使用一次性授权结果和临时签名密钥。账号确认、绑定、会话签发、票据兑换和数据读取走实际路由。设计新路径时明确当前账号、处理后预期 UID、其他账号不得发生的变动。场景名和步骤只能记录固定操作描述，禁止写入凭据。
- 每组集成测试通过独立 Unix socket 使用一次性数据库，启动账号相关迁移和真实路由。开发站仅提供账号页与静态资源，验证码和平台授权使用测试替身。网页 WebKit 组还模拟密码管理器直接写入表单且不触发 React 输入事件，确认提交后登录原账号。不要接入生产凭据。
- 结果写入仓库根目录 `.local-data/auth-check/<本轮目录>/`。排查时先看 `report.md` 和未填凭据的页面截图，再按 `report.json` 中的步骤、请求计数与告警单独复跑。耗时为开发环境采样，比较时保持机器和浏览器一致。不要上传会话、验证码或个人数据。

- 在 Mac 图形桌面运行 `pnpm test:auth mac`，仅使用回环地址和合成账号。可分开运行以下两组，均验证共享登录表单注册、恢复、退出和模拟密码填入后的再次登录。系统密码保存提示、自动填充建议、重启后恢复和正式安装包需分别验收。
  - `pnpm test:auth safari` 在 Safari 打开一次性测试页，页面自行执行，结束后可关闭该标签页。无需开启 Safari 远程自动化。会话仅放在内存中。
  - `pnpm test:auth mac-app` 通过 Cargo 离线构建[独立 Tauri 测试窗口](../../core/apps/desktop/src-tauri/examples/auth-check.rs)，需预先准备 Rust 环境和锁定依赖。复用桌面端存储适配器和原生指令，使用进程专属的 macOS 钥匙串条目，校验退出后会话已删除。测试结束自动关窗，不替换已安装的 App。
- 其他设备在可信局域网运行 `pnpm test:auth device`，终端给出两分钟有效的测试链接，有 `qrencode` 时同时显示二维码。多张网卡可指定 `AUTH_DEVICE_IP` 为本机内网 IPv4 地址。仅用测试设备打开一次，勿转发。iPhone / iPad 先按根 AGENTS 连接 iPhone Use 并保持实时画面。页面在浏览器驱动 [App 共享登录表单](../../core/scripts/auth-device/page.tsx)，自动用合成邮箱完成注册、会话重建、退出和再次登录。只看屏幕 PASS 和同轮报告，不输入真实凭据。脚本无法证明设备身份，验收另记录机型、系统与现场结果。内存存储无法验证系统钥匙串或重启后持久性。`pnpm test:auth device-check` 可在回环地址用 WebKit 验证同一套页面。
- [GitHub 自动回归](../../.github/workflows/auth-regression.yml) 在相关 PR、main 推送、手动触发和每天 UTC 01:17（北京时间 09:17）运行。每日任务测试默认分支的隔离环境，不访问真实账号或控制设备。检查摘要列出各组结果，报告和登录页截图作为附件保存 7 天。测试失败或缺少报告时工作流会标红。工作流合入默认分支后才有定时执行。

- 求解器性能对比默认每版单轮、不预热，未经用户明确要求不重复测试。

- 智能魔方复盘收录、步骤批注、待办队列与 AI 处理遵循 `docs/product/recon/recon-intake-workflow.md`。管理员在页面点击确认即为该版本的明确收录授权；AI 通过 `core/` 的 `pnpm recon:intake` 领取、续期、测试和回写。不得修改人工预期来通过检查，不得把待验收样本自行升级为已确认，默认仅本地修改。收录后的正式回归快照由 `pnpm recon:intake export` 生成。

- **智能魔方默认真机（维护者要求，2026-10-15）**：维护者有多款智能魔方，日常开发和真机验证默认使用 **GAN 16 UI**，适用于 iOS、Android、Apple Watch 等客户端；以后不要重复询问默认品牌/型号。只有任务明确针对其他型号时再按该型号验证。Apple Watch 当前需求是直接连接魔方、离开 iPhone 也可使用；连接、协议及自动计时证据按平台独立记录，不把其他端的通过当作手表通过。

- 非必要不新增、不运行测试。简单、可逆的改动优先直接实现并审阅差异，不写只复述实现的测试，不为凑验证数量扩展测试范围。只有涉及明确的回归风险、关键计算或安全边界，且已有证据不足时，才做能验证具体风险的最小检查；用户本次要求不测试时优先遵从。必要构建、推送前 `pnpm check:push` 快检与发布后的部署状态确认不属于额外测试。
- **跨平台 UI 小改动**：核对各端入口及共享实现。按钮显隐、位置或跳转有变化时，优先在反馈页面用现有预览验证一次可见性和点击结果。多个宿主共用已验证的实现时，到此即可。只有用户明确要求、存在具体的平台差异或适用的构建、发布规则要求时，才扩大相应的验证范围。
- 提交前完成适用验证，按[发布契约](release.md)执行本地快检与复用;push 后不重复已通过的检查,只观察对应提交的 CI;新增改动、失败或遗漏的必要验收仅跑对应最小检查;本地 commit 不视为触发 CI;用户本次“不用检查”限制仍优先。
- `pnpm --filter @cuberoot/client test` 全集;单文件 `pnpm --filter @cuberoot/client exec vitest run <path>`(**禁** `test -- <path>`,pnpm 透传会被 vitest 吞、跑全集)。
- `tests/analyzer_worker.test.ts` ~225s(占全集 99%),只改别处就单跑其它文件。
- 测试统一 `packages/client/tests/*.test.ts`(不与源码并排),源文件 `@/` alias import。
- 改 worker/kociemba/scramble 生成器或相关 utils 的算法、计算或输出行为时，按具体回归风险补必要 fixture；纯重构、样式、文案及无行为变化的 utils 改动不自动要求新增测试。先看同类怎么写;worker 回归走 `_*_runner.cjs` 模式(见 `tests/analyzer_worker.test.ts`)。
- 回归 baseline 用 `toBe()` 锁数值,改算法主动改 baseline 当 review 信号,禁放宽成 `toBeGreaterThan`。
- CI `.github/workflows/test.yml`(PR + push main:typecheck + test)。
- 前端业务筛选先以影子模式对照完整测试；Turbo 依赖构建缓存、筛选证据与网页发布门槛以 [CI 实现说明](../../core/scripts/ci/README.md) 为准。未完成真实 CI 对照前，不把候选清单直接用于跳过测试。

### 设备测试入口

- **iPhone 默认使用 iPhone Duo 模拟器**。网页和 App 的预览、调试与验收都优先复用已启动的 Duo。用户指定其他设备、机型专项测试或必须真机验证时，按对应目标执行。
- **iOS / iPadOS 模拟器默认后台操作，勿抢 Mac 鼠标、键盘或窗口焦点。** 保留 Device Hub 供查看，用 XCTest / WebDriverAgent 在模拟器内按控件点击、滑动和输入，用 `simctl` 截图。禁止激活或移动宿主窗口、模拟 Mac 键鼠或先移动指针再复位。坐标操作无效时按[模拟器后台验收](#模拟器后台验收)改用元素操作。若仍需占用桌面，先暂停该步并说明，得到用户明确同意后再操作。
- **智能魔方蓝牙调试**（维护者要求，2026-12-19）网页用 Google Chrome 测试。连接日志和排查回复保留所选设备的完整名称、设备 ID 和 MAC 地址。按[智能魔方连接与日志](#智能魔方连接与日志)核对每次配对、读取地址、握手、数据和断开原因。
- **网页测试默认用 Playwright 无头模式**。移动端先刷新 CubeRoot Dev → 设备，只用目标平台最新机型。核对 Playwright 的 `devices`，没有对应预设就用清单里的目标模拟器或真机，不能拿旧款代替。
- **设备测试从 CubeRoot Dev → 设备选机**。移动网页和 App 都要核对设备名、系统及真机或模拟器标记，分清 iPhone Duo 模拟器和同名真机。跳过维护者指定不能使用的设备，不自行换用清单外的机型。
- **已运行就复用，需要启动时优先点该行的启动按钮**。找不到目标或启动失败时，先刷新并查看「本机设备启动记录」，仍不可用就说明缺口。启动器可能构建、安装或重启开发版，纯网页验收避免不必要的安装和重启，在所选设备的浏览器中打开目标网址。
- **设备界面验收**：维护者已打开 Xcode Device Hub，或要检查 Apple 设备的 Safari、外屏、折叠态或横屏时，优先在 Device Hub 核对对应设备和姿态。不可用时先说明，由维护者决定是否换方式。真实音视频和系统权限用真机验收。浏览器模拟、模拟器和真机结果分开报告。
- **iPhone / iPad 真机测试**：每次测试 iPhone 或 iPad 真机，先用 iPhone Use 连接本次目标设备，在当前 Codex 对话中打开或复用「iPhone 屏幕」标签页，确认显示该设备的实时画面后再操作，测试期间保持标签页可见。若显示「未连接」，先检查设备和服务连接。

### 智能魔方连接与日志

维护者要求（2026-12-19），智能魔方网页联调使用 Google Chrome。真机配对用 Chrome 原生设备选择器。浏览器不支持直接选择时才显示本机蓝牙桥选择器，显式指定 `?ble=local` 可单独验证桥接。选择器只出现一次，用户取消后结束本次尝试。自动读取 MAC 优先使用已验证的记录或设备广播，localhost 的本机服务可在浏览器无法读到地址时辅助读取同名设备的广播，连接仍由 Chrome 建立。macOS 上的 GAN 魔方在连接后可能停止广播。若还没有地址，[本机蓝牙服务](../../core/scripts/local-ble-bridge.mts) 的 `connectedCubeMac` 从系统当前已连接的设备中查找同名魔方，只接受唯一且与后缀相符的完整地址。短后缀仅供比对，不能据此补全 MAC。

- 连接日志及排查回复完整保留目标设备名、浏览器设备 ID、本机桥接设备 ID 和 MAC，不截断、不打码。未取得的字段如实标明。日志限于本次连接排查，示例和回归测试用模拟设备。无需把实际标识写进仓库。
- 从智能魔方面板选择「复制连接日志」。当前标签页在 `sessionStorage` 的 `cuberoot.bluetooth.connectionLog` 中保留最近 120 条事件，刷新后可查。开发环境还可在 Chrome 控制台筛选 `[smart-cube]`，或在仓库根目录运行 `rg -F '[smart-cube]' core/packages/client/.next/dev/logs/next-development.log` 查看本次开发服务收到的记录。
- 用同一个 `attempt` 与相对毫秒数 `ms` 顺序核对设备选择、MAC 来源与结果、GATT、服务列表、驱动、握手、首条有效数据、取消、超时、重试和结束状态。排查遗漏阶段时在 [连接模块](../../core/packages/client/lib/bluetooth/index.ts) 和 [日志模块](../../core/packages/client/lib/bluetooth/connection-log.ts) 补齐事件与错误详情，避免逐帧记录。
- Chrome 的「已配对」表示设备已授权。真机验收还需计时器显示已连接并收到真实魔方状态或转动，再核对断开与重连。模拟测试、浏览器配对和真实魔方验证分别记录。

### 模拟器后台验收

维护者要求（2026-12-18），在 Mac 上检查 iOS / iPadOS 模拟器时保留用户当前的鼠标、键盘和前台窗口。Device Hub 可以继续显示画面。测试会改变目标模拟器内的界面，先确认目标没有被他人操作。真机另按[设备测试入口](#设备测试入口)使用 iPhone Use。

1. 从 CubeRoot Dev 的设备清单核对机型、系统、模拟器标记和 UDID。在 `core/` 可用 `node scripts/mobile-ios-live.mjs --list-preview-targets` 读取清单。复用已启动的目标，以下命令均指定该 UDID。
2. 优先用 XCTest 的元素查询、`tap()` 和 `swipeUp()`。已有 WebDriverAgent（WDA）时，确认 runner 对应目标模拟器，控制端口限本机，关闭不需要的画面流并检查监听地址。没有可复用的 runner 时，可用匹配当前 Xcode 和模拟器 SDK 的测试产物启动。不要写死其他电脑的路径、端口或设备号。

   ```sh
   xcodebuild test-without-building -xctestrun "$WDA_XCTESTRUN" \
     -destination "platform=iOS Simulator,id=$UDID" \
     -only-testing:WebDriverAgentRunner/UITestingUITests/testRunner
   ```

3. 在 WDA 的 `POST /session` 指定目标 App 的 `bundleId`，复用运行中的 App 时设 `forceAppLaunch` 和 `shouldTerminateApp` 为 `false`。用 `GET /session/<sid>/source` 和 `GET /session/<sid>/window/size` 核对应用和尺寸。若读到 SpringBoard 或折叠设备的另一块屏幕，先核对模拟器前台 App，再通过 `POST /session/<sid>/appium/settings` 设置 `{"settings":{"defaultActiveApplication":"me.cuberoot.app"}}`。其他 App 换成其实际标识。
4. 下表路径均相对 `/session/<sid>`。每次切页后重新查元素，同名时按容器、可见性和位置确认。键盘输入只发给模拟器内已聚焦的目标输入框。

   | 操作 | WDA 请求 | 请求体示例 |
   | --- | --- | --- |
   | 查找按钮 | `POST /element` | `{"using":"accessibility id","value":"纪录和领奖台"}` |
   | 点击返回的元素 | `POST /element/<id>/click` | `{}` |
   | 查找网页容器 | `POST /element` | `{"using":"class name","value":"XCUIElementTypeWebView"}` |
   | 在可见容器上滑 | `POST /wda/element/<id>/swipe` | `{"direction":"up","velocity":780}` |

5. 用 `xcrun simctl io "$UDID" enumerate` 核对屏幕，再用 `xcrun simctl io "$UDID" screenshot --display="$DISPLAY_ID" "$PNG_PATH"` 截取对应画面。用前后截图、选中值、滚动位置或内容变化确认结果。iPhone Duo 的展开屏实测中，绝对坐标拖动曾返回成功但页面未动，按 WebView 元素滑动有效。不要仅凭接口成功判定通过，也不要以滑动正文代替从特定控件起手的测试。
6. 只结束自己创建的测试会话和 runner。禁止用 `CGEvent.post`、`CGWarpMouseCursorPosition`、系统级键盘模拟或激活窗口补点。若目标姿态或手势无法在后台完成，保留现场并说明未验证项，待用户明确同意再使用宿主桌面。
