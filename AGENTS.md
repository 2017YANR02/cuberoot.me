# AGENTS.md

按下表在相关操作前读取专题规则及目标目录内的 `AGENTS.md`；只读命中的入口，细则同样有效。当次用户明确指令优先。

## 通用约束

- **魔方指法术语**统一用「换手」，英文保留 `regrip` / `regrips`。界面、文档、代码注释及回复均遵循本站词典的这一译法。
- **撇号**统一使用英文半角直撇号 `'`（U+0027）。界面、文档、代码示例、复制内容和回复中的魔方记号一律写作 `F'`、`U'`、`R2'` 等，禁止使用弯撇号、全角撇号或数学 prime 符号。
- **网站禁用装饰性中间点**。中英文界面、标题、按钮、元信息、提示、分享文案及服务端生成的展示文本均不得用 `·`、`•`、`‧` 等或其实体、转义、CSS 伪元素、圆点图形充当分隔或装饰。独立字段用分组、对齐和 `gap`，窄屏允许换行。连续文案按语义重写，日期用标准日期格式。移除分隔时同步清理空节点、占位和多余边距，检查复制文本、读屏及中英文窄屏显示。保留有实际含义的点，如指法记号、数学运算、姓名、原文引用、密码遮罩与状态标记。禁止对用户输入或原始数据全局替换。写入钩子与 CI 共用 `decorative-middot-guard.mts`，无法自动识别的必要用法可在同一行写 `/* allow-middot: 具体用途 */`，不得为整个指法页面或文件免检。
- 账号文档仅在用户操作流程变化时更新。不要运行或恢复账号文档指纹校验，也不要把文档复核设为发布条件。

- App 改动若需重新构建才能在设备上看到，交付时主动告知，并说明新版是否已装到目标设备；热加载可见的改动无需提醒。
- 界面默认用留白、间距和对齐分组，避免多余边框和卡片套卡片。单个按钮、视频或一组相关操作无需单独加框。保留有实际作用的键盘焦点、选区和状态提示。
- **计时器跨平台一致性**：修改计时器的通用功能、布局或交互时，默认同步到所有提供该功能的平台，即使反馈只附了一端的截图。核对网页、iOS（含 iPadOS）、Android、鸿蒙、Windows、macOS 及微信、抖音小程序的实际入口。优先修改共享实现，逐一检查独立实现和平台覆盖样式，补齐差异。计时器菜单的选项、分组、图标、选中态、尺寸和交互以共享定义为准；涉及网页菜单或其子菜单时，同一改动中核对并同步 iOS/iPadOS 的 UIKit 实现，保留苹果原生呈现。交付时说明源码覆盖范围和实际验证的平台。用户明确限定平台时按当次范围执行。
- 不创建、使用或切换 Git worktree；始终在现有 checkout 工作。遇到未提交修改或同步冲突，先备份、限定范围，在当前目录合并并保留他人修改，不覆盖、丢弃或夹带。
- 临时文件仅放 `.tmp/{png,scratch,cache}/`；持久数据用 `.local-data/`，源码归所属模块，正式入口不得依赖临时文件。具体存放与清理按下表读取。

## 维护者设备

- **Pro**：深空黑色 16 英寸 MacBook Pro，M5 Max（18 核 CPU、40 核 GPU），128 GB 统一内存，2 TB 存储。
- **Mini**：Mac mini，M5 Pro（18 核 CPU、20 核 GPU、16 核神经网络引擎），64 GB 统一内存，1 TB 存储，10Gb 以太网，背面三个雷雳 5 端口。
- **外星人**：Alienware m17 R4 笔记本，Windows 11。
- **显示器**：2026 款 27 英寸 Apple Studio Display XDR，纳米纹理玻璃面板，可调倾斜度和高度的支架。
- **设备界面验收**：维护者已打开 Xcode Device Hub，或明确要求检查某台设备的外屏、折叠态或横屏时，优先在 Device Hub 中使用对应设备、屏幕与姿态复现并验收，包括设备 Safari 内的本地网页。内置浏览器仍用于常规网页任务，其尺寸模拟不能代替设备验收。Device Hub 不可用时先说明，再由维护者决定是否使用其他方式。
- **iPhone / iPad 真机测试**：每次测试 iPhone 或 iPad 真机，先用 iPhone Use 连接本次目标设备，在当前 Codex 对话中打开或复用「iPhone 屏幕」标签页，确认显示该设备的实时画面后再操作，测试期间保持标签页可见。若显示「未连接」，先检查设备和服务连接。

## 按任务读取

| 任务 | 必读入口 |
| --- | --- |
| 文档归属、合并、迁移、Agent 阅读顺序 | [文档总入口](docs/README.md)；[文档维护](docs/contributing/documentation.md) |
| 代码修改、命令、启动/预览、构建/测试、代码量、流量排查、智能魔方验证 | [开发与验证](docs/contributing/development.md)；安装环境另读[本地配置](docs/contributing/local-setup.md) |
| 源码/模块归属、依赖、架构、upstream/fork | [架构边界](docs/contributing/architecture.md)；判断当前状态另读[跟踪表](docs/architecture/architecture-modernization-tracker.md) |
| commit/push/PR、CI、部署、数据库迁移 | [发布契约](docs/contributing/release.md) |
| DNS 分流、Nginx、`next.cuberoot.me` 的用途与依赖 | [生产域名与直连线路](docs/contributing/release.md#生产域名与直连线路) |
| 审批、备案、主体迁移、商店送审与上架 | [合规入口与工作台更新规则](docs/compliance/README.md) |
| React/CSS、组件/交互、[密码保存与自动填充](docs/contributing/frontend.md#密码保存与自动填充)、[分段选择器](docs/contributing/frontend.md#分段选择器)、身份展示、日期展示、主题、图片、导航 | [前端规范](docs/contributing/frontend.md) |
| 投屏、外接显示器、iOS 场景与窗口、网页全屏、带叠层的视频播放 | [屏幕镜像与外屏验收](docs/contributing/frontend.md#屏幕镜像与外屏验收) |
| URL/路由、SSR/SSG、标题/metadata/SEO、API 地址/缓存、nuqs | [网址与渲染](docs/contributing/routing.md) |
| 中英文文案、魔方术语（双向先查本站 /wiki 词典）、WCA 翻译/规则引用、违禁词 | [多语言与翻译](docs/contributing/localization.md) |
| 战队导入、WCA 统计、登录同步、指法、Space/Blender、论坛视频 | [业务专项](docs/contributing/domains.md) |
| 根号兽桌宠、图鉴、插画、分镜、动画与三维建模 | [根号兽形象与动作规范](docs/design/rootbeast-character.md)，先看图鉴「待机」原画，再设计动作 |
| 本地求解、建表、基准、长期/批量计算、打乱统计、求解器 loop | [计算保护](docs/contributing/compute.md)，启动前全文读取，按具体授权与资源保护执行 |
| 创建、移动、清理本地产物，表/断点/证据的存放与交接 | [文件生命周期](docs/data/artifacts/local-artifact-lifecycle.md) |
| 双机开发、同步、交接、共同发布 | [双机流程](docs/contributing/multi-machine.md) |

技能按 catalog 的 trigger 使用，路径按 root alias 展开，不凭记忆或猜路径。新 UI 文案用 `i18n`，颜色/材质用 `theme-tokens`，路由/标题/SEO 用 `document-title`。

专题细则写入对应文档/skill；根文件只留通用约束和入口。迁移保留限定条件、例外、日期与替代关系，修复链接，不改变授权。
