# 参赛轨迹影片渲染节点

入口在「我的空间 → 参赛轨迹影片 Pro」。[客户端](../../packages/client/components/account/TrailFilmCard.tsx)只提交空请求。账号、绑定、会员、排队与短期播放凭证统一由[API](../../apps/api/src/routes/trail_films.ts)处理。原有地球页面的免费导出独立保留。

Mac mini 主动拉取单进程队列，通过一条出站 WSS 连接提供私有影片。首次安装时显式注册用户级 LaunchAgent。普通安装依赖、检出 Git 和打开账号页都不会注册服务。以下命令从 `core/` 执行。

## 准备与本机控制

1. 使用 Apple Silicon Mac、Node 24 及 Homebrew 的 FFmpeg 和 FFprobe。需要 Metal 和 VideoToolbox 硬件编码。拒绝静默切换到软件编码。
2. 复用仓库根目录 `.local-data/trail-records/` 内的 `经纬-分项目纪录版工程.zip` 和 `制作工程/build/` 下已验证的 `venv/bin/python`、`optic.dylib`。这些是节点本地依赖，单独检出 Git 无法渲染。换机时需补齐归档、按归档内 `film-requirements.txt` 重建 Python 3.12 环境，并用归档的 `Light.swift` 为目标机编译动态库。
3. `node jobs/trail-film/worker.mts prepare` 校验固定归档摘要，在 `.local-data/trail-worker/` 内生成独立副本，应用 [engine.patch](engine.patch)。原工程、手工成片和其他任务目录保持原样。补丁仅增加选手核对、缓存判断、进度输出、独立目录和每帧节流。
4. `node jobs/trail-film/worker.mts status` 报告锁、暂停状态和当前机器负载。`pause` 停止领取任务，正在渲染时只终止本节点创建的进程组并归还任务。`resume` 只解除人工暂停，不启动进程，不清除保护停止。可通过 SIGTERM 有序退出。

## 资源边界

| 项目 | 限制 |
| --- | --- |
| 排队 | 全站最多 30 个活动任务，每账号至多 1 个。数据库唯一约束与文件锁各限制 1 个渲染任务 |
| 接单 | 连续两次检查均要求其他进程 CPU 低于整机 40%，GPU 低于 50%，空闲加非活跃内存至少 16 GiB，磁盘至少 16 GiB |
| 运行 | 后台调度，限制数值库与视频滤镜线程。渲染最多每秒 24 帧，成片 1080p60。单任务最长 20 分钟 |
| 让位 | 每 900 ms 采样。其他进程占整机 CPU 达 60%、GPU 达 78% 或本任务占用达 2.2 个 CPU 核，连续三次即归队。磁盘低于 10 GiB 立即归队。常驻模式等待两分钟再检查 |
| 保护停止 | 节点与渲染进程组 RSS 合计达到 3 GiB，可用内存低于 8 GiB，压力异常，启动标识或 Swapouts 变化时立即停止。运行中读不到资源指标也停。采样保护不能保证硬件隔离或禁止内核换出 |
| 私有成片 | `.local-data/trail-worker/media/` 权限 0700，文件权限 0600。总量 6 GiB，单片 320 MiB，接单前预留一整片。满额或可用磁盘不足 16 GiB 时暂停新任务，保留已有影片 |
| 传输 | 播放和下载共用两路并发及 4 MiB/s 媒体上行预算。每块最多 256 KiB，API 每路最多预取六块，按需转发，不写代理缓存或临时文件。两路同时播放可能缓冲 |
| 留存 | 自最后生成或成功检查成绩起 7 天。播放不续期。API 与 Mini 都拒绝过期读取，节点在线时每 10 分钟及服务启动时回收过期成片。关机期间到期的文件下次启动清理 |

`baseline.json` 记录启动标识与换出计数。出现 `STOP` 或残留 `worker.lock` 时先人工检查压力、系统启动标识和进程组，保留现场，不能自动清锁、重置基线或重试。`last-render.json`、`last-reuse.json` 等记录最近一次对应结果，无选手姓名、账号和凭证。

同一任务重新领取时只复用同一输入、分镜、素材和编码版本下已校验的完整分段。正常交付后清掉本机工作目录。让位时保留断点，过期目录在后续空闲轮询时回收。缓存命中时直接复用 Mini 上的成片。6 GiB 仅为成片额度，临时分段与引擎另占空间，受上述磁盘余量保护。

## 隔离验证

`node --test jobs/trail-film/resources.test.mts` 使用合成指标检查让位、内存停止和地址隔离。接口集成测试只接受仓库根目录 `.tmp/scratch/trail-service/pg` 下的专用 Unix socket、端口 55981、数据库 `trail_test` 与角色 `film_lab`。该库会重建测试表，必须是一次性空库，禁止连接业务库。测试自己创建短效密钥与存储目录。

