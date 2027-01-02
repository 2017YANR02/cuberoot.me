# AGENTS.md

按下表在相关操作前读取专题规则及目标目录内的 `AGENTS.md`；只读命中的入口，细则同样有效。当次用户明确指令优先。

## Shift Left（左移）与最小验证

遵循 Shift Left 原则，每当我纠正你的错误或你主动发现问题时，不要仅仅修复当前问题，还要分析错误产生的根本原因，将纠错机制前置到工作流程中，优先通过架构设计、数据结构和类型约束消除错误，其次通过自动化测试、静态检查和前置校验拦截错误，再考虑将经验沉淀至 AGENTS.md 或 Skill，在避免过度工程化的前提下，建立能够长期生效、重复执行且可验证的防错机制，尽可能避免同类错误再次发生。

- **非必要不新增、不运行测试**：简单、可逆的改动优先直接实现并审阅差异，不写只复述实现的测试，不为凑验证数量扩展测试范围。只有涉及明确的回归风险、关键计算或安全边界，且已有证据不足时，才做能验证具体风险的最小检查；用户明确要求不测试时优先遵从。必要构建、推送前 `pnpm check:push` 快检与发布后的部署状态确认不属于额外测试。

- **异步测试**优先等待任务返回的 Promise、完成事件或可观察的目标状态，再断言结果。保留合理的超时上限，避免用固定延时猜测任务何时完成。测试计时逻辑本身时优先使用可控时钟。

## 通用约束

- **界面禁写冗余操作提示**。只保留事实与必要操作。按钮、选项或当前状态已表达的内容，不再用一句话复述。删掉后不影响理解和操作的文案一律不写，包括页面自我介绍和维护说明。

