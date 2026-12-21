# DB Migrations

PostgreSQL schema 变更的 source of truth。`apply_migrations.sh` 会在部署时自动执行尚未应用的文件。

## 流程

增加列、表或索引时：

1. 写 migration 文件，文件名格式为 `NNNN_short_description.sql`，且必须匹配 `^[0-9a-z_]+\.sql$`。

   ```sql
   -- 0042_add_pinned_to_comments.sql
   ALTER TABLE comments ADD COLUMN pinned SMALLINT NOT NULL DEFAULT 0;
   ```

   - 不要写 `BEGIN;` 或 `COMMIT;`，runner 会为每个文件单独开启事务。
   - 数字前缀必须严格单调递增；历史重复编号 `0062`、`0087`、`0241`、`0381` 不得改名或改写。
   - `0000_bootstrap_updated_at_function.sql` 是唯一 grandfathered bootstrap 例外：它只修复具备 pre-ledger baseline 表时重放 `0001` / `0010` 的函数顺序，不代表支持绝对空库重放；不得改名、删除或复制这种倒序补号模式。
   - 多人协作时，创建文件前重新确认当前最大编号。

2. 同步更新 `../src/db/schema.pg.sql`，将新结构写入对应的最终态 `CREATE TABLE`。
   - `schema.pg.sql` 是便于审阅的当前结构快照。
   - `migrations/` 是部署实际执行的权威来源。

3. 同步业务代码、共享类型、`/dev/schema`、`/dev/api`、账号删除策略和回归测试。

4. 推送后，部署流水线会先应用 migration，再重载服务。

## 历史基线与新库恢复

当前 migration 链记录的是旧生产 schema 之后的增量变化，不是可从绝对空库独立重放的 bootstrap。早期文件会 `ALTER` 基线中已有的表；`schema.pg.sql` 是当前最终态审阅快照，也不能先执行后再重放全部 migration。

部署只在已有 ledger 与历史基线的数据库上向前升级。新库或灾难恢复必须使用已验证的数据库备份；若以后要支持从零初始化，应另行提交带版本的 baseline、ledger 初始化规则和空库集成测试，不能改写历史 migration。

当前教学 CRM 增量 `0149_teaching_campuses_groups_assignments.sql` 的升级基线是已应用至 `0148_fix_teaching_owner_guard.sql` 的现有数据库。它新增校区、班级、有效期关系和永久并发锁，并把 `session_teachers` 姓名快照扩到 200 字符；不能把 `0149` 当作空库初始化脚本单独执行。

训练底座增量 `0150_teaching_training_foundation.sql` 的升级基线是已应用至 `0149_teaching_campuses_groups_assignments.sql` 的现有数据库。它为既有学员账号关联补记非未来的关联时间，新增版本化模板、任务目标快照、只追加证据与批改、可信来源每日汇总和只存哈希的账号绑定邀请，并把永久关系锁扩展到证据自然键。该 migration 只建立数据库与共享契约，不开放半成品业务路由；不能把 `0150` 当作空库初始化脚本单独执行。

课后反馈增量 `0154_teaching_lesson_feedback.sql` 的升级基线是已应用至 `0153_oll_docx_import.sql` 的现有数据库。它为已完课课堂增加按学员修订的只追加反馈历史，保留出勤、扣课和作者快照；作者账号删除时只清活动引用，历史正文不可更新或删除。

教学周报增量 `0155_teaching_weekly_reports.sql` 的升级基线是已应用至 `0154_teaching_lesson_feedback.sql` 的现有数据库。它新增按机构、学员和周一归档的周报修订：草稿可重算，发布修订不可变；聚合快照不含内部备注，生成与发布账号删除时仅清活动引用并保留作者快照。

学员门户增量 `0156_teaching_learner_portal.sql` 的升级基线是已应用至 `0155_teaching_weekly_reports.sql` 的现有数据库。它为监护关系补记账号绑定时间，并新增只存令牌哈希、保留终态与账号快照的监护人账号绑定邀请；学员与监护人的读取权限继续由活动账号关系、发布状态和可见性在查询时共同校验。

家校沟通增量 `0158_teaching_conversations.sql` 的升级基线是已应用至 `0157_fix_fto_pair_formation_setups.sql` 的现有数据库。它新增按机构和学员隔离的会话、每账号独立且单调的已读游标、由父行原子分配的连续消息序号，以及与消息同事务、按来源键去重的站内通知；正文与身份快照不可变，账号删除只切断活动账号引用。

