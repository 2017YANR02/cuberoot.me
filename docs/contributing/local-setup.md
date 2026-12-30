# 本地开发环境

## 新员工：一次配置，以后输入 cuberoot

网页入门说明在 `/zh/account/get-started` 的「交给 AI：配置本地环境」中；普通内容管理员无需安装本地环境。网站管理员权限不等于 GitHub 仓库权限。

Mac / Windows 都先安装 Git、仓库 `.node-version` 指定的 Node 与 `core/package.json` 指定的 pnpm。Windows 建议使用「命令提示符」，不需要 PowerShell 脚本或更改执行策略。在准备存放代码的目录运行（已有代码则直接进入其 `core/`）：

```sh
git clone https://github.com/2017YANR02/cuberoot.me.git
cd cuberoot.me/core
pnpm install --frozen-lockfile
pnpm setup:local
```

Windows 首次在 `core/` 正常运行 `pnpm install` 时会编译并安装原生 CubeRoot Dev，在桌面和开始菜单创建快捷方式。应用位于 `%LOCALAPPDATA%\Programs\CubeRoot Dev`。已有依赖的同事第一次拉到这个版本后，如未出现图标，在 `core/` 运行一次 `pnpm run prepare`。保留原有的 `CubeRoot Dev.vbs` 浏览器入口。

Windows 使用系统 .NET Framework、tar、Edge WebView2 运行时和 Git for Windows。首次安装启用项目 Git 钩子，以后有更新的合并或变基自动检查工作台，编译成功后切换快捷方式。已开的窗口保留任务，重开使用新版。仅克隆、CI、禁用安装脚本或跳过 Git 钩子时不会自动完成相应步骤。安装不会授予维护权限。

每一步成功再继续；最后重新打开终端，输入 `cuberoot`。浏览器在页面就绪后打开 `http://127.0.0.1:3000/zh`，终端保留日志，Ctrl+C 停止本次启动的服务。快捷命令从任何目录都能调用。首次安装需网络和仓库访问权限，尚未在新人 Windows 真机验收。

- 已配置开发环境的 Mac 和 Windows 电脑会在运行 `cuberoot`、`pnpm install` 或已启用的拉取钩子时，为桌宠登记本机启动入口。在官网的桌宠上点击电脑图标「切换到本地」，会在当前标签页打开对应的本地页面。若服务尚未就绪，桌宠通过本机入口在后台复用或启动 `cuberoot --reuse`，保留路径、查询参数和锚点。浏览器询问时允许访问本地网络和打开启动器。入口按需运行。Windows 使用当前用户的 URL 处理程序；Mac 的入口存放在 `~/Library/Application Support/CubeRoot/`。另在具有 Xcode 命令行工具的 Mac 上，首次在 `core/` 执行正常的 `pnpm install`、运行 `pnpm setup:local` 或 `cuberoot` 时检查并安装 `~/Applications/CubeRoot Dev.app`。仓库钩子启用后，有更新的合并或变基也会触发检查。输入未变且签名有效时跳过构建；运行中的主应用会延至重开更新。仅克隆、禁用安装脚本或未启用钩子时不能指望自动安装。应用安装不授予管理权限。
- `setup:local` 复用 `build:deps` 构建共享模块，随后使用锁定的 `@app-foundation/devsite` 安装并登记终端快捷命令。共享源码由 App Foundation 的 `tools/devsite/` 维护，版本包随 CubeRoot 分发。新员工只需克隆 CubeRoot。
- 已有 `cuberoot` 登记时保留原配置，包括维护者的 `https://dev.cuberoot.me`；已有 Mac `devsite` 时调用其 `add` 子命令，不替换它。已有 Windows devsite 时复用匹配的启动器登记。遇到未登记的同名命令、其他仓库目录或不匹配的启动器时停止，不覆盖原配置。
- 配置沿用 `~/.config/devsite/projects.json`；新启动器位于 `~/.local/share/devsite/devsite.ts`。Mac 命令在 `~/.local/bin`，安装器为默认 zsh 追加相应 PATH；其他 shell 自行把此目录加入 PATH。Windows 命令在 `%APPDATA%\npm`，若未在 PATH，按安装输出通过 Windows「环境变量 → 用户变量 → Path」添加并重开终端。安装器不修改系统 PATH 或执行策略。
- 注册的启动入口为 `node core/scripts/local-dev.mts`（实际绝对路径由安装器记录），默认先停止本 checkout 的旧开发会话、清理 Next 开发缓存，再复用既有资源生成器和 Turbo 启动新服务（Mac 用 `turbo run` 和下述源码监听自动重建依赖，其他平台用 `turbo watch`），终端持续显示日志。无法核实归属的端口进程保留并报错。已有独立隧道的设备通过 `--url` 指定预览网址；完成 SSH 接入的设备通过 `--preview 设备标识` 复用同一启动入口。
- Node 或仓库移动后需维护登记；新增其他项目继续用 `devsite add 名称 目录 网址 -- 启动命令`，启动命令负责打开就绪网页。当前 TS 版支持 `add/list/run`；已有维护者版命令保持原样。
- 本地前端默认代理线上 API，不是隔离测试库；写入操作按负责人安排执行。无需分发管理员密钥、数据库密码或现有 FRP 令牌。
- 本轮不配置 DNS、HTTPS、隧道或登录自启；跨设备预览按 [开发预览接入](dev-preview-onboarding.md) 单独办理。

