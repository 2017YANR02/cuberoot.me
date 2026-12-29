# 上海 Mac 性能对照

在 MacBook Pro 内置盘的仓库根目录用 zsh 运行。先按 [Mac 本地版](../README.md#构建和更新) 备好分片和构建工具，确认 Playwright 已安装 Chromium。两项测试顺序执行，期间保持资源版本和机器负载稳定。

## 离线包冷启动与漫游

```zsh
design/space/mac/benchmark/compare.zsh
```

无头 Chromium 和独立窗口 WKWebView 各启动三次，都通过本机回环地址加载同一份 Three.js 和 WebGL 离线包。每轮新建进程和页面存储，系统文件缓存仍可能命中。`ready` 从页面导航计到场景就绪，不含启动宿主进程的时间。

就绪后等待 3.2 秒，再以中等画质绕北外滩移动 12 秒。视口为 1440 × 900，设备像素比为 2，移动时场景渲染像素比约为 1.102。终端的 `Measurements in` 给出结果目录。

- `city-comparison.json` 保留各轮结果和中位数。FPS 按动画回调中观察到的绘制计数变化计算，P95 是帧间隔的第 95 百分位，单位为毫秒。两者都无法测出屏幕实际呈现时刻。
- 各轮 `measure.json` 可复核机位、分辨率和异常。峰值 RSS 每半秒抽样估算，共享页可能重复计数，WebKit 还可能计入同期启动的其他辅助进程。

## 原生 Metal 与 WebGL 单次绘制

将 `run` 换成上一步的结果目录。省略 `prepare.mjs` 的参数可单独运行，机位将采用北外滩预设。准备脚本会覆盖共用的临时输入，勿并行运行。

```zsh
(
  set -eu
  run=.local-data/space/mac-compare.XXXXXXXX
  bench=design/space/mac/benchmark
  cache=.tmp/cache/space-metal
  node "$bench/prepare.mjs" "$run/city-c1/measure.json"
  xcrun swiftc -O "$bench/Pass.swift" -o "$cache/pass"
  mkdir -p .local-data/space
  out=$(mktemp -d .local-data/space/metal.XXXXXXXX)
  echo "$out"
  cp "$cache/manifest.json" "$out/"
  "$cache/pass" "$cache" "$out"
  node "$bench/webgl.mjs" "$cache" "$out"
)
```

两端共用合并后的不透明几何、相机矩阵和着色公式，预热 10 帧后各测 120 帧。先核对 `metal.json`、`gl.json` 和 `manifest.json` 的 `source` 一致，再叠看 1586 × 992 的 `metal.png` 与 `gl.png`，检查首帧天际线、朝向及遮挡。首帧对齐只能验证这个视角。

比较两端的 `wallMs`。Metal 等待命令缓冲完成，WebGL 同步读回一个像素，计时包含浏览器往返。只有 Metal 提供 `gpuMs`。两端读取数据的方式不同，`ready` 无法用于比较游戏启动。此处每帧只提交一次绘制，省去了玻璃、反射、阴影、交通和分片切换等开销，不能据此推算完整游戏的提速幅度。
