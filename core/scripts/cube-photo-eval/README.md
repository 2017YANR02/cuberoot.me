# 拍照查公式的 Blender 离线评测

从项目公式库构造可解状态，将现有速拧魔方几何导入 Blender，用 Cycles 渲染透视照片。无需登录、联网或上传图片。脚本只用于离线研究，正式入口仍使用[共享识别内核](../../../docs/product/cubing/cube-photo-lookup.md)。

## 运行

在 `core/` 下执行。使用现有工作区依赖和 PATH 中的 Blender，已使用 5.2.3 LTS。批量任务先遵守[本地计算保护](../../../docs/contributing/compute.md)。下例适用于获准受监控运行的 macOS 评测。`--monitored` 不提供系统级防换出，也不能代替授权。

```sh
pnpm photo:eval render --session study --dataset three --size 3 --groups 40 --seed 371 --monitored
pnpm photo:eval score --session study --dataset three --name baseline --yolo --monitored
pnpm photo:eval score --session study --dataset three --name trial --split dev --assist --monitored
pnpm photo:eval report --session study --dataset three --name trial --base baseline
# 固定候选方案后，用一个新结果名对照完整数据，包括留出组
pnpm photo:eval score --session study --dataset three --name candidate --assist --monitored
pnpm photo:eval report --session study --dataset three --name candidate --base baseline
# 二阶缺一角阶段使用独立数据集
pnpm photo:eval render --session study --dataset lastslot --size 2 --last-slot --groups 12 --seed 6151 --monitored
pnpm photo:eval score --session study --dataset lastslot --name trial --assist --monitored
pnpm photo:eval report --session study --dataset lastslot --name trial
```

- 同一轮任务共用 session 和保护基线，按 dataset 隔离样本。输出位于仓库根目录的 `.local-data/cube-photo-eval/<session>/<dataset>/`。直接打开结果名对应的 HTML，图片相对引用同目录的 `images/`，可离线筛选。各轮结果分别保存为 JSON，逐图诊断在 `<name>.details/`。
- 二阶和四阶分别用 `--size 2` 和 `--size 4` 渲染，给每个阶数单独的 dataset。评分和报告命令只需切换 dataset。自动判阶不使用渲染时的 `--size`。
- 渲染会保存 `manifest.json`、`catalog.json`、每张图片的相机参数、灯光、物理角点与 PNG 摘要。程序中断后用相同参数续跑，校验完成的图片并跳过已保存记录。更改场景或渲染器后另选 dataset，改变评分实现或参数后另选结果名。
- 每秒采样，记录系统启动标识、Swapouts、内存压力和进程组 RSS。进程组上限 4 GiB，启动要求保守余量至少 6.5 GiB，运行至少 2 GiB，磁盘至少 4 GiB。出现新增换出、异常压力、越限或采样失败即停止。若触发保护，先保留证据并人工复核，禁止自动重启或重设基线。
- 同一进程顺序渲染或评分。可选 `--yolo` 在本地加载[视频复盘](../../packages/client/lib/video-recon/README.md)的两个既有 ONNX 模型，通过 WASM 单线程推理。每张图从整图检测开始，不使用相邻帧、正确角点或正确颜色。没有重新训练或打包模型。
- `--yolo` 对每张图独立测检测覆盖和判色。`--assist` 在二阶、三阶和四阶上评测补识别。只在 CV 未返回指定类别的公式时才尝试模型拟合和查公式，保留已有答案，包括事后验解未通过的答案。两个参数可以同时使用，模型首次加载耗时未计入单图延迟。离线与网页共用单帧检测器和三面网格拟合。网页按全部类别的返回结果决定是否自动重试，有可用公式时保留普通结果，由用户决定是否增强。离线的指定类别成功率不能当作网页自动补查成功率。权重来源和发布条件见视频复盘 README。

## 如何读结果

