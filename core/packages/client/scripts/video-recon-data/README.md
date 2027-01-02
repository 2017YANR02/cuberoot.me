# 视频复盘合成数据

本目录用 Node.js、TypeScript、Rust 和已固定的图像库。开发、调试、测试、离线对照和构建均禁止直接或间接运行 Python。实拍须按[视频复盘专项规则](../../../../../.agents/skills/video-recon/SKILL.md)逐把确认。识别入口和构建方法见[四阶实拍复盘](four/README.md)。

## 生成合成片段

在 `core/` 下执行。生成视频需要 FFmpeg。示例的第一条命令只检查动作与末态，第二条命令用已有渲染器生成一段四阶视频。

```sh
entry=packages/client/scripts/video-recon-data
node --import tsx "$entry/run.mts" check --puzzle 444 --scramble "Rw U2 Fw R'" --solution "R Fw' U2 Rw'"
node --import tsx "$entry/fast-render.mts" --name example-444 --seed 2801 --puzzle 444 --scramble "Rw U2 Fw R'" --solution "R Fw' U2 Rw'" --profile steady --tps 5
```

输出在仓库根目录 `.local-data/recon-multievent/<日期>/fast/runs/<名称>/` 下。`solve.mp4` 与参考用的 `take.json`、`frames.jsonl` 分开存放。识别器不得读取参考答案。`--resume` 只复用同一计划中摘要一致的完整片段。

`locator-generate.mts`、`fto-pose-generate.mts` 和 `square-generate.mts` 使用现有资源监控生成视角或几何样本。传入 `--name` 和可选的 `--seed`。前两个工具的 `--blender` 只读取已有标注。浏览器保留已验证的模型，旧版 Blender 渲染和 PyTorch 权重训练入口已移除。

## 历史配对样本与预测

历史数据保留在 `.local-data/recon-synthetic/`。整段按拍摄批次划分，避免相邻帧跨集合。`pair.json` 记录相同相机、动作时间和种子的两份手部渲染。`stew` 和 `sim` 分别是上游和本站手模。以下命令需要已有的样本或预测目录。

```sh
node --import tsx "$entry/run.mts" sets --name grip-sets --train grip-training --val grip-validation
node --import tsx "$entry/evaluate.mts" --name existing-comparison --output new-report --runs experiment --test separate-test
```

评估只读取已有的预测标签，核对输入、训练集划分和阈值，将新评分写到独立目录。合成数据默认按颜色和距离一对一匹配，仅计可见中心，位置容差为边长的 5.5%，框和关键点的最低置信度分别为 0.25 和 0.5。稀疏实拍标注只能衡量标记点召回。六类颜色权重无法直接替代网页的九类定位模型。

### 旧片段文件格式

| 文件 | 内容 |
| --- | --- |
| `solve.mp4`、`images/` | 无标记 H.264 视频与原始逐帧 PNG |
| `review.mp4` | 单独显示项目、秒数、当前动作。实心点表示直接可见，空心圈表示部分可见且中心由几何推得 |
| `request.json` | 参数、上游版本、几何、打乱和逐步转动。Three.js 坐标 Y 向上、+Z 向前，home 矩阵按列存储，先变换再乘 scale |
| `take.json` | 实际手部来源 handSource、从零开始的动作起止帧和秒数、目标 ID、灯光、相机矩阵和类别表。动作左闭右开，停顿时 move 为空 |
| `frames.jsonl` | 逐帧时间、动作索引、进度、行主序的局部到世界矩阵、转角弧度、各目标的位置、法向和像素。左上角为像素原点，handAtPixel 表示该像素被手覆盖。sim 的 handPose 另存左右手的握姿、阶段和五个指尖的局部坐标，与魔方共用 localToWorld。魔表另记 18 盘角度、正面针脚掩码和翻转角 |
| `instances/` | 16 位单通道 PNG。0 表示未标注区域，正数对应色块、指针或针脚，手部编号见 handIds |
| `data.yaml`、`pose/` | 本段类别和 YOLO Pose 文本。每行依次为类别、归一化框中心与宽高、归一化点和可见性。2 为中心可见，1 为中心被遮挡或覆盖不足，0 仅在 JSON 保留 |
| `complete.json` | 视频编码和原片逐帧时间核对通过后才写入的汇总。缺失时不要收录该段 |

连续模式的类别为实际色块颜色或魔表指针、针脚。先按每段的 `data.yaml` 映射类别，不能直接混入上游九类训练集。按整段视频划分训练集和验证集，避免相邻帧泄漏。合成样本通过只说明几何和时序符合给定动作，实际识别质量需要另用实拍视频验证。
