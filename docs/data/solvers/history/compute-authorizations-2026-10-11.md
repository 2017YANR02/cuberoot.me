# 本地计算历史单项授权与引擎切换记录（2026-10 至 2026-11）

状态：`HISTORICAL`。原记录于 `docs/contributing/compute.md`，归档以区分现行规则与已消费/已替代的历史授权。历史授权不可作为新任务授权复用；当前规则以 [compute.md](../../../contributing/compute.md) 为准。

## 2026-11-10 单项受监控授权记录（已消费/已过期）

- **三阶新增 PDB 建表与验收（2026-11-10）**：维护者在已有监控约定上明确要求“然后呢 你把该做的都做了，可以建表”。允许本轮 Pair / PseudoPair 联合表、F2LEO 紧排表、标准阶段对称联合表通过统一 `table_generator --only rust --table <精确表名>` 受监控顺序生成，并做固定样本正确性与性能对照。入口为 `solver/scripts/run_stage_tables.mts`，每个已审查 job 固定源码/构件/输入、表目标及内存预算，绑定 `.local-data/stage-pdb-build-20261110/` 下独立凭据，不复用此前已消费的 EO/阶段对照。继续固定 boot `1794194703` / Swapouts `336`，启动要求预算加 2.5 GiB、运行至少 2 GiB 保守余量，新增换出/异常压力/超限即停，不自动重试或重设基线；长期生成必须有按层断点。只生成尚缺且验收通过的新表，保留既有表、程序及结果。此项不包括 SQ1、Egg/Nissy H11 或 CubeRoot Opt11 建表、其他研究及发布；监控不等于系统禁止换出。

- **三阶阶段优化后续对照（2026-11-10）**：维护者在同意本轮监控方式后继续明确要求“别的地方还有什么三阶分阶段求解器可以优化 你多派几个agent去调查 然后测试 优化好”。本轮新 scope `three-stage-optimization-20261110` 仅允许 `benchmark_stage_candidates.mts --run` 顺序对照 std、pseudo、pseudo_pair、pseudo_f2leo 原版/候选各 100 条、18 线程、各一轮、不预热。复用现有表，单进程预算不超过 28 GiB，启动额外 2.5 GiB，运行至少 2 GiB 保守余量；固定原 boot `1794194703` / Swapouts `336`，共用既有统计监控和历史停止记录，10 分钟总时限，触线停止、不自动重试。源码、程序、语料和表元数据绑定于 `.local-data/three-stage-optimization-20261110/`，独立一次性消费记录，不续用已消费的 EO 授权。范围不包括新建表、SQ1、91.4 GiB 表运行或发布；监控不代表系统禁止 swap。

  首轮已正常完成，8 份 100 条输出全部一致，Swapouts 336→336；pseudo_pair 缓存候选未提速，不晋升。按同一“测试、优化好”的要求，仅追加真正不同的 `pseudo-pair-single-conjugate` 每节点候选：`benchmark_stage_candidates.mts --run-pseudo-pair-conjugate`，独立 `.local-data/pseudo-pair-conjugate-20261110/` 一次性凭据。仅新候选 100 条一轮，复用首轮已完成的原版结果，不重跑原版或缓存版；RSS 不超过 7 GiB，其余 boot、Swapouts、停止保护和禁止自动重试不变。首轮入口源码及所有证据已冻结，旧凭据不续期。

- **EO 多槽位对照单项授权（2026-11-10）**：维护者明确回复“允许本次受监控对照（推荐）”，允许 `solver/scripts/benchmark_eo_stages.mts --run` 在本机顺序执行已冻结的原版与候选各 100 条、18 线程、每版一轮、不预热。仅复用既有 43,157,566,416 字节 EO 表，进程树 RSS 上限 47,452,533,712 字节，启动至少 50,136,888,272 字节可回收内存，运行保守余量至少 2 GiB。使用现有统计监控与历史停止记录，固定 boot `1794194703` / Swapouts `336`；新增换出、异常压力、超限或 10 分钟时限即停止，不自动重试或重设基线。授权与构件、语料、代码摘要位于 `.local-data/eo-stages-128g-20261110/`，启动排他写入 `used.json`，失败不续期。此项不授权建表、SQ1、其他 H11 研究或发布，也不代表系统禁止 swap。

