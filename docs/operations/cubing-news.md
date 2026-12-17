# 魔方资讯采集

API 的 `GET /v1/news/discoveries` 只读最近 30 天的公开结果。页面刷新、Google 搜索链接和 Facebook 群入口均不会调用付费服务。原有体育报道、SpeedSolving、Speedcubing.org、WCA 等独立更新。

## 运行方式

在 `core/apps/api` 下运行，使用 Node 24。先检查配置，检查命令只显示状态，不联网。

```sh
node --env-file-if-exists=.env --import tsx scripts/news-worker.ts --check
```

开通 [CleverSee](https://aisearch.aliyun.com/api-keys) 会产生后付费义务。由账号所有者完成开通后，创建专用密钥。本地密钥只放在 Git 忽略的仓库根目录 `.password.md`，键名为 `CUBEROOT_NEWS_IQS_API_KEY` 和 `CUBEROOT_NEWS_GEMINI_API_KEY`，每行按 KEY=value 写入。千问复用现有的 SITE_ASSISTANT_API_KEY 和 SITE_ASSISTANT_BASE_URL。不要将密钥传给浏览器端应用。生产环境只读注入的环境变量，API 和采集进程须设置同一个绝对路径 CUBING_NEWS_DATA_DIR，挂载在同一台机器的持久磁盘上，按目录备份 SQLite 和 WAL。切勿以临时盘或多台机器的独立副本运行。

确认计费并获准启动后，用下面命令启动采集进程。常驻时由进程管理器负责重启。改为 `--once` 仅运行当前时段。停止进程即可停止新增请求。每次启动先检查当前北京时间时段，以后在 0、4、8、12、16、20 点运行。网络失败、重启或并发时不重试同一时段，下一时段自动继续。按输出的 searches、attempts、saved、errors 判断运行状态。errors 非零或连续无新增时应检查上游权限、额度、发布时间和域名白名单。

```sh
CUBING_NEWS_ENABLED=1 node --env-file-if-exists=.env --import tsx scripts/news-worker.ts --watch
```

## 计费和来源

- [CleverSee](https://help.aliyun.com/zh/document_detail/3061214.html) 每时段 CNLiteBasic 与 GlobalAdvanced 各一次，每千次分别 8 元和 56 元。按 30 天估算共 11.52 元。
- [千问](https://help.aliyun.com/zh/model-studio/qwen3-8-flash) 对已筛选的标题和搜索摘要生成中文短讯。每日最多 20 次，按每次 3000 输入和 500 输出 token 估算，每 30 天 2.25 元。保留来源链接，未读取整篇文章，成绩以官方确认为准。
- 采集和编辑工具在同一数据库按北京时间自然月预留费用，估算达到 30 元后停止新增调用，超时也占用预算。费用基于配置单价预估，不能限制云账号其他调用或抵消价格与汇率变动。切勿通过清库重置额度。

## Gemini 编辑试稿

仅供位于[支持地区](https://ai.google.dev/gemini-api/docs/available-regions)的成年编辑使用。遵守 [API 条款](https://ai.google.dev/gemini-api/terms)。免费服务输入输出可能用于训练，勿提交个人信息或非公开材料。不连到公开页面，不自动发布。获得允许后，使用 `CUBING_NEWS_EDITOR_ALLOWED=1 node --import tsx scripts/news-worker.ts --editor`，从标准输入读取仅含 title、snippet 的 JSON。仅向终端输出试稿。每天最多 20 次。按[付费文本价格](https://ai.google.dev/gemini-api/docs/pricing#gemini-3.1-flash-lite)和每美元 8 元预留 0.012 元/次，免费层也计算预留。未启用 Google 搜索工具。