课时退款与撤销增量 `0164_teaching_credit_adjustments.sql` 的升级基线是已应用至 `0163_forum_videos.sql` 的现有数据库。它以 `student_packages` 父行更新串行化 API 与直接 SQL 的全部账本写入，补齐退款来源唯一性、等额单次撤销和非负余额约束；迁移前置检查会拒绝不满足最终约束的既有账本数据。

请假与补课增量 `0165_teaching_leave_makeups.sql` 的升级基线是已应用至 `0164_teaching_credit_adjustments.sql` 的现有数据库。它新增不可删除的请假与补课审计历史，以延迟约束保证批准请假和 `excused` 考勤同事务落地，并把已批准请假映射到同学员、同课包的未来考勤；补课到课完成时沿用既有账本唯一键仅扣一次，缺席、请假或目标课堂取消后可重新安排，且禁止嵌套补课链。课堂、考勤、补课与课包写事务统一按课堂、考勤、补课、课包顺序加锁；不能把 `0165` 当作空库初始化脚本单独执行。

计时器启动统计增量 `0166_timer_boot_events.sql` 新增按单次打开 UUID 去重的启动结果表；只保存内核、系统、容器和支持状态分桶，不保存完整 UA、IP、错误正文或账号，并由应用保留最近 90 天。

计时器启动诊断增量 `0408_timer_boot_trace.sql` 追加可空的 trace 字段。按单次打开记录线路、版本和浏览器分桶，失败及超时后续状态全量记录，普通成功的详细耗时抽样 5%。通过单次打开 UUID 关联首条错误。沿用 90 天清理，无账号关联，账号删除不涉及此表。

主站 Platform 底座增量 `0167_platform_core.sql` 的升级基线是已应用至 `0166_timer_boot_events.sql` 的现有数据库。它在统一 `app_users` 身份下新增目录、学习、交易、内容、讲师、QR、隐私、审计、outbox 与幂等模型，以整数最小货币单位、支付核验、状态机、只追加账本、稳定 actor key 和复合外键约束交易与管理写入；它不恢复旧 Platform SQLite 双写，也不迁移少量 demo 或计时器历史数据，不能当作空库初始化脚本单独执行。

Platform 账号注销增量 `0168_platform_account_deletion.sql` 由 `app_users` 的 `BEFORE DELETE` 触发器原子覆盖 48 张直接关联表：删除私有和短期数据，擦除订单、报名、测验、证书、讲师及提现资料中的 PII，保留并墓碑化交易、同意、版本、账本和审计证据。12 张只追加表仅接受该嵌套删除事务的精确字段变更，直接伪造事务变量仍会拒绝；真实 PostgreSQL 事务夹具在测试 workflow 中逐次验证。

好友系统增量 `0175_friends.sql` 新增每对账号唯一的待处理/已接受好友关系与有方向的黑名单；拉黑时由 API 事务同步删除双方现有好友或申请，账号删除时由外键级联清理。

WCA 好友条目增量 `0178_wca_friend_contacts.sql` 允许账号把尚未注册 CubeRoot 的 WCA 选手保存到自己的好友列表；该条目不会伪造双向好友或已发送申请，账号删除时级联清理。

Platform 实体捆绑兑换码增量 `0183_platform_physical_bundle_codes.sql` 在既有邀请兑换表上增加实体随包批次、外部订单号和单码单兑约束，并记录授予课程权益的账本行；售后撤销通过精确反转该账本行收回对应权益，不影响同账号的其他独立授予。

WCA 自学来源增量 `0185_wca_self_taught.sql` 允许老师关系的老师 ID 与姓名同时为空，以此明确表示该选手在对应项目自学；无关系行仍表示尚未填写，数据库约束禁止只缺其中一个老师字段。

账户基本资料增量 `0186_account_basic_profile.sql` 为 `app_users` 增加出生日期、性别和国籍；已绑定 WCA 的账户优先从现有 WCA 快照回填国籍，没有快照的账户在下次 WCA 登录或绑定时刷新。

账号最近设备增量 `0199_account_last_devices.sql` 只保存设备类型、系统、浏览器和最后出现时间等粗粒度维度，不保存原始 User-Agent、IP 或设备指纹。

账号管理员角色增量 `0200_app_user_admin_role.sql` 为注册账号增加可授予、可撤销的管理员角色；站主账号仍由根管理员配置保护，不能通过管理接口撤销。

二维码卡片设计增量 `0202_qr_card_designs.sql` 按二维码只追加保存严格校验后的可打印卡片设计版本；公共 SVG 由现役 API 按最新版本确定性生成。