每组固定公式状态、持方、视角、焦距、倾斜、塑料色料、光泽和桌面，分别拍摄柔光、暖光、冷光、混光、侧影、反光、逆光和暗光。每五组保留最后一组，所有同组照片只进入同一个集合。比较时按组看变化，不能将八张相关照片视为八个独立场景。同一公式可能在不同组重复，留出组检验的是场景变化。

状态由公式逆转和顶层调整生成，出图前用冻结的本地公式库验证该类别有解。测试库包含项目快照和离线参考公式，和线上实时库的排序、覆盖率可能不同。只测目标类别第一条返回公式，未含其他类别、备选公式或人工校正。各阶分开统计。下表按顶面、前面、右面的顺序列出参与定位和判色评分的色块数。

| 阶数 | 类别与前提 | U / F / R | 合计 |
| --- | --- | --- | --- |
| 二阶 | 底面同色的 CLL、Ortega OLL、EG1、EG2、Ortega PBL | 4 / 4 / 4 | 12 |
| 二阶缺一角 | 底面三格同色的 TCLL±、TEG2+、LS1–LS9 | 4 / 4 / 4 | 12 |
| 三阶 | OLL、PLL、ZBLL、CMLL、OLLCP | 9 / 3 / 3 | 15 |
| 四阶 | 降阶后有 PLL 特殊情况，分别查 PLL 或 OLL 特殊情况公式 | 16 / 4 / 4 | 24 |

1. 自动流程按 WebP 质量 86 重编码、共享缩图、默认三阶优先自动判阶，取第一候选。计时包括定位、判色、状态恢复及指定类别的本地查询，不含文件解码、网络和辅助实验。二阶默认底面同色，渲染时指定 `--last-slot` 可改为底面三格同色。该选项模拟用户选择的阶段，对普通识别和增强识别使用相同条件，只传入状态恢复。缺一角快照每类仅一例，三面不足以唯一确定状态时，即使真值公式已知也可能无法作答。
2. 角点来自 Blender 的世界坐标投影。网格通过要求阶数正确，每一格取样中心都落在对应格中央 80% 边长范围内。二阶取完整三面，三阶和四阶取顶面及两侧顶行。四阶安全区按渲染模型的实际内外层宽度计算。给定角点重跑只替换定位和阶数，用来观察定位以外的误差。
3. 初判色包含低置信度观测，不含魔方约束推断。`--yolo` 单图检测用相同像素，评分时按投影安全区配对，一区保留置信度最高的一点。请同时看配对覆盖率和已配对判对率，未检出不算判对。这项诊断与模型独立拟合的补识别分开统计。
4. 将返回动作连同前后顶层调整应用到渲染前的状态，按类别目标验解。阶数正确且满足目标算答对，返回公式但阶数错误或未满足目标算答错，没有该类别结果算未答。部分目标无需完整恢复。完整状态指标要求唯一候选的全部物理颜色与真值一致。

补识别在读取标准投影前，仅用模型检测框、无序色块中心与图像尺寸[自动判阶并拟合网格](../../packages/shared/src/cube-photo/pose.ts)。评测程序不传入真实阶数、角点或颜色。使用模型判定的阶数恢复状态，沿用该阶的合法性检查和候选全量验解，模型观测不标为用户改色。

逐图记录中，`detectedSize` 是 CV 判定的阶数，`assisted.detectedSize` 是模型拟合出的阶数。后者为 `null` 时，用 `assisted.used` 区分未触发补识别和已尝试但未拟合出网格。旧版三阶记录没有这个字段。拟合出网格不保证阶数正确或网格通过。报告可单独筛选模型判错阶数和未拟合出网格的图片。

合成图只覆盖标准色序、无遮挡的三面视图。未建模真实相机的自动白平衡、传感器噪声、运动模糊、手、中心图案、复杂背景或非标准贴纸。三阶类别和持方采用固定循环，类别内持方分布不均。快照中的 CMLL、OLLCP 只有少量案例，缺失的公式可能让错误状态只表现为未答。对照适合定位失败原因和比较同图差异，不能估算用户实拍成功率。