- **魔方指法术语**统一用「换手」，英文保留 `regrip` / `regrips`。界面、文档、代码注释及回复均遵循本站词典的这一译法。
- **撇号**统一使用英文半角直撇号 `'`（U+0027）。界面、文档、代码示例、复制内容和回复中的魔方记号一律写作 `F'`、`U'`、`R2'` 等，禁止使用弯撇号、全角撇号或数学 prime 符号。
- **网站禁用装饰性中间点**。中英文界面、标题、按钮、元信息、提示、分享文案及服务端生成的展示文本均不得用 `·`、`•`、`‧` 等或其实体、转义、CSS 伪元素、圆点图形充当分隔或装饰。独立字段用分组、对齐和 `gap`，窄屏允许换行。连续文案按语义重写，日期用标准日期格式。移除分隔时同步清理空节点、占位和多余边距，检查复制文本、读屏及中英文窄屏显示。保留有实际含义的点，如指法记号、数学运算、姓名、原文引用、密码遮罩与状态标记。禁止对用户输入或原始数据全局替换。写入钩子与 CI 共用 `decorative-middot-guard.mts`，无法自动识别的必要用法可在同一行写 `/* allow-middot: 具体用途 */`，不得为整个指法页面或文件免检。
- 账号文档仅在用户操作流程变化时更新。不要运行或恢复账号文档指纹校验，也不要把文档复核设为发布条件。
- **自有程序访问本站**：临时命令、浏览器自动检查、构建和后台任务都先按[自有请求约定](docs/operations/observability/traffic-defense.md#自有程序访问本站)标明用途。localhost 页面也可能读取线上 API。保留访客身份和原有鉴权，核对实际运行的副本。

- App 改动若需重新构建才能在设备上看到，交付时主动告知，并说明新版是否已装到目标设备；热加载可见的改动无需提醒。
- 界面默认用留白、间距和对齐分组。单个按钮、视频或一组相关操作直接融入所在区域。保留清晰的键盘焦点（不额外画外框或光圈，用文字或图标变色）、选区和状态提示。
- **全站操作按钮采用[苹果风格](docs/contributing/frontend.md#苹果风格操作按钮)**。新建和修改弹窗、表单及操作区时，主操作用实色胶囊，次要操作用文字或浅色胶囊，删除、清空等破坏性操作用红色文字。以计时器成绩详情为样例。
- **计时器跨平台一致性**：修改计时器的通用功能、布局或交互时，默认同步到所有提供该功能的平台，即使反馈只附了一端的截图。核对网页、iOS（含 iPadOS）、Android、鸿蒙、Windows、macOS 及微信、抖音小程序的实际入口。优先修改共享实现，逐一检查独立实现和平台覆盖样式，补齐差异。计时器菜单的选项、分组、图标、选中态、尺寸和交互以共享定义为准；涉及网页菜单或其子菜单时，同一改动中核对并同步 iOS/iPadOS 的 UIKit 实现，保留苹果原生呈现。交付时说明源码覆盖范围与实际验证情况（简单小改动无需强行扩展测试）。用户明确限定平台时按当次范围执行。
- 不创建、使用或切换 Git worktree；始终在现有 checkout 工作。遇到未提交修改或同步冲突，先备份、限定范围，在当前目录合并并保留他人修改，不覆盖、丢弃或夹带。
- 临时文件仅放 `.tmp/{png,scratch,cache}/`；持久数据用 `.local-data/`，源码归所属模块，正式入口不得依赖临时文件。本机 Mac 任务完成时主动按下表「文件生命周期」收尾，只将本次生成且确认可重建、已停用的大型临时产物移入废纸篓并留恢复清单。

## 维护者设备

- **Pro**：深空黑色 16 英寸 MacBook Pro，M5 Max（18 核 CPU、40 核 GPU），128 GB 统一内存，2 TB 存储。
- **Mini**：Mac mini，M5 Pro（18 核 CPU、20 核 GPU、16 核神经网络引擎），64 GB 统一内存，1 TB 存储，10Gb 以太网，背面三个雷雳 5 端口。
- **外星人**：Alienware m17 R4 笔记本，Windows 11。
- **显示器**：2026 款 27 英寸 Apple Studio Display XDR，纳米纹理玻璃面板，可调倾斜度和高度的支架。

## 按任务读取

| 任务 | 必读入口 |
| --- | --- |
| 文档归属、合并、迁移、Agent 阅读顺序 | [文档总入口](docs/README.md)；[文档维护](docs/contributing/documentation.md) |
| 视频复盘、自动跟踪、动作识别、离线对照与构建（禁用 Python） | [视频复盘专项规则](.agents/skills/video-recon/SKILL.md#技术栈) |
| 代码修改、命令、启动/预览、构建/测试、设备测试、代码量、流量排查、智能魔方验证 | [开发与验证](docs/contributing/development.md)；安装环境另读[本地配置](docs/contributing/local-setup.md) |
| CubeRoot Dev / MiraFans Dev（macOS 原生控件与设备页同步） | [macOS Dev.app 原生优先](docs/contributing/development.md#macos-devapp-原生优先) |
| 跨设备联调、屏幕共享、跨屏拖放与文件传输 | [桌面联动](core/scripts/desktop-bridge/README.md) |
| 源码/模块归属、依赖、架构、upstream/fork | [架构边界](docs/contributing/architecture.md)；判断当前状态另读[跟踪表](docs/architecture/architecture-modernization-tracker.md) |
| commit/push/PR、CI、部署、数据库迁移 | [发布契约](docs/contributing/release.md) |
| DNS 分流、Nginx、`next.cuberoot.me` 的用途与依赖 | [生产域名与直连线路](docs/contributing/release.md#生产域名与直连线路) |
| 审批、备案、主体迁移、商店送审与上架 | [合规入口与工作台更新规则](docs/compliance/README.md) |
| 对外邮件、支持工单、官网咨询与催办 | [对外沟通留档](docs/compliance/README.md#对外沟通留档)，发送前查重，发送后当次记录正文和回执 |
| React/CSS、组件/交互、[密码保存与自动填充](docs/contributing/frontend.md#密码保存与自动填充)、[分段选择器](docs/contributing/frontend.md#分段选择器)、身份展示、日期展示、主题、图片、[图片压缩](docs/contributing/frontend.md#图片压缩)、导航 | [前端规范](docs/contributing/frontend.md) |
| 投屏、外接显示器、iOS 场景与窗口、网页全屏、带叠层的视频播放 | [屏幕镜像与外屏验收](docs/contributing/frontend.md#屏幕镜像与外屏验收) |
| URL/路由、SSR/SSG、标题/metadata/SEO、API 地址/缓存、nuqs | [网址与渲染](docs/contributing/routing.md) |
| 中英文文案、魔方术语（双向先查本站 /wiki 词典）、WCA 翻译/规则引用、违禁词 | [多语言与翻译](docs/contributing/localization.md) |
| 战队导入、WCA 统计、登录同步、指法、论坛视频 | [业务专项](docs/contributing/domains.md) |
| 魔方空间 Blender、影片或其他作品中的上海景观（复用 `/space`，维护者仅在 MacBook Pro 内置盘编辑和导出） | [上海取景与建模规则](docs/contributing/domains.md#space--blender)及[正式工程位置](design/space/README.md#文件在哪里) |
| 模拟器手模、指法画面、Humanoit 人物与皮肤纹理 | [手模与人物接手指南](core/packages/client/app/[lang]/sim/engine/hands/README.md)及其中的操作记录 |
| 实体魔方型号、原厂开箱、机械结构与调校 | [模拟器硬件接手指南](docs/design/sim-hardware-handoff.md)，配合 `cube-mechanics` skill |
| 根号兽桌宠、图鉴、插画、分镜、动画与三维建模 | [根号兽形象与动作规范](docs/design/rootbeast-character.md)，先看图鉴「待机」原画，再设计动作 |
| 本地求解、建表、基准、长期/批量计算、打乱统计、求解器 loop | [计算保护](docs/contributing/compute.md)，启动前全文读取，按具体授权与资源保护执行 |
| 创建、移动、清理本地产物，表/断点/证据的存放与交接 | [文件生命周期](docs/data/artifacts/local-artifact-lifecycle.md) |
| 同事入职、离职、个人授权 | [CubeRoot Dev 成员与权限](docs/contributing/team-access.md)，仅处理本项目，按人核对授权和登录 |
| 双机开发、同步、交接、共同发布 | [双机流程](docs/contributing/multi-machine.md) |

技能按 catalog 的 trigger 使用，路径按 root alias 展开，不凭记忆或猜路径。新 UI 文案用 `i18n`，颜色/材质用 `theme-tokens`，路由/标题/SEO 用 `document-title`。

专题细则写入对应文档/skill；根文件只留通用约束和入口。迁移保留限定条件、例外、日期与替代关系，修复链接，不改变授权。
