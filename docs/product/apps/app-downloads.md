# 下载页与安装包分发

状态：`REFERENCE`。下载页源码入口为 `core/packages/client/app/[lang]/download/`，中文 `/zh/download`，英文 `/download`；首页顶部入口位于设置和会员之间，对所有用户显示，无需登录。

## 渠道与安装包

- 页面复用 `/icons/icon-512.png` 的现有 App 图标；Google Play 入口使用本地托管的官方中英文徽章，素材来源见 `core/packages/client/public/badges/README.md`。
- `core/packages/client/lib/app-downloads.ts` 集中维护官网分发链接。Google Play 指向公开的 `me.cuberoot.app` 商品页。
- 下载页读取 `https://static.cuberoot.me/downloads/android/latest.json` 的版本、不可变 APK 地址；首屏和网络失败回退到同源 `latest.apk`。两者均禁止缓存，分别由服务端原子替换，APK 就绪后才更新版本清单。页面保留独立点击统计。
- macOS 在 Mac App Store 之外提供通用 DMG 或 ZIP。官网读取 `https://static.cuberoot.me/downloads/macos/latest.json`，仅展示已公证且版本、文件名、大小与哈希格式有效的官网包。开发站优先读 Git 忽略的 `core/packages/client/public/downloads/macos/`。商店版本和官网版本独立。下载统计沿用官网 Mac 渠道 `dmg`，合计两种格式。
- 官网包使用 `me.cuberoot.desktop` 和 Developer ID，DMG 需要签名并提供指向 `/Applications` 的快捷方式。ZIP 使用 `ditto -c -k --keepParent --sequesterRsrc` 打包已签名、已附公证票据的 `CubeRoot Direct.app`，再将 ZIP 送交 Apple 公证。两种格式均须验证 Apple 公证结果，并对挂载或解压后的 App 验证签名、票据和 Gatekeeper。保留安装包、清单及校验记录于 `.local-data/releases/macos/<版本>-<构建号>/`。部署 Nginx 后先分发 `CubeRoot-<版本>-universal.dmg` 或 `CubeRoot-<版本>-universal.zip` 到静态服务器 `/www/wwwroot/toolkit/downloads/macos/`，核对公网 SHA-256、大小及 Range，再原子切换 `latest.json`。清单字段为 `platform=macos`、`arch=universal`、`version`、`build`、`notarized=true`、`url`、`size`、`sha256`、`commit`。推送源码不会上传安装包。
- Windows 提供安装版和免安装 EXE 两个入口，读取同源 `/downloads/windows/latest.json`；尚无有效清单时禁用，不回退到本机旧包。iOS 与 macOS 链接到各自的中国区 Apple 商店页面。官网从 Apple 的 iOS Lookup 和 Mac 商品页分别读取公开版本，成功结果可缓存一小时；读取失败的平台只显示商店入口。鸿蒙正式上架后再启用公开下载。官网 APK 版本仅对应直发渠道。
- 官网 APK 使用维护者长期正式上传密钥，不能覆盖 Google Play 不同签名的安装版。页面明确提示 Play 用户继续通过 Play 更新，避免卸载丢失本地记录；本轮没有连接真机，未完成安装/升级及真实业务验收。不得把 debug、unsigned 或 CI 临时签名包用于官网分发。
- 将验证后的包上传到受控 HTTPS 静态存储，使用带版本号的不可变地址；确认响应、文件大小、SHA-256、续传和国内访问后再切换最新版本指针。安装包不提交源码 Git，不经业务 API 转发。静态文件位于服务器 `/www/wwwroot/toolkit/downloads/android/`，由 `ops/nginx/static.cuberoot.me.conf` 提供附件下载与单段 Range；nginx 配置仍通过 `deploy_nginx.yml` 发布。
- 发布新包先完成文件校验，再切换链接；撤回时改回已验证旧版或置 `null`，不覆盖同名版本文件。

## 手动一键 Android 发布

### 管理员官网发布（Android / Windows）

正式入口为 `/admin/releases`（中文 `/zh/admin/releases`）及手动 `app_release.yml`；下载页顶部的管理员版本管理图标指向该后台页面，并替换该页设置图标。普通 push 继续由 `test.yml` 检查和构建，不发布下载包。`pnpm android:release` 现为同一个 `app_release.yml` 的跨平台命令行入口，不再读取 Mac 签名材料，也不再存在第二个官网发布协调器。

