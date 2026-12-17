# 模拟器手模与 Humanoit 人物接手指南

排查指法画面时，先确认当前显示的网格、模型来源和加载状态。改动作、握姿与接触点另读 [FINGERTRICKS.md](FINGERTRICKS.md)。本次接入、故障原因、操作顺序、实测数据和未覆盖项见 [2026-12-17 操作记录](history/2026-12-17-humanoit.md)。后续改动涉及模型、材质、资源或设置时，同步维护这里的当前行为，把过程和证据放进同目录的 `history/` 并补上链接。

## 先确认画面用的是哪双手

三阶模拟器在[播放控件](../../PlayerControls.tsx)里分别控制手模、Humanoit 和「人物」。[指法搜索](../../fingertricks/PlanAnimation.tsx)沿用普通设置的 Humanoit 选择，强制显示手、关闭全身。只看「人物」开关无法判断手模。

| 手模开启时 | 画面 | 识别方法 |
| --- | --- | --- |
| Humanoit 关，人物关 | MANO 近景双手 | 左右手各一张网格，身体加载状态为 `idle` |
| Humanoit 关，人物开 | SMPL-X 一体网格 | `onepiece.smplx.json`，按姿态修正索引匹配手部 |
| Humanoit 开，人物关 | Humanoit 双手和前臂 | 与全身共用网格、骨骼、材质，`setHandsOnly` 限制可见范围 |
| Humanoit 开，人物开 | Humanoit 全身 | 支持「脸和双手」近景，保留同一套手指驱动 |

[设置](../../SettingDrawer.tsx)将普通页面的 `sim.settings` 与本机 Studio 的 `sim.studio.settings` 分开。已保存的 `humanoit: true` 仍有效。复现请用隔离的浏览器上下文，不清空用户的设置或人物。

[模型加载](humanoit.ts)优先选择当前站点通过「导入人物」或「应用到模拟器」保存的 GLB。没有缓存时，开发环境本机 `?humanoit=studio` 读取本机导出，其余情况读 [MHR 中性模型](../../../../../public/sim/hands/humanoit/NOTICE.txt) `neutral.v1.gz`。两个设置区共用同源人物缓存 `cuberoot-humanoit-v1`。换域名、端口或浏览器后，设置与缓存可以不同。「恢复默认人物」移除当前站点缓存的导出，会影响该站点其他使用 Humanoit 的页面。

## 两个已知故障

### 只剩指甲或暂停时双手消失

[HandsRig](handsRig.ts) 保留 MANO 关节、求解、接触和指甲驱动。换成一体网格时，只隐藏被接管的皮肤。即使暂停，也要在新网格可见前用 [SmplxBody.syncFromLivePose](smplxBody.ts) 对齐当前双腕和手指，再交给 `syncLiveSkin` 切换。模型加载和贴图完成时，指法页都要设置 `world.dirty`。模型尚未就绪或加载失败时保留可用手模。不要靠重置到起手、强制播放或禁用 Humanoit 规避。

### 皮肤有颜色和指甲，指节却光滑

[fitHumanoit](humanoit.ts) 把人物手指拟合到活手的绑定姿态。MHR 和 [Studio GLB](humanoitStudio.ts) 没有 SMPL-X 的 `posedirs`，不能用空的 `pdIdx` 填写皮肤属性。保留原 SMPL-X 和 MANO 路径。

1. 在活手入场、摆姿前由 [buildHandWrinkles](bakeHandTexture.ts) 缓存每侧 14 个关节、1 个掌心锚点及五指局部坐标。异步加载结束时，活手可能已经弯曲。
2. [SmplxBody](smplxBody.ts) 构造期间用 `toFrame` 把拟合后的绑定点转换到对应手系。`handDigitMap` 按指名转换顺序，`projectHandRelief` 按主导骨骼筛选手腕、指骨和指尖，复用原版按毫米计算的掌纹、指腹与指节纹理。手以外的顶点保持零标记。不要按当前姿势就近匹配相邻手指，也不要逐帧重投影。
3. [handSurface.ts](handSurface.ts) 传入双手关节和实时弯曲量。[jointSurface.ts](jointSurface.ts) 处理弯曲时的隆起和压痕。[handDetail.ts](handDetail.ts) 计算细纹、沟槽和粗糙度。MHR 保留烘焙高度图，Studio 先读取原法线，再只在手上叠加细节。屏幕导数在手部条件分支外求值。改编译逻辑时检查材质程序缓存键。

