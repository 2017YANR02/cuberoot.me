# AGENTS.md

按下表在相关操作前读取专题规则及目标目录内的 `AGENTS.md`；只读命中的入口，细则同样有效。当次用户明确指令优先。

## Shift Left（左移）

遵循 Shift Left 原则，每当我纠正你的错误或你主动发现问题时，不要仅仅修复当前问题，还要分析错误产生的根本原因，将纠错机制前置到工作流程中，优先通过架构设计、数据结构和类型约束消除错误，其次通过自动化测试、静态检查和前置校验拦截错误，再考虑将经验沉淀至 AGENTS.md 或 Skill，在避免过度工程化的前提下，建立能够长期生效、重复执行且可验证的防错机制，尽可能避免同类错误再次发生

## macOS Dev.app 原生优先

维护者要求（2026-12-17）：开发 CubeRoot Dev 和 MiraFans Dev 时，能用苹果原生就优先用 SwiftUI 或 AppKit。窗口、工具栏、分段选择、搜索、菜单、表单、弹窗、列表、图表、按钮和进度等优先用系统控件。玻璃材质交给系统，兼顾旧版 macOS、键盘、辅助功能和深浅外观。不要在 Mac 宿主里用网页或 CSS 仿制已有原生控件。共享网站业务、需要 WebKit 的编辑器、交互终端或非 Mac 回退可保留 Web 实现，宿主导航和操作仍优先原生。沿用已有数据和任务接口，保持授权边界，避免重复入口。共享组件改动同步核对两个宿主。

两个 Dev.app 的设备页统一使用 App Foundation 的 `tools/desktop-workspace/WorkspaceDevices.swift`。搜索、筛选、分类卡片、设备列表和操作按钮只在该组件维护。各宿主提供设备数据和允许的操作。改完在 app-foundation 仓运行 `python3 scripts/sync-workspace-devices.py`，再加 `--check` 核对两边的安装器、版本和校验值。按需重新构建两款 Dev.app，保留正在运行的任务与网站。

## 通用约束

- **魔方指法术语**统一用「换手」，英文保留 `regrip` / `regrips`。界面、文档、代码注释及回复均遵循本站词典的这一译法。
- **撇号**统一使用英文半角直撇号 `'`（U+0027）。界面、文档、代码示例、复制内容和回复中的魔方记号一律写作 `F'`、`U'`、`R2'` 等，禁止使用弯撇号、全角撇号或数学 prime 符号。
- **网站禁用装饰性中间点**。中英文界面、标题、按钮、元信息、提示、分享文案及服务端生成的展示文本均不得用 `·`、`•`、`‧` 等或其实体、转义、CSS 伪元素、圆点图形充当分隔或装饰。独立字段用分组、对齐和 `gap`，窄屏允许换行。连续文案按语义重写，日期用标准日期格式。移除分隔时同步清理空节点、占位和多余边距，检查复制文本、读屏及中英文窄屏显示。保留有实际含义的点，如指法记号、数学运算、姓名、原文引用、密码遮罩与状态标记。禁止对用户输入或原始数据全局替换。写入钩子与 CI 共用 `decorative-middot-guard.mts`，无法自动识别的必要用法可在同一行写 `/* allow-middot: 具体用途 */`，不得为整个指法页面或文件免检。
- 账号文档仅在用户操作流程变化时更新。不要运行或恢复账号文档指纹校验，也不要把文档复核设为发布条件。