旧 `android_release.yml` 已退役删除；历史 Actions 记录仅供追溯，不再作为发布入口。保留现有 `app_release.yml` 的身份与运行序号，不通过删除重建工作流重置版本计数。

`app_release.yml` 固定已审核 main 提交，签名使用环境 `app-release`，上传使用 `app-release-publish`。两个环境都必须仅允许 main 部署；如配置每次人工审批，网页任务会等待审批，不能宣称无人值守一键发布。授权的管理员发布无需额外审批时不设置 required reviewers。工作流的 `run_number=N` 是正式发布序号，版本为 `1.floor(N/1000).(N%1000)`，Android versionCode 为 `1000000+N`；首次为 `1.0.1 / 1000001`。失败允许跳号，重试同一 run 保持版本；不要删除并重建该工作流以重置序号。发布端拒绝降级及同版本内容替换。Windows 两份 EXE 共用同一版本，全部公网哈希校验通过后才原子替换清单。

环境 secrets（不写源码、不输出日志；签名与上传分别存放）：

- `app-release`：`ANDROID_KEYSTORE_BASE64`：现有正式 JKS 的 Base64；必须对应 `ANDROID_RELEASE_CERTIFICATE`，不得新建替代密钥。
- `ANDROID_STORE_PASSWORD`、`ANDROID_KEY_PASSWORD`、`ANDROID_KEY_ALIAS`：该 JKS 的密码与别名。
- `app-release-publish`：`APP_RELEASE_SSH_KEY`、`APP_RELEASE_SSH_HOST`（`user@host`）、`APP_RELEASE_KNOWN_HOSTS`：静态站发布 SSH 凭据及预先核验的主机公钥，不在运行时无验证接受新主机密钥。

`app-release-publish` 另存 `PLAY_SERVICE_ACCOUNT_JSON`，只在显式选择 Play 轨道的提交步骤使用。

API 配置 `APP_RELEASE_GITHUB_TOKEN`：限定 `2017YANR02/cuberoot.me`、Contents read / Actions write 的 fine-grained token，仅留在 API 服务器环境，不传给网页。`GET/POST /v1/admin/app-releases` 使用现有 Bearer 登录与 `requireAdmin`，不接受通用 X-Admin-Key。GET 返回 main 提交、最近任务与待确认请求；POST 只接受 UUID、main 的精确 SHA、android/windows/both 和更新说明。main 已变化返回 409，需刷新后重新确认。没有 token 时管理页显示未配置，不假装已发包。

请求回执默认保存在 API 主机持久目录 `/root/core-api/data/app-release-requests.json`，可用 `APP_RELEASE_STATE_PATH` 指定同一共享持久卷；PG advisory transaction lock 协调同机多进程。没有数据库 schema 变更。部署不可清除此文件；如果未来多机运行 API，必须共用该文件或迁入事务存储。网络超时保留 unknown 状态，先根据请求 UUID 在 Actions 核对是否启动，不自动重发。若人工确认 GitHub 从未接收，维护者在持有同一 advisory lock 的维护窗口将该条回执标记 rejected 后才可新建发布，不能以超时为理由直接删除回执。completed 回执永久保留以支持幂等，历史任务从 GitHub 列表淘汰后不会再次阻塞。

这是对原「私钥仅留 Mac」流程的明确变更：维护者已授权将正式签名凭据配置到受保护 CI 环境。2026-10-30 已创建两个仅允许 main 的受保护环境，并配置正式 Android 签名、专用上传账号与 Play 服务账号 secrets。API 已配置仅限本仓库的 Actions 读写 / Contents 只读 token，有效期至 2027-01-28；轮换只需更新服务器 `APP_RELEASE_GITHUB_TOKEN` 并 reload API，不依赖原 Mac。构建任务不挂载受保护环境、不获得生产凭据，仅生成 unsigned staging。独立签名任务不安装依赖、不运行 Gradle，临时解码密钥后用 apksigner/jarsigner 签名并核对既有正式证书；退出删除临时密钥。官网发布任务只获取专用无 sudo 部署用户的 SSH 凭据，Play 提交任务只获取服务账号。Tauri updater 尚未启用，应用内更新入口下载新版供用户安装。

