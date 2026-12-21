---
name: CubeRoot 机构工作台
description: 沿用站点配色，按当前身份排列课次、待办和训练。
colors:
  background: "#fafafa"
  foreground: "#171717"
  primary: "#171717"
  primary-foreground: "#fafafa"
  muted: "#f5f5f5"
  muted-foreground: "#737373"
  accent: "#c15f3c"
  signal-success: "#5aac7e"
  destructive: "#e05c5c"
  border-default: "#e5e5e5"
  input: "#e5e5e5"
typography:
  heading:
    fontFamily: "'SF Pro Text', 'SF Pro SC', -apple-system, BlinkMacSystemFont, system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 630
    lineHeight: 1.4
    letterSpacing: "-.03em"
  section:
    fontSize: "1.125rem"
    fontWeight: 620
    lineHeight: 1.4
  session:
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.4
  start-time:
    fontSize: "1.0625rem"
    fontWeight: 610
    lineHeight: 1.4
  detail:
    fontSize: ".875rem"
    fontWeight: 400
    lineHeight: 1.55
  action:
    fontSize: ".9375rem"
    fontWeight: 600
    lineHeight: 1.4
  label:
    fontSize: ".875rem"
    fontWeight: 550
    lineHeight: 1.45
rounded:
  pill: "999px"
  field: "10px"
  symbol: "12px"
  group: "14px"
spacing:
  facts: "4px 16px"
  actions: "10px"
  form: "18px 20px"
  agenda: "26px"
  agenda-compact: "16px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    typography: "{typography.action}"
    rounded: "{rounded.pill}"
    padding: "9px 18px"
  button-secondary:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.pill}"
    padding: "9px 18px"
  button-danger:
    textColor: "{colors.destructive}"
  form-input:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.field}"
    padding: "9px 12px"
  learner-nav-current:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.pill}"
    padding: "6px 12px"
  session-row:
    typography: "{typography.session}"
    padding: "12px 0"
  inbox-symbol:
    rounded: "{rounded.symbol}"
    size: "40px"
  binding-summary:
    backgroundColor: "{colors.muted}"
    rounded: "{rounded.group}"
    padding: "6px 20px"
---

# Design System: CubeRoot 机构工作台

## Overview

**Creative North Star** 「教学日程表」

翻开日程就能看到今天要做的事。时间对齐，课名和对象紧挨着，状态独立成列。保留 CubeRoot 原有的中性底色、暖色图标和黑白主按钮。

管理员先看待处理事项，页头可直接排课。教师和助教先看今日课表，再看待批改的训练。可用操作随授权变化，统计放在日程之后。

**Key Characteristics**

- 日期紧邻标题，主操作靠右。
- 时间用等宽数字，状态用文字，长名称可换行。
- 用间距和细线分组，结果留在相关操作附近。

## Colors

色值记录经典浅色主题。实现从站点继承同名 CSS 变量，随深浅外观和用户配色切换。颜色来源见 [appearance.css](../../../app-ui/src/appearance.css) 与 [classic-appearance.css](../../../shared/src/timer/classic-appearance.css)。

- **主操作** 取 `--primary` 和 `--primary-foreground`。次要操作与学习概览的重点区域用 `--muted`。
- **暖陶色** 用于任务图标、正在授课的开始时间和焦点。待处理文字用 `--work-wait`，完成或批准用 `--work-good`。错误和破坏性操作用 `--destructive`。
- **中性色** 课名和姓名用正文色。辅助说明用 `--work-quiet`，混入两成正文色，保留小字的辨识度。

## Typography

继承站点 `--font-sans`。概览标题、分区标题、课名逐级减小。开始时间略大于课名，结束时间与教师、人数同属次级信息。课次、次数和排名使用 `tabular-nums`。中英文日期统一为 `yyyy-mm-dd`。

## Layout

[机构外壳](../platform/platform-organization.css) 的展开侧栏宽 222px，正文最宽 1200px。视口不超过 767px 时改用抽屉，正文两侧各留 16px。独立学习和训练页最宽 64rem，邀请核对页最宽 34rem。

内部排版取决于内容区可用宽度。表单在 40rem 以内改为单列，行内操作移到下一行。日程在 38rem 以内先排时间与状态，再排课名和人员。学习概览在 36rem 以内让训练按钮独占一行。宽表只在表格区域横向滚动。

## Elevation & Depth

日程与待办平铺在页面上，相邻记录用 1px 细线分开。可点击的课次行在悬停和键盘聚焦时显示浅底。弹窗沿用站点材质，关闭后恢复触发点和阅读位置。

## Shapes

胶囊用于操作和学习导航。输入框与结果提示使用相同圆角，待办图标稍圆。学习重点与账号核对信息共用一块浅底，组内各行保持平直。

## Components

- **待办与课次** 复用 `OrgDashboard` 和 `OrgSessionRow`。待办显示数量和下一项，整行直达详情。课表按机构时区显示，跨日写明结束日期。新机构优先展示建档入口，只读机构仅列获准查看的内容。
- **学习档案** 先核对机构、学员和关系。本人默认先看训练，正在上课或请假待审批时先看课次。监护人先看课表和请假，可代为请假，练习提交仅对本人开放。
- **学习概览** 课次和训练任务各从对应列表的第一页选一项预览，每页最多 25 项。课次依次优先显示正在上课、请假待审批和即将上课的记录。训练优先显示当前可练的任务，其次是即将开放的任务。其余记录可进入完整列表查看。
- **训练** [TrainingWindow](TrainingWindow.tsx) 仅在已发布且处于开放时段时展示练习入口。开放前标出本地开始时间，截止后保留记录。每日目标与累计次数分开写。
- **训练批改** 点评表单上方显示可用的学员姓名和编号，方便教师核对对象。没有外部编号时显示学员 ID。提交前说明学员在任务页能看到文字点评还是仅能看到批改结论。
- **邀请确认** 提交前列出登录账号、机构、学员及适用的监护关系。成功后显示绑定结果与进入学习页的操作。
- **按钮与表单** [共享样式](teaching.css) 为主要按钮和输入框保留至少 44px 高度。键盘聚焦时按钮变色，输入框边线转暖色。提交中禁用重复操作，开启减少动态效果时取消按压缩放。
- **结果提示** [MutationMessage](TeachingUi.tsx) 用 `status` 播报成功，用 `alert` 报错。读取失败时在出错区域提供重试，其他可用内容继续显示。

## Do's and Don'ts

### Do

- **Do** 在确认前标明操作对象、课时影响和可见范围。
- **Do** 在窄屏保留日期、状态和完整操作文字，允许分行。

### Don't

- **Don't** 用颜色单独表示审批、出勤或发布结果。
- **Don't** 将出勤视为完课，或把内部记录显示为已发布反馈。
