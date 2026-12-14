# 学习空间首页推荐与统一导航

状态：`REFERENCE`。2026-11-19 本地实现与审查；CI、生产部署和真实账号操作按对应提交另行核验。

## 主练项目与课时作业

各项目共用「测试成绩」入口。三阶可通过五把测评定档，也能直接从阶段菜单或进度节点选择学习阶段。手选会更新课程推荐并保留最近的五把测评成绩。登录用户的选择随账号保存，游客的选择保存在本机。重新完成测评后按新成绩定档。其他项目使用对应项目的计时器，不改变三阶阶段。

首页展示讲师布置的课时作业、进度和完成状态，可切换课时。没有作业时可从已学课时继续学习。首页不生成每日练习清单，作业完成后也不追加示例任务。

## 当前首页的课程展示

首页「推荐课程」最多展示 4 门，不分页。「全部课程」保留完整目录、分页、搜索和筛选。讲师发布视频后，符合公开展示条件的课程即进入目录，不保证固定占用首页推荐位。历史课程、图文课和观看权限见[讲师课程发布与试听](README.md#讲师课程发布与试听)。

先取最近更新的 24 门课程。目录更大时，再取主练项目最近更新的 24 门，合并去重。排除无课时的课程，优先匹配主练项目，三阶再匹配当前或预览阶段，条件相同时优先尚未学习的课程和不同的主讲。旧课缺项目标签时参考中英文课名。匹配不足时从近期课程补齐，仍保留已解锁课程的学习入口。

「全部课程」按整个已发布目录提供项目筛选，先筛选再分页。以讲师填写的项目标签为准。缺少项目标签时，目录、试听和推荐按同一套中英文标题规则识别，区分三阶、单手、三盲等项目。无法识别的课程仍在「全部项目」中显示。筛选不改写原始课程资料，切换项目会清除不适用的学习方向。

## 推荐配置接口

- 推荐接口优先返回管理员精选，最多 12 项，按配置顺序及可选开始、结束时间生效。之后按配置顺序补充人气、本周热门、最新课程、讲师、机构和活动；同一内容只出现一次。
- 课程必须已发布，讲师和机构只读取公开名录，活动必须已发布且尚未结束。隐藏、草稿和不可用内容不进入推荐，不读取机构内部工作区资料。
- 人气按有效解锁用户去重；本周热门按北京时间本周新增的有效解锁用户统计。未来、过期、撤销和已反转的权益排除。最新课程按首次发布时间排序；自动讲师与机构使用公开精选资料。
- `/platform/admin/homepage` 编辑精选内容、封面、展示时间与自动栏目顺序。服务端独立验证管理员权限、可公开性和请求幂等性；不依赖前端隐藏入口保护写入。

## 搜索与导航合同

- 2026-11-21 起，学习产品共用首页的品牌页头（学习、课程、讲师、社区），全局搜索、AI 助手抽屉、消息与账号菜单；页脚包含活动、资讯、机构、关于和成为讲师。最大内容宽度 1200px，公共主操作、进度和表面样式复用现有首页 token。
- 每个列表继续管理自己的 URL 查询、筛选、排序及分页；不再在页头承载栏目搜索。学习路径统一由首页进入，社区公开入口默认动态，版块作为二级入口。旧 scoped search 组件仅供需要的独立场景使用。
- 账号菜单按现有当前账号及管理员/讲师权限展示工作台与管理入口；机构认证管理与普通创建流程分开，讲师工作台仍保留其内部侧栏。
- 原主站论坛、机构和讲师页面仍是唯一实现；Platform 通过导航上下文复用，不维护第二份业务页面。

## 维护入口

- [API 与校验](../../../core/apps/api/src/platform/catalog/homepage-routes.ts)：公开 `GET /v1/platform/homepage`、管理员 `GET/PUT /v1/platform/admin/homepage`。
- [共享类型](../../../core/packages/shared/src/platform.ts)、[客户端调用](../../../core/packages/client/lib/platform-homepage.ts)、[首页课程区](../../../core/packages/client/components/platform/home/HomeExplore.tsx)、[配置界面](../../../core/packages/client/components/platform/PlatformHomepageAdmin.tsx)。
- [搜索绑定](../../../core/packages/client/lib/platform-navigation-context.ts)、[栏目搜索](../../../core/packages/client/components/platform/PlatformScopedSearch.tsx)、[筛选面板](../../../core/packages/client/components/platform/PlatformSearchFilter.tsx)。
- [共用外壳](../../../core/packages/client/components/platform/PlatformShell.tsx)、[canonical 页面复用](../../../core/packages/client/components/platform/PlatformSharedSurface.tsx)、[设计 token 与布局](../../../core/packages/client/components/platform/platform.css)、[路由盘点与验收记录](history/platform-shared-ui-2026-11-21.md)。
- [0343 迁移](../../../core/apps/api/migrations/0343_platform_homepage_recommendations.sql)维护全局 `platform_homepage_settings` 和课程有效学员统计索引；该配置不包含学员身份或私密资料。
- API、数据表、迁移、组件和 hook 同步登记在 `/dev/api`、`/dev/schema`、`/dev/components`、`/dev/utils`；迁移仅由获准发布后的部署流水线应用。

## 本地验证边界

权限、推荐顺序、时间范围、去重、封面 URL 和配置保存通过现有行为回归验证。迁移及实际查询另用隔离 PGlite（PostgreSQL WASM）验证公开内容过滤、有效权益排名、索引与约束；这不替代生产 PostgreSQL 部署确认。代码审查备份与本地结果保存在 `.local-data/git-publish-backups/20261119T112303Z/`，未写生产业务数据。

浏览器使用独立未登录 Chrome 检查中文、英文、1440px/390px、四种主题组合、轮播切换、筛选边界及 Escape 焦点恢复，未出现页面异常或横向溢出。推荐与课程返回值使用浏览器内 fixture；未操作真实管理员设置、支付或账号数据。