Windows 官网 Authenticode 使用构建机当前用户证书库中可用的组织代码签名身份。设置环境变量 `WINDOWS_CERTIFICATE_THUMBPRINT` 后，从 `core/` 运行 `pnpm --filter @cuberoot/desktop tauri:build --bundles nsis`，Tauri 用 SHA-256 签署程序和安装包并添加 RFC 3161 时间戳。正式工作流从同名仓库变量读取指纹，配置后逐个验证两个 EXE 的签名有效性、证书指纹及时间戳才生成分发清单。指纹仅用于选中签名身份，运行器还须能调用对应私钥；当前托管运行器尚未配备 Windows 正式签名身份，未配置时沿用未签名构建。SmartScreen 还会评估下载信誉。[微软 SmartScreen 说明](https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/smartscreen-reputation)

发布任务分别保留 Android/Windows 制品 30 天。官网不可变文件保留在静态服务器；Windows 使用 `/downloads/windows/latest.json`，包含安装版、免安装 EXE 的 URL、大小和 SHA-256。免安装 EXE 需要现有 WebView2，数据仍使用应用数据目录，不承诺移动 EXE 即携带数据。发布前需验证干净 Windows 上安装/启动、登录回跳、覆盖更新与成绩保留；构建通过不替代这些验收。

每个平台独立切换清单，另一平台失败不回退已成功的平台。失败可重跑失败 job，完整重跑已发布 run 会因不可变制品保护而拒绝不同内容。撤回官网入口只能阻止后续下载；已安装用户需要以更高版本发布修正版，不能强制降级。

### 命令行入口（macOS / Windows / Linux）

在安装并登录 GitHub CLI（`gh`）的电脑上，从仓库 `core/` 运行：

- `pnpm android:release`：发布官网 Android APK。
- `pnpm android:release --platform windows`：发布 Windows 安装版和免安装 EXE。
- `pnpm android:release --platform both --notes "更新说明"`：同一提交发布两个平台；省略 `--notes` 时采用 main 最新提交标题。
- `pnpm android:release --play production`（或 `internal`）：显式增加 Play AAB 构建和所选轨道提交。
- 加 `--only-play`：仅 Play，不切换官网；要求 Android 平台与明确的 `--play`。
- 加 `--build-only`：只在 CI 构建并保留签名制品，不发布官网或提交 Play。
- `pnpm android:release --help`：只显示帮助，不访问 GitHub、构建或发布。

命令读取 GitHub main 的精确 SHA，手动触发并跟踪同一个受保护的 `app_release.yml`，不打包本地未提交内容。签名、验证和上传全部在 CI 执行；本机只需要 Node/pnpm 与有仓库 workflow dispatch 权限的 gh 登录，不再需要 Android SDK、JDK、keystore、macOS 钥匙串或服务器 SSH 配置。关闭终端不会终止已触发的 CI。分发失败会以非零状态退出；请求结果不确定时显示 UUID 和 Actions 地址，不自动重发。

`--play`、`--only-play`、`--build-only` 映射到同一个 workflow 的 `play_track`、`only_play`、`build_only` 输入；默认不提交 Play。`--resume` 在联系 GitHub 前明确拒绝，不再发布本机历史制品；失败后打开原 Actions run 重跑失败 job。Play 的审核和正式公开状态必须单独确认。

维护者 Mac 2026-10-14 创建的「发布 Android」快捷指令是个人历史配置，启动文件传入 `--play production` 时继续表示官网 + Play 正式轨道，但实际工作已全部迁到 CI。仓库改动不会自动更新该本机快捷指令；任何已保存的脚本副本都不能绕过统一的版本号与官网发布流程。

App「我的」页由宿主提供原生版本和渠道：direct 检查官网清单、提示新版并打开下载，给出允许浏览器安装/覆盖升级说明；play 只打开 Google Play。iOS/桌面/鸿蒙不提供 Android 更新入口。不会静默安装；1004 没有检查更新功能，必须先手动下载安装新包。Google Play API提交成功仍须另查审核与公开可用状态。

