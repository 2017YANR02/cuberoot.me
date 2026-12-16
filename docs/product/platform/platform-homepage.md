# 学习空间首页推荐与统一导航

状态：`REFERENCE`。2026-12-14 更新学习首页和导航；CI、生产部署和真实账号操作按对应提交另行核验。

## 主练项目与课时作业

首页学习栏并列显示「我的技术」和当前项目课程，窄屏下纵向排列。课程数和可试听数来自当前项目的完整公开目录。能生成相应打乱且按时间排名的项目复用三阶的测评界面、罚时调整、成绩明细、重测和手动阶段选择。二至七阶均取五次平均，四盲、五盲取三次最佳，具体次数跟随计时器的 `eventDefaultFormat`。没有对应计时项目或不按时间排名的项目保留相同布局，提供技术与课程入口，不会进入三阶计时器。

- 三阶继续使用 `assess=stage`。选择阶段会更新课程推荐并保留最近的五把测评成绩。登录用户的选择随账号保存，游客的选择保存在本机。
- 其他计时项目使用 `assess=practice` 和对应的计时器项目 ID。阶段显示个人用时档位，不套用三阶课程标准。最新成绩和手选档位按账号及项目保存在本机。手选保留上次成绩，完成新测评时重新定档。推荐同时参考测评成绩、手选阶段、技术档案和学习记录。
- 最少步录入最近一次有效解法的步数，多盲录入成功个数、尝试个数和罚时前用时，由站内计时器规则计算净分。两项均可在首页修改或清除，按账号和项目保存在本机，不写入个人正式成绩。
- 各项目的测评草稿按账号和计时器项目隔离。刷新可以恢复当前标签页中的测评，确认退出会清除本次未完成的测评。测评不会写入普通计时记录。

首页优先展示讲师布置的课时作业、进度和完成状态，可切换课时。没有作业时可从已学课时继续学习。学习进度读取失败可以原地重试。首页不生成每日练习清单，作业完成后也不追加示例任务。

## 我的技术

学习首页与 Platform 个人空间均可进入 `/platform/skills`。主练项目、技术档案、讲师教学标签和目录使用同一份项目清单。每个项目独立记录。17 个现役 WCA 项目均可选择对应的方法。五魔选择 S2L 方法，盲拧选择执行方法，最少步选择解题思路。三阶和单手保留原有预填行为，只预填尚未标记的技能，保存前可以修改。层先法仅预填独立复原。其他项目选择方法只筛选相关技术，切换方法会保留原有标记，选择「不指定」可查看全部技术。没有专项定义的项目使用通用技术。

学员可选择「未标记」「还不会」「学习中」「已掌握」「熟练」。未标记代表未知。课程进度、通过相关测验和完成过相关作业显示在相应技术下方，不能自动证明技术已掌握。没有读取主站公式训练或智能魔方记录来判断技能。

游客保存在本机。登录后由 `GET /v1/platform/me/skills?eventId=…&v=2` 和 `PUT /v1/platform/me/skills` 读写本人档案。迁移 `0419_platform_learning_skills` 按账号和项目保存复原方法、技能状态、隐藏的课程和版本。并发修改返回 409，账号注销时级联清除。游客记录不会自动并入账号。

### 方法与技术的命名依据

名称以[本站词典](../../../core/packages/client/app/[lang]/wiki/glossary.json)和[公式目录](../../../core/packages/shared/src/alg_catalog.ts)为准。方法来自作者教程与速拧社区，列表收录常见做法，不代表 WCA 指定解法。技术 ID 与项目 ID 共同标识学员记录和讲师标签。

