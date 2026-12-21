# 助手首次转动、DNF 与响应成本修复

> 本页本地资料链接指向[文件索引](../../../data/artifacts/history/local-evidence-2026.md)，可按原路径在 Mac mini 上查阅。

状态：用户随后要求按功能粒度提交，现已完成下列本地代码提交；未推送或上线。真实模型评测仍按“先保留修改，暂不再评测”的决定暂停，r7 没有完整真实模型结果。原有 127.0.0.1:3000 预览保持运行，本任务隔离 PostgreSQL 已关闭。

## 本地提交与验证

| 提交 | 范围 |
| --- | --- |
| `ded1c0f847` | 结构化知识索引、版本校验及回退 |
| `c4fc360480` | 统计目标与 DNF 分子、分母校验 |
| `2863393e32` | 私有证据记忆、来源边界及有界错误恢复 |
| `3b41a6ca01` | 规则判罚、年度排名口径及减少重复模型调用 |
| `56487dc839` | 复用共享统计函数计算用户提供的 ao5/mo3 |

提交检查通过 Git 暂存内容覆盖读取来隔离并行会话的未提交代码，未替换实际工作区源码。各代码提交的 API 类型检查通过；最终组合的 412 项 API 测试通过，4 项 PostgreSQL 集成用例因本轮未启动测试数据库而跳过。Web 索引与错误提示共 20 项测试、共享包构建和四个评测脚本的语法检查通过。迁移的独立 PostgreSQL 证据沿用此前记录，本轮没有重启数据库或付费评测。评测工具与这四份阶段报告作为独立的第六笔提交保存。

上述检查不改变后文真实模型结果的版本归属。分组提交还保留了已提交的公式卡片功能，并纳入其证据预算和重复工具收尾所需的耦合修正；其余进度展示、浏览器计时和规则追问预读由对应会话处理。

## 本地修改