二维码落地页增量 `0203_qr_landing_content.sql` 为二维码补回管理员内部备注、独立的跳转/落地页类型与严格校验的链接列表；落地页简介和术语仍以最新卡片设计为唯一事实源。

账号姓名增量 `0206_account_full_name.sql` 为账号增加私密姓名；用户名仍是独立的公开展示名。

静态曲库覆盖增量 `0207_music_static_overrides.sql` 保存管理员对 manifest 曲目的改名、分类和可恢复下架状态；原音频文件不删除。

页面启动诊断增量 `0208_app_boot_diagnostics.sql` 保存可按诊断编号检索的脱敏错误摘要和粗粒度运行环境；不保存账号、IP、完整 UA 或 URL 参数，并由应用保留最近 90 天。

赞助认领增量 `0188_sponsor_claims.sql` 为公开赞助记录增加可解除的账号归属，并保存私密资料快照、付款线索、审核结论与撤销历史；WCA ID 精确匹配可自动通过，其他申请进入管理员审核。

会员编号增量 `0212_membership_vip_id.sql` 为新旧会员分配唯一、稳定的数字编号；对外由 API 统一格式化为 `VIP` 前缀。撤销只结束权益，不再删除会员记录和编号。

## 待发布迁移

`0434_teaching_report_task_groups.sql` 周报包含多班共同布置的作业时，老师须负责所有相关班级。发布作业时同时选中班级和学员，也会保存该学员所属的目标班级。

`0433_teaching_task_groups.sql` 保存作业发布时同一学员所在的其他目标班级，多个班级共用一份学员进度。仅对新发布的作业记录，旧作业不推断历史归属。

`0432_teaching_optional_campus.sql` 将校区改为可选。新建无校区班级可直接分班、邀请、任教和排课，已指定校区的班级沿用原权限。历史未指定校区的班级不自动开放。

`0431_teaching_smart_cube_tasks.sql` 保存机构内置练习配置和智能魔方逐把结果。按学员、任务、轮次去重，只有达标把数进入训练记录。

`0430_student_binding_recipients.sql` 将学员绑定邀请限定到指定账号。站内通知只保存邀请编号，预览和接受均核对收件账号。既有链接邀请继续使用一次性口令。

`0429_teaching_direct_booking.sql` 允许先建学员再分班。直接排课按学员记录考勤，仅明确指派的授课成员可在没有校区时授课。历史无班课次不自动开放，班级课次仍校验校区和开课名单。

`0428_teaching_group_invites.sql` 保存班级多人邀请的令牌摘要、签发人和有效期。每个班级同时保留至多一个未撤销链接，有效期七天。签发人注销时引用置空，邀请失效。加入沿用同机构账号绑定和分班记录，不修改课次考勤。

`0427_teaching_campus_scope.sql` 用 `teaching_member_campuses` 保存教师和助教的多校区归属。当时新建班级必须指定校区（0432 起可选），学员可同时加入多个班级。按班排课时学员必须在开课时属于该班。班级和班级课次指派均须匹配授课校区，历史单人指派保留供查询和撤销。旧班级可补设一次校区，原有教师须明确绑定授课校区，迁移不自动授予权限。涉及多个班级的整份周报仅对有权查看所有相关班级的老师及机构管理员开放。

`0426_teaching_session_groups.sql` 为班级课次保存所属班级和排课时的班名，复合外键限制在同一机构。历史上按学生安排的课次保留空班级。每节课仍按独立考勤名单记课，不回写分班记录。

`0425_teaching_attendance_only.sql` 允许每条考勤和对应补课以空课包、零扣额明确只记出勤。带课包的记录仍要求正扣额，已出席或迟到的补课完成时仅有课包者产生一笔扣课流水。保留历史课包、考勤与流水。

`0372_weekly_arena.sql` 新增独立的 UTC 周擂台表族，保留每周地区快照、逐把成绩及设备复盘。账号注销经参赛记录外键级联删除逐把成绩和设备报告。API 在周结束后留出两分钟提交宽限，并在封榜 21 天后分批清理非计分复盘。

`0348_platform_unified_instructor_profiles.sql` 保留原讲师身份、课程归属及公开设置，按唯一且可信的账号资料关联历史名录；无候选资料的 active 讲师建立隐藏草稿，多候选或跨账号归属待人工核对。讲师公开联系方式可选，机构保留原约束。未认证资料不获得讲师权限。迁移随 API 发布自动应用，未授权时不要手工修改生产数据库。

`0349_platform_content_reviews.sql` 新增课程及课时发布审核记录，保留历史线上版本，不改变既有已发布内容；审核与撤回均记录候选版本。申请者及审核者注销后由外键清除账号关联，保留审核结果。

