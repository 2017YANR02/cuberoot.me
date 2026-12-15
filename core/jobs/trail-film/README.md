# 参赛轨迹影片渲染节点

入口在「我的空间 → 参赛轨迹影片 Pro」。[客户端](../../packages/client/components/account/TrailFilmCard.tsx)只提交空请求。账号、绑定、会员、排队与短期播放凭证统一由[API](../../apps/api/src/routes/trail_films.ts)处理。原有地球页面的免费导出独立保留。

本机使用主动拉取的单进程队列。仓库没有自动启动项，安装依赖、打开账号页、准备运行目录均不会启动节点。以下命令从 `core/` 执行。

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
| 传输 | 每次只上传 512 KiB，单请求串行，平均上限 4 MiB/s。成片限 320 MiB，API 流式校验 SHA-256、容器与时长 |

`baseline.json` 记录启动标识与换出计数。出现 `STOP` 或残留 `worker.lock` 时先人工检查压力、系统启动标识和进程组，保留现场，不能自动清锁、重置基线或重试。`last-render.json`、`last-reuse.json` 等记录最近一次对应结果，无选手姓名、账号和凭证。

同一任务重新领取时只复用同一输入、分镜、素材和编码版本下已校验的完整分段。正常交付后清掉本机工作目录。让位时保留断点，过期目录在后续空闲轮询时回收。缓存命中时直接复用服务器成片。

## 隔离验证

`node --test jobs/trail-film/resources.test.mts` 使用合成指标检查让位、内存停止和地址隔离。接口集成测试只接受仓库根目录 `.tmp/scratch/trail-service/pg` 下的专用 Unix socket、端口 55981、数据库 `trail_test` 与角色 `film_lab`。该库会重建测试表，必须是一次性空库，禁止连接业务库。测试自己创建短效密钥与存储目录。

```sh
TRAIL_TEST_SOCKET="$PWD/../.tmp/scratch/trail-service/pg" \
TRAIL_TEST_SAMPLE="$PWD/packages/client/public/videos/trail/sample-v1.mp4" \
pnpm --filter @cuberoot/server exec vitest run tests/trail_films.test.ts
```

加 `TRAIL_TEST_RENDER=1` 后会在 127.0.0.1 临时端口启动 API，使用 `--once --fixture` 与归档内的单场选手快照实际渲染。可选 `TRAIL_TEST_INTERRUPT=1` 在首段完成后中断子进程验证续算。若测试在软让位时退出，保持同一临时数据库并用 `TRAIL_TEST_RESUME=1` 恢复同一测试任务。机器持续繁忙且已有完整的中断测试成片时，可单独设置 `TRAIL_TEST_RESUME=1` 和 `TRAIL_TEST_CHECKPOINT`（同一任务的 MP4 绝对路径），省略 `TRAIL_TEST_RENDER`。这只用内存中的 Hono 请求校验文件分块、签名、下载和通知，不启动渲染节点。禁止将离线样本送到公网。

网站样片是 2004GALL01 的 49 秒完整影片压缩预览。来自同一工程的三维地球、Natural Earth 地图、WCA 成绩、CubeRootJS 分项目网格及程序配乐。仅样片与封面放在 `public/videos/trail/`。

## 将来启用的前提

需要单独授权发布、执行 [0419 迁移](../../apps/api/migrations/0419_trail_films.sql)，确认 API 共享持久私有存储 `DRIVE_STORAGE_DIR`，以及生产反代允许该路径的 PUT、Range 和分块大小。API 只取专用节点密钥的 SHA-256 小写十六进制摘要 `TRAIL_FILM_WORKER_SHA256`。未配置时拒绝新任务和领取。密钥由节点运行环境注入 `TRAIL_FILM_WORKER_KEY`，不传给子进程。线上模式显式校验 `TRAIL_FILM_API` 等于 `https://api.cuberoot.me`。`run` 和 `--once` 分别用于常驻和单次处理，均无默认启动配置。

节点每 10 秒续租。失联 90 秒后可重新领取，最多三次，主动归还不计失败。超过 24 小时的请求失效。24 小时内复用成功结果，之后由用户主动检查新成绩。播放与下载链接有效期 5 分钟，持链接者在有效期内可访问，每次请求复核原账号会员与绑定。成片保留 7 天，过期后拒绝读取。后续领取会清理过期和孤立文件。用户删除账号后任务级联删除，旧链接随即失效。
