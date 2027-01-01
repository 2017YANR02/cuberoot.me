# 4x4 逆向视频候选

本模块从原始视频色场和检测框生成逆向候选。调用方负责资源保护、原片 PTS 映射、候选核验及独立评分。现有 four 的主程序和本模块可以并存。两个入口共用 [Rust 投影](../../reader/src/projection.rs)、[色块采样](../../reader/src/four/look.rs)、catalog.txt 和 source-crop.ts。

## 编译与读法

在 four/reverse 下通过 index.mjs 导入即可。若代码在另一处，用 four 指定项目中 four 目录的绝对路径。使用已有 four 工具链的 Node 和 tsx 加载 TypeScript 依赖。编译输出和结果目录需要位于持久工作区。

```js
import { compileReverse, inferReverse } from './reverse/index.mjs'

const tracker = await compileReverse({ destination: cache })
const result = await inferReverse({
  root, out, tracker, key: 'reverse',
  view: 'context', detector: 'direct',
  phases: 'any,oll',
  env: { EARLYDELAY: 0 },
})
if (result?.finishedSolved) {
  // result.lines 保留原始 23 列，供 four 的逆向轨迹解析与校验使用。
}
```

- root 包含 shape.txt、selection.json、source.json、boxes.json 和对应视角的 .bin 与 .json。若帧率已知，可直接传 rate、frames。rate 是真实帧率与 25 的比值。原生缓存给出源时段时会自动计算。默认按五位小数传入，exactRate 为 true 时保留传入数值的精度。
- 直接传入 guide、mask、shape、catalog、rate 和 frames 也可独立运行。mask 是同尺寸的外部色场文件路径，guide 是每帧 x、y、span 文本路径。只有省略 guide 时才需自动读取检测框。geometryFile 可以指定色场的尺寸元数据路径。
- out 为输出目录。key 需在目录内唯一。返回 file、record、anchor、fit、last 和 finishedSolved。正式入口应把逐帧结果继续送入已有的轨迹验证，平均 fit 单独不能证明初态正确。
- detector 默认 direct。若固定相机内放了第二颗复原魔方，可用 follow 从移动裁切定位后将姿态转到固定相机。可选 release 通过检测放手下落的前序画面拟合还原或差一个外层的状态。未还原时只返回 release.lines、release.offset 和下落帧，防止当作已复原轨迹传给融合器。offset 是从还原状态出发的偏移。补转须单独报告。
- phases 顺序是逆时间顺序。any 表示所有 PLL 与 PLL 特殊，pll 仅普通 PLL，parity 为短特殊，full 为全部特殊，oll 为 OLL。省略 oll 时，识别到上一阶段终点后立即允许自由的结构逆推。对不在常用表内的 OLL 可比较两种配置的可视证据。
- limit 为正整数或从观测末帧 last 计算最大逆向帧数的函数。函数若返回空或非正值，将保留末帧证据并跳过逆推。costs 接受八个有限参数。环境变量数值可通过 env 指定。EARLYDELAY 控制从末帧开始保持静止的宽限时间，以 25 Hz 帧数为单位。默认 5，设为 0 使用原始无延迟权重。
- 可执行程序支持 finish-motion 与 perm 的原有参数次序，环境变量 GUIDE 指向检测框。接入外部流程时保留监控与异常处理。找不到相邻两帧稳定复原的画面时，返回 No stable solved anchor 错误。不得将失败视为通过。

程序没有打乱、参考步骤、选手标识、项目回合及预设分段输入。交付前应将相机、色场、完整轨迹和候选参数的证据封存，再独立验证。

## 起手增强

完整倒推时，可在 inferReverse 参数中加入 pickup 为 true。程序根据剩余配对棱与十字完成情况找到中心阶段，保留四种转速、层宽、姿态惩罚不同的候选。若桌面静止帧吻合不足，会从这些候选的早期状态继续枚举不超过三次合法转动，按 24 种整体方向去重，在桌面图像评分。之后用逐帧动态规划重新定位动作时刻与相机姿态。输出记录的 opening 包含原始和调整后的证据。近乎不可见或低吻合的早期候选仍需保留为候选，不得仅凭合法状态判定通过。

此项默认关闭，只有覆盖到首帧的逆向任务可打开。若已经有可靠的静止起手读数，可跳过开销较大的静止检测和时序校正。校正前的光学数据与候选证据保留在输出目录。

建议在无打乱场景中并列比较两类末段。第一类使用常用 OLL 公式表，第二类在 PLL 或特殊结束后开放所有合法转动。第二类的可用参数如下。

```js
const options = {
  detector: 'direct',
  phases: 'pll',
  pickup: true,
  env: { SLOW: .15, BREAK: 4, CROSS: 2, PERSIST: .065 },
}
```

若旋转后续的中层特殊动作可见，可将 phases 改为 'pll,parity'。若固定裁切被前景魔方干扰，可将 detector 改为 'follow'。独立候选运行时使用不同的 key。
