# 上海 Mac 性能对照

在 MacBook Pro 内置盘的仓库根目录用 zsh 运行。先按 [Mac 本地版](../README.md#构建和更新) 备好分片和本地应用。各项测试顺序执行，期间保持资源版本和机器负载稳定。Chromium 对照另外需要安装 Playwright 及 Chromium。

## 独立应用巡游

测试期间保持 Mac 解锁。锁屏会暂停 WebKit 的动画帧，启动前检测到锁屏时会直接退出，巡游中途锁屏或画面不可见的一轮不能用于验收。脚本不改变系统的锁屏设置。

```zsh
node design/space/mac/benchmark/soak.mjs --smoke
node design/space/mac/benchmark/soak.mjs --rain
node design/space/mac/benchmark/soak.mjs --active-seconds 965
```

- 第一条检查路线，第二条加测雨夜骑车、步行和乘车各 18 秒。两条短测均不能代替第三条完整巡游。默认启动 `.local-data/space/mac/魔方空间.app`，可以用 `--app` 指定同一仓库 `.local-data/space/` 下的另一份本地签名包。脚本启动前校验签名、标识、场景索引和随包巡游脚本。脚本变化后须重新打包。
- 完整巡游默认要求有效运动超过 900 秒。`--active-seconds` 接受 900 至 1079 的整数，本轮取 965。持续按键和有效运动必须分别满足目标。有效运动仅统计受控位移或转向，不算原地空按、切换和超过 250 毫秒的间隔。报告还要单列纯位移的时长。
- `window-state` 由宿主记录可见性、激活状态、工作区和窗口范围。从 ready 到 done 检查窗口持续可见且未抢焦点。宿主记录使用 `uptimeMs`，网页帧使用页面时钟，不能将两者直接相减。
- 只在使用专用启动参数时加载签名包内的巡游脚本。应用使用临时端口、非持久化存储和不接收鼠标的非激活窗口。只向本次 WebView 发送场景访问事件、菜单点击和按键，截图也只读取本次 WebView。U9 和 6R 在失焦时自动静音，巡游在页面内模拟获得和失去焦点，分别检查声音信号和静音，宿主窗口始终不获取键盘焦点。双击启动照常使用玩家存档。
- 北外滩就绪后开始计时。依次从滨江跳水、划水上岸，在东昌路渡口登上海之星、停靠、换乘安东尼斯和摩托车，再跨区自由步行、骑车、驾驶和飞行。切换天气和时间，重复路线直到至少 900 秒。只用游戏本身的操作接口改变角色状态。
- 巡游结束后分别在黄浦江全景、星扬西岸中心西门、油罐花径和外白渡桥停下。等分片就绪且渲染分辨率恢复后保存夜景原图，便于检查高空亮斑、门头文字、步道灯和倒影。程序只检查截图对应的机位、时间和分辨率，画面还须人工检查。
- 默认记录在 `.local-data/space/mac-soak/`，可用 `--out` 调整。每次单独留存 `version.json`、`events.jsonl`、截图、内存采样和 `result.json`。时间从页面导航计到就绪，另存包含宿主启动的时间。未跑完、页面不可见、图形或分片出错、窗口抢焦点、未实际移动、未检测到混音信号均视为失败。短测只会得到 `SMOKE_ONLY` 或失败。
- 完整巡游的 `gameplay` 和总评 `result` 分开。总评还核对首屏 7.5 秒、持续输入至少 30 FPS、P95 帧间隔不超过 50 毫秒和全程最长间隔小于 4.5 秒。地点切换、选模式、天气与持续输入分别统计，保留全程间隔。每个间隔记录时刻、耗时、模式、有无输入、阶段、渲染次数、绘制调用数、三角面数、提交时间及阴影更新。提交时间包含 CPU 和可能的驱动等待。
- 有效帧以动画回调之间发生的实际渲染计数变化为准，不代表显示器呈现时刻。RMS 仅表明游戏主混音存在信号，无法验证扬声器或听感。WebKit 未提供 JS 堆时记为 `null`。
- 在同一台 Mac 反复读取分片时，文件缓存会占用空闲页。采样器在临时目录编译 `vm-pages.c`，从同一次 Mach 采样中取空闲量、可清除量和非活跃文件页。文件缓存估计 `cacheAllowance` 只取非活跃文件页，最多计入全部文件页的四分之一，且保留内核文件缓存目标并扣除预取页。系统缺少该统计时回退到 `vm_stat`，用非活跃页扣除全部匿名页，最低为零，仍保留四分之一上限。
- 余量 `headroom` 取可清除量和缓存估计的较大值加空闲量，避免重复计入。启动时至少 12 GiB，运行中至少 2 GiB。采样来源切换、系统压力升高、换出增加或启动标识改变均会中止本轮。检查 `initial.json` 和 `memory.jsonl`，运行中触发保护时另见 `memory-stop.json`。
- `launchWebKitMiB` 记录启动期间新增的 WebContent、GPU 和 Networking 进程的 RSS 峰值总量，`newWebKitMiB` 另计整个测试期间所有新增的 WebKit 进程。两者都可能含共享页或同期启动的其他应用。`peakBudgetMiB` 记录每次采样时宿主加启动组的总量峰值。若启动组缺少任一类进程或有进程退出，则按宿主加全部新增进程计算。宿主 8 GiB、合计 16 GiB 和系统内存保护在长短测中都生效。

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
