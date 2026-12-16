# 机构教学与 Platform

当前产品任务从 modernization 进入，数据处置先查 ledger；旧迁移的保留与不迁移决定只在 history 中解释。

事实源：core/packages/client 的 platform/org/learn 页面；API 路由和 migrations；capability manifest。

开始：[本专题入口](platform-modernization-2026-11.md)。

## 文档与登记

- [学习空间首页推荐与统一导航](platform-homepage.md)

- [platform-capability-manifest.json](platform-capability-manifest.json)
- [platform-data-audit-sidecar.json](platform-data-audit-sidecar.json)
- [Platform 权威数据与处置账本](platform-data-disposition-ledger.md)
- [Platform 模块化与产品验收跟踪](platform-modernization-2026-11.md)
- [多机构教学 SaaS 设计](teaching-saas-plan.md)

## 讲师入驻与审批

- 讲师工作台分页统一默认每页 5 条，可选 10、20 条；内容不足一屏时分页位于视口底部，超出一屏时随内容排在列表末尾。

- `/platform/instructor` 是唯一讲师工作台入口。桌面端采用可折叠侧栏（概览、课程、学员、收入、个人主页），移动端采用概览任务卡片与子页返回；桌面和移动端均使用主站工作台导航，创建课程和课时编辑保留专用编辑布局。概览展示真实课程与有效学员统计、本月分币种净收入（上海账本时区）、与提现接口同口径的可提现金额，以及最多四门近期非归档课程和四条近期交易。收入页通过 `earningsView` 区分收入概览、分页交易明细和收款结算，按币种展示趋势与完整月度记录；不重复教学概览。资料页仅实际 active 讲师可编辑本人资料；直接复用原名录完整个人主页编辑器及其保存接口，保留照片、联系方式与公开设置。已有讲师身份但主页关联缺失时，进入资料页自动补齐唯一明确的本人历史关联，或在没有任何可能历史资料时初始化隐藏主页（`POST /v1/platform/instructor/profile`），在事务中同时关联讲师身份；不会复制私密申请信息或创建重复资料，多份或跨账号资料仍由管理员处理。
- 入驻介绍和状态页 `/platform/teachers/apply` 及申请表 `/platform/teachers/apply/start` 均可展开中英文《CubeRoot 讲师内容合规与原创承诺书》。申请人填写署名、授课方式、擅长项目、教学经历和联系方式，涉及线下教学时填写城市。每次提交或重新申请须主动勾选同意，草稿不会保存勾选状态。管理员在 `/platform/admin/teacher-applications` 核对申请资料、签署状态、版本和时间，决定是否准入。
- `POST /v1/platform/instructor/applications` 校验 `pledgeAccepted: true` 和共享契约中的当前 `pledgeVersion`，在 `application_snapshot` 记录这两项及服务端生成的 `pledgeAcceptedAt`。历史未签署的待审申请须撤回后重提，已获准的讲师身份不变。拒绝须填写原因。审批通过后关联唯一可信的历史资料或建立隐藏主页，保留原讲师 UUID。归属有歧义时由管理员确认。讲师可在工作台设置公开主页，私密审核资料不自动发布。
- `teacher_directory_entries` 是统一讲师公开资料真源，`/teachers` 与 `/platform/teachers` 共用名录组件与数据源；Platform 列表和详情是原生路由，首屏即使用 Platform 样式及公开目录筛选，不再通过水合后切换旧名录界面；保留原 canonical SEO 目标。公开讲师必须既是 active 又选择公开。历史课程中的作者姓名仍使用讲师资料，只有公开资料提供名录链接。普通用户不能通过名录绕过审核创建讲师；机构条目独立保留。历史未认证资料保留在本人及管理员名录，不自动授予讲师权限。迁移 0348 对唯一明确的账号资料自动关联；无法确定归属的记录留待管理员处理，正式讲师没有任何候选资料时建立隐藏草稿。
- 管理员可暂停或撤销讲师权限，讲师也可在入驻状态页确认注销（`POST /v1/platform/instructor/archive`）。共用事务停用授课及编辑权限、隐藏名录，关闭本人所授课程、合教课程和含其已发布视频的课程的公开展示。仅协助编辑且没有提供视频不影响其他讲师的上架状态。课程、媒体、申请、订单、学员权益和收益历史均保留。暂停只能由管理员解除，撤销或注销后须重新签署并通过申请。恢复身份不自动恢复课程归属或公开展示。
- 审核结果写入现有站内通知。申请及讲师编号仅用于内部查询、关联和链接。实现入口为 API `platform/catalog/instructor-routes.ts` 和 Web `components/platform/PlatformInstructorApplication.tsx`。

## 讲师课程发布与试听

- 工作台质量规范：课程管理卡片使用单一详情入口，归档课程不提供新增课时快捷入口；学员列表显示真实课时进度及证书状态，签发重试复用操作标识，服务端验证有效学员并避免重复生成相同证书。收入与结算区分加载、空状态、提交成功与后续读取失败，金额按真实币种展示，不在读取失败时推断余额。个人主页编辑器和界面样式由讲师名录及工作台共同引用。

