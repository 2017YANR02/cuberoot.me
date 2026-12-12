# Reconer：速拧视频自动复盘

目标是从视频恢复**实际执行的动作、时间戳和不确定位置**。采用“可见色块实例与颜色 → 中心/几何对应 → 时序观测 → 魔方物理约束搜索”的路线，详细阶段门槛见 [plan.md](plan.md)。

完整方案先读 [九条端到端实现路径](implementation-paths.md)：包含产品输入、各路线架构、训练目标、标注需求、代码批次、历史失败改进条件和停止规则。[25 类技术组件](technical-options.md) 是配套的选择依据。推荐 A 可见实例/物理搜索与 F 交互修正组合，C 连续视频转写作为主要备选；方案中的后续模块不等于已经实现。

[solve.vision 技术调查](reports/2026-10-27-solve-vision-investigation.md)区分官网与公开代码能确认的事实、作者回复转述和内部架构推断，并说明动作规范化、转体后处理及时间精度对本项目验收的影响。

智能魔方配对视频的采集与 AI 拉取入口见 [视频采集工作流](../../docs/product/recon/recon-capture-workflow.md)：在成绩复盘选择原视频，复用私有 Drive 分块上传，绑定打乱、未化简动作与可用的姿态记录；同步锚点另存，采集数据仍待审核。相关 Web/API/CLI 是本地新增实现，尚未做端到端验证或发布，不会自动启动训练。

2026-10-24：已整理 [25 类技术路线及历史失败的重试条件](technical-options.md)，并编写视频提帧、流式实例推理、可见几何投影、时序候选、独立物理搜索和复核队列的接入代码。**本轮按用户要求没有运行测试、typecheck、推理或训练，没有新模型权重，也没有自动复盘成功证据。** 用户回来后再提供 ground truth；当前实现与缺口见 [本轮记录](reports/2026-10-24-design-and-integration.md)。上一轮验证仅覆盖当时版本，见 [2026-10-23 记录](reports/2026-10-23-bootstrap.md)。

## 目录和运行边界

| 入口 | 作用 |
| --- | --- |
| `scripts/research-status.ts` | 只读清点原片、标签、硬件、依赖和资源证据；不加载模型 |
| `scripts/dataset-audit.ts` / `src/dataset-manifest.ts` | 原片清单、来源分组、COCO 契约和稀疏标注请求；不自动制造图像标签 |
| `vision/baseline.py` | 单一 Mask R-CNN 基线：doctor、audit、train、evaluate、predict |
| `scripts/prepare-video-frames.ts` | 有界提取原始 PTS 对应的帧；保留来源指纹、裁剪和显式真实时间映射 |
| `src/visible-geometry.ts` | 将实际可见 mask 支持点投到有来源的面四边形；保留未知格和几何歧义 |
| `src/observation-timeline.ts` | 短时几何关联、稳定观测和变化区间提案；不保证覆盖所有动作 |
| `scripts/reconstruct-observations.ts` / `src/independent-reconstruction.ts` | 连接完成的预测流、独立几何、边界声明和有界搜索，输出候选与复核队列 |
| `scripts/evaluate-reconstruction.ts` / `src/evaluation.ts` | 推理结束后读取答案，按完整视频评分；不调用解码器 |
| `src/rotation-perms.ts` / `src/anchored-search.ts` | 物理转动语义和双端锚定；旧诊断默认行为与新独立入口的持握语义显式区分 |

这是仓库外层的独立研究 package。以下命令均在 `research/reconer/` 执行，不在 `core/`。Python 仅用于 PyTorch 科研基线，数据编排与动作评分使用 TypeScript，例外已登记于 [迁移跟踪](../../docs/architecture/python-to-typescript-rust-tracker.md)。

## U 层主动指离线基线

`pnpm hands:strokes train WINDOWS.json LABELS.json` 输出轻量近邻模型 JSON。
`pnpm hands:strokes predict MODEL.json WINDOWS.json` 输出每拨的转动先验、手部、手部加转层三组候选、弃判原因及支持帧。
`pnpm hands:strokes score MODEL.json PREDICTIONS.json LABELS.json` 对保存后的预测评分。三个入口都写标准输出，可重定向到自己的实验目录。

输入格式见 [Window 和 Label](src/finger-stroke.ts)。每个窗口只含一拨，保留 U、U'、U2、U2'、拨次、原片帧号和呈现时间（毫秒）。手指使用选手的 L2/R2 食指、L3/R3 中指。每个可见候选提供同一图像坐标系的指尖和掌指关节。pitch 为该帧一张贴纸的投影宽度。upper 和 body 仅放实测的可见上层与静止层贴纸，同一物理贴纸跨帧使用相同键。点不可见时省略。maxGapMs 是允许连接的最大呈现时间差，慢放视频的呈现时间不应当作选手用时。

标签数组按窗口 id 对齐，例如 `{"id":"clip-3/stroke-2","driver":"R3","evidence":"visible"}`。boundary 区分人工、自动与合成窗口。候选手别须事先对机位校准。直接可见和合成标签可参与训练，辅助视角、事后回推和未定标签只计未裁决。group 表示同次原始录制，衍生机位和切片共用一个 group。真人评分隔离选手与录制组；合成同一骨架可按动作模板隔离，结果只衡量合成诊断。首版使用给定拨动窗口，候选只表示运动相符。

## 先接收素材

```bash
pnpm research:status
pnpm data:audit
```

当前五把旧视频保留 233 个动作段，其中 229 个非转体动作；没有对应 MP4。另一个文件只有 46 段边界，不能当作第六把完整标注。旧 RGB 普查和九宫格读色没有独立实例掩码，不可直接用于本次训练。

拿到原片目录后，创建自己的输出目录，显式指定路径：

```bash
mkdir -p artifacts/intake
pnpm data:audit --media-root /absolute/path/to/videos --probe --hash \
  --manifest-out artifacts/intake/sources.json \
  --coco-template artifacts/intake/visible-instances.json \
  --output artifacts/intake/audit.json
```

输出文件必须是新文件。此命令只读取元数据、流式计算指纹和生成标注请求，不解码视频。`ffprobe` 的帧率不能证明真实时间倍率或没有重复帧，仍需核对 PTS、慢放和目标 1080p50 图像。

清单里的 `source_id`、`recording_group` 和 `split` 必须按实际来源确认。同原片裁剪、转码、邻帧、增广和同次录制不得跨训练/验证/测试；已有五把标为开发数据。没有独立新素材时不宣称盲测泛化。

随后按 plan 阶段 A 冻结 v1/v3 各两段失败片段和 v2 两段对照，先验证修正位置/遮挡/颜色能改善动作判别，再扩大训练。当前未冻结六段时间窗，不能拿新模型训练完成替代这一证据。

## 图像标注契约

使用 COCO polygon 实例标注。颜色类别固定为 `1:W, 2:Y, 3:R, 4:O, 5:B, 6:G`，它不是魔方状态数组的颜色编号。

