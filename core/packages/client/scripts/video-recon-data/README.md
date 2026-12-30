# 视频复盘合成数据

离线生成三阶及多项目训练图片，或按打乱和解法生成连续视频、逐帧标注和动作时间。数据放在仓库根目录的 `.local-data/recon-synthetic/`。多项目视频复盘的模型导出和验收证据另存于 `.local-data/recon-multievent/20261228/`，浏览器运行时使用 `lib/video-recon/multi/` 的事件专用管线。

四阶的实拍识别、跟随裁切、本机网页和独立验收见[四阶实拍复盘](four/README.md)。下文介绍合成数据生成。

## 环境

使用已有 CubeRoot 工作区依赖和共享包构建。需要 Node、uv、带 libx264 的 ffmpeg 和 ffprobe。以下入口已在 Apple Silicon Mac 使用。从 CubeRoot 仓库根开始执行。

```sh
cd core
node --import tsx packages/client/scripts/video-recon-data/run.mts prepare
```

默认从 CubeRoot 相邻的 `magic-stew` 仓库通过 `git archive` 只提取 [c8f7f96 的 model-support](https://github.com/joongpa/magic-stew/tree/c8f7f96a48b81e22f2e16a1b5c8764f6a132ce7f/model-support)。可加 `--upstream /path/to/magic-stew` 指定已有克隆。若旧克隆缺少这个提交，可在其目录执行 `git fetch --no-tags origin main`，无需切换分支或合并。

`prepare` 在数据目录内的 `c8f7f96/` 准备 Python 3.13 与 Blender 5.1.2 的 bpy，无需桌面版 Blender。环境仅用于渲染，不安装训练框架。这个上游版本未声明仓库级许可，场景和脚本留在本机，分发前核对授权。

## 切换握姿与配对

在 `core/` 执行。切换 `--hand-source` 即可。每次换一个输出名称，或省略名称并使用不同的种子。

| 参数 | `clip` 的手部来源 |
| --- | --- |
| `stew` | 保留 Magic Stew 的 Blender 握姿，双手使用 StandardHold，指定左右单手时使用 OneHandGrip。连续模式加整方运动和有限的手腕跟转 |
| `sim` | 用本站 `/sim` 的双手模型和逐指动作，支持二、三、四阶 |
| `pair` | 同时生成 `stew/`、`sim/`，共用 `/sim` 编排的时间轴和半转方向。只支持二、三、四阶双手 |
| `auto`（默认） | 二、三、四阶双手选择 `sim`，其余有手的场景选择 `stew` |

```sh
node --import tsx packages/client/scripts/video-recon-data/run.mts clip --puzzle 333 --scramble "U R U' R'" --hand-source pair --seed 330 --name grip-training
node --import tsx packages/client/scripts/video-recon-data/run.mts clip --puzzle 333 --scramble "F' U2" --hand-source pair --seed 581 --name grip-validation
node --import tsx packages/client/scripts/video-recon-data/run.mts sets --name grip-sets --train grip-training --val grip-validation
```

- `pair` 输出左右同步的 `compare.mp4`，左边为 Magic Stew，右边为 CubeRoot。两边单独渲染实际遮挡和标注。核对相机、灯光、动作帧、逐帧转角及每个色块的空间位置和投影，全部一致才写入 `pair.json`。分别跑两条独立命令时，即便种子相同，转前准备时间也可能不同，比较时用 `pair`。
- `sim` 和 `pair` 通过 [HandsRig](../../app/[lang]/sim/engine/hands/handsRig.ts) 的预览模式加载本站 MANO 双手和指甲。复用 `prepareTwist`、`stageFollowing`、`tick` 及变形后的网格。准备、换握和收指期间魔方可以暂停。仅接受普通转动序列，未接入网页的富文本指法、额外的下一步预演或浏览器皮肤烘焙。Blender 独立着色，两套方案的手型、材质和运动都会影响训练结果。
- 需要能访问 `/sim` 静态资源，默认使用 `https://static.cuberoot.me`，可通过 `NEXT_PUBLIC_STATIC_ORIGIN` 指向提供相同资源的本地服务。手模加载失败时明确报错，可改用 `--hand-source stew`。临时网格只写入 `.tmp/scratch/`，结束时清理，模型不随仓库分发。
- `sets` 接受逗号分隔的配对目录名。用同一拼图、不同种子，按整段指定训练和验证，防止相邻帧分到两边。只收录完整且类别顺序一致的配对结果，检查 YOLO Pose 标签。输出的 `stew.yaml` 与 `sim.yaml` 各自使用对应的训练图片，共用两种手部画面等量混合的验证集。`splits.json` 记录来源。两个 YAML 都可作为 Ultralytics YOLO Pose 的 `data` 参数，路径指向本机数据目录。原始 PNG 不含对照标题或标记。
- 上述命令只生成和整理数据。正式对比保持两组的初始权重、训练参数、种子与总样本数一致，再用同一批未参与训练和调参的实拍视频检查。

## 三阶小样本训练

目前训练色块颜色和中心点。网页模型另有三类几何交点，并配套姿态拟合和动作搜索。下面的六类权重不可直接替换网站的九类模型。训练与 Blender 使用不同的 Python 环境。

在 `core/` 执行。已有环境可直接使用，首次安装时使用独立目录。训练使用 [YOLO11n Pose 初始权重](https://github.com/ultralytics/assets/releases/download/v8.3.0/yolo11n-pose.pt)。

```sh
job=../.local-data/recon-synthetic/grip-training-333
mkdir -p "$job/models"
uv venv --python 3.12 "$job/.venv"
uv pip install --python "$job/.venv/bin/python" ultralytics==8.4.234 torch==2.15.0 torchvision==0.29.2
curl --fail --location --output "$job/models/yolo11n-pose.pt" https://github.com/ultralytics/assets/releases/download/v8.3.0/yolo11n-pose.pt
printf '869e83fcdffdc7371fa4e34cd8e51c838cc729571d1635e5141e3075e9319dc0  %s\n' "$job/models/yolo11n-pose.pt" | shasum -a 256 -c -
```

确认本机资源和[计算规则](../../../../../docs/contributing/compute.md)后运行。每次实验使用新名字，训练两组时依次启动。默认 MPS、224 像素、每批 8 张、30 轮、种子 341。两组分别从相同的初始权重训练，色调、饱和度、拼接增强和翻转关闭。验证集来自 `sets`，选择权重后再评估独立留出的配对片段。

```sh
node --import tsx packages/client/scripts/video-recon-data/train.mts --dataset grip-sets --name example-1
node --import tsx packages/client/scripts/video-recon-data/run.mts clip --puzzle 333 --hand-source pair --scramble "x y' D' R U2" --solution "U2 R' D" --seed 691 --name separate-test
node --import tsx packages/client/scripts/video-recon-data/evaluate.mts --runs example-1 --test separate-test --name example-check
```

- `train.mts` 只用于本机小样本实验。训练日志、设置、`results.csv` 与 `weights/{best,last}.pt` 在 `grip-training-333/runs/<名称>/` 下。训练期间保留按轮更新的断点和周期检查点。资源监控记录启动标识、Swapouts、内存压力、空闲和非活跃页、进程组 RSS。8 GiB RSS 上限，余量至少 2 GiB，触发保护时停止并保留记录，不自动重启。运行时监控无法阻止内核首次换出。
- `train.mts --mixed` 使用同一批配对数据，只训练一个混合模型。按片段名和帧号排序后交替取两种手部画面，每个时间点只出现一次。总训练图数和共用验证集保持不变，选图记录见 `mixed-sets/<名称>/sources.json`。
- `evaluate.mts` 的 `--runs` 可用逗号分隔多个实验名。对同一批图片用各自的 `best.pt` 推理，输出 `report.json` 和每帧计数。仅计色块中心可见的标注。按颜色与距离一对一匹配，位置容差为裁切图边长的 5.5%，框置信度至少 0.25，关键点置信度至少 0.5。该命中率与训练日志里的关键点 mAP 是两种指标。
- 可选 `--real` 使用本机 `grip-training-333/real-check/` 已固定的实拍裁切、稀疏参考点和校验清单。只衡量给定裁切中已标色块的命中率，未标区域无法统计误检。实拍样本由 AI 读图标注，未经人工复核。正式验收仍需独立拍摄场景、完整标注和端到端复盘测试。
- 单独评估另一批实拍时，用 `--real-only real-extra` 或 `--real-only real-low` 替换 `--test separate-test --real`。各本地目录都保留 `crops.json` 的帧号和裁切位置、`point-check.json` 的颜色和中心坐标、`manifest.sha256` 的文件摘要。实拍文件只在本机使用。

### 模拟拍摄条件与复测

在 `core/` 下选用已有的三阶配对数据。示例沿用上面的 `grip-sets` 与 `separate-test`。两组训练的种子相同，可用 `--seed` 改变这一对实验的训练随机数序列。生成数据用的种子单独记录在 `splits.json`，训练不会改动原图或标注。

```sh
entry=packages/client/scripts/video-recon-data
node --import tsx "$entry/train.mts" --dataset grip-sets --name camera-example --camera
node --import tsx "$entry/train.mts" --dataset grip-sets --name balanced-example --camera --balance-colors --epochs 45 --seed 341
node --import tsx "$entry/evaluate.mts" --runs example-1,camera-example,balanced-example --test separate-test --name camera-comparison --diagnostics
```

- `--camera` 只在训练时读原片段的 16 位实例图。按可见色块调整配色，避开手和背景，再随机模拟白平衡、明暗、运动模糊、分辨率下降和 JPEG 压缩，并增加旋转和透视变化。需要保留原配对目录，暂不和 `--mixed` 同用。每轮在 `camera.jsonl` 累计处理图数、重配色图数和模糊图数。
- `--camera --balance-colors` 约保留 20% 的原配色。其余按魔方的 24 种空间朝向随机重排六色，保持对面关系和手性，同步更改标签。重配色时混用高饱和度和接近渲染原图的色板。`class_counts` 按数据集中类别顺序统计几何变换前的标签数。
- `--diagnostics` 保留原始 `report.json`，另存三个对照。每帧在所有参评模型中过滤后的最少预测数为上限，按框置信度从高到低取相同数量，结果见 `report-equal.json`。增删参评模型会改变上限。等量对照需要同时运行所有要比较的模型，只用于分析。
- `report-pixel.json` 只尝试修正颜色。以预测点为中心，在边长为预测框短边 30% 的方形区域中取 7×7 个像素样本。至少 30 个样本的色相、饱和度和亮度指向同一颜色时才采用该颜色。位置、分数和数量均保持原值。`report-equal-pixel.json` 同时使用两种对照。三种对照均不参与选取训练权重。

## 生成

以下命令在 `core/` 执行。每次写入一个新目录，名称重复时拒绝覆盖。省略名称时用模式、项目和种子命名。省略种子时随机产生并记在 `request.json`。

```sh
# 只核对 11 种拼图的示例动作与还原状态，不渲染
node --import tsx packages/client/scripts/video-recon-data/run.mts check

# 上游原版三阶图片和九类 YOLO 关键点
node --import tsx packages/client/scripts/video-recon-data/run.mts stills --count 1 --seed 311 --name still-example

# 未提供解法时按相反顺序执行逆动作
node --import tsx packages/client/scripts/video-recon-data/run.mts clip --puzzle 222 --scramble "R U R' F2 U' R2" --fps 30 --frames-per-move 10 --size 432 --samples 20 --seed 721 --name example-222

# 指定打乱与解法，先检查动作合法性与末态
node --import tsx packages/client/scripts/video-recon-data/run.mts clip --puzzle 444 --scramble "Rw U2 Fw R'" --solution "R Fw' U2 Rw'" --name example-444
```

- `check` 也接受 `--puzzle`、`--scramble`、`--solution`、`--seed`。逐步对照网格变换和模拟器矩阵。魔表使用共享联动规则并核对 18 个表盘的终态。
- `clip` 默认三阶，可选 `222`、`333`、`444`、`555`、`666`、`777`、`pyram`、`skewb`、`minx`、`sq1`、`fto`、`clock`。模拟单件拼图，不模拟多盲换方、最少步解题过程或计分。Clock 的合成动作仍可用于通用数据工具，但不进入多项目视频复盘事件列表。
- 每步用空格分开。五魔例为 `R++ D-- U'`，金字塔小写表示角尖，SQ1 例为 `(1,0) / (0,3)`。魔表用 `UR3+ D2- y2 UL1+ ALL3-` 等拨盘和翻面记号，不接受独立末尾针脚记号。省略打乱时使用短示例，不用于比赛。
- `--hands both|left|right|none` 控制手的数量和左右，默认双手，魔表默认无手。单手只提供上游握姿。快速转层和异形拼图可能穿插，不能用作真人指法真值。魔表采用简化双面模型，针脚在动作边界切换。
- `--size` 为方形画面的像素边长，默认 320。`--fps` 默认 30，`--frames-per-move` 默认约四分之一秒，每步平滑加减速。每像素 Cycles 采样数 `--samples` 默认 12。连续模式使用清晰帧，保持镜头和握姿连贯，没有复现实拍的所有模糊和光照。长序列或批量计算遵守[本地计算保护](../../../../../docs/contributing/compute.md)。

## 输出与核对

`stills` 直接调用上游 `apply_blender_cube_moves.main()`，保留原生 `images/`、`pose/`、`masks/`、类别清单和元数据。标签包含三类几何交点和六种颜色。上游用临时五帧片段模拟压缩痕迹。

`clip` 复用 CubeRoot 的网格、动作选择和转轴，以及上游的场景设置、`RenderedVisibility`、`clear_sticker_support`、`coverage_at_point` 和 YOLO 行写入函数。每帧遮挡来自同次渲染的 Cryptomatte 覆盖率。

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