- `0360_platform_lesson_type_and_order.sql` 新增显式课时类型，并支持同一事务交换相邻课时顺序。
- `0361_platform_course_presentation_defaults.sql` 为历史课程补齐展示默认值，保留既有课程修订。
- `0362_platform_quiz_content_reviews.sql` 扩展课程内容审核，校验测验所属课时及审核版本，并为每份测验保留独立的待审记录。账号注销沿用审核记录的账号外键。
- `0400_restore_approved_platform_video_lessons.sql` 在已上线课程中补发有明确历史审批、候选视频资产已就绪且后续未改动的首次发布课时。追加已发布修订和正常的课时发布事件，保留原审核记录、顺序和访问范围。迁移只改数据。

`0328_wca_multiple_teams.sql` 将 WCA ID 唯一约束改为 `(wca_id, team_id)` 组合唯一，保留旧成员编号及全部归属。`0329_cubicle_roster.sql` 按维护者名单增加 Cubicle 的 14 位成员归属，不替换原厂商战队；身份核对及姓名差异确认见 [导入记录](../../../../docs/data/imports/cubicle-2026-11-12.md)。目录按 WCA ID 去重，无 WCA ID 的同名成员仍按独立 `member_id` 计数。先迁移并部署 API，再发布客户端；新版 PUT 要求 `names` 数组，旧版单个 `name` 请求会被拒绝，避免旧编辑器清空新增归属。

2026-11-13 只读核对生产 ledger：`0325_assistant_share_versions.sql`、`0326_assistant_context.sql`、`0327_assistant_knowledge_metadata.sql` 已应用，两个 WCA 文件未应用。因此仅将尚未提交的 WCA 文件从冲突的 0325/0326 改为 0328/0329，SQL 字节和 SHA-256 保持不变，并同步文档与测试引用。不得修改已应用的助手迁移。

## 已应用 migration 不能改

`0307_qiyi_team_to_mfg.sql` 记录维护者确认的奇艺战队整体更名，保留原战队编号和杨品修等全部成员；存在独立 MFG 目录项时先迁移其成员，再合并目录。此迁移只改战队资料，不改表结构，可安全重放；厂商品牌素材不因此全部改名。

`0305_wca_team_members_without_wca.sql` 为现有战队归属表增加独立 `member_id`，保留 WCA ID 唯一约束，允许真实姓名成员的 `wca_id` 为空。目录计数、搜索及分页覆盖未参赛成员；不向官方选手或成绩表写入虚构记录。`0306_gan_roster_20261102_non_wca.sql` 保存维护者于 2026-11-02 确认的 38 位未参赛 GAN 成员及原表行号。先迁移、部署 API，再发布客户端；未授权发布时只提交本地，不手工修改生产 schema。

`0291_workspace_checklists.sql` 新增团队分类清单，使用公司或项目共享范围，保留完成状态、版本号与归档状态。清单无个人账号字段；账号注销后团队内容保留，项目资格仍由既有注销流程撤销。已有表和记录不回填、不删除。

`0292_workspace_schedules.sql` 新增团队排期，保存分组任务、起止日期、进度、负责人文字与里程碑。负责人和管理员可编辑，项目归档后只读。与共享清单相同，注销账号保留团队内容，写入受版本校验与审计保护。

`apply_migrations.sh` 会把每个文件的 SHA-256 写入 ledger。已应用文件的摘要发生变化时会终止执行。修正已上线结构只能新增 migration；需要恢复数据时使用已验证的备份。

## 失败会立即终止

`ON_ERROR_STOP=1`，且每个 migration 各自处于一个事务内。任一 SQL 失败时，当前文件回滚，后续文件不执行；此前已经提交的 migration 保留，下次从失败点继续。

## 没有 down migration

`0297_recon_intake_source.sql` 为复盘收录追加可空来源 ID 和来源快照，
并通过部分唯一索引阻止同一来源重复收录；旧记录不回填，也不按相同打乱推断来源。
来源删除后仍保留 ID 与收录时快照，回滚需要新的反向 migration。

简单回滚通过新的反向 migration 完成；复杂恢复使用经过验证的数据库备份。不要改写已经应用的文件。

## 查看已应用 migration

使用运行环境已经配置的数据库连接，不要把密码或连接串写入命令、文档、仓库或日志：

```bash
psql "$DATABASE_URL" -c 'SELECT filename, applied_at FROM _schema_migrations ORDER BY filename;'
```

`0230_forum_bans.sql` adds an account-level forum ban. Existing accounts default to unbanned; bans survive account merges. Existing forum content is retained.