## 官网 Android 0.1.0 (1004) 发布记录

- 构建源码 `5cb2a4b970`，保留其他任务本地改动，Mobile/shared/app-ui/timer-ui 无未提交业务修改。shared build、Mobile typecheck、49 项测试、Web build 与 Android sync 通过。
- JDK 21 Release 包，`me.cuberoot.app`，versionCode `1004`，minSdk 26、targetSdk 36、不可调试；18 项权限与 CI 白名单一致，16 KB ZIP 对齐和 APK v2/v3 签名验证通过。
- APK：`CubeRoot-0.1.0-1004.apk`，12,145,509 字节。SHA-256：`759c2796bd88d79bcd29740a3abf7dfeda8292babf61d279ddfc3ea433eac67b`。
- 签名证书 SHA-256：`fe511914cc90c6f31af71d0d4f86015a3a289a598fb1298845e7b5396e492ee2`，与历史正式上传证书一致。密钥与密码保留本机受保护目录及 macOS 钥匙串，不进入仓库、日志或服务器。
- 文件经暂存上传与 SHA-256 校验后原子放置，远端哈希与本地一致。版本文件禁止覆盖；下次发布必须使用新版本号/地址。
- 静态配置部署 `38351160024` 成功；公网完整下载及国内服务器 HTTPS 下载的 SHA-256 均一致，响应 200、APK MIME、附件头及长度正确；Range `1024-2047` 返回 206，内容与原包对应片段一致。下载页中英文 6 项定向测试和 client typecheck 通过。
- 官网分发不代表 Play 商店版本已更新，也不代表真机安装、覆盖升级或业务功能已验收。

## 基础统计

管理员在「产品使用分析 → App 下载」查看 `/zh/admin/product-analytics?tab=downloads`。读接口 `GET /v1/admin/downloads?v=2` 与录入接口 `PUT /v1/admin/downloads/store` 均要求管理员登录，响应为 private, no-store。需同时发布 API 和 Web。商店后台、官网文件传输与入口点击分开统计，不能相加。

- Apple 和 Google Play 自动汇总。其他渠道可录入截止日和非负整数，同日更正替换原值。旧手动快照保留在 API 持久目录 `/root/core-api/data/download-stores/`（`APP_DOWNLOAD_STORE_DIR`），仅在自动报表缺失或截止日更早时显示。无数据时显示「—」。
- 官网按 UTC 显示最近 7、14、30 天内可读的实际日期，首尾日期可能不完整。按轮转日期合并活动日志与 `/var/lib/cuberoot-log-archive` 的副本。只读 PM2 的 `core-api-out.log` 与静态站 `static.cuberoot.me.log`，仅返回聚合结果。手动刷新可复用一分钟内的计算。若没有相应日志显示「—」。
- 完整传输要求 GET、HTTP 200 和发送字节数等于对应安装包大小。Android 的 latest.apk 同时匹配保留的历史 APK 大小。206 分段请求独立计数，不拼接。更新、脚本与重复请求可能计入，无法据此推断实际安装人数。扫码自动跳转不算手动点击。

`POST /v1/downloads/events` 接收 `{ "channel": "ios" | "macos" | "dmg" | "play" | "apk" | "windows-installer" | "windows-portable", "language": "en" | "zh" }`，返回 `204`。上限 256 字节、每个来源 IP 每分钟 30 次，非法字段返回 `400`，超限返回 `429`。IP 仅用于现有进程内限流，不进入本事件日志。

点击普通链接时独立发送 `keepalive` 请求，不等待统计响应、不带账号凭据；统计故障不阻断商店跳转或文件下载。禁用按钮不记录事件。暂不记录页面浏览、访客 ID、完整 URL、Referer、User-Agent 或安装数据。

后端复用 `diagnosticLog` 输出 JSON 行：`event=download_click`、服务端时间、进程 PID、平台、渠道、语言。沿用 API 的 PM2 标准输出日志，不新增数据表或常驻统计服务。日志保留周期取决于运行环境轮转策略，此功能不承诺永久保留；已有日志可跨进程重启汇总。

先从部署进程的标准输出日志取得所需期间的原始 JSON 行文件，再从 `core/` 执行以下 PowerShell 命令（文件名示例，替换为实际导出的文件）：

