# 魔方比赛视频整理

用选手照片将比赛视频分到同名文件夹。支持 macOS 和 Windows。原 [video-by-face](https://github.com/2017YANR02/video-by-face) 仓库的提交历史已合入本仓库，后续在这里维护。

## CubeRoot Dev

在 Mac 上打开「视频工具」里的「按选手分类」。用「选手照片库」管理参考照片，选择或拖入视频文件夹，点「移动分类」。应用显示已处理、匹配、未识别和失败数量以及预计剩余时间。点选手菜单可以打开对应文件夹。切换页面后再回来可继续查看，进度保存在仓库根目录的 `.local-data/video-by-face/latest.json`。

直接把视频原片移入旁边的「原目录名 按选手分类」目录，保留原文件名，不创建副本。已匹配的视频放进选手子目录，其余放进 `unknown/` 供复核。只处理输入目录第一层的视频，保留其他文件。目标目录已存在时自动加序号。停止后已移动的视频留在分类目录，未处理的视频仍在原处。

### 复核未识别视频

最近一次分类完成或停止后，点「复核未识别」。左边点缩略图播放，右边输入姓名或从照片库名单选择。点候选姓名可填入这一行，点「同上」沿用上一行，按回车到下一段。填写时在本机自动存草稿，留空跳过。开始新一批之前请先处理当前批次，入口跟随最近一次任务。

姓名框按照片库和本批目录实时匹配，支持中文、拼音、首字母和忽略大小写及重音的英文。输入唯一匹配的完整名或姓（如 `tymon`）即可归到对应选手。macOS 15 及以上会在输入时自动展开候选列表，开头匹配的姓名排在前面。单个候选按回车补全，多个候选用鼠标点选，或用上下键选中后按回车。按 Esc 收起列表。没有选定时，多人匹配的输入仍是草稿。右侧名单按钮也可以手动选择。名单外的姓名需点「设为新姓名」才计入归档。多人画面的裁剪备注可留在框里，随草稿保存。

点「删除」并确认后，单份原片会移到 macOS 废纸篓。需要找回时请在清空废纸篓前还原。旧版复制任务仍可选择只移走分类副本或同时移走两份。移走两份时会先核对文件内容。

点「归档」并确认后，只把已匹配的视频从 `unknown/` 移到对应目录。其余片段和备注留在列表。已有目录会保留排序字母，新姓名按输入创建目录。出现同名文件或文件变动时会提示检查。窗口和已有的分类清单同步更新。草稿与已确认的人名保存在 `.local-data/video-by-face/reviews/`，下次处理同一目录中未变更的文件时优先采用人工确认结果。替换原片后重新识别，`--no-cache` 可跳过人工确认与自动识别缓存。

## 按选手分类

安装 Node.js 24 和 uv，在仓库根目录运行。首次运行由 uv 按锁文件准备独立的 Python 环境。推荐 Python 3.12。

```sh
# 预览，只打印结果
node scripts/video-by-face/process-videos.mts "/Volumes/比赛素材/魔方比赛/REEL_0001"

# 在原目录旁创建「REEL_0001 按选手分类」，直接移动原片，保留原名
node scripts/video-by-face/process-videos.mts "/Volumes/比赛素材/魔方比赛/REEL_0001" --apply --move --workers 3
```

输入目录只扫描当前层。输出目录已存在时用 `--output <新目录>` 指定其他位置。移动模式仅支持同一卷，遇到同名文件不会覆盖。命令行单用 `--apply` 仍按旧版复制，Dev.app 明确传入 `--apply --move`。分类时保留照片库中的文件夹名，包括中文名前的排序字母。

在仓库根目录的 `.local-data/video-by-face/person/<选手名>/` 放清晰的单人正脸照，支持 JPG、PNG、WebP、BMP。也可以用 `--ref-dir <照片库>`。没有参考照的选手不能凭姓名识别。模型在 `.local-data/video-by-face/models/`，缺少时从 OpenCV Zoo 下载。识别在本地完成。照片、模型、抽帧和比赛素材都不提交 Git。

默认在视频的 10%、30%、50%、70%、90% 处取样。YuNet 检测各帧最大的人脸，SFace 比对照片。至少 2 帧匹配同一人且各自余弦相似度达到 0.40 才归类，其他放到 `unknown/`。可用 `--samples`、`--min-matches`、`--threshold` 调整。相似度不是准确率。多人同框、低头、遮挡或侧脸都可能误判，剪辑前请复核。用 `--workers` 限制同时解码的视频数。

### 加速与复核

Mac 预览、移动分类和复制 MP4、MOV 时，默认的 5 帧、2 票设置会先用 AVFoundation 在各时间点附近取样。5 帧中至少 3 帧支持同一人，其中 2 帧比阈值高至少 0.10，且其他人合计最多 1 票，才直接采用结果。其余视频用 OpenCV 在原时间点重新投票，两轮票数分开计算。Windows 直接使用 OpenCV。就近取样可能改变分数或归类，复核时可用 `--exact` 固定原时间点。

预览、移动分类和复制共用本机结果。再次整理同一目录时，只重新识别新增或变动的文件，每次复制仍生成独立副本。视频按文件标识、大小和时间戳核对。照片内容、选手照片路径、模型、识别参数或分类代码改变后重新计算。结果保存在 `.local-data/video-by-face/results/`，包含文件名、文件标识、归类和分数，不保存视频帧或人脸特征。可删除该目录清除缓存，或用 `--no-cache` 跳过本次缓存读写。

```sh
# 按旧版时间点从头复核，只预览
node scripts/video-by-face/process-videos.mts "/Volumes/比赛素材/魔方比赛/REEL_0001" --exact --no-cache --workers 3
```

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
