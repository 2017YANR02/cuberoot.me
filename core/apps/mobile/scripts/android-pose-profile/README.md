# Android 姿态推理算子计时

在仓库根目录运行 `core/apps/mobile/scripts/android-pose-profile/build.sh`，生成单独签名的 arm64 调试包。脚本使用 Android SDK、NDK、Git、zip 和项目的调试签名。首次构建会获取与应用 SDK 对应的 ncnn 提交及其子模块。

```sh
adb install --no-incremental -r -t .tmp/scratch/android-pose-profile/pose-profile.apk
adb logcat -v epoch 'CubeOps:I' 'CubeReview:I' '*:S' > .tmp/scratch/android-pose-profile/pose.log
```

从视频复盘页面选片并开始重建。每轮结束的 `Inference model=pose` 给出调用次数和姿态网络总耗时。系统热状态可用 `adb shell dumpsys thermalservice` 按相同时间轴采样。恢复日常调试构建时，安装 Gradle 生成的原始 APK。

- `CubeOps frame` 每次记录 ncnn 提取结果的墙钟、围栏等待、提交队列、上传记录、下载记录和读回收尾时间，单位为微秒。传输字节数为 ncnn 缓冲区的逻辑大小。
- `cpu` 按层记录 CPU 算子。每八次姿态推理抽一次 `gpu`，在原有提交边界读取 Vulkan 时间戳。键为同一构建的 `assets/review/pose.param` 中从零开始的层序号。负数键分别代表上传（−1）、下载（−2）和一次提交的设备端首尾跨度（−3）。同帧的多条记录需合并。截断或丢失层的日志不能用于完整归因。
- 围栏等待与 GPU 执行重叠。GPU 算子区间包括着色器内部的显存访问。采样帧有额外时间戳开销，可与同轮未采样帧的墙钟交叉检查。核对 `invalid=0`、调用次数、候选指纹，以及结果页的公式和时间戳。

用同一 APK 的模型结构汇总每轮主机耗时和逐层 CPU、GPU 耗时。GPU 秒数由本轮有效样本折算到全部调用。采集时只运行一个复盘任务，日志需包含完整轮次。汇总脚本会检查帧数和算子覆盖。

```sh
unzip -p .tmp/scratch/android-pose-profile/pose-profile.apk assets/review/pose.param > .tmp/scratch/android-pose-profile/pose.param
python3 core/apps/mobile/scripts/android-pose-profile/summarize.py .tmp/scratch/android-pose-profile/pose.log .tmp/scratch/android-pose-profile/pose.param > .tmp/scratch/android-pose-profile/operators.csv
```

[一加 PLU110 实测与本轮结论（2026-12-04）](history/2026-12-04-oneplus.md)
