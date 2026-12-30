# 复盘

先读 API 与缓存契约，采集/收录再读对应流程；视频识别研究另进入 research/reconer/ 并读取其四份必读文档。

事实源：core/packages/shared/src/recon；API recon 路由；Web recon 页面；ground-truth fixtures。

开始：[本专题入口](recon-api.md)。

## 视频复盘的取材顺序

维护者于 2026-12-28 指定优先使用自己拍摄的素材。先找能匹配的比赛原片和[本站复盘](https://cuberoot.me/zh/recon)，网上优先查 [YouTube CubeRoot](https://www.youtube.com/@cuberootme) 和 [B 站魔方根](https://space.bilibili.com/432490072)。两个频道常有同一场还原，核对选手、比赛、项目、轮次、把次和画面，保留来源链接，按同一次还原去重。优先选无字幕、保留起手和复原末态、帧率高的版本。需要补充项目、角度或拍摄环境时也可参考其他作者的视频和复盘，记录原作者、链接与使用范围。

做识别实验时在本地保留来源、选段、裁剪、打乱和解法的匹配依据、训练或验收用途、逐步差异、失败原因与耗时。同一把的不同剪辑和机位放在同一组。无打乱测试只给识别器视频像素、时间和项目，有打乱测试再给对应打乱。评分单独读取参考解法。仅有成绩或打乱时，不能统计为逐步正确。参考外站资料和发布复盘是两件事，拟补录时先按[复盘系统](recon-api.md)核对必要信息、署名和重复项。

### 四阶固定回归样本

维护者于 2026-12-29 指定 [Tymon Kolasiński 的首尔决赛视频](https://www.youtube.com/watch?v=8d-GJ-5T3q0)用于测试。[魔方根的 B 站视频](https://www.bilibili.com/video/BV15BkgBxE5v)包含同五把，旧版已用这些裁片做过开发评测。两处视频及衍生片段归入同一组。已参考五把的评分调整搜索和记谱参数，这组只作开发回归，未用于神经网络训练。评估泛化需另选未见比赛。

按 `SeoulWinter2026`、选手 `2016KOLA02`、四阶、决赛 A 组、第 1 至 5 把核对。打乱取自[提交页使用的 fetchScrambles](../../../core/packages/client/lib/wca-results-api.ts)，参数为 `SeoulWinter2026`、`4x4`、`f`、`A`。本站复盘依次为 #2987、#2989、#2990、#2991、#2992。两种输入使用相同时间选区，分别留空与给出真实打乱，默认从原始像素自动生成裁框。整把还原和分段命中分开统计，保留两种输入的原始输出。[四阶本机实拍复盘](../../../core/packages/client/scripts/video-recon-data/four/README.md)说明使用方法与验证标准。本地验收记录见 `.local-data/recon-multievent/20261229/8d-GJ-5T3q0/five/README.md`。

## 文档与登记

- [Recon 复盘系统](recon-api.md)
- [上传视频生成复盘草稿](video-recon-submit-tracker.md)
- [从真人视频复现选手指法](video-fingertricks.md)
- [无打乱复盘与实时录像](video-recon-capture-tracker.md)
- [Reconstruction cache invalidation](recon-cache.md)
- [智能魔方视频采集与 AI 读取](recon-capture-workflow.md)
- [智能魔方复盘收录与 AI 处理（第一版）](recon-intake-workflow.md)
- [智能魔方复盘与多方法动作重建](smart-cube-recon-notes.md)