```powershell
Get-Content -LiteralPath C:\logs\core-api-out.log | pnpm --filter @cuberoot/server exec tsx scripts/summarize-downloads.ts
```

脚本流式读取标准输入，忽略非下载日志，输出按 UTC 自然日、渠道、语言汇总的 TSV：`date_utc / channel / language / clicks`。输入应使用无 PM2 终端前缀的原始日志；多个轮转日志不能重复导入相同记录。

计数仅代表后端收到的点击事件，重复点击会累加；离线、拦截、限流可能漏计，公开接口也不能杜绝伪造。因此不是独立用户数、完成下载数、安装数或精确转化率。实际文件流量与传输错误在启用托管后看静态服务/CDN 日志，商店安装数据看商店后台。

### 小程序访问

API 服务启动后读取已有的微信和抖音小程序配置，每小时检查是否有新报表。北京时间中午后取前一日数据，失败保留旧报表并重试。只保存最新的日期、累计用户、当日新增、访问用户和打开次数到 `APP_DOWNLOAD_STORE_DIR` 下的 `mini-*.json`。微信使用稳定令牌的非强制刷新模式读取访问趋势和概况。抖音按[行为分析](https://developer.open-douyin.com/docs/resource/zh-CN/mini-app/develop/server/operation/data-analysis/user-analysis/behavior-analysis-datav3)日期行取值，公司应用和原版分别展示。小程序使用数据独立于下载和安装，不能跨应用去重。

### 商店每日同步

`.github/workflows/store_downloads.yml` 计划在每天 12:17 UTC（北京时间 20:17）从 main 执行。两个商店分别运行，失败时保留上次数据，次日重试。可通过 Actions 的 Store download reports 手动重跑，不需要重新录入数字。GitHub 调度可能延迟，[公开仓库连续 60 天无活动会停用定时工作流](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows)。Admin 超过 48 小时没有收到运行记录时提示检查任务。任务成功但数据日期落后超过 3 天（Apple）或 8 天（Play）时单独提示报表滞后。

1. 在仅允许 main 的 `app-release-publish` 环境配置以下报表专用 secrets。沿用上文三个 SSH secrets，保持主机指纹校验。不要填写浏览器 cookie，也不复用 Play 发布账号。
2. Apple 由管理员为 App 6816632957 一次性开启 [Analytics Reports](https://developer.apple.com/documentation/appstoreconnectapi/downloading-analytics-reports)。先确认现有请求，缺少时运行 `asc analytics request --app 6816632957 --access-type ONGOING --reuse-existing` 和 `asc analytics request --app 6816632957 --access-type ONE_TIME_SNAPSHOT --reuse-existing`。日常只读使用 Sales and Reports 团队密钥，在环境配置 `ASC_REPORTS_ISSUER_ID`、`ASC_REPORTS_KEY_ID`、`ASC_REPORTS_PRIVATE_KEY`（完整 PEM）。首次生成通常需要 1–2 天。持续请求停用时重新开通，若历史丢失或中断过长导致无法覆盖，请申请新的历史快照。
3. Google Play 配置 `PLAY_REPORTS_SERVICE_ACCOUNT_JSON`，使用拥有全局「查看应用信息」权限的专用服务账号。只申请 Storage 只读范围。按 [Google 月报说明](https://support.google.com/googleplay/android-developer/answer/6135870?hl=en)，日数据可能延迟 3–7 天。
4. 发布工作流、API 和 Web 后运行一次，检查两个任务和 Admin 的截止日期、来源与上次成功时间。初次对账按两个商店各自报表的同一截止日核对。次日确认自动触发及时间推进，报表未变时累计值应保持不变。

Apple 读取 [App Store Downloads Standard](https://developer.apple.com/documentation/analytics-reports/app-download) 的 DAILY 实例，按事件日期汇总 First-time Download，iPhone 与 iPad 合计，Mac 单列。[同一实例多分片相加，后发实例整日替换](https://developer.apple.com/documentation/analytics-reports/data-completeness-corrections)。首次要求历史覆盖 2026-11 上架月。Play 从 2026-10 首个月开始每天重读 me.cuberoot.app 的 installs overview，按日期累加 Daily User Installs。不能使用样本中恒为零的 Total User Installs 或当前活跃设备数。

仅将日汇总与状态经 SSH 原子替换到 API 同机 `/home/app-release/.local/share/cuberoot-downloads/{apple,play}.json`。目录 0700，文件 0600，API 通过 `APP_DOWNLOAD_SYNC_DIR` 可指定读取目录。原始报表、链接、令牌均不写入该目录。若迁移主机，需要同步保存这个目录，确保定时任务写入位置和 API 读取位置一致。

## 本地验证与发布边界

从 `core/` 执行：

```powershell
pnpm --filter @cuberoot/server exec vitest run tests/downloads.test.ts
pnpm --filter @cuberoot/client exec vitest run tests/app-downloads.test.ts tests/page-metadata-coverage.test.ts tests/site-material-guard.test.ts
pnpm --filter @cuberoot/client typecheck
pnpm --filter @cuberoot/server typecheck
```

修改需要分别发布 Web 和 API；仅本地修改不会使线上收集接口生效。常规 Web 开发代理默认指向线上 API，新接口部署前可能返回 404，页面下载行为仍独立可用。上线前核对中英页面、窄屏导航、深浅主题与 APK 实际状态。浏览器自动化仅在所有者要求时进行。

## 2026-10-30 官网发布链路 CI 验收

- 官网正式发布 [41161533876](https://github.com/2017YANR02/cuberoot.me/actions/runs/41161533876) 成功：固定源码 `891a4c4424e669c5d2982966e656cecc74dcd9a8`，Android APK 与 Windows x64 安装版/免安装版均为 `1.0.1 / 1000001`。编译、Android 正式签名、分发全部在 GitHub runner/静态服务器执行，Mac 只完成首次凭据迁移和触发。
- 两平台编译成功后，首次上传被专用部署账号缺少 Node 阻断，旧清单保持不变。已为该账号配置独立 Node 24.14.0（`~/bin/node`，非交互 SSH 的 PATH 可见），第二次 attempt 只重跑失败发布 job，复用原签名制品后成功。新部署服务器也必须为专用账号配置 Node 24+、flock、下载目录写权限及已核验 SSH host key；不能依赖 root 的 nvm PATH。
- 三个公网不可变文件均完整 GET 200，大小及 SHA-256 与清单一致；Range bytes=1024-2047 均返回 206/1024 字节，附件头和 MIME 正确。Android 15,989,094 字节，Windows installer 11,443,113 字节，portable 22,521,344 字节。
- Play 独立 [build-only run 41162189074](https://github.com/2017YANR02/cuberoot.me/actions/runs/41162189074) 成功：`1.0.2 / 1000002` AAB 在云端生成，以既有上传证书签名，验证包名、版本、完整签名和固定证书指纹；未上传 Play、未送审，不消耗官网最新指针。Play 服务账号的正式提交权限和商店审核仍不得从本次 build-only 推断已通过。
- 官网管理员版本管理页已读到真实 Actions 状态；下载页顶部版本管理图标替换设置图标，移除原文字按钮。Web 自有服务器与 Vercel 均部署成功，线上确认版本信息、三项下载链接及图标跳转。
- 发布契约 16 项、下载页定向 4 项、client typecheck 与 Knip 检查通过；首次常规 CI 的 gh 外部命令登记问题已修复。Windows 按维护者选择保持未签名，本轮未验证 Android/Windows 实机安装、覆盖升级或业务功能，不把云端发布成功记作设备验收。

数帧页的「离线桌面版」进入本站下载页的 `#frame-count-desktop` 区块。Windows x64 ZIP 使用最后一次已发布的固定版本，地址集中在 `FRAME_COUNT_WINDOWS_ZIP`。新版本获准发布后更新该常量。

数帧 Mac 版为 Apple 芯片的 macOS 12+ DMG。两机在 `.local-data/releases/frame-count/3.68.1/` 保留安装包；本地下载页通过 `client/public/downloads/frame-count/` 提供同一文件。公开分发前完成 Developer ID 签名、公证及静态托管，核验后将 `NEXT_PUBLIC_FRAME_COUNT_MAC_DMG_URL` 指向已发布的不可变地址。当前本地测试版为 ad hoc 签名。
