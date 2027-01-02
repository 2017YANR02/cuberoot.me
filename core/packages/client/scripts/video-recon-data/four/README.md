# 四阶实拍复盘

四阶实拍可以选填打乱。视频工具和提交复盘都在浏览器内处理原片。命令行仅用于开发和对照。

## 四至七阶共用识别流程

- 网页与本机命令行都调用 [reviewMultiVideo](../../../lib/video-recon/multi/client.ts)。[Worker](../../../lib/video-recon/engine/multi.worker.ts) 通过 WebCodecs 取帧，复用 [ONNX 推理](../../../lib/video-recon/engine/inference.worker.ts)、[跟踪](../../../lib/video-recon/multi/native/survey.ts)、[光流](../../../lib/video-recon/multi/native/flow.ts)、[搜索顺序](../../../lib/video-recon/multi/native/trials.ts)、[双向读取](../reader/src/nxn/read.rs)和[回放核验](../nxn/shared.mts)。四阶低帧率读法见 [sparse-review.mjs](sparse-review.mjs)。使用统一的[时限](../../../lib/video-recon/multi/time-budget.ts)。
- 视频复盘全流程禁用 Python。共享的 [Rust 核心](../../../lib/video-recon/pose-fitter/kernel/src/lib.rs)来自三阶。修改计算代码后，按需重建三阶和高阶模块。高阶在客户端目录运行 `node scripts/video-recon-data/nxn/build-web.mjs` 和 `node scripts/video-recon-data/four/build-sparse.mjs --wasm-only`，需要 Cargo 目标 `wasm32-unknown-unknown` 和 `wasm32-wasip1`。最后在仓库根目录运行 `node core/scripts/build-video-recon-workers.mjs`，校验已固定的 OpenCV 等预编译资源并生成 Worker。
- [网页入口](../../../lib/video-recon/multi/client.ts)为每次复盘创建独立 Worker，包括开发环境里的重试。验证移植时应在没有本机复盘接口的浏览器环境中，按相同原片、打乱、起止帧及裁框重新识别。用[回归检查](../regression-nxn.mts)核验构建、输入和整把终态，再按时间顺序比较贴纸状态。两端的解码、取景和浮点运算存在差异，终态还原不能证明每一步一致。

## 网页复盘