- App 改动若需重新构建才能在设备上看到，交付时主动告知，并说明新版是否已装到目标设备；热加载可见的改动无需提醒。
- 界面默认用留白、间距和对齐分组。单个按钮、视频或一组相关操作直接融入所在区域。保留清晰的键盘焦点、选区和状态提示。
- **全站操作按钮采用[苹果风格](docs/contributing/frontend.md#苹果风格操作按钮)**。新建和修改弹窗、表单及操作区时，主操作用实色胶囊，次要操作用文字或浅色胶囊，删除、清空等破坏性操作用红色文字。以计时器成绩详情为样例。
- **计时器跨平台一致性**：修改计时器的通用功能、布局或交互时，默认同步到所有提供该功能的平台，即使反馈只附了一端的截图。核对网页、iOS（含 iPadOS）、Android、鸿蒙、Windows、macOS 及微信、抖音小程序的实际入口。优先修改共享实现，逐一检查独立实现和平台覆盖样式，补齐差异。计时器菜单的选项、分组、图标、选中态、尺寸和交互以共享定义为准；涉及网页菜单或其子菜单时，同一改动中核对并同步 iOS/iPadOS 的 UIKit 实现，保留苹果原生呈现。交付时说明源码覆盖范围和实际验证的平台。用户明确限定平台时按当次范围执行。
- 不创建、使用或切换 Git worktree；始终在现有 checkout 工作。遇到未提交修改或同步冲突，先备份、限定范围，在当前目录合并并保留他人修改，不覆盖、丢弃或夹带。
- 临时文件仅放 `.tmp/{png,scratch,cache}/`；持久数据用 `.local-data/`，源码归所属模块，正式入口不得依赖临时文件。具体存放与清理按下表读取。

- **跨设备功能默认双向一致**。除非用户明确限定单向，跨屏拖放、文件传输等改动要同时覆盖 Mac → Windows 和 Windows → Mac，共用交互、状态反馈和异常处理。即使用户只举一个方向或一个样例，也要主动检查反向和同类场景。拖放改动须覆盖单项、多选和文件与文件夹混选，从松手前预览、排队进度到落盘逐项核对，检查取消、续传和单项失败是否影响其余项目。明确说明平台差异和未验证项。详见 [桌面联动](core/scripts/desktop-bridge/README.md)。

## 同事首次交接与 AI 查找连接信息

- 入职中断后一律从头办理。管理员在本项目 Dev.app 用原邮箱重新生成文件，本人用新文件申请并签名，管理员重新验签、逐项核对、审批和交接，本人再完成仓库、SSH 和激活验证。不要补发旧文件、沿用旧申请码、从中间步骤恢复或替本人提交。已开通的权限要逐项核查。要求清空重测时，按明确授权回收本次权限、复核并释放原登录名，再由管理员重新发起。保留原有代码、私钥、业务数据和审计记录。
- 新老同事统一走「自助入职」，使用原账号资料。工具自动核对已有权限和开发环境，保留原仓库、授权和密钥。仅补明确缺项，不接管归属不明的历史账号。

- 收到 cuberoot.me 自助入职包时，按[自助入职](docs/contributing/local-setup.md#team-access)先核对来源和项目。只复用来源核对通过的本项目仓库。旧目录不符时保留原目录和启动命令，使用独立目录。申请码只私发给维护者，AI 不代办登录、授权或激活。入职包已写入的个人段先核对再补缺项。

- 收到 cuberoot.me 入职资料时，按[成员与权限](docs/contributing/local-setup.md#team-access)办理。在同事本人电脑、本站仓库根目录执行 `git check-ignore -v -- .password.md` 并确认 `git ls-files -- .password.md` 无输出。确认已忽略且未跟踪后，若缺失就新建 **`.password.md`**（有前导点），仅本人可读写（Mac 为 0600，Windows 限本人 ACL）。先设权限再写内容。遇到链接、被跟踪或权限异常先停止写入。已有文件只合并本人交接段，保留其他内容。不要创建 `password.md` 或复制维护者的文件。
- 在 `## cuberoot.me 个人入职` 下记录本人的 GitHub 用户名、工作邮箱、网站登录名、RAM 登录入口与用户名、SSH 别名 `cuberoot`、主机、个人用户、私钥路径 `~/.ssh/id_ed25519_cuberoot`、公钥指纹和单独核实的服务器指纹。只写实际收到或确认的字段。临时密码、邀请码、验证码、私钥原文及口令不写入。按需更新变更与待办，勿将内容提交、同步、打印或粘贴进聊天。
- SSH 配置合入本人 `~/.ssh/config`（Windows 为 `%USERPROFILE%\.ssh\config`），先检查同名项，不覆盖其他项目。私钥由本人在本机生成并保留在 `.ssh`，只向维护者私发含公钥的签名申请码。后续 AI 仅按任务读取本站个人段必要字段，连接用 `ssh cuberoot`，由 OpenSSH 使用私钥。不得读取私钥正文、跨项目借用身份或跳过主机指纹核对。缺少授权请联系维护者。

## 维护者设备

- **Pro**：深空黑色 16 英寸 MacBook Pro，M5 Max（18 核 CPU、40 核 GPU），128 GB 统一内存，2 TB 存储。
- **Mini**：Mac mini，M5 Pro（18 核 CPU、20 核 GPU、16 核神经网络引擎），64 GB 统一内存，1 TB 存储，10Gb 以太网，背面三个雷雳 5 端口。
- **外星人**：Alienware m17 R4 笔记本，Windows 11。
- **显示器**：2026 款 27 英寸 Apple Studio Display XDR，纳米纹理玻璃面板，可调倾斜度和高度的支架。

### 设备测试入口

- **iOS / iPadOS 模拟器默认后台操作，勿抢 Mac 鼠标、键盘或窗口焦点。** 保留 Device Hub 供查看，用 XCTest / WebDriverAgent 在模拟器内按控件点击、滑动和输入，用 `simctl` 截图。禁止激活或移动宿主窗口、模拟 Mac 键鼠或先移动指针再复位。坐标操作无效时按[模拟器后台验收](docs/contributing/development.md#模拟器后台验收)改用元素操作。若仍需占用桌面，先暂停该步并说明，得到用户明确同意后再操作。
- **智能魔方蓝牙调试**（维护者要求，2026-12-19）网页用 Google Chrome 测试。连接日志和排查回复保留所选设备的完整名称、设备 ID 和 MAC 地址。按[智能魔方连接与日志](docs/contributing/development.md#智能魔方连接与日志)核对每次配对、读取地址、握手、数据和断开原因。
- **网页测试默认用 Playwright 无头模式**。移动端先刷新 CubeRoot Dev → 设备，只用目标平台最新机型。核对 Playwright 的 `devices`，没有对应预设就用清单里的目标模拟器或真机，不能拿旧款代替。
- **设备测试从 CubeRoot Dev → 设备选机**。移动网页和 App 都要核对设备名、系统及真机或模拟器标记，分清 iPhone Duo 模拟器和同名真机。跳过维护者指定不能使用的设备，不自行换用清单外的机型。
- **已运行就复用，需要启动时优先点该行的启动按钮**。找不到目标或启动失败时，先刷新并查看「本机设备启动记录」，仍不可用就说明缺口。启动器可能构建、安装或重启开发版，纯网页验收避免不必要的安装和重启，在所选设备的浏览器中打开目标网址。
- **设备界面验收**：维护者已打开 Xcode Device Hub，或要检查 Apple 设备的 Safari、外屏、折叠态或横屏时，优先在 Device Hub 核对对应设备和姿态。不可用时先说明，由维护者决定是否换方式。真实音视频和系统权限用真机验收。浏览器模拟、模拟器和真机结果分开报告。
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
| React/CSS、组件/交互、[密码保存与自动填充](docs/contributing/frontend.md#密码保存与自动填充)、[分段选择器](docs/contributing/frontend.md#分段选择器)、身份展示、日期展示、主题、图片、[图片压缩](docs/contributing/frontend.md#图片压缩)、导航 | [前端规范](docs/contributing/frontend.md) |
| 投屏、外接显示器、iOS 场景与窗口、网页全屏、带叠层的视频播放 | [屏幕镜像与外屏验收](docs/contributing/frontend.md#屏幕镜像与外屏验收) |
| URL/路由、SSR/SSG、标题/metadata/SEO、API 地址/缓存、nuqs | [网址与渲染](docs/contributing/routing.md) |
| 中英文文案、魔方术语（双向先查本站 /wiki 词典）、WCA 翻译/规则引用、违禁词 | [多语言与翻译](docs/contributing/localization.md) |
| 战队导入、WCA 统计、登录同步、指法、论坛视频 | [业务专项](docs/contributing/domains.md) |
| 魔方空间 Blender（维护者仅在 MacBook Pro 内置盘编辑和导出） | [业务专项](docs/contributing/domains.md#space--blender)及[正式工程位置](design/space/README.md#文件在哪里) |
| 模拟器手模、指法画面、Humanoit 人物与皮肤纹理 | [手模与人物接手指南](core/packages/client/app/[lang]/sim/engine/hands/README.md)及其中的操作记录 |
| 实体魔方型号、原厂开箱、机械结构与调校 | [模拟器硬件接手指南](docs/design/sim-hardware-handoff.md)，配合 `cube-mechanics` skill |
| 根号兽桌宠、图鉴、插画、分镜、动画与三维建模 | [根号兽形象与动作规范](docs/design/rootbeast-character.md)，先看图鉴「待机」原画，再设计动作 |
| 本地求解、建表、基准、长期/批量计算、打乱统计、求解器 loop | [计算保护](docs/contributing/compute.md)，启动前全文读取，按具体授权与资源保护执行 |
| 创建、移动、清理本地产物，表/断点/证据的存放与交接 | [文件生命周期](docs/data/artifacts/local-artifact-lifecycle.md) |
| 同事入职、离职、个人授权 | [CubeRoot Dev 成员与权限](docs/contributing/local-setup.md#team-access)，仅处理本项目，按人核对授权和登录 |
| 双机开发、同步、交接、共同发布 | [双机流程](docs/contributing/multi-machine.md) |

技能按 catalog 的 trigger 使用，路径按 root alias 展开，不凭记忆或猜路径。新 UI 文案用 `i18n`，颜色/材质用 `theme-tokens`，路由/标题/SEO 用 `document-title`。

专题细则写入对应文档/skill；根文件只留通用约束和入口。迁移保留限定条件、例外、日期与替代关系，修复链接，不改变授权。
