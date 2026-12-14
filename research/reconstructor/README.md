# 真人视频手指骨架工具

从 Windows 的 `D:\cube\reconstructor` 迁入。这里保留早期工具和固定机位的魔方识别实验。[reconer](../reconer/README.md) 是后续的自动复盘研究，两者独立运行。网站接入方向见[从真人视频复现选手指法](../../docs/product/recon/video-fingertricks.md)。

## 给一个视频画骨架

在仓库根目录运行下面的命令。把最后一个参数换成视频路径，建议使用单独的工作副本。

```sh
uv run --python 3.12 --with 'mediapipe==0.10.21' --with 'opencv-contrib-python==4.11.0.86' \
  python research/reconstructor/extract_hand_mask_video.py "/path/to/solve.mp4"
```

在路径后追加 `1 15` 可先跑前 15 帧。帧号从 1 开始，包含首尾。结果写到输入文件旁的 `solve_mask_vis_1_15.mp4`。**同名文件会被覆盖**，完整重跑历史样例前请先把输入复制到其他目录。

[导出脚本](extract_hand_mask_video.py) 用 OpenCV 解码，MediaPipe Hands 视频模式最多跟踪两只手，每只手绘制 21 个关键点和连线。未检出手的帧仍写入视频。导出使用固定帧率的 MP4V，无音轨，不保留可变帧率视频的逐帧时间戳。需要数帧、听声音或校准转动时间时请使用源视频。

## 4.375 样例的来源

以下时间来自 Windows 文件属性，均为北京时间。原仓库没有跟踪这份 Python 文件，不能从 Git 确认导出当时的精确版本。

| 文件 | 记录 |
| --- | --- |
| `extract_hand_mask_video.py` | 2026-02-14 19:47:15 创建，2026-02-25 16:37:06 最后修改 |
| `videos/4 4.375.mp4` | 输入，1920 × 1080，30 fps，523 帧，带音轨 |
| `videos/4 4.375_mask_vis_1_523.mp4` | 2026-02-14 20:37:54 创建，20:38:21 最后写入，分辨率和帧数与输入一致 |

迁移后已在 Mac 上用输入副本试跑前 15 帧，抽查首帧可见双手骨架。上述整段成片保留 Windows 导出版本。视频、抽帧、运行日志和依赖只在本地保存，克隆仓库后需要自行提供视频。

## 其他实验

在本目录执行 `pnpm install --frozen-lockfile` 安装独立的 TypeScript 依赖。`pnpm recon` 使用特定机位的采样坐标判断转动，依赖本地校准帧。单图遮罩见 [extract_hand_mask.py](extract_hand_mask.py)，网格定位见 [detect_cube.py](detect_cube.py)。这些工具与骨架导出可分开使用。