- 每张图记录来源、录制组、split、原始 PTS、尺寸和图像 SHA-256；相对图像路径以 COCO JSON 所在目录为基准，或通过 `--images-root` 指定。
- 完整审核图必须显式填写 `reviewed: true`、`annotation_complete: true`、`annotation_provenance: "human-visible"` 和 `reviewer`。只标图上实际可见的实例，遮挡部分不从解法或旧网格补全。
- 每个实例保留 polygon、bbox、area、可见性和 `is_center`（不知道则 `null`）。不可读区域使用 `visibility: "unknown"`、`category_id: null`、`ignore: true` 和原因，不当成背景负样本。
- 当前基线拒绝把含未知忽略区域的帧用于训练，以免 Mask R-CNN 将其当成负样本。评估单列固定的忽略区域及被忽略预测，不能根据模型错误事后加忽略区。

审核字段是来源声明，代码无法证明谁看过图。VLM/模型初标应保留自己的 provenance，不能仅改字段冒充人工审核。完整字段定义见 `src/dataset-manifest.ts`；空模板不可训练。

```bash
uv sync --project vision --python 3.12 --frozen
vision/.venv/bin/python vision/baseline.py doctor
vision/.venv/bin/python vision/baseline.py audit \
  --dataset artifacts/intake/visible-instances.json
```

`doctor` 只检查安装元数据，不 import torch；依赖存在不代表模型可运行。`audit` 校验图像字节/尺寸、标注和分组；空数据会返回 blocked。

## 模型训练与图片验证

