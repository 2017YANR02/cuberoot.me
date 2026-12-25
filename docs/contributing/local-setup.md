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

## 多方法复盘的公共动作重建

智能魔方复盘在基础分析返回后，用公式库辅助纠正已明确识别的 OLL / PLL（含 EPLL）行；只读取对应 case 的候选，失败或每个公式集加载超过 2.5 秒时保留原谱子。匹配双方均剥离两端 U 调整与观察转体，输出保留原复盘的边界动作，不引入库公式的 AUF。对于藏在中层、双层组合中的 AUF，枚举前后 U 调整并以原动作的完整变换反推；这些调整不计入主体匹配分数，且最终整行仍须完全等效。仅在文字重合或局部等效覆盖达到 60%、领先次选至少 8 个百分点，且角、棱及中心位置的完整变换完全一致时替换。候选可绕 y 换算执行方向；不可解析、候选歧义或只有阶段相同而变换不同均不替换。公式括号与废步分组独立保存，不简化 `R3`、`R2'` 等手法写法。

纠正通过相同中间局面建立等效段，保留原动作和时间映射供追溯；一对多、多对一的段内动画均分原段时间，不宣称恢复了逐手测量时间。两端仅由 U 调整组成的废步组仍属于 AUF，匹配时剥离，输出原样保留动作、括号与时间映射。主体内的废步优先作为实际执行证据匹配；仅在其为恒等变换且能找到严格对应的插入局面时暂时移出匹配并原样接回，找不到则保留原行。回放、复制和步骤列表共同使用纠正结果，HTM、STM 与用时统计继续来自原记录。回归见 `recon-library-correction.test.ts`（含用户 PLL-Y 与 R3 手法样例）、`recon-library-worker.test.ts`。

回放单步动画以引擎正常时长 500ms 为上限，动作间隔更短时缩短动画，两者均随倍速缩放。观察和停表前的空闲时间保留在播放时钟中，以静止等待呈现，不拉长前一步转动。

回放关闭陀螺仪时，三维引擎执行「原始打乱 + 观察朝向 + 重建动作」，以重建手势为单步单位，中层、双层与纯转体直接进入动作序列，不再叠加核心姿态；开启时沿用原始编码器动作与录制姿态。重建动作通过 `moveRanges` 映射回原始动作区间，合并手势内部的时间轴跳转落到手势之前；切换回放模式保留播放时间。区间允许可交换对面动作换序，以完整且无重复的覆盖判断有效性；缺少完整区间映射时暂用原始动作，离散转体使用显示坐标系的 WCA 四元数，不使用检测器的身体坐标系四元数。回归见 `recon-playback-track.test.ts`。

回放时间轴和动作列表跟随当前方法：Roux 使用 FB / SB / CMLL / LSE，ZZ 使用 EOLine / 左块 / 右块 / 顶层。阶段标识与配色分离，沿用阶段顺序配色；未完成尾段归入当前阶段，完成后的收尾归入末阶段，点击跳转和高亮使用重建后的原始动作区间。组件回归见 `timer-full-reconstruct-shared.test.ts`。

Roux、ZZ 整把使用同一个方法坐标系，以最早完成第一阶段的方向选取，录制姿态优先打破平局；无姿态且存在同样早的多个方向时采用固定枚举顺序，不宣称恢复唯一真实持握。ZZ 后续块判据同时要求该坐标系下的 EOLine 和棱定向。打乱时已完成的阶段记为跳过。阶段统计使用谱子的手势边界与 STM，避免中层、双层拆分导致表格和回放归属不同。

实时与完成态共用方法选择，本机通过 `cuberoot.reconstruction.method` 保存偏好，不改写原始成绩。Roux、ZZ 的近期阶段均值从同项目、当前成绩之前的最近 12 条非 DNF 动作记录重建，每阶段至少 5 个完成样本才显示；后台逐条复用分析 Worker，切换报告或方法时取消。派生阶段缓存使用 `cuberoot.reconstruction.stage-cache.v1`，最多 100 条且序列化不超过约 2 MB；方法、项目、打乱、动作、用时、姿态或设备模型变化即失效，缓存丢失可重算，不代替成绩存储或云同步。回归见 `recon-method-history.test.ts`。