需要人工核对 Windows devsite 时的登记范本：在 `core/` 中，把以下目录和 Node 路径换成目标电脑实际路径，使用现有工具登记；不要覆盖原启动器。

```text
devsite add cuberoot "C:/实际项目目录/core" http://127.0.0.1:3000/zh -- "C:/实际Node目录/node.exe" "C:/实际项目目录/core/scripts/local-dev.mts"
```

### 独立员工工作台

在 macOS 或 Linux 安装 PostgreSQL 16（macOS 可用 `brew install postgresql@16`），运行 `cuberoot workspace`，或在 `core/` 运行 `pnpm dev:workspace`。启动后从浏览器或 Dev App 的「本地」打开 [员工工作台](http://127.0.0.1:3040/zh/admin/team?section=hub)。首次启动创建空白业务数据库和两个本机账号：管理员 `owner@workspace.test`、员工 `employee@workspace.test`。每个账号的初始随机密码只写入本机仓库根目录、Git 忽略的 `.password.md`。

网页在 3040，API 在 3041，均监听 IPv4 回环地址。PostgreSQL 通过当前系统用户的私有 Unix socket 连接。项目、消息和文档保存在 `.local-data/employee-workspace/`，退出后仍可继续使用。Ctrl+C 结束这一组本机服务。

验证 HTML 分享时，在隔离工作台发布测试页，仅生成本站链接。MiraFans 隔离站可在其仓库根目录使用 Node 24 运行 `SHARE_LOCAL_MIRA_WEB=http://127.0.0.1:4300 pnpm dev:demo`，打开 `http://127.0.0.1:4300/admin/share-pages`。两个站点分别验证本站链接可打开、替换保留原地址、撤下返回 404。保留分享路径并换成另一站的域名，应返回 404。

### 使用本地数据库

运行 `cuberoot local` 会启动本机 PostgreSQL 和视频服务，补齐 Platform、线上比赛及计时器联机所需的本地迁移和初始配置，然后启动 API 和网页。命令会先核对讲师、课程、比赛、周擂台及视频服务，再打开 `http://127.0.0.1:3000/zh`。联机 WebSocket 和视频信令都使用本机地址。Ctrl+C 停止网页和 API，Docker 容器继续运行。

命令复用已有的 CubeRoot 开发数据库基线 `127.0.0.1:5433/cuberoot_db`，Docker 容器默认名为 `pg13`。其他容器名可通过 devsite 登记的 `--db-container 容器名` 指定。维护迁移范围时更新 [本地数据库启动器](../../scripts/local/prepare-dev-db.mts) 的迁移检查，保留已存在的开发数据。

首次启动会创建本地测试机构、示范讲师和课程。账号页支持 `admin1`–`admin5`（管理员）、`teacher1`–`teacher5`（讲师）及 `user1`–`user5`（普通参赛账号），密码均为 `password`。本地账号清单保存在 `.local-data/local-dev/accounts.json`。线上支付、通知供应商和真实线上账号需要各自的独立配置。

未单独上传封面的课时用视频首帧作封面，需要带 `libwebp` 编码器的 FFmpeg。本地 API 优先使用 `DRIVE_FFMPEG_BIN_DIR` 指定的绝对目录。未指定时，依次检查仓库的 `.local-data/local-dev/bin/` 和系统 `PATH` 中的绝对目录。安装或更换后重启本地 API 即可，已有视频无需重新上传。

同一局域网的设备可用 `cuberoot local --lan` 联调。启动器默认选取本机局域网地址，也可加 `--lan-address 本机IPv4` 指定网卡。终端会显示 HTTPS 地址和两个证书下载链接。网站证书随局域网 IP 变化重新签发，使用同一个本地根证书。

在 iPhone 或 iPad 的 Safari 打开终端显示的 `.mobileconfig` 下载链接，在「设置 → 通用 → VPN 与设备管理」安装配置描述文件，再到「设置 → 通用 → 关于本机 → 证书信任设置」启用 **CubeRoot Local Development CA** 的完全信任。其他设备可下载 `.cer` 并导入受信任的根证书。完成后打开终端显示的 HTTPS 网址。证书下载端口为 3444，HTTPS 端口为 3443，视频媒体使用本机局域网的 TCP 7881 和 UDP 7882。 [Apple 的证书信任说明](https://support.apple.com/zh-cn/102390)

## Git 提交署名

- 新同事先确认 GitHub CLI 当前登录的是本人账号。运行 `pnpm setup:local` 时，若缺少姓名或邮箱无效，脚本会用当前 GitHub 用户名和隐私邮箱补齐。已有姓名和格式正常的邮箱会保留。未使用 GitHub CLI 时可按下方命令手动设置。
- 老同事更新代码后，已启用 `.githooks` 的仓库立即检查。运行 `cuberoot` 或在 `core/` 运行 `pnpm install` 也会启用钩子和仓库级 `user.useConfigOnly`，防止 Git 猜测身份。已有自定义 hooksPath 时保留并提示，请在自定义钩子中转调仓库的 pre-commit 和 pre-push，传递原参数和标准输入。
- 在 `core/` 运行 `node scripts/git-identity.mjs setup` 可单独补齐配置。手动设置时把以下示例替换为本人姓名和 [GitHub 邮箱设置](https://github.com/settings/emails) 中的已验证邮箱或完整隐私邮箱。仅影响当前仓库。

```sh
git config --local user.name "你的姓名"
git config --local user.email "你的 GitHub 提交邮箱"
git var GIT_AUTHOR_IDENT
```

提交时检查实际作者，推送分支时检查待推送提交，拒绝本机 .local 等无效地址。格式正常不代表已绑定账号。[Commit identity](../../.github/workflows/commit-identity.yml) 在分支推送和 PR 时通过 GitHub 检查新增提交的关联结果，失败会标红，不能撤回已推送的提交。

修改配置不会更改历史。如果只有最近一次尚未推送的提交需要修复，确认是本人提交且暂存区为空后运行 `git commit --amend --reset-author --no-edit`。已推送的真实邮箱可以尝试在 GitHub 添加并验证，本机 .local 地址无法绑定。不要强推共享分支。

## 多电脑同时开发

开始工作、跨电脑交接与发布按[双机开发流程](multi-machine.md)执行；新设备应用其中的仓库级 Git 配置。`git sync` 只在工作区干净时 rebase 更新，不自动提交或推送。

## 复盘提交门禁与并行任务

`pre-commit` 对复盘源码、样本和依赖锁文件等受保护输入运行完整 ground-truth 回归。没有其他复盘工作时，沿用工作区内容指纹凭证；当其他任务有未提交的复盘文件时，通过独立 index 检出本次实际暂存树到临时目录，独立执行 `pnpm install --offline --frozen-lockfile --ignore-scripts`、`build:deps` 和完整回归，验证后清理。需要本机已有对应依赖缓存；安装或验证失败仍阻止提交。快照不使用会受 `export-ignore` 影响的归档导出。

快照验证不会 stash、覆盖或代为暂存其他文件，也不复用原工作区的 `node_modules` 链接，不上传临时快照的报告。通过凭证绑定 Node、平台和暂存树；验证期间暂存树变化时拒绝提交。`git commit --only` / `-a` 使用 Git 提供的临时 index，而快照内的测试清除这些 Git 环境变量。被提交的同一个受保护文件仍不允许一部分暂存、一部分未暂存；需要先明确该文件的提交边界。

## 新增文件与包导出的自动恢复

`dev:serve` 使用 `core/scripts/next-dev.mts` 启动 Next。启动器按 workspace 依赖关系监听 Web 及共享包的源码结构和 `package.json`：源码目录内新增、删除或移动 JS/TS 模块和路由时由 Next 热更新，嵌套目录本身不触发重启。样式及其他资源路径、源码根目录、工作区顶层配置文件路径或包导出变化时，等待 700ms 安静期后合并重启自己的 Next 子进程；退出完成后只清理对应 `NEXT_DEV_DIST_DIR`（默认 `.next`）下的 `dev/`，保留生产输出。普通内容修改和编辑器原子保存仍走 Fast Refresh；`node_modules`、`dist`、隐藏缓存目录不触发重启。

这是对 Tailwind/PostCSS 缺失文件与导出解析缓存、失败编译依赖追踪不完整的开发侧恢复措施，不掩盖真正缺失的模块。文件尚未补齐时仍显示编译错误，补齐后自动重试；批量编辑可能短暂断开并重新连接开发服务。`cuberoot`、普通 `dev`、`dev:clean`、`dev:safe` 及预览入口均复用该包装器，Ctrl+C 同时关闭监听与本会话的 Next 子进程。直接运行裸 `next dev` 不包含此保护。

从 `core/` 运行 `node --test scripts/dev-preview/structure.test.ts` 验证监听边界与批量合并。Tailwind 缓存机制见 [上游 #20638](https://github.com/tailwindlabs/tailwindcss/issues/20638)。

## Next 开发清单并发写入修复

Next 16.4.6 的开发服务器在多个 `generateStaticParams` 请求同时完成时，异步读改写同一份 `prerender-manifest.json`，可能丢失路由或留下非法 JSON 尾部，进而持续返回 500。根 `[lang]` 布局的多语言静态参数使多个页面都触发该路径；仅清缓存不能预防复发。

`core/patches/next@16.4.6.patch` 回移 [Next 上游修复 #100521](https://github.com/vercel/next.js/pull/100521)，在 CJS/ESM 开发实现中连续同步读取、合并和写回，并同步初始化清单。补丁由 `core/pnpm-workspace.yaml` 和锁文件登记，正常安装依赖自动应用，不修改生产请求处理逻辑。升级 Next 时核对上游是否已包含修复，再删除旧版本补丁；不要静默跳过失败的补丁。

从 `core/` 运行 `node --test scripts/dev-preview/prerender-manifest.test.ts`，验证已安装 Next 的实际更新代码在并发下保留全部页面和语言，并以原异步实现作为失败对照。恢复现有损坏清单仍须保存证据后重启 `cuberoot`；不要在服务运行期间手工改写清单。

## Turbopack 开发缓存恢复

若 `next dev` 显示 Ready，但访问页面后持续出现 `conflicting effects for the same key`，先保存 panic 日志并停止该项目的开发服务。将 `core/packages/client/.next/dev/cache/turbopack` 改名备份，再从 `core/` 运行 `pnpm --filter @cuberoot/client dev`，让 Turbopack 重建开发缓存；使用自定义 `NEXT_DEV_DIST_DIR` 时，对应调整缓存路径。

恢复后实际请求出错页面，并重启一次确认新缓存可复用，不能只看 Ready 或 HTTP 200，还要检查终端是否继续报告 panic。若新缓存下仍复现，继续排查编译器或源码触发条件，不要反复清缓存。无需删除依赖、生产构建缓存或修改业务逻辑。

## WCA 统计用 MySQL

统计 job 使用 `wca_developer_database`。连接信息由 `MYSQL_HOST`、`MYSQL_USER`、`MYSQL_PASS`、`MYSQL_DB` 环境变量或本机 `core/jobs/stats-build/database.yml` 提供；必需表清单以 [`database.ts`](../../core/jobs/stats-build/src/core/database.ts) 的 `REQUIRED_TABLES` 为准。MySQL 服务名和 dump 所在目录随开发电脑而异，不使用旧 Windows 绝对路径。

### 导入数据库

从 `core/` 运行：

```sh
pnpm --filter @cuberoot/stats-build exec tsx src/bin/update_database.ts
```

此入口会重建配置指定的数据库；运行前核对目标是专用的本地开发实例。MySQL 服务启停按本机安装方式操作，不把旧 Windows 的 `MySQL80` 服务名当作跨平台命令。

### 维护者 Mac 的按需服务

本机使用 Homebrew `mysql@8.4`，仅监听 `127.0.0.1:3306`：

```sh
brew services run mysql@8.4
brew services stop mysql@8.4
```

`run` 不注册登录自启动。客户端目录 `/opt/homebrew/opt/mysql@8.4/bin` 已加入本机登录 shell PATH；连接配置在上述 gitignored `database.yml`，CLI 配置在本机 `~/.my.cnf`，两者权限均为 `0600`。换电脑须重新核对这些本机配置。

导入完成后，在 `core/` 运行 `pnpm --filter @cuberoot/stats-build run validate-queries` 检查 SQL。只生成某项用 `pnpm --filter @cuberoot/stats-build compute <stat_id>`，不必重算全部统计。

## 登录配置

WCA OAuth 与其他登录流程以 [账号生命周期与文档边界](../architecture/account-lifecycle.md)、现役 API 路由和环境配置为准；退役 Vite 开发端口 `5173` 与旧 Implicit Grant 说明不再作为配置依据。

## 前端开发服务器

从仓库的 `core/` 目录运行：

```sh
pnpm --filter @cuberoot/client dev
# → http://127.0.0.1:3000/
```

本地 Web 的 `/v1/*` 默认通过 Next rewrites 代理线上 API；修改业务数据时使用 `LOCAL_DOMAINS` 选择本地 API 域，步骤见 [`core/apps/api/scripts/README.md`](../../core/apps/api/scripts/README.md)。

统计数据（选手、报名、比赛、打乱统计等）默认在本地和生产都读取 `static.cuberoot.me` 已发布的快照，不要求开发者准备本地 `stats/`。Web 与共享加载器复用 `@cuberoot/shared/stats-base`；直接访问开发站点 `/stats/*` 也遵循同一来源。服务器快照仍有上游同步间隔，不等于实时报名状态。

需要预览本地生成但尚未发布的数据时，在 `core/` 启动：

```sh
NEXT_PUBLIC_STATS_SOURCE=local pnpm --filter @cuberoot/client dev
```

也可在 `core/packages/client/.env.development.local` 设置 `NEXT_PUBLIC_STATS_SOURCE=local`，不要提交此个人配置。未设置或设为 `published` 即读服务器；切换后重启开发服务并刷新页面，清除页面内存中的旧索引。启动终端显示 `[stats] source=...`。该配置只在开发环境生效，生产始终读已发布数据。使用非默认端口时通过 `PORT` 设置端口，让服务端渲染也读取同一开发服务。

本地模式严格读取仓库 `stats/`，文件缺失或读取失败会返回明确错误并在终端记录，不回退服务器；本地响应不缓存。自动化测试使用固定样本，不依赖线上最新快照。`NEXT_PUBLIC_STATIC_ORIGIN` 只控制模型、音乐等非统计资源，不再控制统计来源；`/tools/` 保持现有规则。静态资源发布边界见 `.github/workflows/sync_toolkit.yml`。

音乐开发预览默认读取 `static.cuberoot.me` 已发布的曲库清单、音频、封面和歌词，无需下载完整曲库。预览 `prepare-music.ts` 的本地产物时，设置 `MUSIC_LIBRARY_ROOT` 为生成的 `library/` 绝对路径，并保持 `NEXT_PUBLIC_STATIC_ORIGIN` 未设置；显式本地目录缺失文件时返回 404，不回退线上。历史 Windows 默认 `Z:/cuberoot-music-staging/library` 已取消。

`dev`、`dev:clean`、`dev:safe` 和 `local-dev.mts` 都通过 Turborepo Watch 启动：先按依赖顺序执行 Web 依赖的 `dev:build`，再启动 Next；共享包源码改动后自动重新构建，Next 自身负责热更新。`dev:build` 只登记需要输出 `dist` 的 TypeScript 共享包，复用各包的 `build`，不运行 WASM 建表或统计任务。新增同类编译包时，在该包添加 `dev:build` 脚本即可由 workspace 依赖图纳入。保持终端运行，Ctrl+C 同时退出监听和开发服务器。

这避免源码已更新、Node 仍读取旧 `dist` 导致的缺失导出错误；真正的源码编译错误仍须修复。已有开发进程不会自动切换到新的启动流程，下次启动生效。

## 上游同步脚本

### Solver（or18/RubiksSolverDemo）

在 `core/` 运行：

```sh
pnpm upstream:sync --only solver
```

同步 `src/` 运行时、根目录依赖、13 个 HTML 页面。模板文件在 `.sync/` 目录。

### Alg-Trainers（mihlefeld/Alg-Trainers）

```sh
pnpm upstream:sync --only algtrainers
```

同步 30 个训练器目录 + `src/` + `style/`，为每个训练器注入 `i18n.js`。

> 训练器的 `main.js` 用 `body.outerHTML` 替换 body，MutationObserver 失效。解决方案：注入 `setInterval` 轮询。

### 新同事电脑：交给 AI 安装

让能操作本机的 AI 检查现有安装，只补缺少的项目：Git、仓库根 `.node-version` 指定的 Node.js、`core/package.json` 的 `packageManager` 指定的 pnpm、OpenSSH 客户端（ssh / ssh-keygen）、项目及其 pnpm 依赖。Git 缺失时先用官方安装渠道安装，再克隆仓库；已有仓库保留本地修改。Windows 可使用 Git for Windows 和系统 OpenSSH，Mac 按需安装命令行工具。版本以仓库事实源为准，不抄手册固定值。

AI App 需具备终端和本地文件操作能力；账号登录、系统管理员确认由本人完成，不向 AI 提供密码。普通网页开发不默认安装 Docker、数据库、Rust、完整 Xcode 或 Android Studio；需要原生端/求解器等具体任务时再补。默认开发 API 连接线上。

配置后在新终端输入 `cuberoot`：启动过程和服务日志留在当前终端，服务就绪后打开网址。尚未批准开发域名时使用本地网址；开发网址申请完成后，enroll.ts 自动将同一 checkout 的登记切换为 `local-dev.mts --preview 设备标识`，由前台 runner 管理隧道。日常再次执行 `cuberoot` 会停止旧会话、清理开发缓存并重新启动；浏览器在服务就绪后打开，日志留在当前终端。显式 `cuberoot --reuse` 才只复用已有健康服务。新会话通过本机鉴权控制通道退出旧会话；旧版 Mac/Unix 服务迁移时核对进程树及 checkout。Windows 旧版无控制记录的服务须先手动关闭原终端一次，不凭 PID 强杀。

同事自助入职、交接、离职及 `.password.md` / SSH 配置见 [CubeRoot Dev 成员与权限](team-access.md)。