基线使用 TorchVision Mask R-CNN ResNet50-FPN，训练六类可见色块；结构参考 [官方迁移学习教程](https://docs.pytorch.org/tutorials/intermediate/torchvision_tutorial.html) 和 [模型文档](https://docs.pytorch.org/vision/stable/models/generated/torchvision.models.detection.maskrcnn_resnet50_fpn.html)。必须显式提供本地官方 COCO_V1 权重，代码不会自动下载或退回随机初始化。

以下命令供恢复实验后使用，本轮均未执行。计算环境须符合仓库本地资源政策，或另行准备合适的远程环境。上一轮本机训练被资源守卫拒绝；本轮未重新启动。有空闲内存、Swapouts 为零或逐批 RSS 监控，不能证明系统禁止换出。守卫代码已登记 train/evaluate/predict、视频提帧与观测搜索；doctor、audit、help、两个新 CLI 的 `--plan` 保留轻量准备入口。新规则尚待新会话加载与实际调用验证；未更改系统设置或配置远程主机。

```bash
vision/.venv/bin/python vision/baseline.py train \
  --dataset /absolute/path/to/reviewed.json \
  --pretrained /absolute/path/to/maskrcnn_resnet50_fpn_coco-bf2d0c1e.pth \
  --output artifacts/run-001 --device cpu \
  --epochs 10 --batch-size 1 --threads 2 \
  --max-seconds 3600 --max-rss-mib 8192
```

新训练要求新/空输出目录及有效 train、val 数据。GPU 可显式选择 `cuda`；MPS 检测算子尚未实测，当前明确拒绝，不能自动回退后声称使用了 Apple GPU。

训练保持同一进程，逐批写 `progress.jsonl`（PID、session、loss、耗时、峰值 RSS）；初始化、每 10 批、每 epoch 及可处理的停止边界保存原子 `latest.pt` 和 `run.json`。恢复时改用 `--resume artifacts/run-001/latest.pt`，保留相同数据、代码、配置和 device，恢复优化器、RNG、epoch 内位置，不重新初始化。崩溃恢复到最近检查点；预算触发后不会自动重启。RSS/时限是运行时停止保护，不能阻止单批越限或替代系统防换出保证。

```bash
vision/.venv/bin/python vision/baseline.py evaluate \
  --dataset /absolute/path/to/reviewed.json --split val \
  --checkpoint artifacts/run-001/latest.pt --threshold 0.5 \
  --output artifacts/validation-001.json

vision/.venv/bin/python vision/baseline.py predict \
  --image /absolute/path/to/frame.png \
  --checkpoint artifacts/run-001/latest.pt --threshold 0.5 \
  --output artifacts/prediction-001
```

评估输出必须新建；首次图片/帧序列推理输出目录必须新/空。保留测试额外用 `--split test --validation-report artifacts/validation-001.json`，冻结相同权重和阈值，并校验与训练/验证的来源、录制组和图像指纹隔离。

`predict` 现在写 `predictions.jsonl`、`run.json` 及逐实例 mask。每个实例输出颜色、`detectionScore`、检测框和真实前景像素的面积、质心、可见框、支持点；框本身不作为贴纸几何。`colorDistribution`、`isCenter` 保留 `null`，没有假装训练过中心头或校准概率。图像 precision/recall 不等于动作准确率。训练权重、缓存和本地报告放在被忽略的 `artifacts/`，不提交 Git。

## 从原片到可复核的搜索输入

流程为原片 → `frames.jsonl` → `predictions.jsonl` → 几何/时间观测 → 候选轨迹与复核队列。需要另行提供有来源的面四边形和格位朝向证据；**目前没有从分割结果自动完成这一步的模型**。人工提供这些内容时必须使用 `diagnostic-manual`，由人工证据传播的跟踪也不能改记为自动。

### 原片与时间

下面是后续使用示例，不是已执行记录：

```bash
pnpm video:prepare --video /absolute/path/to/source.mp4 --video-id solve-001 \
  --from-pts-seconds 0 --to-pts-seconds 10 \
  --output artifacts/frames-001 --max-edge 1920 --max-frames 750 --plan
```

去掉 `--plan` 才会解码。可选 `--crop x,y,w,h` 使用未自动旋转的原片坐标；默认保留区间内所有解码帧，不补帧或强制改写 50 fps。源显示旋转保存在配置中，不能把显示坐标当作原始像素坐标。时间来自 `-copyts` 配合 `showinfo` 的整数 PTS 与 time base，`trim` 限定区间且保留时间戳；相关选项见 [FFmpeg 文档](https://ffmpeg.org/ffmpeg.html)、[showinfo](https://ffmpeg.org/ffmpeg-filters.html#showinfo) 与 [trim](https://ffmpeg.org/ffmpeg-filters.html#trim)。

只有核实过真实时间倍率，才通过 `--time-mapping FILE` 提供：

```json
{"ptsOrigin":"0","realTimeOriginMs":0,"realSecondsPerPtsSecond":1,"verified":true}
```

这只是普通实时片源的字段示例，不能原样套到慢放视频。未提供时真实时间为 `null`，后续禁止当成已核实时间使用。代码不证明无重复帧，`duplicatesVerified` 始终为 `false`。原片指纹、帧指纹、整数 PTS、裁剪变换均留存；超时、帧预算、损坏帧或来源变化会保留 partial 产物，不能继续冒充完整输入。`--max-seconds` 限制解码器，文件指纹和产物核验另占耗时。提帧尚无自动断点续提，已有文件保留用于人工恢复。

### 同一模型进程处理帧序列

```bash
vision/.venv/bin/python vision/baseline.py predict \
  --frames-manifest artifacts/frames-001/frames.jsonl \
  --checkpoint artifacts/run-001/latest.pt --threshold 0.5 \
  --output artifacts/video-prediction-001 --device cpu --threads 2 \
  --max-seconds 3600 --max-rss-mib 8192
```

模型在同一 PID 中加载一次并逐帧处理，不将整段 RGB 帧堆进内存。每帧先保存 mask，再提交预测流和原子检查点。手动恢复时使用同一命令加 `--resume`；恢复会核对源清单、权重、代码、配置、依赖版本和已提交流/掩码指纹，累计时限与峰值 RSS。只有未提交的文件尾部可被恢复流程截断，已提交结果不重写；它不会自动重新启动计算，也不能替代全进程防换出机制。

### 几何、边界与搜索

`--geometry` JSON 顶层为 `schemaVersion: 1`、`videoId`、`sourceHash` 和 `frames`。每帧记录 `frameId`、`imageHash` 和 `geometry`。每个可见面包括按图像顺时针排列的四角、`layersAligned`、证据来源，及可选的格位朝向和中心证据；字段定义见 [visible-geometry.ts](src/visible-geometry.ts)。局部四角按上左、上右、下右、下左排列，格位朝向使用已有物理朝向置换；不能用随意旋转九宫格代替真实对应。

`--request` 的严格字段定义见 [independent-reconstruction.ts](src/independent-reconstruction.ts)。它接收独立打乱或未知初态声明、终态声明、几何模式和边界模式，拒绝夹带 `truth`、真实候选等字段。人工边界还须提供独立来源和“覆盖选中区间内所有动作”的声明，每个事件引用前后帧；声明不等于程序验证了所有动作。

```bash
pnpm video:reconstruct --prediction-run artifacts/video-prediction-001 \
  --geometry /absolute/path/to/geometry.json \
  --request /absolute/path/to/request.json \
  --output artifacts/reconstruction-001 --plan
```

去掉 `--plan` 才会投影和搜索。输出 `geometry.json`、`timeline.json`、`reconstruction.json`、供独立评分的 `predictions.json`、`review-queue.json` 和记录输入/代码指纹的 `run.json`。无几何支持、重定位不确定、未知时间和未覆盖变化区间都留在复核队列。

当前搜索仅支持**独立标准配色打乱、打乱后可换持握、已确认复原终态、人工动作边界**的受限情况。中间片段若没有独立起止状态，不能拿整把打乱直接套用；阶段 A 的 GT 片段状态实验应单独标为诊断。未知初态、未知终态及自动边界模式会返回 `abstained`。自动时间模块仅提出变化区间，不能证明区间里只有一步或完整覆盖整把。

搜索保留同状态的多个路径和存活备选，以节点数与耗时限制计算；默认 150 万节点、20 秒，不代表整段总耗时或性能已达标。结果记录词表大小和展开量上界；120 个事件的输入上限不代表预算能搜完 120 个事件。颜色支持、路径分差、先验与几何阈值都未校准。仅一个存活路径、空动作无法解释、视觉支持不足或路径分差不足时均拒判；候选和原因仍保留。`completed` 只是通过当前启发式门槛，始终附带 `qualityVerified: false`，不代表真实轨迹正确。当前不从人工事件端点伪造转动完成时间。

## 独立动作验收

先保存推理输出，再由单独进程读取真值：

```bash
pnpm evaluate --predictions /absolute/path/to/predictions.json \
  --truth /absolute/path/to/truth.json --out artifacts/actions-001.json
pnpm evaluate --help
```

JSON 样例和类型见 CLI help、`src/evaluation.ts`。按视频计算 `1 - editDistance / max(预测长度, 真值长度)` 后宏平均；漏步、多步、替换都计入。失败、拒判、超时和缺失视频记零，空真值单列。原始记号和仅规范拼写的记号分别评分，不消掉 `U U'`、转体或动作事件。已知/未知初态、人工/自动边界及人工/自动几何分别报告；旧结果未记录几何时单独列为 `unspecified`。时间以核实后的真实毫秒表示，50 fps 的时间容差为 20 ms。

旧 `real-eval.ts` / `backward-decode.ts` 等含人工边界、GT 推初态、答案候选等诊断条件。LL 排名、可以还原或自洽不能当作视频真实轨迹识别成绩。

## 恢复实验后的最小验证

本轮用户明确暂不测试，下列检查均未运行；新增代码不能继承上一轮的通过结论。待恢复实验后，先检查新数据契约、物理持握语义、断点一致性与拒判边界，再做真实数据试验。

```bash
pnpm typecheck
pnpm exec vitest run test/dataset-manifest.test.ts test/evaluation.test.ts test/reconstruct.test.ts
vision/.venv/bin/python -m unittest discover -s vision -p test_contract.py
```

既有检查只覆盖各自的数据契约、评分和搜索风险，不证明新增视频链已通过，也不证明检测效果。后续仍需新接口的最小回归、阶段 A、真实模型训练与验证、自动几何/边界研发及冻结保留集验收。

### Blender 清晰 RGB 指点试验

`vision/synthetic_fingers.py` 在现有成对的 Blender PNG 与可见性标注上建立小型外观样本库。每个训练窗口默认取三帧，最多 256 个样本。预测先从整帧 RGB 找相近画面，再局部匹配指根和指尖；足够多的参考点位置一致才输出。单图入口只读取图像和已保存模型。研究使用 vision 环境的 NumPy 和 Pillow。

在下列命令中，PAIRED 是包含各机位子目录的素材目录，每个子目录含 001.png 等帧和 labels.json。训练及验证窗口沿用上节格式，rgbView 可显式指定机位目录，初版数据从窗口 ID 的最后一段读取。训练和预测可加 `--views 0 1` 等参数筛选机位。输出路径使用新的实验文件名。

```sh
python vision/synthetic_fingers.py fit --paired PAIRED --windows TRAIN.json --model CLEAR.npz
python vision/synthetic_fingers.py image --model CLEAR.npz --image FRAME.png
python vision/synthetic_fingers.py windows --model CLEAR.npz --paired PAIRED --windows VAL.json --output RGB_WINDOWS.json
python vision/score_synthetic_fingers.py --paired PAIRED --predictions RGB_WINDOWS.json
pnpm hands:strokes predict STROKE_MODEL.json RGB_WINDOWS.json
```

窗口转换替换手指观测，保留已有的拨动窗口与贴纸几何。评分独立读取答案，分别统计可见点定位、遮挡点误报和未定点。对照时用同一份动作模型和同一组窗口；另外记录验证相机是否在训练中出现。给 score_synthetic_fingers.py 加上 `--strokes` 和已保存的动作预测可逐帧核实被选指尖的位置。相邻两段位移都沿转层方向的严格对照模型由 `hands:strokes train WINDOWS.json LABELS.json --require-comotion` 生成，模型文件保存该设置；默认沿用第一版。

默认的 `--method patch` 复现旧样本库的局部匹配。单图和窗口可选择 `--method flow`：从八张相近训练图像中，用双向光流把可见标注投影到目标帧，检查返回位置和颜色，至少三张参考图的位置一致才有机会输出。窗口另可选 `--method flow-motion`，用相邻帧复核已有预测。时间间隔超过窗口的 `maxGapMs` 时跳过这对帧，可复核的邻帧全部不支持该点时撤回该点，缺失帧保持空值。每个窗口的 `fingerSource` 记录实际方法。

```sh
uv run --project vision --locked --extra registration python vision/synthetic_fingers.py windows \
  --method flow-motion --model CLEAR.npz --paired PAIRED --windows VAL.json --output FLOW_WINDOWS.json
```

增加训练机位时只渲染已分到训练组的动作。比较原样本库与扩充样本库时，固定评估机位、帧号、动作模型和评分容差。按机位分别记录可见点命中、遮挡误报，以及同时满足拨动指身份正确和连续三帧指尖位置正确的窗口数。

### 从拨动前一帧跟踪手法

`flow-prestroke` 是离线 U 层试验模式。训练时为双手十指各保存四个关节，判定拨动指的候选仍为左右食指和中指。准备窗口时提供已知的原始合成帧率、每一拨的起点和实体贴纸表。同一段双拨的窗口可提供相同的 `sequenceId`，第二拨就能从第一拨前开始建立身份。若片段从半途开始，可用 `contextStartFrame` 限定可用素材。未提供序列标识时仅回看紧邻的一帧，遇到缺帧时停止向前取样。

在已安装 vision 的 `registration` 可选依赖的环境中，从本模块目录运行以下命令。输入和输出各用独立文件。

```sh
python vision/synthetic_fingers.py fit --hand-pose --paired PAIRED --windows TRAIN.json --model HAND.npz
python vision/prepare_prestroke.py --paired PAIRED --stickers STICKERS.json --fps 12 --windows VAL.json --output CONTEXT.json
python vision/synthetic_fingers.py windows --method flow-prestroke --model HAND.npz --paired PAIRED --windows CONTEXT.json --output OBSERVED.json
python vision/score_synthetic_fingers.py --paired PAIRED --predictions OBSERVED.json --stroke-labels VAL_LABELS.json
```

上例的 12 fps 对应当前 Blender 素材。准备工具使用 Blender 可见贴纸的外轮廓和静止层几何。预测从 RGB 估计手部关节，以双向光流检查身份是否连续。两指投影重叠、同名点无法区分或时间中断时，该段对应关系失效。第二拨交界两侧的位移只用于维持身份；第二拨的接触与方向证据须来自第二拨自身。

每个输出窗口的 `strokeEvidence` 保存三个对照结果。`strokeOnly` 使用拨动期间，`withLead` 加入准备帧，`withLeadAndCurl` 再比较同手其余可见手指的屈伸变化。三者共用相同的逐帧 RGB 检测点和窗口内评分帧。每个候选记录了身份建立帧、接触候选帧、贴纸 ID 和支持位移的两帧。有轮廓时按指尖至贴纸投影外轮廓区域的距离筛选，只有中心时使用中心距离。指尖消失后只在短时间内结合仍可见的指节、同手其他手指与转层方向推断，保留空的指尖坐标。输出区分两端都有检测、收指推断、多个候选和未知；“两端都有检测”仍需独立核验位置，画面对应关系不能测量实际施力。

独立评分只在拨动窗口内计算指点定位和遮挡误报，另核验报出的两帧指尖是否均可见且定位正确。带 `sequenceId` 的完整双拨还统计连拨与接力的混淆。给定几何、边界和相同手模都是本试验的条件。

### 比较手部裁片与整图的关节定位

在上节的 vision 环境中，`joint_crops.py` 从同一批 Blender 标注学习左右手框、每只手 20 个点的位置热图，以及可见、遮挡和未定三种状态。模型使用核岭回归，默认每个训练窗口均匀取三帧，样本上限为 256 张。RGB 推理先估算手框，再在框附近比较手部外观，裁片保留掌部与指缘。可见点监督定位；遮挡点和其他手指的同类关节为局部外观复核提供反例。训练时加 `--verify-surface` 将复核设置存入模型；只在有局部外观支持时返回坐标。做整图对照可单独训练 `--whole-frame` 模型，并维持相同的训练集及评分容差。

```sh
python vision/joint_crops.py --windows TRAIN.json --paired PAIRED --verify-surface --model CROP.npz
python vision/synthetic_fingers.py image --method crop --model CROP.npz --image FRAME.png
python vision/synthetic_fingers.py windows --method crop --model CROP.npz --paired PAIRED --windows CONTEXT.json --output CROPS.json
python vision/score_synthetic_fingers.py --paired PAIRED --predictions CROPS.json --stroke-labels VAL_LABELS.json
```

单帧结果以原图像素返回坐标，点的顺序为左手、右手，每手从拇指至小指、从近端至指尖；仅报告为可见且通过定位检查的点有坐标。手框按中心横坐标除以图宽、中心纵坐标除以图高、正方形边长除以图像长边保存。窗口输出另外保留 `handVisibility` 和 `handBoxes`。评分的 `driverJoints` 按实际拨动指的 MCP、PIP、DIP 和指尖分别统计可见命中、遮挡误报、未定点及错到相邻食指或中指的次数。Blender 参考手框仅用于裁片诊断。切换为 `crop` 需要重新训练对应的 NPZ；旧流程继续使用原权重。

### 跨机位指根和左手远端指节

可将带标签的 Blender 训练视图附加到已拟合的裁片模型。新模型沿用原模型的手框、可见性判断和其余关节权重，使用 RGB 参考图复核双手食指至小指的指根，以及左手这四根手指的远端关节。手指分支通过往返光流和多帧参考位置的一致性匹配。指根分支在手掌局部与沿手指的区域比较外观，用正反可见性样本筛选位置，再对掌部轮廓做局部仿射对齐。参考图水平翻转时同步交换解剖左右手。裁片可以包含被挡住的关节，近似的单手投影方向和魔方所在位置会影响匹配质量。

```sh
python vision/joint_crops.py --base-model CROP.npz --paired TRAIN_VIEWS --windows REF_TRAIN.json --model JOINTS_V2.npz
python vision/synthetic_fingers.py image --method crop --model JOINTS_V2.npz --image FRAME.png
python vision/synthetic_fingers.py windows --method crop --model JOINTS_V2.npz --paired VAL_VIEWS --windows CONTEXT.json --output JOINTS.json
python vision/score_synthetic_fingers.py --paired VAL_VIEWS --predictions JOINTS.json --stroke-labels VAL_LABELS.json
```

参考窗口应来自训练分组，格式和取样规则沿用上节，最多保存 640 张参考图。输出为独立的 v2 NPZ，继承基础模型及参考库两者的训练组和图像指纹。单图预测只需模型和 RGB；窗口仍使用已有动作边界和贴纸几何。模型证据不足时退回裁片输出。比较时记录可见点命中、遮挡误报、未定点出点和逐拨结果，分别列出调整时用过的机位与最终独立机位。

### 被遮挡指根的复核

在 v2 权重上用独立的 Blender 训练视图校准遮挡。训练窗口沿用上节格式，同一物理机位的多个动作或渲染目录填写相同的 `cameraGroup`。每张训练图提供双手食指至小指的 MCP 可见性，至少需要五个不同机位。留出的评分动作与机位应在校准前确定。

```sh
python vision/joint_crops.py --base-model JOINTS_V2.npz --mcp-occlusion --paired CALIBRATION_VIEWS --windows CALIBRATION.json --model JOINTS_V3.npz
python vision/synthetic_fingers.py windows --method crop --model JOINTS_V3.npz --paired VAL_VIEWS --windows CONTEXT.json --output JOINTS_V3.json
python vision/score_synthetic_fingers.py --paired VAL_VIEWS --predictions JOINTS_V3.json --stroke-labels VAL_LABELS.json
```

推理从当前 RGB 的手部轮廓和魔方中央区域检索训练参考。对已有指根坐标，五个有明确标注的相似机位中至少四个支持遮挡，且最近的遮挡参考明显优于可见参考时，撤回该坐标并标为未定。评分使用同一批帧、拨动窗口和答案，分别检查原本定位正确的可见指根保留数、被挡时仍报点数，以及实际拨动手指的正确、误判和未定数。

### 指尖定位与贴纸接触

v4 在 v3 模型上为双手食指和中指增加指尖参考图。训练输入使用带逐指可见性标注的 Blender RGB 窗口。同一校准机位的不同动作填写相同的 `cameraGroup`。单图和窗口入口均可加载所得权重。

```sh
python vision/joint_crops.py --base-model JOINTS_V3.npz --tip-contact --paired CALIBRATION_VIEWS --windows CALIBRATION.json --model TIPS_V4.npz
python vision/synthetic_fingers.py windows --method crop --model TIPS_V4.npz --paired VAL_VIEWS --windows CONTEXT.json --output TIPS_V4.json
python vision/score_synthetic_fingers.py --paired VAL_VIEWS --predictions TIPS_V4.json --stroke-labels VAL_LABELS.json
```

推理先对齐末节指骨附近的轮廓，再在局部调整指尖位置。单帧定位要求两个不同来源视图的可见点落在同一小片区域并优于遮挡参考。连续帧可以用上一帧已确认的指尖、双向光流和当前帧局部参考消除一次歧义。恢复的点在 `tipSupport` 中标为 `reference-and-flow`，下一帧须重新获得独立参考支持。逐拨判断结合当前指尖处的 RGB 外观、可见贴纸边缘、光流及贴纸运动。两帧直接接触要求同一手指在两端均有同一贴纸的候选证据。两手指尖重叠时先检查光流能否区分指别。遮挡后的收指推断仍单列为 `inferred-release`，使用此前观察到的接触。

逐帧输出的 `tipContactStickers` 列出通过外观和边缘筛选的贴纸。它表示二维接触候选。评分中 `correctWithTwoLocatedTips` 额外要求拨动指正确，且两帧指尖均被 Blender 标为可见、定位误差均不超过四分之一贴纸宽度。

### 未定拨动的短时接触复核

使用 v4 权重运行上节的窗口命令时，`withLeadAndCurl` 会对缺少有效候选的拨动再检查一次。复核从确认过指别、靠近可见贴纸边缘的指尖开始，在同一片连通指腹上取多个样点。它可沿时间向后跟踪，也可从本拨稍后重新看清的指尖回看。最多使用紧邻拨动的一帧前置画面，单段最多跨三个连续帧间隔。

同一贴纸在整段内都须可见，指腹相对魔方本体的位移须与该贴纸的方向、距离一致。单端接触还需要指腹两部分的投影伸缩，或同一根手指的可追踪关节显示屈伸变化。第二拨只使用本拨位移作为运动证据；如果一根手指从上一拨起就停在同一贴纸边缘，还需在本拨再次独立确认接触。时间断档会清空短时跟踪。

`tracked-pad-contact` 表示两端均有贴纸边缘观测，`inferred-pad-motion` 表示通过局部运动补充判断。结果记录接触锚定帧、贴纸、参与评分的帧、缺失指尖的帧和投影形变。缺失帧仍保留原有的指尖状态。候选指之间证据接近时保留未定。

### 指尖遮挡时用可见指面判断拨动指

v5 在 v4 的基础上增加双手食指、中指的可见表面参考库。校准输入为 Blender RGB、对应的最前方可见物体掩码 `frontmost.npz` 和帧索引 `labels.json`。每个训练窗口用 `cameraGroup` 标明实际相机位置，同一机位渲染的不同姿势共用这个值。校准至少使用三个机位，最多选取 1600 帧。

```sh
python vision/joint_crops.py --base-model TIPS_V4.npz --surface-parts --paired TRAIN_VIEWS --windows TRAIN_WINDOWS.json --model SURFACES_V5.npz
python vision/synthetic_fingers.py windows --method crop --model SURFACES_V5.npz --paired VAL_VIEWS --windows CONTEXT.json --output SURFACES_V5.json
python vision/score_synthetic_fingers.py --paired VAL_VIEWS --predictions SURFACES_V5.json --stroke-labels VAL_LABELS.json
```

v6 可以在现有 v5 权重上再校准一组机位。新旧参考图库分别保存在同一份模型内。对于只提供 RGB 和粗分拨窗口的输入，第一轮未在起转附近确定拨动指，或仅凭一次实测指面匹配和相邻区间追踪得出结论时，使用补充图库复核。系统按整手外观筛选参考图，并用局部颜色误差和往返光流检查各机位是否在同一片指面上给出相同指别。一个实际机位的多个姿势至多计一次。起转时间缺失时保留未定。已有指别冲突时，仅对下述能直接观察到指腹的情况继续复核。

```sh
python vision/joint_crops.py --base-model SURFACES_V5.npz --surface-parts --paired EXTRA_TRAIN_VIEWS --windows EXTRA_TRAIN_WINDOWS.json --model SURFACES_V6.npz
python vision/synthetic_fingers.py windows --method crop --cube-geometry rgb --model SURFACES_V6.npz --paired VAL_VIEWS --windows COARSE_WINDOWS.json --output SURFACES_V6.json
```

由补充图库确认的结果标有 `surfaceCalibration: supplemental`。其中 `sticker` 是用于检查共动的二维参考，实际接触贴纸的 `contactSticker` 保留为空。

双手同时跟随转层时，若补充图库在另一只手上找到了持续的指面匹配，系统会比较两手最早的实测帧。改变原来的单次匹配结论，要求另一只手从起转区间开始就有连续至少三个帧间隔的实测轨迹。起点不得晚于竞争指的最早匹配，跨贴纸时须能在交接帧对上同一片指面。另一根手指也有持续轨迹，或起点证据不足时，保留两个候选并标为未定。`measuredOnset` 保存获选轨迹的起点帧、参考贴纸和像素。

若只有一根手指在区间两端都能看到指腹，其余候选仅靠收指等间接证据，系统会用两组参考图库核对这根手指。两组都须在同一参考贴纸旁识别出持续运动的同一片指面，指腹样本也须在同一帧间隔的两端与该轨迹重合。起转时还须有实测轨迹，时间不晚于其他候选。满足条件后记为 `corroborated-pad-surface`，`padAgreement` 记录重合帧和样本数，并在候选列表中保留原有的间接判断。

起转区间的位移小于一个像素时，补充图库还可沿同一片可见指面追踪连续三帧。每一帧均需看到同一指别和参考贴纸，轨迹需与一次独立的双帧指面匹配重叠。随后最多跨过两个帧间隔，在另一段可见运动中重新匹配这片指面。通过后记为 `onset-surface-trajectory`，`intervals` 保存起转轨迹，`anchorInterval` 保存双帧匹配，`confirmation` 保存后续核验的帧、像素与参考贴纸。两段可以使用不同的共动贴纸。时间断档、往返光流不一致或起转附近有其他指别竞争时，保留未定。

补充图库只在起转之后认出持续运动的手指时，还可回看起转附近的贴纸边缘。此处用保留颜色边界的双边滤波检查肤色。只有至少两个相邻时刻提供一致的指别、往返光流和颜色都吻合时，才补全边缘像素的指别。系统要求同一片指面在同一参考贴纸旁从起转连续运动至少三个帧间隔，后段还须与原始方法匹配到的像素在两端重合。出现竞争手指或帧断档时放弃这次回推。通过后记为 `edge-onset-surface`，`intervals` 保存连续运动，`confirmation` 保存原始方法用于核验的区间和像素。回推得到的指别不能当作起转当帧的独立识别。

单个帧间隔的指腹运动若缺少一端的指尖观测，指别可能借用了另一根手指的运动。两组图库均须在起转时先观测到另一根手指，并在同一贴纸旁持续跟踪；随后至少三分之二的指腹样本须在区间两端都与共同指面吻合。原候选在该区间也有指面匹配时保留未定。通过后记为 `registered-pad-identity`，原候选与缺失帧仍可供核对。

当初始图库没有指面匹配、两轮归因均未定时，可用稍后连续两帧的指尖和可见贴纸找回起转时被分割的颜色轮廓。完整色块须连续可跟踪、包含已观测的贴纸碎片，并避开其他已跟踪贴纸的中心。从起转开始至少连续两个区间须有同一片指面与该色块共动，后续还须在原始贴纸轮廓上重新匹配同一片组织。通过后记为 `recovered-sticker-contour`，补回的二维参考轮廓以 `contour-` 前缀单独保存。`confirmation` 引用原先观测到的贴纸，实际受力贴纸保留为空。

窗口推理输入是 RGB、拨动边界和可见贴纸的二维几何。已有流程检查拨动前一帧、指尖接触和收指运动后仍缺少候选，才启用指面复核。多个训练机位须认出同一根手指的可见区域。临近帧可用双向光流补充指别，时间断档、尺寸变化和换拨均会中断追踪。至少连续三帧中，同一片指面须贴近同一张可见贴纸的边缘，扣除魔方整体移动后，两者的位移仍须吻合。其他手指有相近证据时保留未定。

逐拨输出在 `strokeEvidence.withLeadAndCurl` 中将此类命中标为 `registered-finger-surface`，记录指别、贴纸、帧段以及配准图像坐标系内的对应像素。它支持复核二维共动，指尖定位和三维物理接触须单独验证。未定窗口的 `fingerSurfaceAudit` 记录通过筛选的帧对数量和满足连续要求的接触片段数。

### 手背视角下的指面复核

手背朝向镜头时，画面下方可能同时看见同一只手的拇指和食指。只按画面左右两半独立比对，可能把它们分别认作左、右食指。可以在 v6 图库上用带双手遮挡标签的 Blender RGB 样本校准 v7。每个训练窗口需提供物理机位 `cameraGroup`，同一机位的不同姿态和左、右手动作共用该编号。用于评分的机位应单独留出。

```sh
python vision/joint_crops.py --surface-parts --base-model SURFACES_V6.npz --paired TRAIN_VIEWS --windows TRAIN_WINDOWS.json --model SURFACES_V7.npz
```

v7 用整幅双手可见轮廓筛选机位，再用同一组兼容机位匹配画面两侧。最多取五个独立机位投票，至少需要三个有效机位，且八成以上对双手排列方向判断一致。只有 RGB 已定位起转、前序归因仍无候选时，才执行这一轮拨动指判定。

`dorsalSurfaceAudit.onsetPairs[].directPatches` 保存相邻曝光中直接匹配为同一指别的连续区域，坐标对应 `sampleSize`。两帧都须独立认出组织，且光流往返、外观及对应点均通过检查。要确定拨动指，还需至少五个相同起始像素落入起转时持续随贴纸运动的指面轨迹。仅跟到皮肤或仅观察到支撑指时保留未定。通过复核的候选标记为 `surfaceCalibration: dorsal`，实际受力贴纸仍需单独验证。

v8 可以用同一校准命令接续 v7。训练样本的 `frontmost.npz` 需包含同尺寸、同帧序的 `mask` 和 `distal` 两个数组。前者标记最前方的解剖组织，后者标记深度测试后的远端指面，左食指、左中指、右食指、右中指的标签分别为 102、103、112、113，其余区域为 0。只有两份掩码指别一致的像素才进入新增图库。生成连续样本时，可固定指腹网格点相对贴纸的位置，记录转前间隙、起转角度以及之后仍可见的指腹组织，用于独立核验。

对于尚未确定拨动指的 RGB 粗分拨窗口，v8 用手腕和外侧指缘的方向核对机位。起转前一帧须在相对静止的贴纸旁看见指面，起转两端须直接认出同一片组织，随后还须有同一根手指随同一张贴纸连续运动的证据。判定使用四次连续曝光，后续遮挡允许保留已取得的证据。缺帧、机位匹配不足或起转时有其他手指竞争会保留未定。`padLoadAudit` 记录起转两端识别到的指别、随贴纸运动的指别和通过转前核对的指别。成功时 `seated-pad-motion` 保存转前间隙和后续像素轨迹，间隙以贴纸宽度为单位。该记录支持二维运动归因，视频不能直接测量指腹压力。

### 从 RGB 估计起转与接力时序

在已裁出的直立魔方 U 层单拨短片上，v5 窗口入口支持直接跟踪 RGB 贴纸。输入保留机位目录、原片帧号、PTS 和粗略时间范围。每个窗口设置 `boundary` 为 `coarse`，`preFrames` 可为空，在 `frames` 内为静止、起转和后续运动各留出画面。此模式可省略贴纸和手指坐标。

```sh
python vision/synthetic_fingers.py windows --method crop --model SURFACES_V5.npz --cube-geometry rgb --paired RGB_VIEWS --windows COARSE_WINDOWS.json --output RGB_ONSETS.json
```

贴纸跟踪器利用局部暗缝拆开相邻的同色贴纸，并在观测到的色块内恢复轮廓。相邻图像用中心和四角附近的双向光流对应贴纸。贴纸只漏检一帧时，可在重新看见后恢复原编号，要求多个样点往返一致、外观和面积吻合，而且邻近贴纸没有相近的匹配。遮挡帧的坐标和轮廓保持缺失；时间断档或连续两帧缺失会中断编号恢复。亮斑内部及外围同时表现为皮肤时，从白贴纸候选中剔除。拨动指归因时再用已配准的指面复核轮廓，候选贴纸的大部分可见区域已被识别为手指时，撤回这条接触证据。

起转估计用下部贴纸抵消整体平移。有至少三张下部贴纸支持整体旋转或缩放时，也会补偿这两种运动。随后检查多张上层贴纸相对本体的运动。对于每次曝光重复呈现两帧的视频，按不同曝光检查静止和起转，输出沿用原片帧号。`turnOnset.frames` 给出这个间隔，`speeds` 按输出中前置帧和拨动帧合并后的顺序记录，缺乏可靠对应的间隔记为 `null`。带粗边界时，起转附近需要有跨帧的指面与贴纸共动证据；两个指别的证据冲突或起转无法定位时保留未定。只凭后来出现的收指不能确定拨动指。

RGB 粗分拨窗口中，贴纸轮廓跟丢、无法定位起转时，会在相邻冷暖色块附近跟踪角点。下部多个分散的角点须能解释整块的平移、旋转和缩放，上部至少三个相邻角点须有一致的相对运动。检测仍要求先观测到静止，再观测到起转和持续运动。通过后起转来源为 `rgb-layer-corner-motion`，`cornerSpeeds` 保存逐间隔速度。指别与接触贴纸仍须各自取得观测证据。

若广角原片里手和魔方只占一小块，可先从视频按源分辨率截取包含双手的粗区域，再按窗口生成固定手部裁切。每个机位目录仍用原片帧号命名 PNG。下述两步分别生成裁切图像、运行同一指别模型。

```sh
python vision/prepare_hand_crops.py --paired NATIVE_VIEWS --windows COARSE_WINDOWS.json --output HAND_CROPS
python vision/synthetic_fingers.py windows --method crop --cube-geometry rgb --paired HAND_CROPS --windows HAND_CROPS/windows.json --model SURFACES_V6.npz --output CROP_PREDICTIONS.json
```

裁切取整段短片中位置一致的多色色块，两侧留出手部空间，逐帧直接截取原像素。定位不稳定、窗口已经接近满幅或输入至多 240×160 时保留原图。每个窗口有独立图像目录，原机位、输入尺寸及相对于输入图的 `x,y,w,h` 保存在 `handCrop`。贴纸和手部坐标以裁切图为准，回投输入图时加裁切左上角。指面证据先从 `sampleSize` 换算到裁切图尺寸。使用 `score_synthetic_fingers.py` 评分时，`--paired` 指向原机位的独立标注目录，评分器会把预测点映回输入图。

紧裁切内若常规贴纸跟踪没有可测速度，可再核对相连色块、红橙分界及相邻帧中唯一对应的局部图案。仅跟住色块而缺少本体参照时，`localStickerCenters` 独立记录这些二维轨迹，其编号只在本窗口的该字段内有效。若整段角点均有观测且只支持整块抖动，`rigidCropCandidate` 保存被撤回的起转候选。复核区间内，`fingerSurfaceAudit.onsetPairs` 记录共有本体贴纸、转层边缘和配准指面像素，未达到前置条件的测量值为 `null`。

复核起转误差时，在同一条 RGB 推理命令上追加 `--reference-onsets REVIEWED.json`，为每个选中窗口提供形如 `{"id":"clip-1","frames":[340,341]}` 的条目，组成 JSON 数组。两端分别为最后一帧转前画面和第一帧明确转层画面，中间可包含模糊帧。该对照只替换起转区间，保留同一批 RGB 帧、贴纸几何与指别模型。输出以 `reviewed-onset` 标明复核来源，`automaticFrames` 和 `automaticSource` 保留自动结果，便于分别统计。

启用 `--pad-tracks` 后，首拨仍未定且起转两端相邻时，`jointContactGapAudit` 记录四个候选在起转前是否同时观测到远端指关节与指尖、原图皮肤能否持续跟踪，以及接触边缘的贴纸是否相对本体同向移动。macOS 上可在同一命令追加 `--review-hand-context ORIGINAL_RGB_ROOT`，使用系统 Vision 从包含完整手部的原画幅补充关节候选。该目录按 `handCrop.sourceView` 存放原始 PNG，推理端会核对原图指纹与逐像素裁切。宽画幅和其水平翻转分别检测并映回原坐标，`wideHandContactAudit` 保留两次观测。直接接触复核要求两次观测都分开邻指，并确认同一指腹与同一张贴纸共同移动。接触贴纸的编号中断时，系统还会在起转前后寻找食指、中指分开的画面，从两端追踪各自的远端指关节和指腹。至少三张同层贴纸须通过原图往返匹配与逐张留出检验。两个方向跟到同一指腹、接触处仍有可见贴纸边缘、指腹运动与邻近转层吻合，且原图和翻转图排除其他候选时，才以 `bracketed-pad-with-neighbor-motion` 补报。此时 `contactSticker` 保留为空，邻近贴纸和分指帧可在 `wideHandContactAudit.separatedAnchors` 中复核。此入口需要本机 Swift 和 Vision。

同一批带标注的贴纸轨迹可用默认的 `--cube-geometry provided` 对照。两种模式分别标记为 `supplied-sticker-motion` 和 `rgb-sticker-motion`。已有明确分拨边界的连续双拨可用该边界配合跨界 RGB 运动辨别先拨与跟动，来源标为 `provided-handoff-with-rgb-motion`。单个接触间隔缺少匹配时，仅当两侧同一根手指与同一贴纸的像素、光流和位移均对得上，才以 `inferred-one-interval` 保存回推区间。真实视频适用性需用独立的拨动指标注核验。

RGB 粗分拨窗口中，若一次清楚的指面匹配靠近起转，系统可以沿该指面的像素向相邻帧追踪。两帧都有同一指别、同一贴纸轮廓、相符的位移和往返光流时，结果记为 `tracked-onset-surface`。其中 `anchorInterval` 是原始匹配，`trackedInterval` 是逐像素追踪的相邻区间。`sticker` 指画面中用来核对共动的贴纸，标记为 `stickerRole: co-moving-reference`。相邻两个面的贴纸可能随同一块共同转动，实际受力贴纸在这条证据中记为 `contactSticker: null`。


固定正交机位的 Blender 上层拨动样本导出时，使用 `rig_turns.u_pivot_angle(move, degree)` 设置上层转轴的 Z 角度。`degree` 是整段动作累计的无符号角度。从 U 面外侧看，`U` 顺时针，`U′` 逆时针。换手或换机位时转向仍由动作记号决定。可在训练或评分前核对渲染出的三个顶面贴纸中心：

```bash
python vision/rig_turns.py --paired PAIRED --windows WINDOWS.json --stickers STICKERS.json
```

此命令按窗口核对逐帧投影与预期转角，输出通过校验的累计转角（度）。训练集和验证集可分别运行。评分入口也可加 `--verify-u-rig STICKERS.json`。RGB 识别入口只读取图像。机位固定时，起转估计优先寻找在片段内持续静止、投影分散的贴纸，其中至少两张须在画面中贴纸分布的下半区，以减少高俯角下把旋转层误认作本体的情况。

### 完整 RGB 片段的首拨定位与指别训练

使用带 OpenCV 的 vision 环境，在本目录运行：

```bash
python vision/opening_stroke.py fit --train TRAIN.json --val VAL.json --anchors ANCHORS.json --output MODEL
python vision/opening_stroke.py predict --model MODEL --rgb RGB_DIRECTORY --fps 30
```

首版面向上层转动，候选为选手的左右食指、中指。每段使用原始顺序、连续编号的 `001.png` 等图像。训练和验证清单均为 JSON 数组，每项包含 RGB 目录 `directory`、录制或机位组 `group`、首拨手指 `driver`（无转层负例填 null），以及每对相邻画面之间转层是否运动的布尔数组 `moving`。关节参考清单每项包含 `directory`、`group` 和 `driver`，目录内需有 Blender 导出的逐帧 `labels.json`。参考图像只取训练来源，校准和测试机位分别留出。

输出的 `onset` 是最后转前画面和第一张转层画面的帧号对，`driver` 是通过阈值的手指。手指证据弱时可单独保留起转区间。输出的各指投票分数用于比较候选，尚未校准为真人视频上的正确概率。此入口离线使用完整片段估计本体与转层贴纸，并读取起转后的短时指腹运动。增加 `--reference 5 6` 可单独复核给定区间的指别，评分时与自动起转分别统计。

训练清单可给已有粗分拨的辅助片段加 `"roleOnly": true`，用于训练指别。起转分类器继续从完整片段和无转层对照学习。参考集中四种手指共享机位时，以 `pairGroup` 标识成组对照；独立划分训练与校准时，机位的所有衍生片段应留在同一组。新权重将训练样本中的指节、指腹配准到起转前的 RGB 画面，复用同一映射比较后续两张画面，再沿局部皮肤光流核对邻近转层运动。自动起转已检出且相差至多一帧时，采用贴纸观测到的起转区间。指定的人工区间直接用于指别复核。

食指和中指易重叠时，可训练额外的成对复核模型。训练清单中的正样本可用 Blender 的 `frontmost.npz` 和 `contact.json` 提供可见末节皮肤及指腹位置，每组覆盖同一机位下的四种拨动指。每组在起转前共用一次配准，比较两种同手指法在可见区域的差异，分别从起转和起转后两帧的可见指腹开始追踪。接触处贴纸跟丢时，使用分散的本体贴纸估计画面运动，再用至少两张相邻贴纸的相对运动核对指腹。连续两个相邻起转假设均支持同一候选时才采纳复核。推理只读 RGB。输出中的 `votes` 为初始识别器投票。`pairReview` 记录初始指别及跳过复核的原因，或记录各指的复核投票与局部接触支持度。新权重沿用基础模型的起转结果。

```bash
python vision/opening_stroke.py refine --base BASE_MODEL --train TRAIN.json --val VAL.json --output REFINED_MODEL
python vision/opening_stroke.py predict --model REFINED_MODEL --rgb RGB_DIRECTORY --fps 30
```

在已有成对复核权重上继续训练时，可以加入末节运动复核。用 `--distal-motion` 训练会读取训练集中可见的末节皮肤，在起转后第五帧把同手两根候选指共同对齐到 RGB 画面，再比较靠近、发力和随层运动的变化。两个复核器均偏向同一根手指且能观察到接触运动时，可补判原来的未定。两只手竞争时，改判还需要更大的票差。预测命令与上例相同，`previousReview` 保留上一层的判断和投票，便于追溯改判。

```bash
python vision/opening_stroke.py refine --distal-motion --base REFINED_MODEL --train TRAIN.json --val VAL.json --output DISTAL_MODEL
```

`--surface-flow` 在同一训练入口启用贴纸角点和指腹的双向复核。下面的 `REFINED_MODEL` 对应第一层成对复核权重，训练会重新拟合末节复核器并与这些基础权重一同保存。训练样本中的可见末节、相邻支撑指和指腹标注用于建立参考。推理时只读取 RGB 图像，在起转及后续第 2、5 帧重新寻找指腹皮肤，用前后帧的局部运动验证接触。多个分散的贴纸角点共同转动时，模型会估计接触位置附近的转层速度。原起转检测漏检时，角点和起转分类器需要在同一时段给出证据。对侧手指在连续三个起转假设中占优、角点也确认起转，但指腹接触证据不足时，输出未定。

```bash
python vision/opening_stroke.py refine --surface-flow --base REFINED_MODEL --train TRAIN.json --val VAL.json --output SURFACE_MODEL
python vision/opening_stroke.py predict --model SURFACE_MODEL --rgb RGB_DIRECTORY --fps 30
```

当起转已找到、指腹被挡住而两侧手指的判断冲突时，可以在上一步的模型上训练可见末节运动复核。训练需要按机位组成的四指对照，以及独立机位的转动和无转层校准片段。推理时把四种指法用同一映射对齐到画面，比较起转到后两帧、后两帧到后五帧的末节变化。两套参考样本在相邻时间窗口均支持同一手指、且没有更强的竞争手指时，才补判。输出中的 `pairReview.visibleTrajectory` 记录这项运动证据的强度。

如果自动窗口定位偏晚且指别未定，模型还会向前复核最多约 160 毫秒。贴纸先静止、随后连续两次同向旋转，且到原候选帧之间仍能测到局部运动时，才在较早区间重新确认指腹接触。成功后 `onset` 给出新区间，`initialOnset` 保留原区间。

```bash
python vision/opening_stroke.py fit-launch --base SURFACE_MODEL --train TRAIN.json --val VAL.json --output LAUNCH_MODEL
python vision/opening_stroke.py predict --model LAUNCH_MODEL --rgb RGB_DIRECTORY --fps 30
```

双指同时接触时，可以在上述起手模型上训练支撑指运动复核。每个训练机位提供左右食指、中指各一段首拨及对应的 Blender 可见表面标注。验证清单使用不同机位，包含转动和无转层片段。复核从固定层贴纸估计画面位移，要求多个区间的贴纸角点支持同向旋转，再同时比较食指和中指的末节运动。参考动作保留了支撑指受力后滑动的情况。模型在首拨仍未定时尝试补判，输出的 `pairReview.supportMotion` 记录被复核的候选和相对其他手指的运动优势。

```bash
python vision/opening_stroke.py fit-support --base LAUNCH_MODEL --train TRAIN.json --val VAL.json --output SUPPORT_MODEL
python vision/opening_stroke.py predict --model SUPPORT_MODEL --rgb RGB_DIRECTORY --fps 30
```

双手都在画面中时，可对已经给出指别的首拨也做复核。训练按机位提供四种指法的成组 RGB 帧、逐帧转角和可见手部表面标注。推理比较左右手各自可见区域在起转后的变化，在同一侧分别用食指和中指参考动作检查指形与运动。训练时逐个留出参考机位，由其余机位估计可覆盖的手部位置变化。只有至少两个参考机位能匹配画面，而且起转附近的相邻窗口都有指别证据时，才更换指别。若证据只足以排除原来的手，输出未定。`bilateralReview` 保留原指别、两侧的运动支持和四个候选指的证据分数。

```bash
python vision/opening_stroke.py fit-bilateral --base SUPPORT_MODEL --train TRAIN.json --val VAL.json --output REVIEW_MODEL
python vision/opening_stroke.py predict --model REVIEW_MODEL --rgb RGB_DIRECTORY --fps 30
```

斜机位可再训练一组额外的手部位置参考。每个训练机位各提供左右食指和中指四段有标注的上层首拨。识别时，四个候选共用同一组对齐和可见手指区域，并在相近机位之间核对指形与运动。贴纸角点断续时，连续、相对于魔方本体的运动可以单独恢复起转；零散运动还需要同一时间窗的指别证据。输出中的 `placementReview` 记录原始判断与采用的起转证据。

```bash
python vision/opening_stroke.py fit-placement --base REVIEW_MODEL --train ADDITIONAL_CAMERA_TRAIN.json --output PLACEMENT_MODEL
python vision/opening_stroke.py predict --model PLACEMENT_MODEL --rgb RGB_DIRECTORY --fps 30
```