| 属性 | 双手网格约定 |
| --- | --- |
| `bindHand` | xyz 是绑定手系位置，w 右手 +1、左手 −1、非手 0。单独的 MANO 网格只传 xyz，着色器默认 w 为 1 |
| `fingerPad` | xy 是沿指和横指的坐标，z 是指腹权重。w 的绝对值按拇、食、中、无名、小指为 1 至 5，符号为右负左正，与 `bindHand.w` 相反 |
| `ridgeFlow` | xy 是从手腕向指尖和拇指的坐标，z 是指身细纹权重，w 是掌纹权重 |

资产骨骼顺序为食、中、小、无名、拇指，每根三节，另有五个指尖。不能直接把骨骼序号当纹理编号。更换基础网格后轮廓、指甲和底色允许随人物改变。

## 本机编辑与资源

已安装编辑器及授权资源时，从仓库根目录运行下列命令。先复用已有服务，网站开发服务使用 3000 端口，启动方式见[客户端 README](../../../../../README.md)。

```sh
node core/packages/client/scripts/humanoit-studio.mts .local-data/humanoit
```

打开[本机 Studio 预览](http://127.0.0.1:3000/zh/sim?puzzle=3&humanoit=studio&alg=R+U+R%27+U%27)。进入「编辑人物」，选择 T 姿势、开启服装、暂停运动，按编辑器提示确认导出后「应用到模拟器」。也可导入 Humanoit 的 Rigged model，要求内嵌贴图、带骨骼、T 姿势，最大 96 MiB。[人物控件](../../HumanoitControls.tsx) 与[本机桥接](../../../../../scripts/humanoit-bridge.js)通过一次性通道传送导出，编辑参数留在编辑器源。直接导入的 GLB 没有可续编的原始草稿。

[启动脚本](../../../../../scripts/humanoit-studio.mts) 仅监听 `127.0.0.1:5848`。编辑器、私人资源、语音权重、草稿和默认导出 `.local-data/humanoit/cuberoot.glb` 属于本机。公开目录仅放可分发的中性模型及对应许可。不要把 Epic 包、角色 GLB、MANO 资产或编辑器私有目录加入公开构建。人物的头发、衣物等随导出加载，实时布料模拟、毛发编辑和语音驱动由编辑器提供。

## 最小验证

在 `core/packages/client` 下运行。将 `SIM_MANO_DIR` 设为本机已有的授权 MANO 目录绝对路径，包含 `right.mano.json` 和 `left.mano.json`。未设置时使用原有的 `public/sim/hands/mano` 目录。缺少资产会跳过相应测试，交接时区分通过和跳过。

```sh
pnpm typecheck
pnpm exec vitest run tests/hands_texture.test.ts
```

[纹理回归](../../../../../tests/hands_texture.test.ts) 实际加载中性模型和双手，核对十指、双掌、左右符号、指序及非手区域。它不编译 WebGL 着色器。涉及渲染时再用无头浏览器核对下列画面。

- [指法搜索第 4 步](http://127.0.0.1:3000/zh/sim/fingertricks?alg=R+U+R%27+U%27&step=4) 固定同一公式、步骤、相机、缩放和背景，分别检查 MANO 与 MHR。等待对应加载状态到 `ready`，检查弯曲处、掌心和两侧指甲。
- 延迟 `neutral.v1.gz` 到第 2 步暂停后再放行，核对加载前后姿势、双腕与重绘。再前进一步，绑定属性应保持不变。
- 有本机授权样例时，检查 Studio 的「脸和双手」及关闭「人物」后的双手特写。检查法线贴图仍在，脸、服装和头发没有新增手部纹理。观察控制台中是否有着色器编译错误。
