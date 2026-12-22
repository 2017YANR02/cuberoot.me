# 魔方比赛视频整理

用选手照片将比赛视频分到同名文件夹。支持 macOS 和 Windows。原 [video-by-face](https://github.com/2017YANR02/video-by-face) 仓库的提交历史已合入本仓库，后续在这里维护。

## CubeRoot Dev

在 Mac 上打开「视频工具」里的「按选手分类」。用「选手照片库」管理参考照片，选择或拖入视频文件夹，点「开始分类」。应用显示已处理、匹配、未识别和失败数量以及预计剩余时间。点选手菜单可以打开对应文件夹。切换页面后再回来可继续查看，进度保存在仓库根目录的 `.local-data/video-by-face/latest.json`。

这个入口只按人脸复制分类，不校正或重命名原片。已有同名输出目录时自动加序号。停止后保留已生成的副本。再次开始会创建新的一批。

## 按选手分类

安装 Node.js 24 和 uv，在仓库根目录运行。首次运行由 uv 按锁文件准备独立的 Python 环境。推荐 Python 3.12。

```sh
# 预览，只打印结果
node scripts/video-by-face/process-videos.mts "/Volumes/比赛素材/魔方比赛/REEL_0001"

# 在原目录旁创建「REEL_0001 按选手分类」，保留原片和原名
node scripts/video-by-face/process-videos.mts "/Volumes/比赛素材/魔方比赛/REEL_0001" --apply --workers 3
```

输入目录只扫描当前层。输出目录已存在时用 `--output <新目录>` 指定其他位置。Mac 同卷 APFS 优先克隆，修改副本不会影响原片。其他文件系统需留足复制空间。分类时保留照片库中的文件夹名，包括中文名前的排序字母。

在仓库根目录的 `.local-data/video-by-face/person/<选手名>/` 放清晰的单人正脸照，支持 JPG、PNG、WebP、BMP。也可以用 `--ref-dir <照片库>`。没有参考照的选手不能凭姓名识别。模型在 `.local-data/video-by-face/models/`，缺少时从 OpenCV Zoo 下载。识别在本地完成。照片、模型、抽帧和比赛素材都不提交 Git。

每段在 10% 至 90% 的位置均匀抽 5 帧。YuNet 检测各帧最大的人脸，SFace 比对照片。至少 2 帧匹配同一人且各自余弦相似度达到 0.40 才归类，其他放到 `unknown/`。可用 `--samples`、`--min-matches`、`--threshold` 调整。相似度不是准确率。多人同框、低头、遮挡或侧脸都可能误判，剪辑前请复核。用 `--workers` 限制同时解码的视频数。

## 方向、成绩和轮次

以下命令在 `scripts/video-by-face/` 中运行。先预览，再决定是否加 `--apply`。

```sh
# 预览方向、成绩和人脸分类。--skip-classify 可只处理前两步
node process-videos.mts "/path/to/videos" --orient --ocr

# 按修改时间递归分组，默认相邻间隔达到 10 分钟就分开
node group-by-date.mts "/path/to/videos" --gap-minutes 10
```

**加上 `--apply` 后，方向校正和 OCR 会先改动原目录里的视频。** 方向校正只更新 MP4 / MOV 的显示矩阵，原版进入系统回收站。OCR 用末尾的计时器读数重命名，例如 `4.716.MP4`。预览时各步骤都读取现有原片，实际校正后的识别结果可能变化。按时间分组加 `--apply` 后会移动文件并加序号，单段保留原位，已有分组跳过。可用 `--no-recurse` 限制当前层，用 `--ext MP4,MOV` 过滤扩展名。

底层命令可独立运行。直接运行 `classify.py` 沿用旧版的移动模式和 3 帧、1 票、0.35 阈值。用 `--copy` 保留原片，或使用上面的 TypeScript 入口。

```sh
uv run python classify.py "/path/to/videos" --dry-run
uv run python orient_videos.py "/path/to/video.MP4" --dry-run
uv run python ocr_timer.py "/path/to/video.MP4" --debug
uv run python ai_ocr_timer.py "/path/to/videos"
```

辅助 OCR 抽帧与索引保存在 `.local-data/video-by-face/jpg/need_ai/`，请先完成这一批的复核再抽取下一批。按 [人工复核流程](.agent/workflows/ocr.md) 核对读数后，先用 `uv run python ai_ocr_timer.py --apply "4.098, 4.574, 3.455" --dry-run` 预览，确认后去掉 `--dry-run`。已知 OCR 难例见 [历史记录](handoff.md)。

按比赛、项目和轮次建立目录见 [抓比赛成绩](USAGE.md)。