- **本轮 MBP 完整统计授权（2026-11-10，已于 2026-11-12 00:00 UTC 失效）**：维护者明确批准本轮 `pnpm stats:scramble` 全流程（三阶阶段、日常 Egg、puzzles/SQ1 及计算成功后的发布）使用已有资源监控。仅经 `ssh mbp` 在已同步、干净且固定提交的 checkout 执行正式入口。启动前核对表、已有进程、历史保护记录及资源预算；全程固定 boot/Swapouts 基线，压力异常、RSS 超限或保守余量低于 2 GiB 即停止，保留断点，不自动重试或重设基线。复用现有表，不授权建表或其他 H11 研究，也不代表系统禁止 swap。Hook 仅接受本轮精确 SSH 命令及 `.local-data/stats-mbp-20261110/authorization.json` 中的已审查提交；执行前以排他写入 `used.json` 消耗授权，失败也不续期。未使用授权于 2026-11-12 00:00 UTC 失效；此期限只限制启动，不终止已启动的受监控任务。不得删除或重建消费记录来重试。

  本轮环境修复记录：首次尝试 `1794334301951-53299-48578525-8d7e-4c0e-bf00-47ef2d109a07` 在 `build-analyzers` 的 `spawn cargo ENOENT` 处结束，未启动分析器或求解。监控正常退出，峰值 RSS 约 77 MiB，boot `1794194703`、Swapouts `336` 前后一致，没有保护停止。原始凭据和证据保留。为完成同一次已授权计算，补入现有 `~/.cargo/bin` 后允许一次人工复核的环境修复凭据 `startup-repair-authorization.json`，绑定原 `used.json` 的 SHA256 和修复后的提交，消费到独立 `startup-repair-used.json`。SSH 命令在启动前再次检查 Cargo 和原始 boot/Swapouts；两者变化就拒绝，不重设基线。此项不适用于资源保护停止、已开始的计算失败或后续自动重试。

## 2026-10-17 日常统计切换正式 Opt10（已被 2026-11-10 Egg 规则取代，仅显式选择旧 Opt10 时适用）

维护者明确要求将日常 333 整解统计切到正式 CubeRoot Opt10（32G 档）。此条取代此前日常必须使用 Nissy H10 的约定；不授权重建大表。`solve_h10.mts` 保留兼容文件名，默认 `H10_ENGINE=opt10`（现行默认已于 2026-11-10 切至 Egg Solver），显式使用旧 Opt10 时使用 `opt10-release.mts verify` 核验的正式制品及 `.local-data/cubeopt-reverse/opt10-generated-v2/cuberoot-opt10.dat`（31,130,911,744 字节），不能与旧 H10 表互换。`H10_ENGINE=c|rust` 保留显式旧后端，须自行具备旧表。

统计专用 `scramble-stats-opt10-session` 经过原 guard，共享正式制品历史资源审查、独占锁、换出/压力/RSS/2 GiB 余量保护；不使用 ZBLL 的基线重审或到期例外，不重设已有基线。单进程、单批次 worker、默认最多 16 个搜索线程，全语料期间只加载一次表，已有 `out.0.csv` 按 ID 续算，逐行落盘。

### 2026-10-17 日常 Opt10 统计启动规则更新

维护者同意取消历史换出计数锁定、保留运行保护，并要求开始续跑。仅 `scramble-stats-opt10-session`：每次用户主动启动时核验正式制品、当前压力、可用内存和独占锁，以当前 boot/Swapouts 建立本轮固定基线；历史非零计数或旧停止记录不再永久阻止新任务。运行中不得更新基线，新增换出、异常压力、RSS 超限或余量不足仍立即停止，不自动重启。每轮基线、资源采样及停止证据单独保存在 `.local-data/scramble-stats-opt10/runs/<timestamp>-<pid>/`，保留全部旧记录及求解结果。此条取代此前日常统计对 48/80 的逐次批准要求，不扩大到其他研究或建表任务。