CFOP、Roux、ZZ 的分步文字统一经过 `buildReconText`，共享中层、双层、转体、废步分组与原始动作区间。方法只提供阶段边界；边界落在同一物理手势内部时顺延到手势末尾，废步跨行时分别闭合括号，纯转体保留时间但不占编码器动作索引。复制文本与点击回放使用同一重建结果。

Roux、ZZ 仍沿用现有阶段粒度，不新增 CMLL/ZBLL case 或参考解法分析；CFOP 的早期 Z 转体抑制和 Cross AUF 边界规则不应用于它们。不同方法、语言的异步分析缓存隔离，CFOP 手工文字覆盖不套用到其他方法。验证包括 `recon-method-gestures`、`recon-wide-timing`、`recon-waste-coll`、`reconstruct-worker` 测试及复盘 ground-truth 门禁。

## 新增文件与包导出的自动恢复

`dev:serve` 使用 `core/scripts/next-dev.mts` 启动 Next。启动器按 workspace 依赖关系监听 Web 及共享包的源码结构和 `package.json`：新增、删除或移动源码文件、修改包导出时，等待 700ms 安静期后合并重启自己的 Next 子进程；退出完成后只清理对应 `NEXT_DEV_DIST_DIR`（默认 `.next`）下的 `dev/`，保留生产输出。普通内容修改和编辑器原子保存仍走 Fast Refresh；`node_modules`、`dist`、隐藏缓存目录不触发重启。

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

## Web Timer 布局

Web 与 App 的蓝牙按钮下挂共享智能魔方面板，未连接、连接中、MAC 输入和已连接态沿用同一面板。已连接态只保留设备名、电量、重置和断开；「重置魔方」同时校准可用的陀螺仪并重置软件/设备状态。括号备注只从展示名称移除，不修改设备标识。复盘的陀螺仪开关与速度控件同行；分段动作及末尾标签使用行内排版，避免选中文字复制时把标签拆成独立行。

三阶「内容」菜单复用 App 的 `TIMER_333_TRAINING_GROUPS`（CFOP、ZB、桥式）分类；Web 独有的其他公式和专项工具保留各自子菜单。分类只组织入口，不改变打乱生成器、成绩分组及公式训练/识别路由。

主计时区至少填满可用视口，打乱与计时数字作为紧凑整体居中。桌面右侧历史、统计及复盘面板独立滚动，不参与主计时区的内容高度计算。打乱沿用共享组件按序列长度缩小字号并完整换行，不设内部滚动条或裁切；极长打乱、低矮视口下，主内容仍可自然撑高页面以保留可读性。

## 智能魔方复盘验证

回放时间轴支持鼠标和触摸拖动，拖动会暂停并按时间定位；方向键逐步定位，Home/End 跳到首尾。回放魔方复用 `SimCubeView` 的锁定转层视角拖动，按住时临时预览，松开、取消或丢失指针捕获后恢复原观看角度；不改写回放动作、陀螺仪姿态或播放进度。

实时解法及魔方下方的当前阶段文本允许选择和长按复制；计时运行期间 Ctrl/Cmd+C 及修饰键本身保留浏览器默认行为，不作为普通按键停表。

废步显示按最终分段边界分别识别，跨越十字、F2L 各对或后续阶段的回退不组成同一废步组；阶段内的回退与过转仍保留括号标记。原始动作与整把统计口径不变。

智能魔方十字记号切换与公开复盘共用 `ReconCrossToggle` 和 `buildNormalizedSolution`，仅变更展示及复制文本。标准化后的十字点击从该阶段起点播放，不把重排后的单层动作误映射到原始时间戳。CFOP case 标签通过共享 `recon/comment-links` 与公式目录的真实 case slug 匹配，确认具体 case 后提供公式详情链接；Web 在新标签页打开本地化公式页面，保留原计时页及蓝牙连接，切回后可继续训练；App 通过宿主打开外部页面，保留训练界面。

