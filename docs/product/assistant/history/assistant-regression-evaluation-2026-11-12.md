# 助手回归修复与长尾优化复测

> 本页本地资料链接指向[文件索引](../../../data/artifacts/history/local-evidence-2026.md)，可按原路径在 Mac mini 上查阅。

后续首次转动、DNF、成本与新增回归的修复结果见[续改报告](assistant-trigger-dnf-evaluation-2026-11-12.md)。下文保留本轮停止时的历史状态。

状态：用户要求停止等待，评测及资源等待均已停止，测试数据库已关闭，原有预览服务保持运行。最终候选完成 99/120 份，剩余 21 份未执行；没有提交、推送或上线。以下是阶段结果，不是完整双轮结论。

## 本次修复

- 年份排名明确为截至该年 12 月 31 日的累计快照；每行日期表示 PB 创造时间，较早年份的有效 PB 不应被剔除。与“该年内取得的成绩”分别处理。
- 规则检索补充固定 WCA 官方来源，读取完整条款族、例外和示例。单个三阶中心盖属于单色面部件例外，不能套用多个中心盖或棱块缺失的 DNF 判罚。已返回的官方来源 ID 可继续读取；单次请求内复用原文，4 秒超时，读取失败保留核验缺口。[WCA 5b5](https://www.worldcubeassociation.org/regulations/#5b5)
- 直接从原始问题与证据生成经过核验的答案，去掉随后会被丢弃的草稿；保留统计独立复核、纠错及引用校验。暂时失败的工具在本次请求内不再换关键词反复调用，其他独立查询仍可执行。
- 普通证据整理采用低推理强度；规则判罚、复杂统计、真实修复和用户指定深度模式仍采用高强度。提供可核对的百科内容时，论坛故障不应引发无关教程检索；格式恢复失败时可安全返回实际读到的词条原文。
- DNF 比例校验接受在明确排除 NULL 的相同过滤条件下等价的 count(value) 和 count(*)，仍拒绝错误字段、DISTINCT、窗口及错误分母。导航请求中的“不用介绍教程”不会被误认为需要教程正文。

## 当前可比结果（未完成完整双轮）

原题 30 道 × 两版 × 两轮，应有 120 份，实际完成 99 份。按原协议排除 C02 的 4 份，再排除尚未配对的第二轮旧版 F01，只比较 **47 对、每版 47 份回答**。剩余题目主要是第二轮排名连续追问、参赛范围追问和故障题，不按表现选择样本。

| 指标 | 旧候选 | 本次候选 | 变化 |
| --- | ---: | ---: | --- |
| 完整通过 | 36/47（76.6%） | 40/47（85.1%） | +8.5 个百分点 |
| 部分通过 / 失败 | 8 / 3 | 6 / 1 | — |
| 完成耗时中位数 | 3.875 秒 | 2.616 秒 | 缩短 32.5% |
| 完成耗时 P95 | 10.115 秒 | 9.934 秒 | 仅缩短 1.8% |
| 首个答案事件中位数 | 3.640 秒 | 2.398 秒 | 不含浏览器显示 |
| 标准化非缓存费用/问 | ¥0.06157 | ¥0.05138 | 降低 16.6% |
| 计入实测缓存的每问峰谷估算 | ¥0.00515–0.01029 | ¥0.00614–0.01228 | 增加约 19.3% |
| 生成模型调用次数 | 106 | 77 | 查询 embedding 另计 |

同题同轮 6 份提高、39 份持平、2 份下降。两版均完整通过的 34 对中，中位数为 2.787 → 2.127 秒，P95 为 8.565 → 7.372 秒。第一轮两道故障题中位数为 10.664 → 4.901 秒，但第二轮尚未跑到，不能声称已稳定解决故障长尾。总体 P95 的改善很小，且样本未齐，**长尾优化尚未完整验收**。

费用按同一非缓存峰值价格计算用于比较 Token 消耗，含查询 embedding，不含服务器；缓存费用按实际返回用量与峰谷价估算，非账单。缓存命中未受控，本批实际缓存计价更高，不能把标准化费用下降说成实际扣款也下降。真实模型为 deepseek-flash、embedding 为 text-embedding-v4；两版使用同一索引。

核心回归：最终候选 F01 已执行的第一轮正确，第二轮尚未执行；上一候选的完整两轮均正确。最终候选 R04 两轮正确，旧候选一轮遗漏例外、一轮错误判 DNF。R03 两轮补齐电子耳机禁令、非电子隔音和医疗设备例外。仍有 R01 首次转动与开表混淆、S02 由文档缺失推断功能不存在，以及 D03 第一轮未给出数值（第二轮正确）等问题。

## 迭代与保留证据

1. 第一候选完整跑了 120 份，暴露官方条款 ID 续查失败与选手章节截断，保留在 [第一批证据](../../../data/artifacts/history/local-evidence-2026.md#local-data-assistant-evaluation-20261113)。这是开发候选，未声称组装错误。
2. 第二候选完整跑了 120 份，年度排名和中心盖题两轮正确，但全组 P95 为 10.071 → 12.613 秒。继续定位到统计等价表达式被误拒、普通证据推理和不必要的页面读取，保留 [第二批完整问答](../../../data/artifacts/history/local-evidence-2026.md#local-data-assistant-evaluation-20261113-r2-answers-md)。
3. 第三候选完成 68 份后因可用内存低于 2 GiB 停止。用户批准恢复到至少 4 GiB 后续跑，核对原 boot / Swapouts=0 后在 5.10 GiB 恢复；完成 99 份再次触线。用户随后要求停止等待，未再续跑。全部观测 Swapouts 为 0，未停止其他开发服务。[保护记录](../../../data/artifacts/history/local-evidence-2026.md#local-data-assistant-evaluation-20261113-r3-resource-stop-json)

本任务三批合计 **339 份回答、823 次供应商请求**。全部已返回用量按未缓存峰值为 ¥20.263；计入实测缓存后的峰谷估算为 **¥2.107–4.213**，含开发候选与排除题，无缺失 usage 请求，不含此前任务费用。价格依据：[DeepSeek](https://api-docs.deepseek.com/zh-cn/quick_start/pricing/)、[阿里云 text-embedding-v4](https://help.aliyun.com/en/model-studio/text-embedding-v4)。

## 解释边界

- 对照旧版是上一任务的已优化候选；不把更早的原版测试混入本轮主统计。题库、1796 条导航、24 页正文、21 份公开 HTTP 快照、四名选手完整历史均保持不变；没有以更换题目或数据提高成绩。
- 模型和 embedding 真实联网，业务 HTTP 使用冻结来源，SQL 在隔离的本地 PG 中执行。速度不含生产入口、认证、浏览器或真实业务源网络时间；官方规则站单次独立 HTTP 探测为 200 / 1.867 秒，未并入主统计。不能直接等同线上 P95。
- 分数由执行助手按原协议逐项审阅，不是独立人类评测，不声称双盲。原文、结构化表格和逐项理由全部保留；完全相同的最终结果可复用已有内容判断。
- 第一轮仍暴露首次转动与开表歧义、文档缺失被当作功能否定，以及 DNF 查询其他等价写法被拒等问题。不会用降低核验要求或删除失败样本掩盖它们。
- 并行工作仍在改公式卡片、进度及规则全文路径等模块。本次冻结 bundle 只比较本轮变更，未混入这些同时变化的功能，不能视为当前整个脏工作区的真实模型验收。[差异清单](../../../data/artifacts/history/local-evidence-2026.md#local-data-assistant-evaluation-20261113-r3-workspace-differences-json)

## 本地验证和入口

针对性测试 101 项、兼容测试 188 项通过，API TypeScript 检查通过。没有运行生产迁移、提交、推送或部署。

- [已完成问答、表格和评分](../../../data/artifacts/history/local-evidence-2026.md#local-data-assistant-evaluation-20261113-r3-answers-partial-md)、[阶段汇总](../../../data/artifacts/history/local-evidence-2026.md#local-data-assistant-evaluation-20261113-r3-partial-summary-json)
- [当前原始结果](../../../data/artifacts/history/local-evidence-2026.md#local-data-assistant-evaluation-20261113-r3-results-jsonl)、[逐项评分](../../../data/artifacts/history/local-evidence-2026.md#local-data-assistant-evaluation-20261113-r3-manual-grades-json)、[评分协议](../../../data/artifacts/history/local-evidence-2026.md#local-data-assistant-evaluation-20261113-r3-grading-protocol-md)
- [构建清单与源码摘要](../../../data/artifacts/history/local-evidence-2026.md#local-data-assistant-evaluation-20261113-r3-build-manifest-json)、[完整性和费用核对](../../../data/artifacts/history/local-evidence-2026.md#local-data-assistant-evaluation-20261113-r3-verification-json)
- [针对性测试](../../../data/artifacts/history/local-evidence-2026.md#local-data-assistant-evaluation-20261113-r3-target-tests-log)、[兼容测试](../../../data/artifacts/history/local-evidence-2026.md#local-data-assistant-evaluation-20261113-r3-compatibility-tests-log)、[类型检查](../../../data/artifacts/history/local-evidence-2026.md#local-data-assistant-evaluation-20261113-r3-typecheck-log)
- [上一任务的原始对比报告](assistant-real-model-evaluation-2026-11-12.md)
