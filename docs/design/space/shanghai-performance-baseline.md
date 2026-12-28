# 上海空间性能基线模板

状态：`TEMPLATE`

这份模板用于记录上海空间 P0 世界加载的最小性能证据。每轮报告都应保留脚本版本、Git HEAD、URL、浏览器、设备预设、缓存条件和报告目录。桌面、触控屏和移动设备分开记录，不能把浏览器仿真结果写成真机结果。

## 运行命令

在现有 checkout 和已经启动的本地客户端上运行：

```bash
node core/scripts/space-performance-profile.mjs \
  --base http://127.0.0.1:3000 \
  --route '/en/space?shanghai=northBund' \
  --profiles desktop,touch,mobile \
  --switch-view lujiazui \
  --out .local-data/space/performance/<UTC-stamp>
```

脚本只读页面，不改场景、渲染器设置、资源 manifest 或业务状态。输出目录包含 `space-performance.json` 和 `space-performance.md`。本地开发站、生产预览和线上地址要分开建目录。

## 设备矩阵

| profile | Playwright 预设 | 用途 | 现场验收 |
| --- | --- | --- | --- |
| `desktop` | `Desktop Chrome`，1440 × 900，DPR 1 | 桌面首屏和鼠标拖动 | 需要时用目标 Mac 现场复核 |
| `touch` | Chromium 仿真 `iPad (gen 11)`，最新可用 Playwright 触控预设 | 触控屏布局和拖动 | 必须分开记录 iPad 或触控屏真机 |
| `mobile` | Chromium 仿真 `iPhone 17`，最新可用 Playwright 移动预设 | 移动端首屏和窄屏资源策略 | 必须分开记录 iPhone 真机 |

如果 Playwright 预设列表没有目标设备，先记录所用替代预设和原因，不要拿旧机型冒充最新机型。

## 指标记录

### 首屏

- `domContentLoadedAt`，页面 DOMContentLoaded 到达时间
- `FCP`，First Contentful Paint
- `LCP`，Largest Contentful Paint
- `readyAt`，画布存在且页面不再显示城市或房间加载提示的时间
- 首屏导航传输字节和资源解码字节

`readyAt` 为空时保留为空，并记录页面文字、错误和等待窗口。未取得就绪证据不能写成首屏可用。

### 帧率

- `fps`，样本中发生 WebGL draw call 的渲染帧率
- `p50FrameGapMs` 和 `p95FrameGapMs`，相邻渲染帧间隔
- `jankOver33Ms`，超过 33.3 ms 的帧间隔占比
- `callbackDurationP95Ms`，渲染回调耗时 P95

脚本会先等待 `warmup`，再拖动镜头并采样 `seconds`。页面静止时不把空闲回调算作渲染帧。

### 内存

- `usedJSHeapSize`，Chromium `performance.memory` 可用时记录
- `totalJSHeapSize` 和 `jsHeapSizeLimit`
- 设备现场若能提供系统内存或 GPU memory，要在报告备注中单独写明来源

Safari 和部分真机不暴露 JS heap 时写 `n/a`。`n/a` 不是零。

### draw call 和几何量

- `drawCallsP50`、`drawCallsP95`、`drawCallsMax`
- `trianglesP50`、`trianglesP95`、`trianglesMax`

计数来自 WebGL draw 方法，包含 Three.js 后处理通道和实例化 draw。draw call 不等于场景物体数量，三角形估算也不替代 GLB 静态清单。

### 区块切换

默认从 `northBund` 导航到 `lujiazui`。报告要同时记录：

- 初始阶段 `index.json`、基础包和细节分片请求数
- 切换阶段新增请求数以及成功、失败和耗时
- 切换前后的帧率、draw call、内存和就绪状态
- 目标区块的 `sceneId`、GLB、LOD、碰撞和音频依赖版本

切换使用同一页面导航到目标机位，属于区块进入基线。地图点击、镜头拖动和真机连续漫游属于另外的交互证据，不能和本项混写。

## 报告记录

- 测量时间：
- Git HEAD：
- 客户端来源：
- URL：
- 区块切换目标：
- 浏览器和版本：
- 是否无头：
- 网络条件：
- 缓存条件：
- 设备、系统和姿态：
- 现场真机或仿真：

| profile | FCP | LCP | readyAt | FPS | draw call P95 | used JS heap | 初始分片 | 切换分片 | 结论 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| desktop |  |  |  |  |  |  |  |  |  |
| touch |  |  |  |  |  |  |  |  |  |
| mobile |  |  |  |  |  |  |  |  |  |

## 解释边界

单轮数字只能作为当前环境的观察值。比较优化前后时，保持相同 URL、Git HEAD 记录方式、浏览器、设备预设、缓存、网络和采样时长。无头浏览器不能证明真机 GPU 性能，Playwright 触控预设也不能替代 iPhone 或 iPad Use 的实时画面验收。