- 高阶区分 [Yau](https://www.cubeskills.com/tutorials/intermediate-tips-and-yau-method)、[Yau5](https://www.cubeskills.com/tutorials/the-yau5-method)、[Hoya](https://www.ocf.berkeley.edu/~dadams/hoya/) 和[降阶法](https://cubeskills.com/tutorials/big-cube-tutorials)。偶数阶区分 OLL、PLL 特殊情况，奇数阶单列合棱奇偶。
- 盲拧区分[执行方法](https://www.jperm.net/bld/faster)和[记忆技术](https://www.speedsolving.com/wiki/index.php?title=BLD_Memorization)。[四盲](https://cubingpro.com/4bld/u2r2.html)和[五盲](https://cubingpro.com/5bld/u2r2.html)按实际块组列项。最少步参考 [Tronto 的教程](https://sebastiano.tronto.net/speedcubing/)和 [Nissy 的阶段划分](https://nissy.tronto.net/)，NISS 是可跨方法使用的技术。
- 五魔按 [Westlund](https://www.speedsolving.com/wiki/index.php/Westlund_method) 与 [Bálint](https://www.speedsolving.com/wiki/index.php/Balint_method) 区分 S2L。金字塔参考 [V 先与角先](https://www.speedsolving.com/wiki/index.php/Pyraminx_methods)，斜转参考 [Sarah Strong 的教程](https://sarah.cubing.net/skewb/my-method)。
- 魔表区分 [Sheerin](https://www.speedsolving.com/wiki/index.php/Sheerin)、[7-Simul](https://cubingpro.com/clock/7simul_intro.html) 和 [7-Simul Flip](https://www.speedsolving.com/wiki/index.php/7-Simul_Flip)。SQ1 分 [Vandenbergh](https://www.speedsolving.com/wiki/index.php/Vandenbergh_Method) 和 [Lin](https://www.speedsolving.com/wiki/index.php/Lin)，复形和复形奇偶两种方法都能练习。
- [FTO](https://www.speedsolving.com/wiki/index.php/Face_Turning_Octahedron) 区分 Bencisco 和 Nautilus，技术名称结合本站 FTO 入门教程与公式库。

## 当前首页的课程展示

首页「推荐课程」最多展示 4 门。按主练项目分批读取完整公开目录，每页 60 门，去重后统一排序。课程卡片显示主要推荐理由。没有适合的课程时，WCA 项目提供同项目的练习建议，练习与实际课程分开展示。用户仍可从「继续学习」进入已有课程。

- 项目优先采用讲师标签。历史课程依次读取标题明确项目、摘要中唯一的明确项目、标题中可识别的方法词。摘要同时提到多个项目时停止猜测。目录、课程推荐和学习记录共用规则。匹配技术时优先采用讲师填写的技术标签，其次核对双语标题、摘要、学习方向、难度和项目内的术语，不改写课程本身。
- 排除未发布、无课时、已隐藏、确认完课、项目或方法不符的课程，以及已标为「已掌握」或「熟练」的技术。进度四舍五入到 100% 时，优先核对实际完成课时数。技术档案读取失败时提示重新加载，避免按空档案重新推荐隐藏内容。
- 「学习中」「还不会」优先。已明确缺少前置技术时先找基础课。未标记的技术可依据测评、进度或相关学习证据推荐。较好的实测成绩允许探索前置技术尚未标记的进阶课，不覆盖明确标记。未测评且没有个人记录时可以展示基础课，不为用户指定阶段。
- 对相关测验尚未通过、作业已尝试但未完成的技术提高复习优先级。测验只统计当前发布版本，已通过同一测验后清除对应复习信号。完成课时、通过测验或完成该项目的作业支持推荐下一项技术，不自动写入技术档案。游客只使用本机可读的试听记录。课程证据最多读取近期更新的 256 门，另参考本人已解锁课程、进度与作业。
- 排序综合技术意愿、缺少的前置项、难度差距、明确目标、方法与实际学习情况。同一技术重复出现时降低优先级，同分时优先没学过的课、不同主讲和较新课程。三阶预览其他阶段时临时按预览目标筛选，实际成绩和档案不变。
- 学员可隐藏推荐课并在技术档案恢复。有明确教学标签的推荐课也可直接确认掌握。观看与报名始终遵循[原有课程权益](README.md#讲师课程发布与试听)。

### 各项目的成绩参考

2026-12-14 用合成成绩查询 [CubeRoot 的 WCA 排名接口](../../../core/apps/api/src/routes/wca_stats_extra.ts)，依据[世界个人最佳成绩数据](https://www.worldcubeassociation.org/export/results)选取接近中位数和前 15% 的参考值。每个项目按参赛者去重，不提交学员的测试成绩。下表是固定的教学参考，不能换算成用户当前排名。课程难度和各因素权重由本站设定，WCA 没有为这些课程定级。

| 项目 | 参考成绩 | 约中位数 | 约前 15% | 参考人数 |
| --- | --- | ---: | ---: | ---: |
| 二阶 | 平均（秒） | 8.2 | 4.8 | 186,546 |
| 三阶 | 平均（秒） | 28.5 | 14.75 | 287,242 |
| 四阶 | 平均（秒） | 65 | 43.5 | 56,074 |
| 五阶 | 平均（秒） | 107 | 75 | 27,409 |
| 六阶 | 平均（秒） | 184 | 129 | 13,214 |
| 七阶 | 平均（秒） | 269 | 190 | 10,226 |
| 单手 | 平均（秒） | 33 | 20.5 | 59,075 |
| 三盲 | 平均（秒） | 117 | 48 | 3,809 |
| 四盲 | 单次（秒） | 530 | 243 | 2,227 |
| 五盲 | 单次（秒） | 1040 | 495 | 1,160 |
| 最少步 | 单次（步） | 40 | 30 | 12,552 |
| 多盲 | 单次（净分） | 4 | 11 | 4,364 |
| 五魔 | 平均（秒） | 105 | 66 | 21,559 |
| 金字塔 | 平均（秒） | 13.6 | 8.1 | 127,537 |
| 斜转 | 平均（秒） | 13.4 | 7.3 | 71,966 |
| SQ1 | 平均（秒） | 33 | 17.5 | 19,678 |
| 魔表 | 平均（秒） | 16 | 8.8 | 26,032 |

[成绩难度换算](../../../core/packages/client/components/platform/home/recommendation-level.ts)按项目连续计算。计时和最少步越小越好，多盲按成功数减失败数，净分越大越好，0 净分与缺少成绩分开处理。计时项目在两个参考点之间线性插值，慢于中位数时按时间比例减弱难度。手选阶段和实测成绩同时存在时，手选占难度估计的 70%，实测占 30%。三阶自动定档时阶段占 40%，实测占 60%。这些比例只用于难度，不代表整个推荐权重。

[WCA 赛制](https://www.worldcubeassociation.org/regulations#9b)与个人练习并不完全相同。六阶和七阶站内沿用五次去头尾平均，官方参考是三次均值。三盲参考五次平均成绩，四盲和五盲参考单次。最少步和多盲按单次练习估算。多盲只用净分分档，不按比赛同分细则推算名次。

## 推荐配置接口

首页在个性化「推荐课程」之后单独展示「平台精选」。精选按公开接口顺序展示，默认显示前三项，其余可展开。跳过当前课、已展示的推荐课程、讲师和近期活动，以及当前项目已隐藏或已确认完课的课程。精选接口失败时，测评、作业、课程和讲师区仍可独立使用。

- 推荐接口优先返回管理员精选，最多 12 项，按配置顺序及可选开始、结束时间生效。之后按配置顺序补充人气、本周热门、最新课程、讲师、机构和活动；同一内容只出现一次。
- 课程必须已发布，讲师和机构只读取公开名录，活动必须已发布且尚未结束。隐藏、草稿和不可用内容不进入推荐，不读取机构内部工作区资料。
- 人气按有效解锁用户去重；本周热门按北京时间本周新增的有效解锁用户统计。未来、过期、撤销和已反转的权益排除。最新课程按首次发布时间排序；自动讲师与机构使用公开精选资料。
- `/platform/admin/homepage` 编辑精选内容、封面、展示时间与自动栏目顺序。服务端独立验证管理员权限、可公开性和请求幂等性；不依赖前端隐藏入口保护写入。

## 搜索与导航合同

- 自 2026-11-21 起，学习产品复用主站页头。当前一级入口为学习、课程、讲师、活动。普通页头和移动菜单左上角的魔方根图标都返回主站首页，「学习」进入学习空间。全站搜索、AI 助手、消息与账号沿用原入口。页脚按学习路径、学习榜、资讯及入驻和帮助分组。
- 学习首页和移动菜单可直达技术档案。「学习路径」从页脚或移动菜单进入，用于按编排顺序学习一组课程和课时。已登录用户可从首页直接进入我的课程。个人空间桌面导航、窄屏栏目菜单和账号菜单使用相同的栏目顺序。学习榜独立显示。学习空间的公开导航不提供论坛入口，已有讨论链接和管理端审核功能保留。
- 各列表自行管理查询、筛选、排序和分页。课程详情采用整页滚动，课程目录位于课程信息和操作下方。课堂继续独立显示，桌面端目录可调宽或折叠，窄屏选课后收起目录。
- 账号菜单按当前账号角色展示工作台和管理入口。讲师身份查询失败可重试。管理员在窄屏通过两级菜单切换管理分组和具体页面。机构认证管理与普通创建流程分开，讲师工作台保留独立侧栏。
- 原主站论坛、机构和讲师页面仍是唯一实现；Platform 通过导航上下文复用，不维护第二份业务页面。

## 维护入口

- [技术定义和前置条件](../../../core/packages/client/lib/platform-skills.ts)、[技术档案](../../../core/packages/client/components/platform/PlatformSkills.tsx)、[推荐规则](../../../core/packages/client/components/platform/home/course-recommendations.ts)、[讲师标签选择](../../../core/packages/client/components/platform/PlatformCourseSkillPicker.tsx)、[技术档案接口](../../../core/apps/api/src/platform/learning/skill-routes.ts)。
- [API 与校验](../../../core/apps/api/src/platform/catalog/homepage-routes.ts)：公开 `GET /v1/platform/homepage`、管理员 `GET/PUT /v1/platform/admin/homepage`。
- [共享类型](../../../core/packages/shared/src/platform.ts)、[客户端调用](../../../core/packages/client/lib/platform-homepage.ts)、[首页课程区](../../../core/packages/client/components/platform/home/HomeExplore.tsx)、[配置界面](../../../core/packages/client/components/platform/PlatformHomepageAdmin.tsx)。
- [搜索绑定](../../../core/packages/client/lib/platform-navigation-context.ts)、[栏目搜索](../../../core/packages/client/components/platform/PlatformScopedSearch.tsx)、[筛选面板](../../../core/packages/client/components/platform/PlatformSearchFilter.tsx)。
- [共用外壳](../../../core/packages/client/components/platform/PlatformShell.tsx)、[canonical 页面复用](../../../core/packages/client/components/platform/PlatformSharedSurface.tsx)、[设计 token 与布局](../../../core/packages/client/components/platform/platform.css)、[路由盘点与验收记录](history/platform-shared-ui-2026-11-21.md)。
- [0343 迁移](../../../core/apps/api/migrations/0343_platform_homepage_recommendations.sql)维护全局 `platform_homepage_settings` 和课程有效学员统计索引；该配置不包含学员身份或私密资料。
- API、数据表、迁移、组件和 hook 同步登记在 `/dev/api`、`/dev/schema`、`/dev/components`、`/dev/utils`；迁移仅由获准发布后的部署流水线应用。

## 本地验证边界

权限、推荐顺序、时间范围、去重、封面 URL 和配置保存通过现有行为回归验证。迁移及实际查询另用隔离 PGlite（PostgreSQL WASM）验证公开内容过滤、有效权益排名、索引与约束；这不替代生产 PostgreSQL 部署确认。代码审查备份与本地结果保存在 `.local-data/git-publish-backups/20261119T112303Z/`，未写生产业务数据。

浏览器使用独立未登录 Chrome 检查中文、英文、1440px/390px、四种主题组合、轮播切换、筛选边界及 Escape 焦点恢复，未出现页面异常或横向溢出。推荐与课程返回值使用浏览器内 fixture；未操作真实管理员设置、支付或账号数据。
