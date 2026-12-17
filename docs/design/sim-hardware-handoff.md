# 模拟器硬件接手指南

## 第一轮只读这些

1. 读当前目录的协作规则和[体验馆跟踪表](sim-hardware-experience.md)开头。从本机 `cube-mechanics` 读取对应任务的检查项。换机器没有该技能时，本页给出项目的接入和验收步骤。
2. 确认目标的项目、`product.id`、`edition.id`。只查[旗舰跟踪](wca-history-and-flagships.md)与[实物资料](sim-realistic-puzzle-sources.md)中对应段落。打开本地 `.local-data/cube-mechanics/index.html`，按型号复用已存说明书、照片、专利和录音。
3. 比对这一版与最近同结构版本的差异。将本次新增事实、证据缺口、改动位置和验收结果写回跟踪表。交接时列明尚缺的具体视角、配件或参数、复现地址和下一步。只需查变动资料和缺口，无需重放历史对话。

## 范围

按 [WCA 规则 9b](https://www.worldcubeassociation.org/regulations/#9b) 与项目生效日期选范围。2026-12-16 的 17 个项目共用 11 类器材。三阶、单手、最少步、三盲、多盲共用三阶，四阶和四盲共用四阶，五阶和五盲共用五阶。二阶、六阶、七阶、魔表、五魔方、金字塔、斜转、Square-1 各用自己的结构。保留项目参数和盲拧标志限制。新增或移除项目时复核 WCA 生效日期、共享项目顺序和型号清单。

新增体验限主流厂商现役旗舰的原厂版本。常规和智能线分开核对，核实同代并行系列。优先厂商定位和当前产品目录，交叉核对独立实物资料。不能只按“旗舰版”字样、价格、年份、最高配置或旧目录的角色字段决定。老型号、改装版、商家赠品、未上市和虚拟设计不扩展。保留既有型号、老链接和收藏。

## 先复用，再补差异

以下路径相对于 `core/packages/client`。

| 工作 | 先看哪里 | 只补什么 |
| --- | --- | --- |
| 项目、型号、版本 | `lib/wca-hardware/events.ts`、`catalog.ts`、`wca-*.ts` | 共用型号键，原厂规格、外观、控制范围、对应来源 |
| 包装与清单 | `lib/wca-hardware/kits/` | 选现有盒型，记录颜色、尺寸、印刷、开合、数量、证据，版本只覆盖有差异的字段。改物品数组时给出整份清单 |
| 开箱、声音与单件 | `app/[lang]/sim/experience/` 下的 `Unbox.tsx`、`unboxPlayer.ts`、`unboxAudio.ts`、`pack/` | 复用播放、取景、材质、配件、拾取和声音。遇到新机构才补独立部件或动作。GAN16 专用折页和磁棒架只用于有证据的版本 |
| 实物、调校 | `app/[lang]/sim/factorySelection.ts`、`factoryLabels.ts`、`experience/sampleCube.ts`、共享包 `puzzle-render-core` | 沿用原厂模型，逐版传递磁力、弹力、轴距和表面结构。实验用独立实例 |
| 档案、实验和收藏 | `experience/Showroom.tsx`、`ProductProfile.tsx`、`lab/`、`config.ts`、`Cabinet.tsx` | 按同一型号和版本还原。分享不带公式、视角、上传图或个人信息。应用后保留现场 |

### 有实物差异时从这里开始

- 只变清单或贴标，在 `kits/` 对应版本覆盖字段。缺少同版配件依据时写 `items: []` 与 `evidence: 'partial'`。要替换默认物品，不可让其他版本的附件随默认字段带入。盒面画稿按 `experience/pack/art.ts` 分发。原版差异可参考威龙 V11 四款和 VIN 四阶的三种封签。
- 只变机构时，先看 `pack/carton.ts` 和 `presentation.ts` 的开窗、滑套、双槽，`parts.ts` 的材质与配件，`collection.ts` 的摆放以及 `plan.ts` 与 `angles.ts` 的运动取景。重复零件先合并单件几何，再复制共享缓冲，检查旋转后凸起和卡扣仍连在本体上。
- 外盒的打开方式和窗口形状分开配置。例如 Galaxy V2 用 `box: 'sleeve'`、`aperture: 'pentagon'` 和 `fingerHole: true`，同系列无窗版显式去掉窗口。只有普通拼色的凸棱版与内凹版带 `header`，立盒和五魔一起放平后再抽出内盒。横竖画幅都要核对开合中途的最远点，另在立盒时改变窗口尺寸。
- 附件能改变调校时，串起物品、安装、主面板、实际转动、实验室和分享。参考璇玑黑顶版的两枚翻切增磁片。复查装上与拆回、隐藏时不参与拾取、其他层的读数不被误改，以及无此配件的同系版本。
- `Showroom.tsx` 在开发时经 `panels.dev.ts` 直接加载四个面板，生产时按需加载。实验对比和调校从 `lab/choices.ts` 导入，路径与层从 `lab/tracks.ts` 导入，计算在 `lab/protocol.ts`。拆文件时先备好新导出、更新所有消费者、最后去掉原导出。改引用可在仓库根目录运行 `node .local-data/cube-mechanics/flagship-experience/validation/verify-panels.cjs` 检查两个入口。再按跟踪表中的 MAX-L 链接刷新并打开实验室，单独跑纯计算无法验证浏览器依赖链。

## 完成一版要核对

- 资料按版本分层。区分原厂装箱单、开箱实拍、外盒照片和估算。逐层点清外套、盒盖、隔板、托盘、本体、收纳、配件盒、袋、卡、说明书、工具、贴纸和每组备用件。分别统计已装件和散件。查申请人和机构的专利原文，记录页码、图号和量产证据。查不到的项目明确列为待核。
- 对照同角度实物图与渲染截图。检查首次加载、闭合、半开、取出、摊开、单件、说明书正反面和重播。看铰链轴、卡扣、接触、穿模、印刷、材质与比例。用内置浏览器录入实际截图，离线几何检查和网页实测分列。
- 转动、开箱、调节齿轮共用静音，按档位、方向、速度和开合动作发声。暂停、跳过、关闭后不残留。与同款录音听感对比，记录实录和合成的区别。
- 确认顺逆、欠转、过转的磁力回正，内外层、内内和外外层正逆容错和连续过渡。异形按实际步进、锁定条件或拨针处理。标清测量与模拟值。复核调节、实验对照、跨版收藏和分享，检查中英文、窄屏、键盘和减少动态效果。
- 用户资料与第三方原件只在本机。新增证据按型号存入 `.local-data/cube-mechanics/`，记录 URL、版本、日期、位置、用途、缺口与 SHA-256，更新总索引和校验清单。换机时另外传递这些被 Git 忽略的资料。检查 Git 差异，沿用本机不自动提交、推送或发布的规则。
- 开箱实物与截图可在本机 `.local-data/cube-mechanics/flagship-experience/index.html` 按项目和版本筛选。该目录的 `validation/README.md` 说明如何只复查受影响的部分。迁移后在仓库根目录运行 `python3 .local-data/cube-mechanics/flagship-experience/validation/checksums.py`，按原有清单核对，缺原件时从来源补齐。