实时步骤与停表后的复盘通过本次尝试 ID 显式交接，立即沿用最近已识别的步骤；末段尚未识别时在后台补齐。交接只接受相同打乱、视角及动作/时间戳前缀，成绩内容后续变更不复用旧快照。完全相同的文字分析输入独立缓存，不因最终参考解法评分开启而重算。参考解法在 Worker 中异步计算，默认收起，其加载或错误状态只在展开后显示，不阻挡已识别步骤。对应回归为 `tests/reconstruct-worker.test.ts` 和 `tests/timer-full-reconstruct-shared.test.ts`。

CFOP 步骤文本保留冗余动作并用括号标记：`U' U' U'` 显示为 `(U' U' U')`，`U U'` 显示为 `(U U')`，普通半转 `U U` 仍合并为 `U2`。括号与回放动作索引分离，复制文本保留括号；净效果非零的冗余段只增加展示标记，不把整段时间计入原有净零废步评分。末层执行前 EO 已完成、执行后只剩 EPLL 时标注 `COLL`，执行前 EO 未完成则标注 `OLL(CP)`。对应回归为 `tests/recon-waste-coll.test.ts`。

智能魔方设置的「打乱剩最后一步时自动重置朝向」默认开启：Solo 在实际打乱进度完成倒数第二步时，每次打乱校准一次实况朝向与下一次复盘参照，最后一步完成不会覆盖已采集的参照。应在该时刻按当前训练朝向握好魔方；专项默认朝向也计入起手握持。没有可用姿态样本或未触发自动校准时，在打乱匹配完成时采集参照。手动重置陀螺仪也会更新未开始的复盘参照，已开始录制的基准不变。此功能不改变双人或联网对战流程。

第一手起表时记录实际握持。观察阶段展示参照与起手净朝向对应的最短 `x/y/z` 组合；后续面转按当前握持命名，转体持续更新坐标。

姿态仍存于 `Solve.gyro` 字符串。v2 沿用原有二进制布局，保存打乱参照下、已折算品牌基的魔方姿态；v1 历史录像保留原有读取逻辑，不能补回未记录的打乱结束参照。没有可用参照的录制仍走 v1。离散播放包括中层带动的核心运动，连续播放直接使用 v2 姿态，避免二次换基。

v2 双层转动按陀螺仪落格与编码器面转相差不超过 120ms 匹配，允许两种上报顺序。例如 `L + x → r`、`D + y → u`、`B + z → f`，六个面均覆盖正转、逆转与有向半转。方向和转量必须匹配，中间不能夹着其他面转；一手编码器动作只匹配一次，已确认中层优先。合并只影响复盘显示，原始动作与姿态保留。对应回归为 `tests/recon-wide-timing.test.ts`。

v2 转体按角度立即换格，不要求保持时间。新朝向须进入 35° 容差：单轴前进约 55° 时换格，回摆至约 35° 才退回，边界之间保留已确认朝向。未采到的姿态无法补回。连续同向四分之一转在没有面转穿插时合并显示为半转；双层半转同时匹配编码器与核心的两次四分之一转，原始姿态保留供回放。稀疏采样跨过复合朝向时以最短转体组合保持终态，不推断未采到的实际路径。旧 v1 录像沿用 120ms 保持与仅在无常规事件时启用的 45° / 500ms 宽松补识别。双层动作的 120ms 配对窗口独立于朝向判定。

相关改动从 `core/` 执行 `pnpm --filter @cuberoot/shared build`、`pnpm --filter @cuberoot/client exec vitest run tests/recon-inspection-frame.test.ts tests/gyro_track.test.ts tests/smart-cube-attempt-producer.test.ts`，并执行强制门禁 `pnpm --filter @cuberoot/client test:recon-ground-truth`。真机复验覆盖普通计时、`z2` 专项、观察中往返转体、起手后连续不同轴转体，以及连续/离散播放切换。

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

<a id="team-access"></a>
## CubeRoot Dev 成员与权限

### 自助入职