- 学习空间右上角账号菜单（含讲师入驻状态页）为 active 讲师提供工作台入口 `/platform/instructor`；注销后即时刷新该入口。工作台主入口「发布视频」进入 `/platform/instructor/videos/new`。课程列表通过弹窗创建课程草稿，课程管理页 `/platform/instructor/courses/[id]` 也可直接添加视频或图文课时。
- 发布视频先选择文件，随后填写课时信息并选择所属课程。可在同一页打开与课程列表共用的创建课程弹窗，创建后自动选中，继续上传已选视频。创建课程填写名称、摘要、一张 16:9 封面及报名定价，选填一个[教学标签](platform-homepage.md#我的技术)，自动带出项目、学习方向和难度。电脑和手机共用这张图，历史课程仅有旧版竖图时沿用原图。发布前校验视频已就绪且存储文件可用。图文课时使用富文本正文，可直接设置标题、文字格式和列表，上传或粘贴图片后在正文中显示。发布后插图沿用相同的课时观看权限，含旧版嵌入语法的课时仍可编辑原文。课时、视频章节、测验、讲师资料及管理端表单同样按内容项提供单一输入。创建时保存设备本地草稿，保存课程草稿后可直接添加课时。公开课程以摘要为准，无摘要的历史课程沿用原说明。课时上传复用 Drive 分片协议，专用接口 `/v1/platform/instructor/courses/:courseId/lesson-uploads` 仅允许已授权课程的私有目录；单视频限制 1 GiB，使用 Drive 共享配额。视频课时默认显示所关联视频的首帧，手动设置的课时封面优先。上传预览、讲师预览、封面选帧和学员课堂共用课程播放器。课时关联媒体后保留独立存储路径，源文件永久删除时仍占用共享配额；未关联的失败写入清理文件。课时自动追加顺序由服务端在课程事务内确定。讲师也可拖动课时左侧手柄调整顺序。
- 已获准的 active 讲师可在有权限的课程中保存草稿，或直接发布和更新课程、课时、视频、试看设置与测验。付费课发布须有已发布课时。首次发布课时可关联发布当前课程草稿，单独发布视频可建立最小展示页，不会自动公开其他历史提交。课程管理页保留课时目录和课程资料，点击课时进入 `/platform/instructor/courses/[id]/lessons/[lessonId]/edit`。管理员在 `/platform/admin/courses` 管理已有课程、下架及学员评价。
- 已发布内容可另存工作草稿，学员继续使用线上版本。迁移 `0417_platform_course_distribution.sql` 将历史待审提交改为已撤回，保留候选版本供讲师编辑，同时清理已停用讲师的公开资料和课程授权。新发布无需内容审批。
- 课程编辑页按打开时的版本保存。多人修改时旧页面提示版本冲突，讲师可保留输入，重新打开最新版本核对。
- 公开课程须已发布、允许公开展示、有关联有效账号的 active 授课讲师，且已发布视频不属于被停用的讲师。首页精选与榜单、课程目录及筛选、搜索、讲师页和公开试看共用分发规则。下架后停止新增报名、购买和试看，旧公开播放链接失效。已有有效权益的学员可经「我的课程」重新鉴权，在原范围和有效期内学习。管理员可在满足分发条件后重新上架。
- 课程详情和播放器按课时顺序展示同一目录。上传和编辑课时时独立设置「公开观看」或「需课程权益」，公开课时发布后可直接观看。课程标签记录项目、学习方向和难度。历史章节链接和已发布课时的权限继续有效，历史兑换码保留原授权范围。课时内容不缓存，媒体使用短期签名。
- 新旧视频课时均可从原视频生成封面。已有手动封面优先，文件缺失时使用视频首帧。课程卡片缺少可用的课程封面时，可使用目录中第一节有封面的公开课时。
- 迁移 `0400_restore_approved_platform_video_lessons.sql` 补发已上线课程中有确切审核通过记录、且首次发布未完成的历史视频课时。迁移保留已批准的版本、课时链接、顺序和观看权限。有后续提交、归档记录或访问范围冲突的课时保留原状态。迁移 `0415_platform_video_publication.sql` 将原仅凭链接访问及暂停访问的已发布课程列入目录，补发草稿课程中已通过审核的视频，原课程、课时编号和学员权益不变。已删除课程及未通过的视频不会恢复。

## 历史依据

按需追溯决策、失败及验收限制；旧待办、状态和授权只适用于记录时点。

- [两级导航本地预览设计与验收](history/platform-navigation-preview-2026-11-17.md)
- [学习产品统一外壳路由盘点与本地验收](history/platform-shared-ui-2026-11-21.md)
- [Platform 完整移植与复用跟踪](history/platform-completion-tracker.md)
- [Cube Platform 迁移跟踪](history/platform-migration.md)
- [Platform 主站完整迁移跟踪](history/platform-product-migration-tracker.md)
- [Platform 产品 surface 守恒账本](history/platform-product-surface-ledger.md)
- [教学平台前端统一计划](history/platform-unification-plan.md)
