# 智能魔方复盘与多方法动作重建

状态：`REFERENCE`。原位于 `docs/contributing/local-setup.md`，已归回复盘专题。具体算法参数与阈值以源码与测试为准，本文记录关键设计边界与回归入口。

## 多方法复盘的公共动作重建

- **公式库辅助纠正（CFOP OLL / PLL 含 EPLL）**：基础分析后仅查对应 case 候选，加载超 2.5s 或失败保留原谱子。匹配双方剥离两端 U 调整与观察转体（含中层/双层组合中隐含的 AUF），输出保留原边界动作，不引入库公式 AUF。仅在重合度达 60%、领先次选至少 8 个百分点且完整状态变换一致时替换；公式括号、废步分组和 `R3`/`R2'` 手法写法独立保存，HTM/STM 与用时统计继续来自原记录。回归：`recon-library-correction.test.ts`、`recon-library-worker.test.ts`。
- **回放时钟与姿态模式**：单步动画以 500ms 为上限，动作间隔更短时缩短，随倍速缩放；观察与停表前空闲保持静止等待，不拉长前一步转动。关闭陀螺仪时执行「原始打乱 + 观察朝向 + 重建动作」（以手势为单步单位），开启时沿用原始编码器动作与录制姿态；`moveRanges` 映射回原始区间，切换模式保留播放时间。回归：`recon-playback-track.test.ts`。
- **多方法（CFOP / Roux / ZZ）**：共享 `buildReconText` 与中层/双层/转体/废步分组；方法只提供阶段边界，复制文本与点击回放使用同一重建结果。Roux / ZZ 整把共用同一方法坐标系（最早完成第一阶段方向，录制姿态破平局）；不套用 CFOP 专属的早期 Z 抑制、Cross AUF 边界或手工文字覆盖。方法偏好存本机 `cuberoot.reconstruction.method`（不改写原始成绩）；近期 12 把阶段均值每阶段至少 5 样本显示，派生缓存 `cuberoot.reconstruction.stage-cache.v1` 上限 100 条 / ~2 MB，输入变化即失效。回归：`timer-full-reconstruct-shared.test.ts`、`recon-method-history.test.ts`、`recon-method-gestures`、`recon-wide-timing`、`recon-waste-coll`、`reconstruct-worker`。

## 智能魔方复盘交互与姿态约定

- **回放与复制**：时间轴支持鼠/触拖动、方向键逐步、Home/End 跳首尾；魔方视角复用 `SimCubeView` 锁定转层拖动，松手恢复观看角度且不改写回放数据。实时解法与当前阶段允许选择复制；计时期间 `Ctrl/Cmd+C` 与修饰键不触发停表。
- **废步、标注与公式链接**：废步按最终分段边界分别识别，跨阶段回退不合并，净效果非零的冗余段如 `(U' U' U')` 仅展示括号、不计入净零废步评分；普通半转 `U U` 仍合并 `U2`。末层按执行前 EO 区分 `COLL` / `OLL(CP)`。十字记号切换共用 `ReconCrossToggle` 与 `buildNormalizedSolution`（点击从阶段起点播放）；CFOP case 经共享 `recon/comment-links` 匹配后在新标签页（App 走外部页面）打开公式详情，保留当前计时与蓝牙连接。
- **实时→完成态交接**：通过尝试 ID 显式交接，仅在打乱、视角及动作/时间戳前缀一致时复用已识别步骤；参考解法在 Worker 异步计算且默认收起，不阻挡已识别步骤。
- **自动重置朝向与姿态 v2**：「打乱剩最后一步时自动重置朝向」默认开启，在倒数第二步校准一次参照（最后一步不覆盖），手动重置更新未开始参照；不改变双人/联网对战。`Solve.gyro` v2 保存已折算品牌基的打乱参照姿态（v1 保留旧读取逻辑）；双层转动与编码器面转在 120ms 窗口内配对（已确认中层优先，保留原始动作与姿态）；v2 转体按角度立即换格（35° 容差 / 约 55° 换格）。

## 相关验证入口

涉及上述复盘/姿态逻辑改动时，从 `core/` 执行：

```sh
pnpm --filter @cuberoot/shared build
pnpm --filter @cuberoot/client exec vitest run tests/recon-inspection-frame.test.ts tests/gyro_track.test.ts tests/smart-cube-attempt-producer.test.ts
pnpm --filter @cuberoot/client test:recon-ground-truth
```

真机复验覆盖普通计时、`z2` 专项、观察中往返转体、起手后连续不同轴转体，以及连续/离散播放切换。