```sh
TRAIL_TEST_SOCKET="$PWD/../.tmp/scratch/trail-service/pg" \
TRAIL_TEST_SAMPLE="$PWD/packages/client/public/videos/trail/sample-v1.mp4" \
pnpm --filter @cuberoot/server exec vitest run tests/trail_films.test.ts
```

加 `TRAIL_TEST_MINI_MOVIE` 指向带有同目录 `metrics.json` 的单场离线样片时，在回环端口验证真实 WebSocket、私有存储、Range、限速、整片校验和过期清理。该模式不启动渲染或访问生产。

加 `TRAIL_TEST_RENDER=1` 后会在 127.0.0.1 临时端口启动 API，使用 `--once --fixture` 与归档内的单场选手快照实际渲染。可选 `TRAIL_TEST_INTERRUPT=1` 在首段完成后中断子进程验证续算。若测试在软让位时退出，保持同一临时数据库并用 `TRAIL_TEST_RESUME=1` 恢复同一测试任务。机器持续繁忙且已有完整的中断测试成片时，可单独设置 `TRAIL_TEST_RESUME=1` 和 `TRAIL_TEST_CHECKPOINT`（同一任务的 MP4 绝对路径），省略 `TRAIL_TEST_RENDER`。这只用内存中的 Hono 请求校验文件分块、签名、下载和通知，不启动渲染节点。禁止将离线样本送到公网。

网站样片是 2004GALL01 的 49 秒完整影片压缩预览。来自同一工程的三维地球、Natural Earth 地图、WCA 成绩、CubeRootJS 分项目网格及程序配乐。仅样片与封面放在 `public/videos/trail/`。

## 正式站启用与停用

1. 节点专用的 32 字节随机密钥以 64 位小写十六进制写入仓库根目录 Git 忽略的 `.password.md`，独占一行 `TRAIL_FILM_WORKER_KEY=…`，文件权限 0600。API 主机 `/root/core-api/.env` 配置 `TRAIL_FILM_STORAGE=mini` 和 `TRAIL_FILM_WORKER_SHA256`，只保存密钥文本的 SHA-256 小写十六进制摘要。密钥不进入启动项、命令行、子进程、URL 或 Git。
2. 先准备引擎，再在已登录的 Mini 用户下用 `node jobs/trail-film/worker.mts check-service` 核对依赖和凭据。仅首次安装执行 `pnpm --filter @cuberoot/trail-film setup:service`。它从本地 HEAD 提取已提交的节点文件到 `.local-data/trail-worker/service-<提交号>/`，注册 `~/Library/LaunchAgents/me.cuberoot.trail-film.plist`。日常开发不会改变这份代码。如需升级，先暂停并等渲染退出，卸载旧启动项并备份原 plist，确认没有旧进程和锁后再安装。
3. 该用户登录时启动，空闲退出后每 60 秒重试。未部署时只对 `https://api.cuberoot.me/v1/trail-films/availability` 做公开检查。推送 main 后，现有工作流部署网页、[反代](../../../ops/nginx/www.cuberoot.me.conf)及 API，并在 API 重载前执行 [0420 迁移](../../apps/api/migrations/0420_trail_films.sql)。返回 `mode=mini` 后节点才申请一次性连接凭证。WSS 建立且收到心跳后，`available=true` 才展示正常入口。通知深链仍可打开查看离线提示。
4. 正式 API 使用单个进程持有该连接，扩展多进程前需要共享中继状态。节点不监听入站端口，断开后停止接单和播放，不回退写入云盘。`TRAIL_FILM_STORAGE=api` 仅供独立的原有分块上传路径，隔离测试显式选择它。`--once` 和 `run` 使用显式的 `TRAIL_FILM_API` 和 `TRAIL_FILM_WORKER_KEY` 环境变量，仅 `service` 使用 Mini 私有存储。
5. 用 `launchctl print "gui/$(id -u)/me.cuberoot.trail-film"` 和 `.local-data/trail-worker/service-status.json` 查看状态。`waiting-deploy` 表示等待新版 API，`connected` 表示最近一次连接成功。以正式站在线检查和 `worker.mts status` 为准。`pause` 保留已完成影片的读取。需要彻底停机时先暂停，待任务归还后用 `launchctl bootout "gui/$(id -u)/me.cuberoot.trail-film"` 卸载当前会话服务，移走并备份 plist 可阻止下次登录自动启动。重启、压力或换出保护停止后先人工检查，不自动清除记录。

节点每 10 秒续租。失联 90 秒后可重新领取，最多三次，主动归还不计失败。超过 24 小时的请求失效。24 小时内复用成功结果，之后由用户主动检查新成绩。播放与下载链接有效期 5 分钟，持链接者在有效期内可访问，每次请求复核原账号会员与绑定。用户删除账号后任务级联删除，旧链接随即失效，私有成片按到期时间清除。