邮箱验证码增量 `0243_auth_code_delivery.sql` 为 `auth_codes` 增加 pending/sent/failed 发送状态，旧行默认 sent，既有 hash 与有效期不变；新邮箱发送按原 challenge ID 激活。短信及内部合并/身份选择码暂保留原 sent 语义。迁移只随另行授权的发布执行，本地隔离测试不访问应用数据库。

课时视频封面增量 `0244_platform_lesson_covers.sql` 让每个课时修订关联独立封面媒体；上传图片与视频截帧共用同一受保护媒体链路。

`0249_friend_chat.sql` adds private friend conversations and immutable messages, per-user read cursors and idempotent sends. Removing a friendship retains history; deleting either account cascades the entire conversation. Apply only through an authorized deployment; local fixtures use isolated databases.

`0300_account_deskpet_selection.sql` 为账号增加桌宠选择。复用账号资料接口，合并保留目标账号的非空选择，注销随账号删除。需先迁移数据库再发布服务端，最后发布客户端。

`0302_comp_absences.sql` 按比赛和 WCA ID 保存管理员确认的不参加记录，支持恢复；官方报名和成绩不变。账号注销仅清空最后编辑者引用，更正记录保留。初始记录为维护者确认的江门公开赛 2026 两位选手：2019JIAN54、2023DONG20。共同选手功能及其专用 API 已于 2026-11-07 移除；历史迁移、表和更正记录保留，不再提供名单维护入口。

### 员工工作台

- `0402_collaborative_document_search.sql` 保存可检索的正文与单元格。首次按权限检索时建立缓存，文件更新后刷新，删除文件时级联清理。
- `0403_workspace_team_rooms.sql` 保存项目群成员、群消息、项目总结及个人周报。用户注销时删除群成员资格和个人周报，群消息保留并清空作者。
- `0404_workspace_expense_settings.sql` 为公司保存员工报销助手设置和版本号。
- `0405_workspace_shared_html.sql` 保存员工发布的 HTML 及其版本。撤回后两个网站的公开链接同时失效，注销发布者账号时级联清理。

### 比赛提醒

- `0406_competition_milestone_reminders.sql` 保存访客设备订阅的比赛提醒类型，以及比赛报名是否暂停和暂停时间。已有访客设备默认保留报名开始提醒。

- `0407_workspace_admin_grants.sql` 记录按员工分配的管理权限。权限不改变网站全权管理员标志，停用和注销时清空。

### Android 华为渠道通知

- `0409_android_huawei_getui.sql` 允许 `me.cuberoot.app.huawei` 使用生产环境个推，设备绑定仍按提供方、环境、包名和客户端标识隔离。鸿蒙和 APNs 的允许范围保持不变。

### 论坛内容声明

- `0410_forum_ai_generated.sql` 在每个楼层记录作者的 AI 生成合成声明，主题使用首楼的声明。默认值 false 表示未声明，旧客户端编辑未传该字段时保留原值。
- `0411_forum_media_ai_check.sql` 在 `article_image` 和 `forum_videos` 保存上传原文件的检查结果，旧附件为 NULL，未重新扫描。新增 `forum_posts.ai_detected` 独立于作者声明，按发帖及正文编辑时使用的附件计算。

### Platform 计时作业

- `0412_platform_timer_assignments.sql` 新增账号的主练项目和逐把作业成绩。成绩关联提交时的已发布课时修订，按作业版本累计达标次数，同一账号的同一把成绩只记一次。注销账号时两表均级联删除。
- `0413_platform_continuity_metrics.sql` 保存慢拧实测步数、最长停顿和用于去重的轨迹摘要。原始转动记录只用于本次校验。
- `0416_platform_timer_manual_completions.sql` 单独记录用户按课时和作业版本手动完成的时间，保留实际计时和达标把数。注销账号时级联删除。
- `0417_platform_course_distribution.sql` 允许单独关闭课程公开展示，保留已发放的学习权益。历史待审内容转为已撤回，保留候选版本供讲师编辑，不自动发布。同步隐藏历史停用讲师的名片和关联课程，解除失效的课程归属。

### 线上比赛费用

- `0414_competition_base_fee.sql` 新增每人每场的基础报名费，按分保存，存量比赛默认 0。原项目票价和历史订单保持不变。
- `0415_platform_video_publication.sql` 将已发布和原仅凭链接访问的课程统一列入目录。为已有已发布视频的草稿课程补齐发布版本，保留课时权限、原有课程编号、学员权益和待审修改，不恢复已删除课程。