- 判罚先检查用户说的动作是否为规则的触发点。仅给出首次转动时间时，开头即说明无法直接判罚，再按实际开表时间给出条件结论。复用现有规则全文页识别与条款依赖读取，确保 A3 检视条款连同 A4 开表条款进入官方证据。[WCA A3b5 / A4d](https://www.worldcubeassociation.org/regulations/#A4d)
- DNF 统计接受 `count(attempt_number)` 与已有 `count(*)`、`count(value)` 的等价表达式：公开 attempts 视图使用 `WITH ORDINALITY`，序号非空；分子、分母仍必须使用正确的状态过滤。仍拒绝 DISTINCT、窗口、不明字段和错误分母。给模型统一的 FILTER 计算示例，要求数据库返回分子、分母及比例，保留身份、项目、年份与独立语义复核。
- 读取 analysis schema 前不向模型发送完整 analysis_query 结构；只生成最终答案或修复格式时不发送工具 schemas。保留工具执行侧的原校验。
- 对已读取但未说明某项能力的页面，优先回答“资料无法确认”，避免为证明不存在而重复导航和页面检索。此项最终效果尚未完成全套复测。
- 复测暴露 ao5/mo3 混淆，且提示词修正后仍出现 `42/3 = 13.50`。最终改为：对完整、明确秒数列表和单一 ao5/mo3 计算请求，直接复用 `@cuberoot/shared/timer/stats` 的计算与舍入，绕过模型、embedding 和数据库。缺单位、FMC、附加罚秒、多问题或存储成绩查询仍走原流程。没有修改共享统计引擎，也没有为固定题目写死答案。

最终计算路径通过 17 项单元及集成检查；冻结 bundle 的原题冒烟返回 **14.00 秒，0 次外部读取，8 ms**。这是本地程序检查，不是最终真实模型全套对照。

## 最近一次完整对照：开发候选 r5

原 30 题 × 两版 × 两轮，共 120 份，全部保留并评分。按旧协议统一排除 SQL 数据覆盖不足的 C02 四份，主比较每版 58 份。控制组为上轮最终候选 r3，SHA `8271c01405edb7b8479b777989ad8a3426b14009eca32abcc5854853d6a66c32`；不混用更早版本的旧分数。

| 指标 | 控制组 r3 | 开发候选 r5 |
| --- | ---: | ---: |
| 完整通过 | 53/58（91.4%） | 54/58（93.1%） |
| 部分通过 / 失败 | 5 / 0 | 3 / 1 |
| 按 0/1/2 得分折算 | 95.7% | 95.7% |
| 完成耗时中位数 | 2.437 秒 | 2.354 秒 |
| 完成耗时 P95 | 7.945 秒 | 7.333 秒 |
| 首个答案事件中位数 | 2.412 秒 | 2.278 秒 |
| 标准化非缓存费用/问 | ¥0.04865 | ¥0.04499 |
| 计入实测缓存的每问峰谷估算 | ¥0.00307–0.00614 | ¥0.00433–0.00866 |
| 生成模型调用次数 | 92 | 89 |

中位数缩短 3.4%，P95 缩短 7.7%，标准化非缓存费用降低 7.5%；但计入缓存的估算费用增加约 41%。缓存命中未受控，不能声称实际扣款降低。3 对回答提高、53 对持平、2 对下降；完整通过数提高不代表没有质量回归。

首次转动题：控制组两轮均先直接判 +2，候选两轮均先澄清开表条件。DNF 题：候选两轮均得到 **2/245，约 0.82%**，控制组本次两轮也答对；第一轮控制组有一次额外查询改写，10.734 秒，候选一次查询，7.333 秒。年度排名和单中心盖例外两轮保持正确。

未通过项包括 S02 从文档缺失推断功能不存在，以及候选一次 ao5 错答和一次 F2L 训练指导自相矛盾。ao5 和资料缺口路径随后继续修改，因此上述数字只属于 r5，**不能作为最终 r7 的效果结论**。

## 运行、停止与费用记录

| 批次 | 完成回答 | 处理 |
| --- | ---: | --- |
| r4 | 18 | 冻结时遗漏已有全文页官方补充路径，发现后主动结束，保留原始结果及费用 |
| r5 | 120 | 完整交错双轮，评分和对比齐全；发现新回归后作为开发候选保留 |
| r6 | 17 | 可用内存降至 1.938 GiB，保护停止；原 boot 1794471060、Swapouts=0 未变化 |
| r7 | 0 | 计算路径修复后已冻结；用户明确暂不再评测，未启动 |

本轮三批共完成 **155 份回答**，记录到 **300 次供应商请求、298 份已返回用量**。已知标准化非缓存峰值费用约 **¥7.229**；计入缓存的峰谷估算 **¥0.661–1.322**。两个停止时在途请求没有返回可核对 usage，费用未知，未当成零元；总额包含排除题和开发候选，不含前一任务费用。价格已核对：[DeepSeek](https://api-docs.deepseek.com/zh-cn/quick_start/pricing/)、[阿里云 embedding](https://help.aliyun.com/en/model-studio/text-embedding-v4)。费用为用量估算，不是账单。

## 验证边界与复现入口

真实生成模型为 deepseek-flash、向量模型为 text-embedding-v4；固定题目、公开 HTTP 快照、同一 101-chunk 索引及四名选手历史。业务 HTTP 冻结、SQL 使用隔离本地 PG；速度不包含生产入口、浏览器与真实业务源网络耗时。评分由执行助手按原协议审阅，不是独立人类评测或线上流量抽样。完全相同的同题最终结果才复用已有内容评分。

最初针对性与兼容检查共 290 项通过；后续提示词改动的 53 项针对性检查、计算路径的 17 项检查及最新 API TypeScript 检查通过。未运行 Next build。工作区另有同时进行的修改，冻结候选只纳入此任务需要的变化，不能代表整个工作区都已做真实模型验收。

- [完整对照与逐题理由](../../../data/artifacts/history/local-evidence-2026.md#local-data-assistant-evaluation-20261113-r5-answers-md)、[机器汇总](../../../data/artifacts/history/local-evidence-2026.md#local-data-assistant-evaluation-20261113-r5-summary-json)
- [资源停止记录](../../../data/artifacts/history/local-evidence-2026.md#local-data-assistant-evaluation-20261113-r6-resource-stop-json)、[停止批次原文](../../../data/artifacts/history/local-evidence-2026.md#local-data-assistant-evaluation-20261113-r6-results-jsonl)
- [最终冻结版本](../../../data/artifacts/history/local-evidence-2026.md#local-data-assistant-evaluation-20261113-r7-build-manifest-json)、[候选差异](../../../data/artifacts/history/local-evidence-2026.md#local-data-assistant-evaluation-20261113-r7-implementation-patch)、[来源审计](../../../data/artifacts/history/local-evidence-2026.md#local-data-assistant-evaluation-20261113-r7-source-audit-json)
- [计算检查](../../../data/artifacts/history/local-evidence-2026.md#local-data-assistant-evaluation-20261113-r7-calculation-tests-log)、[冻结构件计算冒烟](../../../data/artifacts/history/local-evidence-2026.md#local-data-assistant-evaluation-20261113-r7-calculation-smoke-json)、[用户暂停评测记录](../../../data/artifacts/history/local-evidence-2026.md#local-data-assistant-evaluation-20261113-r7-status-json)

最终候选 SHA：`2757e75919a8646f961dec8aa5494265852447093f4e9c9ccf25e123138f1c88`。下次用户明确允许后，先核对原资源停止记录、boot/Swapouts 和至少 4 GiB 余量；从原题完整对照新版本，不能把旧候选断点混入。继续保持现有预览和不上线限制。