打开[四阶视频复盘](http://localhost:3000/zh/frame-count?mode=detector&event=444)，导入视频，拖动时间线两端选择区间。桌面上有其他魔方时，可用排除区域框住干扰物。填入本次打乱，点“开始复盘”。裁框和排除区域限制定位范围，识别动作的取景框仍然跟随魔方。

## 迁移与验收

1. 保存旧版成功样本的原片、打乱、起止帧和结果。运行时只提供输入。
2. 两个网页入口使用同一浏览器 Worker。复用上游定位模型和原有 Rust 读取器，整帧只用于定位。跟丢后重新定位，再从跟随画面读取动作。
3. 先在没有本机接口的浏览器中核对移动目标，再对照确认过的实拍。逐把列出六面终态、逐步差异和耗时。合成片不能替代历史实拍验收。

## 命令行

在 Mac 上使用 Node、tsx 和 Playwright Chromium。遵循[机位确认规则](../../../../../../.agents/skills/video-recon/SKILL.md#选片与确认)和[计算保护](../../../../../../docs/contributing/compute.md)。先生成 Worker，然后在 `core/packages/client` 目录选择一个命令。先后两次核对同一份确认记录、原片标识和首尾时间。未确认的机位不会启动识别。

~~~sh
node --import tsx scripts/video-recon-data/four/run.mts --video "$MOVIE" --out "$OUT" --selection "$SELECTION" --id "$ID" --scramble "$SCRAMBLE" --start "$START" --end "$END"
node --import tsx scripts/video-recon-data/nxn/run.mts "$MOVIE" "$OUT" "$REQUEST" --selection "$SELECTION" --id "$ID"
~~~

高阶请求 JSON 指定 order、scramble、start、end。可选 seconds 表示已知成绩，crop 和 exclusions 以原片像素表示裁框和排除区域，每个框依次为横坐标、纵坐标、宽、高。末帧按播放器规则计入。每次使用全新输出目录。命令只向隔离的本地浏览器提供文件和参数，禁止外部请求，重新读取原片。搜索和重试共用单把预算。

结果为 result.json，四阶便捷入口写入 given-follow 子目录并保留 playback.json。四阶可显式指定 --reference 在自动识别失败后另存 reference.json，仅供人工对照，不覆盖自动结果或计入通过率。资源与进度记录在仓库的 .local-data/video-recon/four/runs 下。

## 如何读画面

- [实时取景](../../../lib/video-recon/multi/four-focus.ts)在短边和长边均不超过 384 像素的图像里检测成片的颜色边界和运动，用速度预测短时位置。可疑跳变需要后续帧确认，短时遮挡时放宽框，长时间没有证据就撤下提示。预览与原视频分开。四阶 1× 直录相机轨道，开始录制前主动选择数字变焦时保留手动变焦。
- [视频时钟](../../../lib/video-recon/multi/native/source.ts)按原片时间戳选区，稀疏四阶搜索在内部保留 25 Hz 步长，回放使用原始时间。
- [选手视角](../../../lib/video-recon/multi/four-grip.ts)根据逐帧姿态和 24 种整体朝向恢复起手与转体，逐步核对 96 枚编号贴纸的置换。原始识别动作保存在 `diagnostics.playerView.sourceMoves`。转体不计入 STM。
- [播放器](playback.mjs)从最后一步附近选择至少两个面有足够颜色证据的画面，供“跳到末尾”显示。选帧不改动动作时间、步数或验收结果。旧数据没有取景证据时，仍定位到最后一步的结束时刻。
- [自动跟随](../../../lib/video-recon/multi/native/tracking.ts)结合检测框、颜色与运动信息，在稳定区域再次查找魔方。Rust 核心对整段候选轨迹评分，近景视图供四阶网格识别。
- [网格与转动](../reader/src/four/lattice.rs)将四阶的朝向、投影大小、每面 16 个贴纸位置与色块证据对齐。尝试相机变化和不同层宽、角度的合法转动，每帧保留多条可能路径。三阶原版关键点模型可以找出部分色块，但三阶每面 9 格的几何关系无法直接描述四阶。
- [双向搜索](search.mjs)先确认结尾复原。已知打乱时用它约束开头，未知时从复原状态倒推，比较起始稳定度、开头和全程的图像吻合度。确定初态后，再让正向、反向和不同跟随尺度的路径在相同时刻附近衔接。[合并](fuse.mjs)检查状态一致性并排序。[记谱整理](turns.mjs)只允许等价的整段贴纸置换。`asSeen`、`interpretation` 和 `estimated` 保留推断依据。
- 无打乱时，如果从尾部倒推还不能确认初态，保留至多两条全程吻合度较高的轨迹，从约第 3 和第 4 秒向开头重新搜索。短片的起点不超过一半。只有至少两条稳定轨迹支持同一初态才接受重试结果。
- 若连续两次相对面的宽转后马上发生外层反向转动，程序会检查另一条观测轨迹。只有另一条路径也支持中间状态，且改写前后 96 枚贴纸的位置完全一致，才在排序后保留第一步宽转、再记单独的内层转动。记录中标明估计值和原始动作。
- 宽转方向模糊、其间夹着另一面的外层调整时，另一条轨迹须连续多帧支持更短的转法，且图像评分比原轨迹高出 0.025 以上，才合并冗余动作。配棱时，对特定相邻三层转动与对面外层调整的顺序作推断。两类改写都检查整段 96 枚贴纸的置换，保留原始记谱并标注估计。置换相同不能证明遮挡时的手法或先后次序。
- 内层四分之一转后紧跟同面宽层半转时，两步后的状态也可以由反向的宽层和外层各转一次得到。只有另两条正向轨迹都支持中间状态、画面评分各自高出 0.025 以上 且后续状态也吻合时，才采用这一解释。原判读和证据留在 result.json，两个动作标记为推断。
- 画面模糊时，一个宽转可能被读成外层、整颗转体、内层三个动作。若另两条路径在同一段时间已观察到完整宽转后的状态，且改写不改变 96 枚贴纸的置换，则合并为宽转与转体，并把观察与估计分开记录。
- 完成中心前，若三层四分之一转和对面的宽层、外层半转连续发生在四帧内，两次半转在最外层相互抵消。程序按宽转接单独内层的方式记谱，核对整段置换，保存原判读和其他路径的支持情况。这个等价分法属于推断，无法单凭终态确认。
- [回放](playback.mjs)逐项检查导出动作能否重现中间状态。`candidate` 表示程序找到可以复原的候选，完整性与动作准确率须另验。[评分](verify.mts)只在识别结束后使用外部参考，以独立的 cubing.js 四阶模型比较起始状态、每次转层后各编号块的置换和方向、时间顺序及复原终态，允许整体转体。
- 若结尾未拍到稳定复原状态，可能返回 `no-finish`。无打乱开头证据不足时返回 `ambiguous-initial-state`。`no-opening` 和 `no-consistent-path` 分别表示无法定位起手、前后路径未能接成完整解法。请保留失败样本和对应日志。

## 验收范围

[首尔决赛五把的来源与口径](../../../../../../docs/product/recon/README.md#四阶固定回归样本)是开发回归集，五把在两个模式里重复使用，不作十条独立样本。已参考评分调整搜索和记谱参数。未知场景、不同编码、重新拍摄、手部遮挡和设备性能需单独评估。视频帧率和预览速度不能代表整把复盘速度。

## 从已保存的结果复验

[audit.mts](audit.mts) 只读已有的网页复盘日志或命令行 playback.json。单独准备一个 UTF-8 JSON 数组，每个对象包含以下字段。

| 字段 | 内容 |
| --- | --- |
| replay | 以清单所在目录为基准的本地日志路径。每份日志只计一次 |
| mode | 有打乱用 given，无打乱用 unknown |
| scramble | 独立核实的真实打乱。无打乱结果也在这个阶段提供，绝不传给无打乱识别程序 |
| solution | 独立核实的完整解法，使用空格分隔的动作，删除注释，保留必要转体 |

在 core 目录执行下列命令。把路径换成对应验收清单。命令输出每把的逐步结果、第一处分歧和两种模式的汇总。只有所有行都通过才返回成功。首尔样本和引用只存于本机，识别程序无需这些文件。

~~~sh
node --import tsx packages/client/scripts/video-recon-data/four/audit.mts \
  ../.local-data/recon-multievent/20261229/8d-GJ-5T3q0/five/site-final/cases.json
~~~

时间检查包含帧时刻递增、动作先后顺序和时间范围。纯命令行的 playback.json 没有独立的输入框记录，需配合 result.json 的输入核对。网页日志含有 inputScramble，会额外检查是否留空或与真实打乱相同。此命令无法验证遮挡处的手法或每一步具体起止帧。