1. 维护者在 CubeRoot Dev 的「成员与权限」验证网站身份，确认申请人使用本人的 GitHub 账号且与审批账号不同，再在「入职」填工作邮箱，选择申请人的 Windows 或 Mac，点「生成文件」。生成或重新生成成功后，文件会保存到本机「下载」并自动复制。在微信私聊按 ⌘V，核对文件和收件人后发送。剪贴板被覆盖时点「复制文件」，无需重新生成。文件夹按钮可在访达中显示文件。邮箱用于绑定申请，不发送邮件，不上传入职包。另行核对 SHA-256。已入职请沿用原邮箱、英文账号和 GitHub 账号。同一项目和邮箱重新生成后，旧申请立即失效。文件最多有效 48 小时。中断后重新生成，重新申请、核对、审批和交接。下次打开工具时清理过期申请。作废时一并清理维护者「下载」中未改动的原文件，已转发的副本由接收人自行删除。已生效的权限和绑定保留。
2. 请先在[账号页面](https://cuberoot.me/zh/account)核对个人账号与已验证邮箱，未注册时再注册，姓名须与网站显示名一致。同事核对来源和 SHA-256 后直接运行，无需解压。Windows 右键点击 `.ps1`，选「使用 PowerShell 运行」。Mac 双击 `.command`。传输后若文件缺少执行权限，可在终端输入 `zsh` 和一个空格，拖入文件并回车。若系统安全策略阻止运行，请联系维护者，不要关闭系统保护。用本人 GitHub 登录，核对姓名和英文账号，Windows 点「申请入职」。首次使用时设置保护本机密钥的 SSH 密码，已有密钥则输入原密码。只私发自动复制的 `DEV1.` 申请码，另行核对 GitHub 账号与公钥指纹。
3. 维护者在生成文件的 Mac 上勾选权限，点「粘贴申请码并开通」。工具自动验签并核对所选项，核对通过后直接进入 Mac 身份验证。核实本人、GitHub 账号、公钥指纹和授权范围后再通过验证。取消验证不授权。遇到未核实的项目，先核实或取消勾选，再点「重试开通」。签名只能证明持有对应密钥。免密 sudo 可控制整机，只给获准管理该主机的人。私下交接一次性信息。
4. 获批后在原窗口继续，Windows 点「获批后继续」，Mac 按回车。已有仓库写权限时直接继续。有邀请时核对账号和仓库，输入 y 接受。Windows 优先沿用命令行代理。GitHub 网站和 API 使用同一个本机 HTTP 系统代理时，工具会为本次 GitHub 请求自动设置代理。GitHub 查询断线时请保留窗口，检查网络或切换节点，文件有效期内自动重连。接受邀请只提交一次，回执丢失时重新核实写权限。工具先找已有仓库。找不到时，粘贴本机文件夹路径或按回车选目录。电脑上没有代码才输入 `d` 下载。核实写权限后，工具自动准备项目指定的 pnpm、安装依赖并登记开发命令。保留已有的 pnpm，版本不符时用独立副本完成安装。Mac 检查 CubeRoot Dev.app，Windows 只安装开发命令。已有仓库有改动、来源或版本不符时保留现场。确认主机指纹后输入 `yes` 可配置并验证个人 SSH。脚本检查 Git 忽略和文件权限后把个人索引追加到仓库根目录 `.password.md`，按下方「同事首次交接与 AI 查找连接信息」补齐未登记信息。用完删除入职包。
5. RAM 首次改密和 MFA 由本人完成。未勾选 GitHub 且本人无仓库权限时，不能自动拉取和安装。

**中断后从头申请**。关闭窗口或执行失败后，重新生成同项目、同邮箱的文件，旧码随重新生成失效。授权开始时即核销本次申请，部分失败也不能重放。离线文件无法通知另一台电脑已退出。旧文件和旧申请码不再使用。新申请仍逐项核实真实权限，禁止因关窗自动撤权。清空重测时先按已确认的人员和项目回收本次权限，核实各服务无残余访问，保留审计和原有数据，解除本次测试账号占用，再从生成文件开始。

**已有仓库**。自动检查登记目录、默认位置和常见开发目录。手动选择时请提供包含 `.git` 的项目文件夹，远程终端直接粘贴本机完整路径。来源不符可在原窗口重选，取消选目录会回到提问，输入 `q` 退出。仅输入 `d` 后才会下载到 `~/Developer/cuberoot.me` 或备用空目录。所有路径都要核对 GitHub 来源和仓库根目录。保留原目录、origin 和已有启动命令。仓库有改动或版本不同就跳过安装。

旧版已签发的链接仍由阿里云和 Vercel 的主域下载规则处理，均禁止缓存。新版入职无需该入口。

- 阿里云在 ops/nginx/www.cuberoot.me.conf 内直连 devsite-kits.socket。保留 ops/nginx/next.cuberoot.me.conf 上的直连入口，供 Vercel 回源和旧链接使用。两个入口都关闭下载访问日志。
- Vercel 项目 cuberoot-me 的 “CubeRoot invitation ZIP downloads” 规则仅将主域匹配的 ZIP 请求内部转发到 next.cuberoot.me 的同一路径。规则独立于 Git 部署，不要重定向或回源到主域。
- 修改任一路由后，用同一个短期测试包分别指定两条 DNS 线路验证 HTTPS，要求下载内容一致、到期后均返回 404。链接等同下载凭证，请勿转发或粘贴到日志、文档、工单中。

新老同事共用一个申请入口，沿用原显示名与 SSH 英文账号。工具逐项识别已有权限和待接受邀请。确认时复核状态，登记可核实的已有身份，只补齐明确缺项。历史 RAM 或 SSH 无法确认归属时跳过，离职另查。已有环境齐全时跳过拉取和安装，不重置本地改动。

### 交接与离职

全程私发两次。先发入职文件，收到申请码并办理后，点窗口底部「复制全部交接信息」，一次私发编号步骤、登录入口和本次生成的一次性凭据。复制后不限时。请先私发给本人，再关闭窗口或核对激活。离开交接页时，仅清除剪贴板中仍保留的本次交接信息。「交接详情」显示将要复制的原文。每个勾选项都有编号，已有账号保留原密码，待核实项先跳过。不要把交接内容写入文件或发给 AI，AI 只接收单独的说明。

**同事离职**。维护者在对应 Dev 应用的「成员与权限」验证网站身份，选择「离职」，填原姓名、英文账号、GitHub 用户名和工作邮箱，无需再次索要公钥。默认核对四项，逐项确认预览后点「验证并回收权限」。系统验证通过后才开始回收。核对失败或预览变化时重新检查，部分完成时仅补办未确认项。取消勾选的服务不会处理，不能视为完成离职。

只处理本机可核对的项目身份。撤销本仓库协作或邀请、停用已登记的专用 RAM 用户控制台登录和活跃 AccessKey、解绑本实例策略、停用个人 SSH 登录和免密 sudo 并尝试结束个人会话，保留主目录。已开始回收的项目权限不能自动恢复。旧账号、共享身份、其他云授权、单独分配的第三方权限与残留管理会话须另行复核。交接文件、项目和部署密钥，轮换对方可能掌握的共享凭据；不能靠撤权收回已克隆的代码。

本站仅撤销匹配的普通管理员，保留个人网站账号和 WCA 超级管理员。

「成员与权限」独立运行，窗口空闲时自动载入已安装的新版。编辑或交接期间保留当前窗口。主工作台监测本机仓库的构建输入，后台准备新版，回到前台并空闲时自动重开并恢复页面。工作台托管的服务运行期间推迟切换。也可从应用菜单选择「重新启动」，先核对停止提示。

**同事收到交接信息后**，先核对项目为 `cuberoot.me`。RAM 初始密码只用于首次登录，立即改密并绑定 MFA。邀请码由本人激活，均不要转发给 AI。若自助程序尚未配置 SSH，将交接中的 SSH 配置合并到本人配置文件，确认 `IdentityFile` 指向自己的 `~/.ssh/id_ed25519_cuberoot`。用 `ssh-keygen -lf ~/.ssh/id_ed25519_cuberoot.pub` 查看个人公钥指纹，用 `ssh -G cuberoot` 核对实际主机、用户名和密钥路径。首次连接单独比对服务器指纹，再验证个人账号。请 AI 按本节「同事首次交接与 AI 查找连接信息」新建或合并本机 `.password.md`。其中只记账号、入口、路径、指纹与已办或待办状态。

「成员与权限」先显示本站管理员验证。登录名按项目自动填入，显示「使用已保存的密码」时直接点「验证并继续」。验证通过后才显示同事资料和权限选项。即使只开通 GitHub 或 SSH，也须先验证。核对和开通时都会重新检查管理员权限。

需要更换本机记录时，保留同一登录名并输入新密码，勾选「网站验证通过后记住密码」。只有本站管理员验证成功才更新，取消勾选仅在本次使用。修改登录名后须手动输入密码，不会覆盖维护者记录。此操作不修改线上密码。

默认包括本站仓库协作、单实例 RAM、个人 SSH 免密 sudo 和网站管理员。sudo 等同整机控制，须按人授权并确认机器及其可读取的凭据只属于本站。保留 WCA 超级管理员。按需取消各项，未办项单独记下。交接初始密码和连接信息后再关闭，确认同事已接受邀请、绑定 MFA、从本人设备登录正确的主机与网站。失败时核对已成功项，使用相同身份仅补办缺项。仅本地记录可识别此前经本工具开通的账号，旧账号另行核实。

本站配置与网站接口在 `core/scripts/team-onboarding/`。共用表单和维护者工具来自 App Foundation 的 `tools/desktop-workspace/` 与 `tools/team-onboarding/README.md`。普通开发机安装应用不会获得维护者配置。

### 同事首次交接与 AI 查找连接信息

- 入职中断后一律从头办理。管理员在本项目 Dev.app 用原邮箱重新生成文件，本人用新文件申请并签名，管理员重新验签、逐项核对、审批和交接，本人再完成仓库、SSH 和激活验证。不要补发旧文件、沿用旧申请码、从中间步骤恢复或替本人提交。已开通的权限要逐项核查。要求清空重测时，按明确授权回收本次权限、复核并释放原登录名，再由管理员重新发起。保留原有代码、私钥、业务数据和审计记录。
- 新老同事统一走「自助入职」，使用原账号资料。工具自动核对已有权限和开发环境，保留原仓库、授权和密钥。仅补明确缺项，不接管归属不明的历史账号。
- 收到 cuberoot.me 自助入职包时，按[自助入职](#team-access)先核对来源和项目。只复用来源核对通过的本项目仓库。旧目录不符时保留原目录和启动命令，使用独立目录。申请码只私发给维护者，AI 不代办登录、授权或激活。入职包已写入的个人段先核对再补缺项。
- 收到 cuberoot.me 入职资料时，按[成员与权限](#team-access)办理。在同事本人电脑、本站仓库根目录执行 `git check-ignore -v -- .password.md` 并确认 `git ls-files -- .password.md` 无输出。确认已忽略且未跟踪后，若缺失就新建 **`.password.md`**（有前导点），仅本人可读写（Mac 为 0600，Windows 限本人 ACL）。先设权限再写内容。遇到链接、被跟踪或权限异常先停止写入。已有文件只合并本人交接段，保留其他内容。不要创建 `password.md` 或复制维护者的文件。
- 在 `## cuberoot.me 个人入职` 下记录本人的 GitHub 用户名、工作邮箱、网站登录名、RAM 登录入口与用户名、SSH 别名 `cuberoot`、主机、个人用户、私钥路径 `~/.ssh/id_ed25519_cuberoot`、公钥指纹和单独核实的服务器指纹。只写实际收到或确认的字段。临时密码、邀请码、验证码、私钥原文及口令不写入。按需更新变更与待办，勿将内容提交、同步、打印或粘贴进聊天。
- SSH 配置合入本人 `~/.ssh/config`（Windows 为 `%USERPROFILE%\.ssh\config`），先检查同名项，不覆盖其他项目。私钥由本人在本机生成并保留在 `.ssh`，只向维护者私发含公钥的签名申请码。后续 AI 仅按任务读取本站个人段必要字段，连接用 `ssh cuberoot`，由 OpenSSH 使用私钥。不得读取私钥正文、跨项目借用身份或跳过主机指纹核对。缺少授权请联系维护者。
