'use client';

import DevTopbar from '../_shared/DevTopbar';
import MoreToggle from '@/components/MoreToggle';
import Link from '@/components/AppLink';
import { InfoTooltip } from '@/components/InfoTooltip/InfoTooltip';
import { useT } from '@/hooks/useT';
import ReferenceCatalog from '../_shared/ReferenceCatalog';
import { tr } from '@/i18n/tr';
import './schema.css';

interface Bi { zh: string; en: string }

interface Col { name: string; note?: Bi }
interface Table {
  name: string;
  domain: DomainKey;
  origin: string;            // migration number (e.g. '0042') or 'snapshot'
  purpose: Bi;
  cols?: Col[];
  evolved?: number[];        // later migrations that altered it
  naturalKey?: boolean;      // 业务自然键无 FK
  family?: string[];         // for the fun-stats roll-up entry
}

type DomainKey =
  | 'mirror' | 'derived' | 'scramble' | 'recon' | 'alg'
  | 'comp' | 'account' | 'storage' | 'teaching' | 'platform' | 'studio' | 'commerce' | 'community';

const DOMAINS: { key: DomainKey; name: Bi; sub: Bi }[] = [
  { key: 'mirror', name: { zh: 'WCA 镜像', en: 'WCA mirror' }, sub: { zh: '每日开发者导出离线重建', en: 'rebuilt offline from the daily export' } },
  { key: 'derived', name: { zh: 'WCA 派生统计', en: 'WCA derived' }, sub: { zh: '排名 / 名次和 / 趣味统计', en: 'ranks, sum-of-ranks, fun-stats' } },
  { key: 'scramble', name: { zh: '打乱', en: 'Scramble' }, sub: { zh: '真题语料 / 最优解 / 难度', en: 'corpus, optimal, difficulty' } },
  { key: 'recon', name: { zh: '复盘 & 成绩变更', en: 'Recon & changes' }, sub: { zh: '还原 / 变更链 / 直播成绩', en: 'reconstructions & change log' } },
  { key: 'alg', name: { zh: '公式库', en: 'Algorithms' }, sub: { zh: 'alg_sets / alg_cases 公式', en: 'alg sets & cases' } },
  { key: 'comp', name: { zh: '比赛 & 缓存 & 状态机', en: 'Comp & caches' }, sub: { zh: '关注 / 直播缓存 / dump 增量', en: 'follows, live cache, dump state' } },
  { key: 'account', name: { zh: '账号与登录', en: 'Accounts & auth' }, sub: { zh: '用户 / 身份 / 验证码 / 单次票据', en: 'users, identities, codes, single-use tickets' } },
  { key: 'storage', name: { zh: '文件存储', en: 'File storage' }, sub: { zh: '私人目录 / 断点上传 / 共享配额', en: 'private trees, resumable uploads, shared quota' } },
  { key: 'teaching', name: { zh: '教学 SaaS', en: 'Teaching SaaS' }, sub: { zh: '机构 / 学员 / 课包 / 课堂 / 审计', en: 'organizations, students, packages, sessions, audit' } },
  { key: 'platform', name: { zh: 'Platform 主站业务', en: 'Main-site Platform' }, sub: { zh: '课程 / 学习 / 交易 / 内容 / 讲师 / QR', en: 'catalog, learning, commerce, content, instructors, QR' } },
  { key: 'studio', name: { zh: '用户产物', en: 'User artifacts' }, sub: { zh: '计时 / 训练 / 绘图', en: 'timer, trainer, paint' } },
  { key: 'commerce', name: { zh: '会员 & 赞助 & 反馈', en: 'Commerce & feedback' }, sub: { zh: '订阅 / 致谢 / 反馈', en: 'membership, sponsors, feedback' } },
  { key: 'community', name: { zh: '社区内容 & 站务', en: 'Community & ops' }, sub: { zh: '长文 / wiki / 导航 / runbook', en: 'articles, wiki, nav, runbook' } },
];

const TABLES: Table[] = [
  { name: 'workspace_git_activity', domain: 'account', origin: '0396', naturalKey: true, purpose: { zh: 'Dev App 同步的按 Git 作者汇总的近 90 天提交统计与今日提交摘要', en: 'Per-author 90-day Git commit summaries and today commit digests synced from the Dev App' } },
  { name: 'workspace_posts', domain: 'account', origin: '0389', purpose: { zh: '员工消息、今日目标、问题反馈和公告', en: 'Employee messages, daily goals, issue reports and announcements' } },
  { name: 'workspace_post_replies', domain: 'account', origin: '0389', purpose: { zh: '员工交流信息下的回复', en: 'Replies to employee posts' } },
  { name: 'workspace_payroll_rates', domain: 'account', origin: '0345', purpose: { zh: '个人日薪的生效日期及历史标准', en: 'Employee day rates and effective history' } },
  { name: 'workspace_payroll_attendance', domain: 'account', origin: '0345', purpose: { zh: '半天或全天出勤、当日计薪标准及确认状态', en: 'Half-day or full-day attendance, rate snapshots, and approval' } },
  { name: 'workspace_payroll_payments', domain: 'account', origin: '0345', purpose: { zh: '每人每月的应发金额与付款确认', en: 'Per-employee monthly totals and payment confirmations' } },
  { name: 'workspace_expense_settings', domain: 'account', origin: '0404', purpose: { zh: '员工报销助手的公司抬头、飞书审批入口及设置版本', en: 'Company expense assistant settings, approval link and revision' } },
  { name: 'workspace_meetings', domain: 'account', origin: '0421', purpose: { zh: '团队会议纪要、参会人、网页归档和补充备注', en: 'Team meeting minutes, attendees, archived pages and notes' } },
  { name: 'workspace_shared_html', domain: 'account', origin: '0405', purpose: { zh: '员工发布 HTML 文件的当前版本、所属账号和撤下状态', en: 'Current published HTML, ownership, revision and withdrawal state' } },
  { name: 'workspace_room_members', domain: 'account', origin: '0403', purpose: { zh: '项目群参与成员，独立于项目酬金可见范围', en: 'Project group membership separate from compensation access' } },
  { name: 'workspace_room_messages', domain: 'account', origin: '0403', purpose: { zh: '仅项目群成员可见的聊天记录', en: 'Messages visible to project group members' } },
  { name: 'workspace_room_summaries', domain: 'account', origin: '0403', purpose: { zh: '由群成员维护的项目总结与版本', en: 'Versioned project summaries written by group members' } },
  { name: 'workspace_weekly_reports', domain: 'account', origin: '0403', purpose: { zh: '按员工和周保存的周报草稿与提交', en: 'Weekly report drafts and submissions per employee' } },
  { name: 'trail_films', domain: 'account', origin: '0419', purpose: { zh: '本人参赛轨迹影片的队列、租约和私有成片', en: 'Personal competition film queue, leases and private output' } },
  { name: 'workspace_employee_profiles', domain: 'account', origin: '0418', purpose: { zh: '加密的员工个人资料和待审收款变更', en: 'Encrypted employee profiles and pending payout changes' } },
  { name: 'workspace_application_links', domain: 'account', origin: '0418', purpose: { zh: '员工与应聘记录的一对一关联，任一端删除后解除', en: 'One application per employee, unlinked on deletion of either record' } },
  { name: 'workspace_project_tasks', domain: 'account', origin: '0344', purpose: { zh: '按员工隔离的项目约定、验收及奖金确认，注销级联删除', en: 'Employee-scoped project terms, acceptance and bonus confirmation with account deletion cascade' } },
  { name: 'site_assistant_attachments', domain: 'storage', origin: '0308', purpose: { zh: 'AI 私有会话图片，账号隔离、内容去重、软删除', en: 'Private owner-scoped chat images with deduplication and soft deletion' } },
  { name: 'competition_group_awards', domain: 'comp', origin: '0303', naturalKey: true, purpose: { zh: '赛事分组获奖快照，独立于 WCA 奖牌统计', en: 'Organizer category award snapshots, separate from WCA medals' } },
  { name: 'comp_absences', domain: 'comp', origin: '0302', naturalKey: true, purpose: { zh: '管理员确认的不参加名单及可恢复状态；注销仅清除编辑者引用', en: 'Restorable attendance corrections; account deletion clears only the editor reference' } },
  { name: 'calendar_competitions', domain: 'studio', origin: '0299', naturalKey: true, purpose: { zh: '比赛与个人日程唯一关联，防止重复加入和删除后恢复', en: 'Unique competition-to-event links, including deleted events' } },
  { name: 'recon_captures', domain: 'recon', origin: '0298', purpose: { zh: '私有原片与原始魔方记录绑定、完整性和时间对齐状态', en: 'Private original video and cube recording bindings, integrity and alignment state' } },
  { name: 'recon_capture_revisions', domain: 'recon', origin: '0298', purpose: { zh: '视频采集样本的人工对齐锚点版本', en: 'Human alignment anchor revisions for video captures' } },
  { name: 'career_applications', domain: 'community', origin: '0295', purpose: { zh: '管理员可查看的招聘申请及附件', en: 'Private career applications and attachments for administrators' } },
  { name: 'site_assistant_shares', domain: 'community', origin: '0294', purpose: { zh: '按内容版本保存单条回答与公式卡片分享；可撤销，注销级联删除', en: 'Versioned single-answer and algorithm-card snapshots; revocable, cascade on account deletion' } },
  { name: 'wca_translation_sync', domain: 'comp', origin: '0289', purpose: { zh: '官方译文同步版本、来源许可与失败状态', en: 'Official translation sync provenance, licenses and failure state' } },
  { name: 'wca_translation_units', domain: 'comp', origin: '0289', purpose: { zh: '可检索的官方英中条目与翻译状态', en: 'Searchable official English–Chinese units and translation states' } },
  { name: 'recon_intake', domain: 'recon', origin: '0286', purpose: { zh: '复盘收录、原始记录、批注、确认版本和领取租约', en: 'Reconstruction intake, recordings, annotations, approvals and leases' } },
  { name: 'recon_intake_revisions', domain: 'recon', origin: '0286', purpose: { zh: '原始批注与人工预期的版本历史', en: 'Version history of annotations and human expectations' } },
  { name: 'recon_intake_runs', domain: 'recon', origin: '0286', purpose: { zh: '复盘待办的不可变测试报告', en: 'Immutable intake test reports' } },
  { name: 'recon_video_runs', domain: 'recon', origin: '0445', purpose: { zh: '管理员可见的整局视频识别结果及故障定位', en: 'Private video reconstruction results and diagnostics' } },
  { name: 'recon_test_runs', domain: 'recon', origin: '0278', purpose: { zh: '智能魔方自动回归检查历史、逐例结果和显示差异', en: 'Smart cube regression history, case results and display differences' } },
  { name: 'site_assistant_conversations', domain: 'community', origin: '0335', purpose: { zh: '私有聊天队列、暂停状态与可恢复执行租约；账号删除级联清理', en: 'Private chat queues, pause state and recoverable execution leases; cascade on account deletion' } },
  { name: 'site_assistant_messages', domain: 'community', origin: '0335', purpose: { zh: '持久消息、补充要求、工具断点与进度；会话删除级联清理', en: 'Durable messages, steering, tool checkpoints and progress; cascade on conversation deletion' } },
  { name: 'site_assistant_runs', domain: 'community', origin: '0334', purpose: { zh: '聊天执行控制，不存正文，按账号隔离并级联删除', en: 'Owner-scoped chat run control without message content; cascade on account deletion' } },
  { name: 'site_assistant_requests', domain: 'community', origin: '0277', purpose: { zh: '管理员聊天监控：问答保留 30 天、指标保留 90 天，注销级联删除', en: 'Admin chat monitoring: 30-day content, 90-day metrics, cascade on account deletion' } },
  { name: 'site_assistant_entry_daily', domain: 'community', origin: '0277', purpose: { zh: '未通过准入的匿名日计数', en: 'Anonymous daily admission failures' } },
  { name: 'site_assistant_daily', domain: 'community', origin: '0277', purpose: { zh: '无身份日汇总，保留两年', en: 'Anonymous daily totals retained for two years' } },
  { name: 'site_assistant_alerts', domain: 'community', origin: '0277', purpose: { zh: '持久告警、恢复与通知状态', en: 'Durable alerts, recovery and notification state' } },
  { name: 'site_assistant_audit', domain: 'community', origin: '0277', purpose: { zh: '管理员读取与复核审计，保留90天', en: 'Admin access and review audit retained for 90 days' } },
  { name: 'site_assistant_recording_faults', domain: 'community', origin: '0277', purpose: { zh: '跨进程持久记录故障计数，无用户内容', en: 'Durable recording fault counters across process restarts, no user content' } },
  { name: 'site_assistant_monitor_state', domain: 'community', origin: '0277', purpose: { zh: '聊天监控启用与清理时间', en: 'Chat monitoring activation and cleanup times' } },
  { name: 'membership_renewal_debits', domain: 'commerce', origin: '0276', purpose: { zh: '微信续费周期与扣款查证记录；每期唯一订单', en: 'WeChat renewal cycles and reconciliation with one order per cycle' } },
  { name: 'dev_preview_worker', domain: 'community', origin: '0336', purpose: { zh: '双机开通服务的独占租约与共享恢复进度', en: 'Exclusive lease and shared recovery checkpoint for provisioning workers' } },
  { name: 'dev_preview_requests', domain: 'community', origin: '0273', purpose: { zh: '开发电脑接入申请及开通状态', en: 'Development computer enrollment and provisioning state' } },
  { name: 'dev_preview_events', domain: 'community', origin: '0273', purpose: { zh: '开发网址审批与执行审计', en: 'Preview approval and provisioning audit' } },
  { name: 'site_assistant_knowledge_state', domain: 'community', origin: '0270', purpose: { zh: '当前完整公开知识库快照与来源版本', en: 'Current complete public knowledge snapshot and source revision' } },
  { name: 'site_assistant_knowledge_chunks', domain: 'community', origin: '0270', purpose: { zh: '公开资料段落、关键词与向量索引', en: 'Public passages with lexical and vector indexes' } },
  { name: 'remote_access_requests', domain: 'community', origin: '0272', purpose: { zh: '设备公钥申请及授权状态', en: 'Device key requests and authorization state' } },
  { name: 'remote_access_events', domain: 'community', origin: '0272', purpose: { zh: '远程授权审核与生效审计', en: 'Remote approval and application audit' } },
  { name: 'remote_access_host', domain: 'community', origin: '0272', purpose: { zh: 'Mac 授权同步心跳', en: 'Mac authorization sync heartbeat' } },
  { name: 'enterprise_verification_settings', domain: 'teaching', origin: '0271', purpose: { zh: '加密的对公收款配置及申请开放状态', en: 'Encrypted recipient settings and application availability' } },
  { name: 'enterprise_verification_applications', domain: 'teaching', origin: '0271', purpose: { zh: '独立企业认证、加密证照、银行流水及退款记录，不授予企业归属', en: 'Independent enterprise verification, encrypted documents, bank receipts and refunds without granting ownership' } },
  { name: 'enterprise_verification_events', domain: 'teaching', origin: '0271', purpose: { zh: '认证材料访问、审核、到账和退款的操作审计', en: 'Audit of document access, review, receipts and refunds' } },
  { name: 'wca_training_institutions', domain: 'derived', origin: '0269', purpose: { zh: '公开培训机构目录，复用 organizations 身份，不开放私有机构数据', en: 'Opt-in public training directory reusing organization identities without exposing private tenants' } },
  { name: 'wca_student_institutions', domain: 'derived', origin: '0269', purpose: { zh: '学生独立的培训机构归属，支持 WCA 与未参赛学生', en: 'Independent institution affiliations for WCA and named students' } },
  { name: 'account_face_attempts', domain: 'account', origin: '0264', purpose: { zh: '实名活体流水、会话绑定、独立同意与证件摘要；账号注销级联删除，不随合并转移', en: 'Identity/liveness attempts, session binding, consent and identity digests; cascade on account deletion, never transfer on merge' } },
  { name: 'google_membership_accounts', domain: 'commerce', origin: '0256', purpose: { zh: 'Google 随机账号标识；合并保留，注销置空', en: 'Google obfuscated account identifiers, preserved on merge and tombstoned on deletion' } },
  { name: 'google_membership_subscriptions', domain: 'commerce', origin: '0256', purpose: { zh: 'Google 服务端核验的订阅状态、替换关系及权益', en: 'Server-verified Google subscription state, replacement chains and grants' } },
  { name: 'apple_membership_accounts', domain: 'commerce', origin: '0254', purpose: { zh: 'Apple 随机账号 token 与 CubeRoot 用户绑定；合并保留 token，注销解除关联', en: 'Apple account tokens linked to CubeRoot users; merging preserves tokens and deletion clears ownership' } },
  { name: 'apple_membership_subscriptions', domain: 'commerce', origin: '0254', purpose: { zh: '按环境与原始交易保存签名证据和当前订阅权益', en: 'Signed evidence and current subscription grants keyed by environment and original transaction' } },
  { name: 'apple_membership_notifications', domain: 'commerce', origin: '0254', purpose: { zh: '已验签并完成处理的 Apple 通知去重记录', en: 'Deduplication records for verified and processed Apple notifications' } },
  { name: 'effective_memberships', domain: 'commerce', origin: '0254', purpose: { zh: '有效会员视图，显式列名合并网站与 Apple 权益，保留最长有效期', en: 'Effective membership view joining website and Apple grants by explicit columns and retaining the longest validity' } },
  { name: 'mcp_oauth_grants', domain: 'account', origin: '0240', purpose: { zh: '管理员 MCP 授权、PKCE 绑定及凭据摘要；注销级联删除，合并或降权后失效', en: 'Administrator MCP grants, PKCE bindings and credential hashes; deletion cascades, merging or demotion invalidates access' } },
  { name: 'notification_push_devices', domain: 'account', origin: '0239', evolved: [406, 409], purpose: { zh: '已授权的推送设备、账号绑定及访客比赛提醒偏好', en: 'Consented push devices, account bindings and guest competition reminder preferences' } },
  { name: 'notification_push_deliveries', domain: 'account', origin: '0239', purpose: { zh: '纪录手机推送队列及服务商接收状态', en: 'Record push queue and provider acceptance status' } },
  { name: 'competition_notification_preferences', domain: 'account', origin: '0317', purpose: { zh: '比赛公示订阅与已关注比赛的报名提醒偏好', en: 'Competition announcement subscriptions and registration reminder preferences' } },
  { name: 'competition_announcement_events', domain: 'comp', origin: '0317', purpose: { zh: '公示事件及消息箱处理状态，与 Bark 分开记账', en: 'Announcement events and inbox processing state, independent of Bark' } },
  { name: 'competition_registration_checks', domain: 'comp', origin: '0317', evolved: [406], purpose: { zh: '报名提醒调度、官方时间复核及报名暂停状态', en: 'Registration reminder scheduling, official schedule checks and registration pause status' } },
  { name: 'record_notification_preferences', domain: 'account', origin: '0238', purpose: { zh: '账号共享的纪录订阅筛选；本人纪录自动纳入', en: 'Account-wide record subscriptions; own records are always included' } },
  { name: 'record_notification_snapshots', domain: 'comp', origin: '0238', purpose: { zh: '首次成绩同步静默基线', en: 'Quiet baseline for first competition synchronization' } },
  { name: 'record_notification_events', domain: 'comp', origin: '0238', purpose: { zh: '跨成绩来源去重的纪录事件及待投递状态', en: 'Source-independent record event deduplication and pending delivery' } },
  { name: 'auth_app_links', domain: 'account', origin: '0441', purpose: { zh: 'App 绑定请求有效期 10 分钟，分别核验浏览器授权、自动返回凭据和原账号确认', en: 'Ten-minute requests verify browser authorization, proof of return and confirmation by the original account' } },
  { name: 'auth_identity_pending', domain: 'account', origin: '0232', purpose: { zh: '首次身份认证的 15 分钟尝试；票据只存摘要，另存已验证身份资料及必要加密凭据，明确创建或绑定后单次核销，不提前创建账号', en: '15-minute first-time identity attempts; tickets are hashed, with verified identity data and required encrypted credentials stored separately; consumed once after explicit creation or linking without creating an account in advance' } },
  { name: 'platform_organizer_applications', domain: 'platform', origin: '0229', purpose: { zh: '主办方申请、关联组织与平台审批记录', en: 'Organizer applications, linked organizations and platform reviews' } },
  { name: 'weekly_arena_seasons', domain: 'platform', origin: '0372', naturalKey: true, purpose: { zh: 'UTC ISO 周的赛期和封榜状态', en: 'UTC ISO week windows and finalization' } },
  { name: 'weekly_arena_entries', domain: 'platform', origin: '0372', naturalKey: true, purpose: { zh: '按周、项目、账号汇总的 Top-20 及地区快照，注销后级联删除', en: 'Per-week, project and account scores and location snapshots, cascaded on account deletion' } },
  { name: 'weekly_arena_attempts', domain: 'platform', origin: '0372', naturalKey: true, purpose: { zh: '逐把打乱、阶段时刻、罚分和有效厘秒，单人同项目仅留一把未结算', en: 'Scrambles, stage timestamps, penalties and effective times, with one open solve per entry' } },
  { name: 'weekly_arena_device_reports', domain: 'platform', origin: '0372', naturalKey: true, purpose: { zh: '智能魔方动作记录及 Top-20 长期复盘保留', en: 'Smart cube evidence with long-term retention for Top-20 replays' } },
  { name: 'platform_competitions', domain: 'platform', origin: '0224 / 0354 / 0355 / 0356', evolved: [365, 409], purpose: { zh: '赛制、基础报名费、审核、报名窗口、结算与测试赛隔离', en: 'Format, base entry fee, review, registration window, settlement and test competition isolation' } },
  { name: 'platform_event_registrations', domain: 'platform', origin: '0167', evolved: [224, 366], purpose: { zh: '活动报名、赛事检录与同步赛场就绪时间', en: 'Event registration, competition check-in and synchronized arena readiness' } },
  { name: 'platform_competition_matches', domain: 'platform', origin: '0357', purpose: { zh: '项目分组的双败对阵、比分与胜败晋级指向', en: 'Per-division double-elimination match scores and winner and loser paths' } },
  { name: 'platform_competition_match_games', domain: 'platform', origin: '0357', evolved: [358, 366], purpose: { zh: '双败小局的双方准备、同步打乱、观察限时、起表、比赛成绩和设备证据', en: 'Game readiness, shared scramble, inspection deadlines, solve starts, results and device evidence' } },
  { name: 'platform_competition_sessions', domain: 'platform', origin: '0224 / 0356', purpose: { zh: '线上监督排班和自助、线下赛事的默认场次', en: 'Supervised slots and default sessions for self-service and in-person competitions' } },
  { name: 'platform_competition_arena_rounds', domain: 'platform', origin: '0363', purpose: { zh: '统一发乱的赛场轮次及其起止时间', en: 'Arena rounds with a shared scramble and start and completion times' } },
  { name: 'platform_competition_attempts', domain: 'platform', origin: '0224', evolved: [363], purpose: { zh: '服务器逐把打乱与监督员成绩确认', en: 'Server-issued scrambles and supervisor-recorded attempts' } },
  { name: 'platform_competition_disputes', domain: 'platform', origin: '0224', purpose: { zh: '成绩争议与平台处理记录', en: 'Result disputes and platform resolutions' } },
  { name: 'platform_competition_evidence', domain: 'platform', origin: '0225', evolved: [358], purpose: { zh: '限授权访问的争议与单把抽检录像及保留期限', en: 'Private dispute and per-attempt review clips with retention dates' } },
  { name: 'platform_competition_settlement_ledger', domain: 'platform', origin: '0226', purpose: { zh: '主办方转账、追回与退款调整的审计台账', en: 'Audited organizer transfers, recoveries and refund adjustments' } },
  { name: 'platform_competition_device_reports', domain: 'platform', origin: '0227', purpose: { zh: '绑定已下发打乱的设备采集场次与辅助证据', en: 'Device runs and supporting evidence bound to issued attempts' } },
  { name: 'sim_mask_layouts', domain: 'alg', origin: '0223', purpose: { zh: '按阶数保存阶段分组顺序与归属', en: 'Stage group order and membership per cube size' }, cols: [{ name: 'cube_size, groups' }] },
  { name: 'user_pets', domain: 'community', origin: '0236', purpose: { zh: '账号领养与养成进度', en: 'Account adoptions and care progress' }, cols: [{ name: 'user_id' }, { name: 'pet_id' }, { name: 'adopted_at' }, { name: 'care' }] },
  { name: 'deskpet_catalog', domain: 'community', origin: '0235', purpose: { zh: '桌宠名称、开放状态与排序配置', en: 'Pet names, visibility and ordering' }, cols: [{ name: 'id' }, { name: 'revision' }, { name: 'entries', note: { zh: '按稳定 ID 排列的展示配置', en: 'Presentation overrides ordered by stable ID' } }] },
  { name: 'home_card_locks', domain: 'community', origin: '0221', purpose: { zh: '管理员设置的首页卡片锁定覆盖值', en: 'Administrator overrides for homepage card locks' }, cols: [{ name: 'item_id' }, { name: 'locked' }] },
  { name: 'role_preview_profiles', domain: 'account', origin: '0217', purpose: { zh: '超级管理员专用的独立角色测试身份', en: 'Separate role-test identities for superadministrators' } },
  { name: 'role_preview_sessions', domain: 'account', origin: '0217', evolved: [245, 246], purpose: { zh: '可撤销的 30 分钟角色测试或指定用户只读查看会话，记录实际操作者与查看理由', en: 'Revocable 30-minute role-test or specific-user read-only sessions with the real actor and viewing reason' } },
  { name: 'role_preview_events', domain: 'account', origin: '0217', evolved: [246], purpose: { zh: '角色测试写入及指定用户查看中的已拦截写入审计，不记录正文或凭据', en: 'Audit role-test writes and blocked writes during specific-user viewing without bodies or credentials' } },
  // ── WCA mirror ──────────────────────────────────────────
  { name: 'wca_results_flat', domain: 'mirror', origin: '0042', evolved: [7, 42], purpose: { zh: '扁平化的全量成绩(每把一行),站内绝大多数 WCA 查询的主表', en: 'Flattened all-time results (one row per solve) — the main WCA query table' } },
  { name: 'wca_person_results', domain: 'mirror', origin: '0098', evolved: [376], purpose: { zh: '选手页专用的全量成绩(一条成绩一行,含整轮 DNF 与轮次名次)', en: 'Person-page results (one row per result, DNF rounds and round position included)' }, cols: [
    { name: 'pos', note: { zh: '轮次名次 —— flat 里没有,里程碑首金/首银与成绩表排序要它', en: 'Round position — absent from flat; needed by medal milestones and results sorting' } },
    { name: 'best', note: { zh: 'WCA 编码:>0 有效 / -1 DNF / -2 DNS。负值正是 flat 丢掉的那批', en: 'WCA encoding: >0 valid, -1 DNF, -2 DNS — the negatives flat drops' } },
    { name: 'dual_round_pos', note: { zh: '双重轮合并名次，普通轮次留空。', en: 'Combined placement for Dual Rounds. Empty for other rounds.' } },
  ] },
  { name: 'wca_person_avatar', domain: 'mirror', origin: '0098', purpose: { zh: '头像 URL 懒缓存 —— 官方 dump 里唯一没有的一样,按访问回源一次', en: 'Lazy avatar-URL cache — the one field the official dump omits, fetched once per visit' } },
  { name: 'wca_persons', domain: 'mirror', origin: 'snapshot', evolved: [52], purpose: { zh: '全部 WCA 选手(~25 万行小表)', en: 'Every WCA person (~250k-row lookup)' } },
  { name: 'wca_competitions', domain: 'mirror', origin: 'snapshot', evolved: [98], purpose: { zh: '全部比赛元数据:名字 / 日期 / 地点 / 项目', en: 'All competition metadata: name, dates, place, events' } },
  { name: 'wca_countries', domain: 'mirror', origin: 'snapshot', purpose: { zh: '国家 / 地区码表', en: 'Country / region lookup' } },
  { name: 'wca_continents', domain: 'mirror', origin: 'snapshot', purpose: { zh: '洲际码表', en: 'Continent lookup' } },
  { name: 'wca_results_cache', domain: 'mirror', origin: 'snapshot', purpose: { zh: '选手页成绩读穿缓存', en: 'Per-person results read-through cache' } },
  { name: 'wca_scrambles_cache', domain: 'mirror', origin: 'snapshot', purpose: { zh: '打乱查询缓存', en: 'Scramble query cache' } },
  { name: 'cubing_attempts_cache', domain: 'mirror', origin: 'snapshot', purpose: { zh: 'cubing.com 成绩抓取缓存', en: 'Cached cubing.com attempts' } },

  // ── WCA derived ─────────────────────────────────────────
  { name: 'wca_person_ranks', domain: 'derived', origin: 'snapshot', evolved: [13, 38, 39, 40], purpose: { zh: '每选手每项的世界 / 国家 / 洲际排名,名次和的基础', en: 'Per-person world/country/continent ranks; basis for sum-of-ranks' } },
  { name: 'wca_kinch', domain: 'derived', origin: '0111', purpose: { zh: '每位活跃选手按世界 / 大洲 / 国家纪录计算的 Kinch 综合分', en: 'Per-active-person Kinch scores against world, continental and national records' } },
  { name: 'wca_pr_streaks', domain: 'derived', origin: '0211', purpose: { zh: '全体选手连续取得个人纪录的最多参赛场数，支持世界 / 大洲 / 国家排名', en: 'Longest competition streak with a personal record for every cuber, ranked worldwide, by continent, or by country' } },
  { name: 'historical_best_ranks', domain: 'derived', origin: '0018', purpose: { zh: '选手生涯最佳名次(按比赛结束口径)', en: 'Career-best rank per (person, event), settled by comp end' } },
  { name: 'historical_ranks_snapshot', domain: 'derived', origin: 'snapshot', purpose: { zh: '历史排名时间序列快照', en: 'Time-series historical rank snapshots' } },
  { name: 'historical_ranks_monthly_snapshot', domain: 'derived', origin: 'snapshot', evolved: [19], purpose: { zh: '月级历史排名快照', en: 'Monthly historical rank snapshots' } },
  { name: 'meta_historical', domain: 'derived', origin: 'snapshot', purpose: { zh: '历史排名管道元信息', en: 'Historical-ranks pipeline metadata' } },
  { name: 'wca_cohort_ranks', domain: 'derived', origin: 'snapshot', purpose: { zh: '同期选手(cohort)排名', en: 'Cohort (same-debut-era) ranks' } },
  { name: 'wca_grand_slam', domain: 'derived', origin: 'snapshot', purpose: { zh: '大满贯统计', en: 'Grand Slam stats' } },
  { name: 'wca_success_rate', domain: 'derived', origin: 'snapshot', purpose: { zh: '各项成功率', en: 'Per-event success rate' } },
  { name: 'wca_all_events_done', domain: 'derived', origin: 'snapshot', purpose: { zh: '全项目完成(all-rounder)标记', en: 'All-events-completed flags' } },
  { name: 'wca_championship_podiums', domain: 'derived', origin: '0060', purpose: { zh: '锦标赛(世锦 / 洲际 / 国家)领奖台', en: 'Championship podiums (worlds / continental / national)' }, cols: [
    { name: 'wca_id, comp_id, event_id' }, { name: 'level', note: { zh: '锦标赛层级', en: 'championship level' } }, { name: 'place', note: { zh: '名次', en: 'placement' } }, { name: 'best, average, attempts[]' }, { name: 'single_record, average_record' },
  ] },
  { name: 'sor_census', domain: 'derived', origin: 'snapshot', evolved: [30], purpose: { zh: '名次和(Sum of Ranks)全员普查', en: 'Sum-of-ranks census across all cubers' } },
  { name: 'sor_census_yearly', domain: 'derived', origin: '0031', purpose: { zh: '名次和年度普查(含「无领奖台」口径)', en: 'Yearly SoR census, incl. a no-podium variant' } },
  { name: 'sor_player_best', domain: 'derived', origin: 'snapshot', evolved: [22], purpose: { zh: '选手名次和最佳组合', en: 'Per-player best sum-of-ranks combination' } },
  { name: 'sor_historical_best', domain: 'derived', origin: '0033', evolved: [34], purpose: { zh: '名次和历史最佳(总和 + 排名)', en: 'SoR historical best (total + rank)' } },
  { name: 'wca_fs_*', domain: 'derived', origin: '0028', evolved: [324], purpose: { zh: '/wca/fun-stats 趣味统计的派生缓存家族,共 16 张', en: 'The 16-table derived family behind /wca/fun-stats' }, family: [
    'wca_fs_country_ranks', 'wca_fs_country_ranks_meta', 'wca_fs_medals', 'wca_fs_placements', 'wca_fs_best_podiums', 'wca_fs_misser', 'wca_fs_records_person', 'wca_fs_records_comp', 'wca_fs_current_records', 'wca_fs_person_comps', 'wca_fs_comp_persons', 'wca_fs_person_comp_solves', 'wca_fs_comp_solves', 'wca_fs_person_solves', 'wca_fs_person_year_solves', 'wca_fs_person_event_year_solves',
  ] },

  // ── scramble ────────────────────────────────────────────
  { name: 'wca_scrambles', domain: 'scramble', origin: '0035', evolved: [36, 37], purpose: { zh: 'WCA 真实打乱语料(计时器 / 长度 / 难度都从这抽)', en: 'The real WCA scramble corpus (timer, length, difficulty)' } },
  { name: 'wca_scramble_optimal', domain: 'scramble', origin: '0047', purpose: { zh: '最优打乱 = invert(最优解),到达同态的最短打乱', en: 'Optimal scrambles: invert(optimal solve) reaching the same state' } },
  { name: 'wca_scramble_steps', domain: 'scramble', origin: '0057', evolved: [61, 62], purpose: { zh: '逐方法 / 阶段 / 底色的最优步数宽数组 + 热列,支撑按难度抽真题', en: 'Per-method/stage optimal step counts as a wide array + hot columns' }, cols: [
    { name: 'competition_id, event_id, round_type_id, group_id' }, { name: 'steps SMALLINT[]', note: { zh: '逐阶段最优步数宽数组', en: 'wide array of per-step optima' } }, { name: 'gm_cross6', note: { zh: '六色十字最优(热路径飞镖列)', en: 'std cross optimum (hot dart column)' } }, { name: 'gm_xcross6', note: { zh: '六色 xcross 最优(热列)', en: 'std xcross optimum (hot column)' } },
  ] },
  { name: 'wca_scramble_steps_meta', domain: 'scramble', origin: '0057', purpose: { zh: '步数槽位 layout 元表(单行,给 server 映射数组下标 + 稀有档 tails)', en: 'Single-row steps-layout meta mapping array slots + rare tails' } },
  { name: 'wca_scramble_steps_rare', domain: 'scramble', origin: '0062', naturalKey: true, purpose: { zh: '稀有难度档侧表:单槽位值计数 ≤ K 的尾部行,(slot,val) 直达免全表扫', en: 'Rare-difficulty side table: tail rows (per-slot count ≤ K), direct (slot,val) seek' }, cols: [
    { name: 'slot, val', note: { zh: '槽位 + 步数值(尾部值表在 meta.layout.tails)', en: 'slot + step value (tails in meta.layout)' } }, { name: 'stage6 SMALLINT[]', note: { zh: '同阶段 6 底色快照,分支兄弟色判据行内可判', en: 'same-stage 6-color snapshot for branch sibling checks' } },
  ] },
  { name: 'scramble_marks', domain: 'scramble', origin: '0041', naturalKey: true, purpose: { zh: '计时器打乱公开标记 + feed', en: 'Public scramble marks + feed' }, cols: [
    { name: 'wca_id, name, country' }, { name: 'competition_id, event_id, round_type_id', note: { zh: '六元自然键,无 FK', en: 'six-part natural key, no FK' } },
  ] },

  // ── personal bests ─────────────────────────────────────
  { name: 'pb_profiles', domain: 'studio', origin: '0171', naturalKey: true, purpose: { zh: 'CubePB 个人主页公开设置', en: 'CubePB public-profile settings' }, cols: [
    { name: 'owner_key (PK)' }, { name: 'is_public' }, { name: 'created_at, updated_at' },
  ] },
  { name: 'pb_records', domain: 'studio', origin: '0171', purpose: { zh: '当前个人最好成绩与完整进步历史', en: 'Current personal bests and complete improvement history' }, cols: [
    { name: 'owner_key, event_id' }, { name: 'record_type, set_size', note: { zh: 'Single / Mo3 / Ao5、Ao12、Ao50、Ao100、Ao1000、Ao10000', en: 'Single / Mo3 / Ao5, Ao12, Ao50, Ao100, Ao1000, Ao10000' } },
    { name: 'result_value', note: { zh: 'WCA 原始成绩编码', en: 'Raw WCA result encoding' } }, { name: 'happened_on, cube_name, comments, is_current' },
  ] },

  // ── recon & result changes ──────────────────────────────
  { name: 'recons', domain: 'recon', origin: 'snapshot', evolved: [5, 29, 32, 446], purpose: { zh: '复盘库:打乱 + 解法 + 视频 + 署名', en: 'Solve reconstructions: scramble + solution + video + credit' }, cols: [
    { name: 'solution, solution_html, optimal_scramble, wca_scramble, scramble, stm, tps' },
    { name: 'id, official, event, method, date' }, { name: 'comp, comp_wca_id, country, city, round' }, { name: 'person, person_id, co_persons', note: { zh: '合作还原署名', en: 'co-solver credit' } }, { name: 'raw_time' },
  ] },
  { name: 'recon_videos', domain: 'recon', origin: '0162', purpose: { zh: '会员上传的复盘视频服务器文件元数据', en: 'Server-file metadata for member-uploaded recon videos' }, cols: [
    { name: 'id, owner_wca_id' }, { name: 'storage_key, mime, size_bytes' }, { name: 'created_at' },
  ] },
  { name: 'recon_ground_truth_cases', domain: 'recon', origin: '0105', naturalKey: true, purpose: { zh: '管理员逐条核对的复盘回归样本；confirmed 才导出，且保存来源快照以发现后续改动', en: 'Admin-reviewed reconstruction regression cases; only confirmed rows export, with source snapshots for later-change detection' }, cols: [
    { name: 'recon_id (PK)' }, { name: 'status', note: { zh: 'confirmed / discussion / rejected', en: 'confirmed / discussion / rejected' } }, { name: 'replay, truth, truth_mode' }, { name: 'source_event, source_added_by_id, source_scramble, source_solution' }, { name: 'created_by_id, updated_by_id, created_at, updated_at' },
  ] },
  { name: 'recon_ground_truth_candidate_checks', domain: 'recon', origin: '0106', naturalKey: true, purpose: { zh: '复盘候选资格缓存：直接排除 DNF、成绩或打乱异常、解法不完整复原的记录', en: 'Cached candidate eligibility: excludes DNFs, invalid results or scrambles, and solutions that do not fully solve the cube' }, cols: [
    { name: 'recon_id PK/FK' }, { name: 'source_event, source_added_by_id' }, { name: 'source_value, source_raw_time' },
    { name: 'source_scramble, source_solution' }, { name: 'eligible, blockers_json, checked_at' },
  ] },
  { name: 'wca_person_results_snapshot', domain: 'recon', origin: '0048', purpose: { zh: '选手全成绩 JSONB 快照,成绩变更监控的 diff 基线', en: 'Per-person results JSONB snapshot — baseline for change diff' }, cols: [
    { name: 'wca_id (PK)' }, { name: 'results_json JSONB' }, { name: 'content_hash', note: { zh: '内容指纹,变了才更新', en: 'fingerprint; refreshed only on change' } }, { name: 'checked_at, updated_at' },
  ] },
  { name: 'wca_result_changes', domain: 'recon', origin: '0048', evolved: [51, 56, 359], naturalKey: true, purpose: { zh: 'append-only 成绩变更链:取消 / 修正 / 管理员手录', en: 'Append-only result-change log: removals, fixes, manual edits' } },
  { name: 'wca_result_watch_round_revisions', domain: 'recon', origin: '0359', naturalKey: true, purpose: { zh: '保存影响关注选手名次的 WCA 整轮成绩前后版本', en: 'Stores both versions of WCA rounds that affect watched placements' } },
  { name: 'wca_live_person_results', domain: 'recon', origin: '0050', purpose: { zh: '官方收录前的直播成绩(WCA Live / cubing.com)', en: 'Live results before they land in the official export' } },
  { name: 'wca_person_aka', domain: 'recon', origin: '0053', evolved: [54], purpose: { zh: '选手曾用名 + 国籍变更', en: 'Former names + nationality changes' }, cols: [
    { name: 'wca_id (PK)' }, { name: 'former_names JSONB' }, { name: 'former_detail', note: { zh: '含国籍变更([{name,iso2}])', en: 'incl. nationality ([{name,iso2}])' } },
  ] },

  // ── alg ─────────────────────────────────────────────────
  { name: 'alg_sets', domain: 'alg', origin: 'snapshot', purpose: { zh: '公式集(主键 puzzle + set_slug)', en: 'Alg sets, keyed (puzzle, set_slug)' }, cols: [
    { name: 'puzzle, set_slug (PK)' }, { name: 'source, scraped_at, updated_at' },
  ] },
  { name: 'alg_catalog_positions', domain: 'alg', origin: '0193', naturalKey: true, purpose: { zh: '公式库首页卡片顺序，包含十字和 LSLL 等虚拟入口', en: 'Alg catalog card order, including virtual entries such as Cross and LSLL' }, cols: [
    { name: 'puzzle, item_key (PK)' }, { name: 'position, updated_at' },
  ] },
  { name: 'alg_cases', domain: 'alg', origin: 'snapshot', evolved: [69, 92, 153], purpose: { zh: '单条公式 case,position 定序(不加名字 UNIQUE,会重名)', en: 'Individual alg cases; ordered by position (no name UNIQUE)' }, cols: [
    { name: 'id (PK)' }, { name: 'puzzle, set_slug' }, { name: 'position', note: { zh: '从 JSON 数组下标导入定序', en: 'order from the source array' } }, { name: 'name, number' },
    { name: 'mirror_case_id', note: { zh: '镜像伙伴,互指;自镜像指自己', en: 'mirror partner; self-mirror points at itself' } },
  ] },
  { name: 'alg_submissions', domain: 'alg', origin: 'snapshot', purpose: { zh: '用户公式投稿', en: 'User-submitted algorithms' } },
  { name: 'alg_submission_reads', domain: 'alg', origin: '0059', purpose: { zh: '投稿已读状态(admin 通知红点)', en: 'Per-admin read state for submissions (notification badge)' } },
  { name: 'lsll_cases', domain: 'alg', origin: '0094', naturalKey: true, purpose: { zh: 'LSLL 每个 case 的整方 HTM 最优解(本地 solver/lsll 跑完增量灌库,不进 migration)', en: 'Whole-cube HTM-optimal solutions per LSLL case (bulk-loaded from the local solver/lsll run, never in a migration)' }, cols: [
    { name: 'canonical_key (PK)', note: { zh: 'base36,与 URL 的 ?k= 同一串', en: 'base36 — the same string as the URL ?k=' } },
    { name: 'htm, qtm' }, { name: 'optimal_algs (jsonb)' },
    { name: 'exhaustive', note: { zh: 'false = 只拿到一条最优解,QTM 并列未穷尽', en: 'false = only one optimal solution; QTM ties not exhausted' } },
  ] },

  // ── comp & caches & dump state ──────────────────────────
  { name: 'comp_follows', domain: 'comp', origin: '0045', naturalKey: true, purpose: { zh: '登录用户「盯一下」比赛关注', en: 'Logged-in users following a competition' }, cols: [
    { name: 'wca_id, comp_id', note: { zh: '自然键,无 FK', en: 'natural key, no FK' } }, { name: 'created_at' },
  ] },
  { name: 'comp_snapshots', domain: 'comp', origin: '0014', purpose: { zh: '直播比赛持久化 L2 缓存(进程重启不丢,schema_version 失效)', en: 'Persistent L2 cache for live comps (survives restart)' } },
  { name: 'comp_schedule_cache', domain: 'comp', origin: '0021', purpose: { zh: '赛程(日历 / 表格)服务端缓存,回客户端只几十 KB', en: 'Server-side comp-schedule cache (tens of KB to client)' } },
  { name: 'comp_dump_state', domain: 'comp', origin: '0015', evolved: [16], purpose: { zh: '比赛 dump 增量状态(已从时间戳改成内容指纹)', en: 'Per-comp dump state (now content-hash, not timestamp)' } },
  { name: 'person_dump_state', domain: 'comp', origin: '0017', purpose: { zh: '选手 dump 增量状态', en: 'Per-person dump incremental state' } },
  { name: 'monitor_pushed_state', domain: 'comp', origin: '0023', purpose: { zh: '监控推送去重状态', en: 'Dedup state for monitor push notifications' } },
  { name: 'watched_persons', domain: 'comp', origin: '0024', evolved: [25], purpose: { zh: '成绩监控对象(cubing.com 匹配键)', en: 'Watched persons for result monitoring' } },
  { name: 'watched_pr_baseline', domain: 'comp', origin: '0024', purpose: { zh: '监控 PR 基线快照', en: 'PR baseline snapshot for monitoring' } },
  { name: 'cn_comp_zh', domain: 'comp', origin: '0012', evolved: [44], purpose: { zh: '中国比赛中文地点 + 报名时间缓存', en: 'Cached Chinese comp localisation + registration times' } },
  { name: 'wca_users', domain: 'comp', origin: 'snapshot', purpose: { zh: 'WCA OAuth 登录用户(身份 / 头像 / admin)', en: 'WCA OAuth users (identity, avatar, admin flag)' } },

  // ── accounts & auth ────────────────────────────────────
  { name: 'app_users', domain: 'account', origin: '0064', evolved: [68, 71, 72, 172, 186, 194, 200, 201, 206, 210, 214, 371, 442], purpose: { zh: '站内统一账号；微信、WCA、邮箱和手机等身份最终都归到同一用户', en: 'Canonical site accounts shared by Weixin, WCA, email, phone, and other identities' } },
  { name: 'account_last_devices', domain: 'account', origin: '0199', purpose: { zh: '每个账号最近使用设备的粗粒度类型、系统、浏览器和时间；不保存原始 User-Agent、IP 或设备指纹', en: 'Coarse latest-device type, OS, browser, and time per account; raw User-Agent, IP, and device fingerprints are not stored' } },
  { name: 'user_friendships', domain: 'account', origin: '0175', purpose: { zh: '好友申请与已接受的双向好友关系；每对账号只保留一条规范记录', en: 'Pending requests and accepted two-way friendships, with one canonical row per account pair' } },
  { name: 'friend_chat_conversations', domain: 'account', origin: '0249', purpose: { zh: '每对账号唯一的私聊会话，记录最新消息序号和双方已读位置；任一参与账号注销时级联删除', en: 'One private conversation per account pair, with the latest message sequence and both read positions; cascades on either participant account deletion' }, cols: [{ name: 'user_low_id, user_high_id' }, { name: 'last_sequence, last_message_at' }, { name: 'low_read_sequence, high_read_sequence' }] },
  { name: 'friend_chat_stickers', domain: 'account', origin: '0250', purpose: { zh: '私有图片表情包原文件；上传者、收藏者和相关会话参与者可读取', en: 'Private original sticker images, readable by their owner, favorites holders and conversation participants' }, cols: [{ name: 'id, owner_user_id' }, { name: 'data, mime, created_at' }] },
  { name: 'friend_chat_sticker_favorites', domain: 'account', origin: '0250', purpose: { zh: '账号收藏的表情包，跨设备同步，最多 100 个', en: 'Up to 100 account sticker favorites, synchronized across devices' }, cols: [{ name: 'user_id, sticker_id' }, { name: 'created_at' }] },
  { name: 'comp_chat_broadcast_reactions', domain: 'account', origin: '0444', purpose: { zh: '比赛进度和纪录播报的表情回应', en: 'Reactions to competition progress and records' }, cols: [{ name: 'comp_id, target, user_id, reaction' }] },
  { name: 'comp_chat_reactions', domain: 'account', origin: '0444', purpose: { zh: '比赛聊天表情回应，每人每条消息一个', en: 'One reaction per user per competition chat message' }, cols: [{ name: 'message_id, user_id, reaction' }] },
  { name: 'comp_chat_messages', domain: 'account', origin: '0444', purpose: { zh: '公开比赛聊天、回复与成绩引用，注销时作者匿名化', en: 'Public competition messages, replies and result references, anonymized on account deletion' }, cols: [{ name: 'id, comp_id, round_key' }, { name: 'user_id, body, quote, reply_to, mentions, created_at' }] },
  { name: 'friend_chat_messages', domain: 'account', origin: '0249', purpose: { zh: '按会话递增序号保存文字和图片表情包消息，以发送者和客户端消息 ID 保证重试幂等；随会话删除', en: 'Text and sticker messages ordered by conversation sequence, with sender and client message ID ensuring idempotent retries; deleted with the conversation' }, cols: [{ name: 'conversation_id, sequence' }, { name: 'sender_user_id, client_message_id' }, { name: 'body, sticker_id, created_at' }] },
  { name: 'user_blocks', domain: 'account', origin: '0175', purpose: { zh: '单向黑名单；拉黑时同步切断好友关系与待处理申请', en: 'Directed blocks; blocking also removes friendships and pending requests' } },
  { name: 'user_wca_friend_contacts', domain: 'account', origin: '0178', purpose: { zh: '账号私有的 WCA 好友条目；对方未注册时只保存在本人列表，不代表双向好友或已发送申请', en: 'Account-private WCA friend entries; an unregistered person is only saved to the owner\'s list and does not imply a mutual friendship or delivered request' } },
  { name: 'vault_user_keys', domain: 'storage', origin: '0192', evolved: [370], purpose: { zh: '资料库公钥与由用户口令加密的私钥；服务端无法解密私钥', en: 'Vault public keys and passphrase-encrypted private keys that the server cannot decrypt' } },
  { name: 'vault_items', domain: 'storage', origin: '0192', evolved: [322, 347], purpose: { zh: '私密资料的端到端加密内容、乐观并发版本和移入回收站的时间', en: 'End-to-end encrypted vault contents, optimistic-concurrency versions, and Trash timestamps' } },
  { name: 'vault_item_access', domain: 'storage', origin: '0192', purpose: { zh: '每条内容对所有者及指定好友分别封装的内容密钥。解除好友或移入回收站时撤销好友授权', en: 'Per-item keys wrapped for the owner and selected friends. Friend access is revoked when the friendship ends or the item moves to Trash' } },
  { name: 'auth_identities', domain: 'account', origin: '0064', evolved: [78, 103], purpose: { zh: '账号与外部身份的唯一映射；微信小程序与网站扫码登录共用 UnionID', en: 'Unique account-to-provider identity mappings; Mini Program and website QR sign-in share the Weixin UnionID' } },
  { name: 'auth_codes', domain: 'account', origin: '0064', evolved: [240], purpose: { zh: '邮箱与手机登录、绑定使用的短时验证码及核销状态', en: 'Short-lived email and phone verification codes with consumption state' } },
  { name: 'auth_web_session_tickets', domain: 'account', origin: '0139', evolved: [179, 209, 232], purpose: { zh: '小程序、浏览器与原生 App 跨运行时换取会话的短时单次票据；只存密钥 SHA-256，移动端另绑 PKCE challenge，微信已有账号验证由 existing_only 限制新建账号回传', en: 'Short-lived single-use cross-runtime session tickets; hashes only, mobile PKCE binding, and existing_only to prevent a newly created WeChat account from completing existing-account authentication' } },

  // ── file storage ───────────────────────────────────────
  { name: 'drive_members', domain: 'storage', origin: '0184', purpose: { zh: '保留旧共享目录的既有受邀范围；网盘入口使用会员资格', en: 'Preserve the original invite list for legacy folder shares. Drive entry uses membership.' }, cols: [
    { name: 'user_id (PK/FK), enabled' }, { name: 'created_by_user_id, created_at, updated_at' },
  ] },
  { name: 'drive_nodes', domain: 'storage', origin: '0184', evolved: [189, 216], purpose: { zh: '默认私有的文件夹树；可给网盘成员共享只读目录，回收站仍计入共享 20 GB 配额', en: 'Private-by-default folder trees with opt-in read-only member sharing; Trash still counts toward the shared 20 GB quota' }, cols: [
    { name: 'id UUID (PK), owner_user_id, parent_id' }, { name: 'name, kind, member_shared, membership_shared, mime_type, size_bytes' }, { name: 'storage_key, status, trashed_at, trash_root_id' },
  ] },
  { name: 'drive_uploads', domain: 'storage', origin: '0184', purpose: { zh: '7 天有效的顺序分块上传会话；保存已收偏移并为完整文件预留共享配额', en: 'Seven-day sequential chunk-upload sessions with persisted offsets and full-file shared-quota reservations' }, cols: [
    { name: 'id UUID (PK), node_id (UNIQUE/FK), owner_user_id' }, { name: 'expected_bytes, received_bytes, chunk_bytes' }, { name: 'client_last_modified, expires_at, created_at, updated_at' },
  ] },
  { name: 'drive_shares', domain: 'storage', origin: '0189', purpose: { zh: '文件级不可枚举下载链接；删除记录即撤销，文件进入回收站时同步停止分享', en: 'Unlisted file-download capabilities; deleting the row revokes access, including when a file enters Trash' }, cols: [
    { name: 'id UUID (PK), node_id (UNIQUE/FK)' }, { name: 'created_at' },
  ] },
  { name: 'music_tracks', domain: 'storage', origin: '0205', purpose: { zh: '会员上传音乐的文件元数据、LRC 歌词与管理员审核状态；音频和封面实体保存在 MUSIC_STORAGE_DIR', en: 'Metadata, LRC lyrics, and administrator review state for member-uploaded music; audio and cover files live under MUSIC_STORAGE_DIR' }, cols: [
    { name: 'id UUID (PK), owner_user_id (FK)' }, { name: 'title, artist, album, genre, lyrics_lrc' },
    { name: 'audio_storage_key, audio_mime, audio_size_bytes, audio_filename' }, { name: 'cover_storage_key, cover_mime' },
    { name: 'status', note: { zh: 'pending / published / rejected', en: 'pending / published / rejected' } }, { name: 'review_note, published_at, created_at, updated_at' },
  ] },
  { name: 'music_static_overrides', domain: 'storage', origin: '0207', purpose: { zh: '管理员对静态 manifest 曲目的信息覆盖与可恢复下架状态；原音频文件保持不变', en: 'Administrator metadata overrides and reversible removals for static-manifest tracks; source audio remains unchanged' }, cols: [
    { name: 'track_id CHAR(64) (PK)' }, { name: 'title, artist, album, genre' }, { name: 'hidden, updated_at' },
  ] },

  { name: 'drive_compressions', domain: 'storage', origin: '0218', purpose: { zh: '保留原片的云端视频压缩任务，可保留分辨率或缩至 1080P；预留配额并记录画质检查结果', en: 'Cloud video compression jobs retaining originals, with source resolution or a 1080p limit, reserved quota, and quality reports' } },

  // ── teaching SaaS ──────────────────────────────────────
  { name: 'organizations', domain: 'teaching', origin: '0142', purpose: { zh: '机构租户根节点，保存唯一 slug、状态、时区与版本', en: 'Tenant root with a unique slug, lifecycle status, timezone, and version' }, cols: [
    { name: 'id UUID (PK), slug (UNIQUE), name' }, { name: 'timezone, status, settings, version' }, { name: 'created_by_user_id, created_at, updated_at' },
  ] },
  { name: 'organization_members', domain: 'teaching', origin: '0142', naturalKey: true, purpose: { zh: '账号在每个机构内的角色与有效状态；每个已提交机构至少保留一位有效 owner', en: 'Per-organization account roles and status; every committed organization retains an active owner' }, cols: [
    { name: 'organization_id, user_id (PK)' }, { name: 'role, status, invited_by_user_id, joined_at' },
  ] },
  { name: 'student_profiles', domain: 'teaching', origin: '0142', evolved: [150], purpose: { zh: '机构内学员档案；外部编号与关联站内账号都只在本租户内唯一', en: 'Tenant-scoped student profiles; external references and linked accounts are unique within an organization' }, cols: [
    { name: 'id UUID (PK), organization_id' }, { name: 'account_user_id, account_linked_at, external_ref, display_name, status' }, { name: 'profile JSONB, created_by_user_id' },
  ] },
  { name: 'guardian_links', domain: 'teaching', origin: '0142', evolved: [156], purpose: { zh: '机构内学员与监护账号关系，复合外键阻止跨租户关联', en: 'Tenant-scoped student-to-guardian relationships with composite foreign keys blocking cross-tenant links' }, cols: [
    { name: 'id UUID (PK), organization_id, student_id' }, { name: 'guardian_user_id, account_linked_at, relationship, status, visibility' },
  ] },
  { name: 'teaching_audit_events', domain: 'teaching', origin: '0142', purpose: { zh: '教学业务追加式审计日志；账号删除后保留操作者快照', en: 'Append-only teaching audit log retaining actor snapshots after account deletion' }, cols: [
    { name: 'id BIGINT (PK), organization_id, actor_user_id' }, { name: 'actor_role, actor_display_name, action, entity_type, entity_id' }, { name: 'outcome, request_id, metadata, created_at' },
  ] },
  { name: 'teaching_idempotency_requests', domain: 'teaching', origin: '0142', naturalKey: true, purpose: { zh: '按操作者、租户、操作与幂等键防止重复写入并保存原响应', en: 'Mutation deduplication by actor, tenant, operation, and idempotency key with stored responses' }, cols: [
    { name: 'actor_user_id, scope_key, operation, idempotency_key (UNIQUE)' }, { name: 'request_hash, state, response_status, response_body' }, { name: 'resource_type, resource_id, expires_at' },
  ] },
  { name: 'teaching_mutation_rate_limits', domain: 'teaching', origin: '0145', naturalKey: true, purpose: { zh: '按账号和写入操作持久记录限流窗口；业务事务回滚时失败尝试仍会计数', en: 'Durable per-account mutation windows that still count rejected attempts when the business transaction rolls back' }, cols: [
    { name: 'actor_user_id, operation (PK)' }, { name: 'window_started_at, attempts, updated_at' },
  ] },
  { name: 'teaching_platform_identities', domain: 'teaching', origin: '0143', naturalKey: true, purpose: { zh: '旧教学平台已验证手机号账号与站内统一账号的一对一映射', en: 'One-to-one mapping from verified legacy teaching-platform accounts to canonical site accounts' }, cols: [
    { name: 'platform_subject (PK), user_id (UNIQUE)' }, { name: 'created_at, last_seen_at' },
  ] },
  { name: 'teaching_platform_assertion_nonces', domain: 'teaching', origin: '0143', naturalKey: true, purpose: { zh: '教学平台短时登录断言的单次随机数，只保存 SHA-256 以阻止重放', en: 'Single-use nonces for short-lived teaching-platform assertions, stored only as SHA-256 hashes to prevent replay' }, cols: [
    { name: 'nonce_hash (PK), actor_user_id' }, { name: 'expires_at, created_at' },
  ] },
  { name: 'teaching_campuses', domain: 'teaching', origin: '0149', purpose: { zh: '机构校区；编码可选，仅非空时在机构内唯一，归档不可逆', en: 'Tenant campuses with optional codes that are unique only when present and terminal archival' }, cols: [
    { name: 'id UUID (PK), organization_id, code, name' }, { name: 'timezone, status, archived_at' }, { name: 'created_by_user_id, created_at, updated_at' },
  ] },
  { name: 'teaching_member_campuses', domain: 'teaching', origin: '0427', naturalKey: true, purpose: { zh: '老师和助教可绑定多个授课校区，班级指派仍限定具体负责范围', en: 'Teachers and assistants may teach at multiple campuses. Class assignments limit roster access.' }, cols: [
    { name: 'organization_id, user_id, campus_id (PK)' },
  ] },
  { name: 'teaching_groups', domain: 'teaching', origin: '0149', evolved: [427, 432], purpose: { zh: '班级可不设校区，旧班级原有授权范围不变', en: 'Campuses are optional for new classes. Legacy permissions are preserved.' }, cols: [
    { name: 'id UUID (PK), organization_id, campus_id, campus_optional' }, { name: 'code, name, status, archived_at' }, { name: 'created_by_user_id, created_at, updated_at' },
  ] },
  { name: 'teaching_relation_locks', domain: 'teaching', origin: '0149', evolved: [150], naturalKey: true, purpose: { zh: '永久保留的教学关系与证据自然键并发锁行，串行化有效期和幂等检查', en: 'Permanent teaching-relation and evidence-key lock rows serializing effective-range and idempotency checks' }, cols: [
    { name: 'id UUID (PK), organization_id' }, { name: 'relation_kind, subject_key, target_key (tenant UNIQUE)' }, { name: 'revision, created_at, touched_at' },
  ] },
  { name: 'teaching_group_invites', domain: 'teaching', origin: '0428', purpose: { zh: '可供多人使用的班级邀请。只保存令牌摘要，加入时核对签发人的授课权限', en: 'Reusable class links store only the token digest and require current issuer authorization at join time.' }, cols: [
    { name: 'id UUID (PK), organization_id, group_id, created_by_user_id' },
    { name: 'token_hash, created_at, expires_at, revoked_at' },
  ] },
  { name: 'student_group_memberships', domain: 'teaching', origin: '0149', naturalKey: true, purpose: { zh: '学员与班级的只追加有效期关系；同一学员与班级的有效区间不可重叠', en: 'Append-only effective-dated student-to-group memberships with no overlap per student and group' }, cols: [
    { name: 'id UUID (PK), organization_id, group_id, student_id' }, { name: 'effective_from, effective_to' }, { name: 'created_by_user_id, created_at' },
  ] },
  { name: 'teacher_assignments', domain: 'teaching', origin: '0149', evolved: [427], naturalKey: true, purpose: { zh: '按班级分配教学负责人，teaching_campus_assignments 视图核对授课校区。旧的个人指派只保留历史', en: 'Assign instructors to classes. The teaching_campus_assignments view checks campus bindings. Individual assignments are historical only.' }, cols: [
    { name: 'id UUID (PK), organization_id, teacher_user_id' }, { name: 'teacher_user_id_snapshot, teacher_display_name_snapshot, teacher_role_snapshot' }, { name: 'group_id XOR student_id, effective_from, effective_to, created_by_user_id' },
  ] },
  { name: 'training_templates', domain: 'teaching', origin: '0150', evolved: [431], purpose: { zh: '机构训练模板根记录；归档终态且内容版本另表保存', en: 'Organization training-template roots with terminal archival and separately versioned content' }, cols: [
    { name: 'id UUID (PK), organization_id, name, description, builtin_key' }, { name: 'status, archived_at, created_by_user_id, created_at, updated_at' },
  ] },
  { name: 'training_template_versions', domain: 'teaching', origin: '0150', naturalKey: true, purpose: { zh: '只追加的训练模板版本，固定工具、活动与有界配置', en: 'Append-only training-template versions freezing tool, activity, and bounded configuration' }, cols: [
    { name: 'id UUID (PK), organization_id, template_id, version_number' }, { name: 'source, activity, title, instructions, tool_config JSONB' }, { name: 'created_by_user_id, published_by_user_id, created_at' },
  ] },
  { name: 'training_assignments', domain: 'teaching', origin: '0150', purpose: { zh: '训练任务草稿、发布与关闭状态机；发布时间、频率、期望次数与时区发布后冻结', en: 'Training-assignment draft, publish, and close lifecycle with schedule, expected count, and timezone frozen at publication' }, cols: [
    { name: 'id UUID (PK), organization_id, template_version_id' }, { name: 'title, instructions, schedule_kind, expected_count, timezone_snapshot' }, { name: 'starts_at, ends_at, status, published_at, closed_at' },
  ] },
  { name: 'teaching_smart_cube_attempts', domain: 'teaching', origin: '0431', naturalKey: true, purpose: { zh: '智能魔方任务逐把记录，按学员和练习周期去重，达标后计入进度', en: 'Smart cube attempts deduplicated per student and practice period. Only qualifying solves count.' }, cols: [
    { name: 'solve_id UUID (PK), organization_id, assignment_id, student_id' }, { name: 'task_version, attempt_index, ms, move_count, longest_gap_ms, trace_digest, qualified, created_at' },
  ] },
  { name: 'teaching_task_groups', domain: 'teaching', origin: '0433', naturalKey: true, purpose: { zh: '作业发布时学员所属的其他目标班级，进度只记录一次', en: 'Additional selected classes for each student at publication, sharing one progress record.' }, cols: [
    { name: 'organization_id, assignment_id, student_id, group_id (PK)' },
  ] },
  { name: 'training_assignment_targets', domain: 'teaching', origin: '0150', evolved: [433], naturalKey: true, purpose: { zh: '任务发布时展开并冻结的学员目标及提交、批改汇总', en: 'Publish-time student target snapshots with submission and review aggregates' }, cols: [
    { name: 'id UUID (PK), organization_id, assignment_id, target_kind' }, { name: 'group_id / student_id, source_group_id (NULL = direct student)' }, { name: 'display snapshots, evidence and latest-review aggregates' },
  ] },
  { name: 'training_assignment_goal_metrics', domain: 'teaching', origin: '0150', naturalKey: true, purpose: { zh: '按工具与活动注册表约束的任务目标指标', en: 'Assignment goal metrics constrained by the source-and-activity registry' }, cols: [
    { name: 'id UUID (PK), organization_id, assignment_id, metric_key (tenant UNIQUE)' }, { name: 'operator, target_value, created_at' },
  ] },
  { name: 'training_evidence', domain: 'teaching', origin: '0150', naturalKey: true, purpose: { zh: '只追加原始训练证据；永久自然幂等键、可信来源、时区与本地日期都由服务端约束', en: 'Append-only raw training evidence with permanent natural idempotency, provenance, timezone, and local-date constraints' }, cols: [
    { name: 'id UUID (PK), organization_id, student_id' }, { name: 'source, activity, source_event_id, payload_sha256' }, { name: 'trust_level, occurred_at, timezone_snapshot, local_date, bounded metrics / payload' },
  ] },
  { name: 'training_evidence_assignments', domain: 'teaching', origin: '0150', naturalKey: true, purpose: { zh: '证据与发布时学员目标的只追加复合关联', en: 'Append-only composite links from evidence to publish-time student targets' }, cols: [
    { name: 'id UUID (PK), organization_id, evidence_id, assignment_id, student_id' }, { name: 'organization_id, evidence_id, assignment_id (UNIQUE)' }, { name: 'created_at' },
  ] },
  { name: 'training_submission_reviews', domain: 'teaching', origin: '0150', naturalKey: true, purpose: { zh: '按任务学员目标递增版本的只追加批改，保留审核人快照', en: 'Append-only revisioned reviews per assignment target retaining reviewer snapshots' }, cols: [
    { name: 'id UUID (PK), organization_id, assignment_id, student_id, revision' }, { name: 'status, feedback, reviewer_user_id and snapshots, created_at' },
  ] },
  { name: 'daily_training_rollups', domain: 'teaching', origin: '0150', naturalKey: true, purpose: { zh: '按学员、本地日期、工具、活动与可信级别分行的可重建每日汇总', en: 'Rebuildable daily rollups by student, local date, source, activity, and trust level' }, cols: [
    { name: 'organization_id, student_id, local_date, source, activity, trust_level (PK)' }, { name: 'evidence_count, duration_ms, success_count, updated_at' },
  ] },
  { name: 'student_account_binding_invites', domain: 'teaching', origin: '0150', naturalKey: true, purpose: { zh: '学员账号绑定邀请，只保存令牌哈希并保留消费、撤销或过期终态', en: 'Student account-binding invitations storing only token hashes with consumed, revoked, or expired terminal states' }, cols: [
    { name: 'id UUID (PK), organization_id, student_id, token_hash (UNIQUE)' }, { name: 'expires_at, expired_at, consumed_at / by, revoked_at / by' }, { name: 'created_by_user_id, created_at' },
  ] },
  { name: 'student_binding_recipients', domain: 'teaching', origin: '0430', naturalKey: true, purpose: { zh: '限定学员绑定邀请的接收账号，账号注销后清除', en: 'Restrict an invitation to its recipient until account deletion.' }, cols: [
    { name: 'invite_id UUID (PK), user_id' },
  ] },
  { name: 'guardian_account_binding_invites', domain: 'teaching', origin: '0156', naturalKey: true, purpose: { zh: '监护账号绑定邀请，只保存令牌哈希并保留消费账号快照与不可变终态', en: 'Guardian account-binding invitations storing only token hashes with consumer snapshots and immutable terminal states' }, cols: [
    { name: 'id UUID (PK), organization_id, guardian_link_id, token_hash (UNIQUE)' }, { name: 'expires_at, expired_at, consumed_at / by / by_snapshot, revoked_at / by' }, { name: 'created_by_user_id, created_at' },
  ] },
  { name: 'lesson_package_products', domain: 'teaching', origin: '0147', naturalKey: true, purpose: { zh: '机构课包产品定义；学员领取后以快照保留历史合同', en: 'Tenant package-product definitions whose terms are snapshotted when issued to a student' }, cols: [
    { name: 'id UUID (PK), organization_id, code (tenant UNIQUE), name, status' }, { name: 'credit_unit, credit_type, total_credits, validity_days' }, { name: 'price_amount_minor, currency, created_by_user_id' },
  ] },
  { name: 'student_packages', domain: 'teaching', origin: '0147', evolved: [164], purpose: { zh: '学员课包合同快照；余额始终由课时流水求和', en: 'Student package contract snapshots whose balances are always derived from the credit ledger' }, cols: [
    { name: 'id UUID (PK), organization_id, student_id, product_id' }, { name: 'product / credit / price snapshots, lifecycle_status, acquisition_type' }, { name: 'valid_from, valid_until, external source tuple, credit_ledger_revision' },
  ] },
  { name: 'teaching_sessions', domain: 'teaching', origin: '0147', evolved: [165, 426, 429], purpose: { zh: '机构课次时间、时区与履约状态。可关联班级并保留排课时的班名，取消课次会原子释放目标补课', en: 'Session schedule, timezone, status and optional class with its name at scheduling. Cancellation atomically releases targeted makeups' }, cols: [
    { name: 'direct_booking, group_id, group_name_snapshot' },
    { name: 'id UUID (PK), organization_id, title' }, { name: 'starts_at, ends_at, timezone, status, version' }, { name: 'started_at, completed_at, cancelled_at' },
  ] },
  { name: 'session_teachers', domain: 'teaching', origin: '0147', evolved: [149], naturalKey: true, purpose: { zh: '课堂教师分配；账号删除后仍保留教师 ID 与姓名快照', en: 'Session teacher assignments retaining ID and display-name snapshots after account deletion' }, cols: [
    { name: 'id UUID (PK), organization_id, session_id' }, { name: 'teacher_user_id, teacher_user_id_snapshot, teacher_display_name_snapshot' }, { name: 'role, created_at' },
  ] },
  { name: 'attendance_records', domain: 'teaching', origin: '0147', evolved: [165, 425], naturalKey: true, purpose: { zh: '学员可只记出勤或按课包扣课。批准请假与 excused 状态必须同事务落地', en: 'Record attendance with optional package charges. Approved leave and excused status must commit together' }, cols: [
    { name: 'id UUID (PK), organization_id, session_id, student_id' }, { name: 'student_package_id, status, credit_cost, notes' }, { name: 'recorded_by_user_id, created_at, updated_at' },
  ] },
  { name: 'leave_requests', domain: 'teaching', origin: '0165', naturalKey: true, purpose: { zh: '按考勤留存待处理、批准、拒绝或取消的请假历史；批准与 excused 考勤原子同步', en: 'Auditable pending, approved, rejected, or cancelled leave history per attendance; approval atomically synchronizes excused attendance' }, cols: [
    { name: 'id UUID (PK), organization_id, session_id, attendance_id, student_id' }, { name: 'status, reason, decision_reason, decided_at' }, { name: 'requester / decider live ids and immutable identity snapshots, created_at, updated_at' },
  ] },
  { name: 'makeup_attempts', domain: 'teaching', origin: '0165', evolved: [425], naturalKey: true, purpose: { zh: '记录批准请假后的补课安排与结果，沿用原课的只记出勤或课包扣课方式', en: 'Track makeup outcomes for approved leave, retaining the original attendance-only or package billing terms' }, cols: [
    { name: 'id UUID (PK), organization_id, source / target session and attendance ids' }, { name: 'student_id, student_package_id, credit_cost, status, reason' }, { name: 'creator / resolver live ids and immutable identity snapshots, resolution_reason, timestamps' },
  ] },
  { name: 'lesson_credit_ledger', domain: 'teaching', origin: '0147', evolved: [164, 165], naturalKey: true, purpose: { zh: '只追加的课时账本；扣课、退款与等额撤销由课包父行串行保护，有课包的补课仅在到课完成时扣一次', en: 'Append-only credit ledger whose consumption, refunds, and exact reversals serialize on the package parent row; fulfilled package-backed makeup attendance consumes exactly once' }, cols: [
    { name: 'id BIGINT (PK), organization_id, student_package_id, student_id' }, { name: 'entry_type, delta, attendance_id, session_id, idempotency_key' }, { name: 'source / reversal references, actor snapshot, metadata, created_at' },
  ] },
  { name: 'session_events', domain: 'teaching', origin: '0147', evolved: [165], purpose: { zh: '只追加的课堂、考勤、请假与补课状态事件', en: 'Append-only session, attendance, leave, and makeup lifecycle events' }, cols: [
    { name: 'id BIGINT (PK), organization_id, session_id, event_type' }, { name: 'actor snapshot, request_id, metadata, created_at' },
  ] },
  { name: 'lesson_feedback', domain: 'teaching', origin: '0154', naturalKey: true, purpose: { zh: '已完课课堂按学员保存的只追加反馈修订历史', en: 'Append-only per-student feedback revisions for completed sessions' }, cols: [
    { name: 'id UUID (PK), organization_id, session_id, student_id, revision' }, { name: 'visibility, summary, strengths, challenges, next_goals, internal_notes' }, { name: 'student / attendance / credit snapshots, author snapshot, published_at, created_at' },
  ] },
  { name: 'teaching_weekly_reports', domain: 'teaching', origin: '0155', naturalKey: true, purpose: { zh: '按机构、学员和周保存可重算草稿与不可变发布修订', en: 'Recomputable drafts and immutable published revisions by organization, student, and week' }, cols: [
    { name: 'id UUID (PK), organization_id, student_id, week_start, week_end, revision' }, { name: 'status, visibility, teacher_summary, next_week_plan, aggregate JSONB' }, { name: 'student / timezone / generator / publisher snapshots, generated_at, published_at' },
  ] },
  { name: 'teaching_conversations', domain: 'teaching', origin: '0158', purpose: { zh: '按机构与学员隔离的家校沟通会话，父行原子分配连续消息序号', en: 'Tenant- and student-scoped family communication threads whose parent row atomically allocates continuous message sequences' }, cols: [
    { name: 'id UUID (PK), organization_id, student_id, subject' }, { name: 'last_message_sequence, last_message_at' }, { name: 'student / creator identity snapshots, created_at' },
  ] },
  { name: 'teaching_conversation_participants', domain: 'teaching', origin: '0158', naturalKey: true, purpose: { zh: '每账号每会话独立且只增不减的已读游标与参与身份快照', en: 'Independent monotonic read cursors and participant identity snapshots per account and conversation' }, cols: [
    { name: 'id UUID (PK), organization_id, conversation_id, student_id' }, { name: 'participant_user_id and identity snapshots' }, { name: 'last_read_sequence, joined_at' },
  ] },
  { name: 'teaching_conversation_messages', domain: 'teaching', origin: '0158', naturalKey: true, purpose: { zh: '正文与作者快照不可变的会话消息，按父行分配序号稳定分页', en: 'Append-only conversation messages with immutable author snapshots and parent-allocated sequence pagination' }, cols: [
    { name: 'id UUID (PK), organization_id, conversation_id, student_id' }, { name: 'sequence (conversation UNIQUE), body' }, { name: 'author_user_id and identity snapshots, created_at' },
  ] },

  // ── main-site Platform ─────────────────────────────────
  { name: 'platform_learning_skills', domain: 'platform', origin: '0419', purpose: { zh: '按账号与项目保存复原方法、技术掌握程度和隐藏的课程', en: 'Solving method, skill levels and dismissed courses by learner and puzzle' }, cols: [
    { name: 'user_id BIGINT, event_id TEXT (PK)' }, { name: 'version INTEGER, method TEXT, skills JSONB, dismissed UUID[]' },
  ] },
  { name: 'platform_learning_practice_preferences', domain: 'platform', origin: '0407', purpose: { zh: '按账号保存学习首页的主练项目，独立于三阶定档', en: 'Preferred practice event per learner, independent of 3×3 assessment' }, cols: [
    { name: 'user_id BIGINT (PK, FK app_users), event_id TEXT' },
  ] },
  { name: 'platform_timer_manual_completions', domain: 'platform', origin: '0416', purpose: { zh: '按账号与课时作业版本保存手动完成时间，不改变计时成绩', en: 'Manual completion by learner and lesson task version, independent of timed solves' }, cols: [
    { name: 'user_id BIGINT, lesson_id UUID, task_version UUID (PK)' }, { name: 'lesson_revision INTEGER, completed_at TIMESTAMPTZ' },
  ] },
  { name: 'platform_timer_assignment_attempts', domain: 'platform', origin: '0407', evolved: [408], purpose: { zh: '按账号、课时和作业版本累计计时成绩，单次编号去重', en: 'Deduplicated timer attempts scoped to learner, lesson and task version' }, cols: [
    { name: 'user_id BIGINT, solve_id UUID (PK)' }, { name: 'lesson_id UUID, lesson_revision INTEGER, task_version UUID' },
    { name: 'ms INTEGER, penalty TEXT, qualified BOOLEAN, created_at TIMESTAMPTZ' },
    { name: 'move_count INTEGER, longest_gap_ms INTEGER, trace_digest TEXT' },
  ] },
  { name: 'platform_learning_stage_preferences', domain: 'platform', origin: '0350', evolved: [397], purpose: { zh: '按账号保存学习推荐阶段，注销账号时级联删除；不影响课程访问权限', en: 'Account-owned learning recommendation stage, deleted with the account; does not grant course access' }, cols: [
    { name: 'user_id BIGINT (PK, FK app_users), stage TEXT, assessment JSONB' },
  ] },
  { name: 'platform_content_reviews', domain: 'platform', origin: '0349', evolved: [362], purpose: { zh: '保留历史内容审核记录与可编辑草稿', en: 'Historical course publication records and editable drafts' }, cols: [
    { name: 'id UUID (PK), course_id, lesson_id, quiz_id' }, { name: 'base_revision, candidate_revision, target_status, metadata' }, { name: 'status, submitted_by_user_id, decided_by_user_id, decision_note, submitted_at, decided_at' },
  ] },
  { name: 'platform_homepage_settings', domain: 'platform', origin: '0343', naturalKey: true, purpose: { zh: '学习空间首页的精选内容、展示时间和自动推荐栏目顺序', en: 'Learning homepage featured content, display schedules and automatic recommendation order' }, cols: [
    { name: 'singleton BOOLEAN (PK), featured_items JSONB, sections JSONB, updated_at' },
  ] },
  { name: 'platform_*', domain: 'platform', origin: '0167', evolved: [203, 244, 258, 259, 260, 360, 361, 362], purpose: { zh: '主站 Platform 的 PostgreSQL 底座：统一账号下的目录、学习、交易、内容、讲师、QR、隐私、审计、outbox 与幂等；不恢复旧 SQLite 双写，也不迁移少量 demo / 计时器历史数据', en: 'The PostgreSQL foundation for main-site Platform catalog, learning, commerce, content, instructors, QR, privacy, audit, outbox, and idempotency under canonical accounts; no legacy SQLite dual-write or small demo/timer-history migration' }, family: [
    'platform_instructors', 'platform_instructor_applications', 'platform_media_assets', 'platform_courses',
    'platform_course_owners', 'platform_course_revisions', 'platform_lessons', 'platform_lesson_revisions',
    'platform_learning_paths', 'platform_learning_path_items', 'platform_quizzes', 'platform_quiz_revisions',
    'platform_quiz_questions', 'platform_products', 'platform_product_variants', 'platform_events',
    'platform_event_ticket_types', 'platform_news_articles', 'platform_membership_plans', 'platform_coupons',
    'platform_shipping_addresses', 'platform_orders', 'platform_order_items', 'platform_coupon_redemptions',
    'platform_payment_attempts', 'platform_provider_events', 'platform_refunds', 'platform_inventory_ledger',
    'platform_fulfillment_ledger', 'platform_course_entitlements',
    'platform_entitlement_ledger', 'platform_memberships', 'platform_membership_ledger',
    'platform_lesson_progress', 'platform_lesson_notes', 'platform_favorites', 'platform_quiz_attempts',
    'platform_learning_skills', 'platform_learning_practice_preferences', 'platform_timer_assignment_attempts', 'platform_timer_manual_completions',
    'platform_learning_stage_preferences', 'platform_course_reviews', 'platform_certificates', 'platform_checkins', 'platform_point_ledger',
    'platform_achievements', 'platform_user_achievements', 'platform_instructor_revenue_ledger',
    'platform_instructor_payouts', 'platform_instructor_payout_items', 'platform_invite_codes',
    'platform_qr_scan_daily',
    'platform_invite_redemptions', 'platform_qr_codes', 'platform_qr_revisions', 'platform_qr_scans',
    'platform_qr_templates', 'platform_qr_card_jobs', 'platform_privacy_consents',
    'platform_analytics_events', 'platform_analytics_daily_aggregates', 'platform_retention_jobs',
    'platform_product_analytics_reports', 'platform_product_analytics_changes',
    'platform_reconciliation_records', 'platform_audit_events', 'platform_outbox_events',
    'platform_idempotency_requests',
  ] },
  { name: 'platform_qr_card_designs', domain: 'platform', origin: '0202', naturalKey: true, purpose: { zh: '按二维码只追加保存可打印卡片设计版本，保留每次管理员修改的快照', en: 'Append-only printable card-design versions per QR code, retaining every administrator update' }, cols: [
    { name: 'qr_code_id, version (composite PK)' }, { name: 'card JSONB' }, { name: 'created_by_user_id, created_by_actor_key, created_at' },
  ] },

  // ── user artifacts ──────────────────────────────────────
  { name: 'timer_live_shares', domain: 'studio', origin: '0330', purpose: { zh: '临时计时器实时分享权限与生命周期', en: 'Temporary timer live-sharing capabilities and lifecycle' } },
  { name: 'timing_review_shares', domain: 'studio', origin: '0439', purpose: { zh: '持续只读共享所有选手的数帧图片、视频和备注', en: 'Ongoing read-only access to frame count media and notes' }, cols: [
    { name: 'id (PK), owner_user_id, viewer_user_id' },
  ] },
  { name: 'timing_photo_shares', domain: 'studio', origin: '0438', purpose: { zh: '指定账号只读查看已有数帧图片', en: 'Read-only grants for existing frame count photos' }, cols: [
    { name: 'id (PK), owner_user_id, viewer_user_id, file_id, part' },
  ] },
  { name: 'timing_reports', domain: 'studio', origin: '0437', purpose: { zh: '逐把举报快照及举报人 ID 和截图公开设置', en: 'Attempt reports and visibility settings for reporter IDs and screenshots' }, cols: [
    { name: 'id (PK), review_id, snapshot JSONB, start_png, stop_png' },
  ] },
  { name: 'timing_reviews', domain: 'studio', origin: '0436', purpose: { zh: '个人逐把数帧记录', en: 'Private frame counts per user' }, cols: [
    { name: 'id (PK), owner_user_id, subject_id, attempt_key, entry JSONB, version, updated_at' },
  ] },
  { name: 'timing_review_chunks', domain: 'studio', origin: '0436', naturalKey: true, purpose: { zh: '个人数帧附件分块', en: 'Private review attachment chunks' }, cols: [
    { name: '(owner_user_id, file_id, part) PK, review_id, content, created_at' },
  ] },
  { name: 'timer_sync', domain: 'studio', origin: '0435', purpose: { zh: '按账号追加同步计时成绩', en: 'Per-account incremental timer solves' }, cols: [
    { name: 'revision (PK), wca_id, solve_id, entry JSONB' },
  ] },
  { name: 'timer_backups', domain: 'studio', origin: '0020', purpose: { zh: '计时器成绩云备份(单快照覆盖)', en: 'Cloud backup of timer sessions (single overwrite snapshot)' }, cols: [
    { name: 'wca_id (PK)' }, { name: 'blob', note: { zh: '导出的 JSON', en: 'exported JSON' } }, { name: 'byte_size, solve_count, updated_at' },
  ] },
  { name: 'timer_boot_events', domain: 'studio', origin: '0166', evolved: [408], purpose: { zh: '按单次打开去重统计计时页启动尝试、成功与失败，保留 90 天', en: 'Deduplicated timer startup attempts, successes, and failures retained for 90 days' }, cols: [
    { name: 'boot_id UUID (PK), path, outcome, failure_kind' },
    { name: 'engine_family / major, os_family / major, container, support_status', note: { zh: '仅粗粒度分桶，不保存完整 UA、IP、错误正文或账号', en: 'Coarse buckets only; no raw UA, IP, error text, or account' } },
    { name: 'trace JSONB', note: { zh: '线路、版本、启动耗时、资源摘要、可见性与超时后续结果', en: 'Delivery, release, timings, resource summary, visibility and timeout follow-up' } },
    { name: 'attempted_at, updated_at' },
  ] },
  { name: 'app_boot_diagnostics', domain: 'studio', origin: '0208', purpose: { zh: '按诊断编号保存脱敏的页面启动错误，供管理员排障，保留 90 天', en: 'Redacted page-startup errors searchable by diagnostic code for 90 days' }, cols: [
    { name: 'event_id UUID (PK), diagnostic_code, kind, path' },
    { name: 'error_name, error_message, evidence JSONB', note: { zh: '移除查询参数、令牌与原始 URL', en: 'Query strings, tokens, and raw URLs are removed' } },
    { name: 'device / browser / os coarse buckets, received_at', note: { zh: '不保存完整 UA、IP 或账号', en: 'No raw UA, IP, or account identity' } },
  ] },
  { name: 'timer_sessions', domain: 'studio', origin: 'snapshot', purpose: { zh: '计时器分组 / 分段', en: 'Timer sessions / groups' } },
  { name: 'train_results', domain: 'studio', origin: 'snapshot', purpose: { zh: '公式计时训练成绩', en: 'Trainer (timed-alg) results' } },
  { name: 'collaborative_documents', domain: 'studio', origin: '0122', evolved: [123, 315], purpose: { zh: '通用协作文档与在线表格：标题、类型、所有者及可合并的 Yjs 状态', en: 'Collaborative docs and spreadsheets: title, kind, owner, and mergeable Yjs state' }, cols: [
    { name: 'id (UUID PK), title, kind, owner_key' }, { name: 'general_access, general_role, editors_can_share, editors_can_export, viewers_can_export' }, { name: 'ydoc_state BYTEA', note: { zh: 'Yjs 二进制更新，保留并发编辑语义', en: 'Binary Yjs update preserving concurrent-edit semantics' } }, { name: 'created_at, updated_at' },
  ] },
  { name: 'collaborative_document_search', domain: 'studio', origin: '0402', naturalKey: true, purpose: { zh: '随文档删除的正文与单元格搜索缓存，查询时按权限和来源版本筛选', en: 'Revision-checked body and cell search cache scoped by document access and deleted with its source' }, cols: [
    { name: 'document_id (UUID PK, FK), source_updated_at, body' },
  ] },
  { name: 'collaborative_document_members', domain: 'studio', origin: '0122', naturalKey: true, purpose: { zh: '协作文档成员与 owner / editor / commenter / viewer 权限', en: 'Collaborative-document membership and owner / editor / commenter / viewer roles' }, cols: [
    { name: 'document_id, user_key (PK)' }, { name: 'role, added_by, created_at' },
  ] },
  { name: 'collaborative_document_subscriptions', domain: 'studio', origin: '0124', naturalKey: true, purpose: { zh: '协作资源按用户保存修改订阅、最后查看与通知节流时间', en: 'Per-user subscriptions, last-seen timestamps, and notification throttling for collaborative resources' }, cols: [
    { name: 'document_id, user_key (PK)' }, { name: 'subscribed, last_seen_at, last_notified_at, updated_at' },
  ] },
  { name: 'alg_case_marks', domain: 'studio', origin: '0076', naturalKey: true, purpose: { zh: '训练器 per-case 学习标记(不熟/已掌握)', en: 'Per-case learning marks in the alg trainer (shaky/mastered)' }, cols: [
    { name: 'wca_id, puzzle, set_slug, case_key', note: { zh: '自然键;case_key = subgroup|name', en: 'natural key; case_key = subgroup|name' } }, { name: 'status, updated_at' },
  ] },
  { name: 'alg_chain_orders', domain: 'studio', origin: '0129', naturalKey: true, purpose: { zh: '公式集连拧按用户、公式集和范围保存的自定义 case 顺序', en: 'Per-user custom case order for each algorithm set and time-attack scope' }, cols: [
    { name: 'wca_id, puzzle, set_slug, scope (PK)' },
    { name: 'case_keys JSONB', note: { zh: '只存 canonical key 数组，不复制公式内容', en: 'canonical-key array only; algorithm content is not duplicated' } },
    { name: 'updated_at', note: { zh: '本地与云端合并的 LWW 版本号', en: 'LWW version for local/cloud merging' } },
  ] },
  { name: 'smart_cube_macs', domain: 'studio', origin: '0285', evolved: [367], naturalKey: true, purpose: { zh: '账号私有的智能魔方地址和上次连接的设备 ID', en: 'Private smart cube addresses and last connected device ID' }, cols: [{ name: 'user_id (PK, FK app_users)' }, { name: 'items JSONB' }, { name: 'last_device_id TEXT' }] },
  { name: 'alg_preferred_algs', domain: 'studio', origin: '0131', naturalKey: true, purpose: { zh: '公式记忆按用户和公式集保存的主公式偏好', en: 'Per-user primary algorithm preferences for each algorithm set' }, cols: [
    { name: 'wca_id, puzzle, set_slug (PK)' },
    { name: 'items JSONB', note: { zh: 'case 与朝向到稳定公式引用的映射，不复制公式内容', en: 'case-and-orientation map to stable algorithm references; algorithm content is not duplicated' } },
    { name: 'updated_at', note: { zh: '本地与云端整份合并的 LWW 版本号', en: 'whole-snapshot LWW version for local/cloud merging' } },
  ] },
  { name: 'alg_case_srs', domain: 'studio', origin: '0089', naturalKey: true, purpose: { zh: '公式记忆(间隔重复)per-case 调度状态:到期时刻 / 间隔 / 难度因子 / 遗忘次数 / 最近 12 次评分。与手动标记分表 —— 清标记不该抹掉记忆曲线', en: 'Per-case spaced-repetition schedule for algs: due, interval, ease, lapses, last 12 grades. Kept apart from manual marks — clearing a mark must not wipe the memory curve' }, cols: [
    { name: 'wca_id, puzzle, set_slug, case_key', note: { zh: '自然键;同 alg_case_marks', en: 'natural key; same shape as alg_case_marks' } }, { name: 'due, ivl, ease' }, { name: 'reps, lapses, streak' }, { name: 'hist', note: { zh: '最近 12 次评分,2bit/次', en: 'last 12 grades, 2 bits each' } }, { name: 'reviewed_at', note: { zh: '上次复习,兼作 LWW 版本号', en: 'last review; doubles as the LWW version' } },
  ] },
  { name: 'alg_set_progress', domain: 'studio', origin: '0096', naturalKey: true, purpose: { zh: '「过遍」进度:哪些范围整轮过完了 + 停在哪。上面两张是一 case 一行,LSLL 149,188 个 case 练满就是 29.8 万行、撞满每用户 20,000 条上限;而「这一轮 302 个过完了」一整轮只要一个数 —— 记在这里之后,那一轮里没有手动标记的记忆排期就能折叠掉', en: 'Sweep progress: which scopes have been taken all the way through, and where you stopped. The two tables above are one row per case, so LSLL’s 149,188 cases mean 298k rows and blow the 20,000-per-user ceiling; but “I finished this round of 302” needs a single number for the whole round — once it lives here, that round’s unmarked schedules can be folded away' }, cols: [
    { name: 'wca_id, puzzle, set_slug', note: { zh: '自然键;每用户每 set 一行', en: 'natural key; one row per user per set' } },
    { name: 'sweeps', note: { zh: '{ scope: 过完几遍 };合并逐 scope 取 max', en: '{ scope: times swept }; merged per scope by max' } },
    { name: 'cursor', note: { zh: '{ scope, pos, total },给「继续第 67 轮」', en: '{ scope, pos, total } — powers “resume round 67”' } },
    { name: 'folded_at', note: { zh: '最后一次折叠时刻;折叠是真删行,别的设备靠它判定本地陈旧记录该丢而不是回传', en: 'last fold; folding really deletes rows, so other devices use it to drop stale local recs instead of re-uploading them' } },
    { name: 'updated_at', note: { zh: 'cursor 的 LWW 版本号', en: 'LWW version for cursor' } },
  ] },
  { name: 'alg_srs_daily', domain: 'studio', origin: '0089', naturalKey: true, purpose: { zh: '每日复习量(热力图 / 连续天数);多设备离线各刷各的,合并取当天较大值', en: 'Daily review counts (heatmap / streak); offline devices merge by per-day max' }, cols: [
    { name: 'wca_id, day', note: { zh: '自然键', en: 'natural key' } }, { name: 'reviews, again' },
  ] },
  { name: 'battle_rooms', domain: 'studio', origin: '0086', purpose: { zh: '/timer 联机对战房间:每人可选自己项目(同项目共享打乱),当前轮各项目打乱 + 玩家实时状态 + 每轮战绩历史 + 胜场(1s 轮询 + jsonb 原子合并)', en: '/timer online battle rooms: each player picks their own event (same-event players share a scramble), per-event current scrambles + live status + per-round history + win tallies (1s polling, atomic jsonb merges)' }, cols: [
    { name: 'code (PK), revision, video_generation, round_roster, event, round', note: { zh: 'revision 拒绝旧快照；video_generation 隔离旧媒体 token；round_roster 固定同步起表参赛者', en: 'revision rejects stale snapshots; video_generation isolates old media tokens; round_roster freezes synchronized-start participants' } }, { name: 'scrambles JSONB', note: { zh: '{event:scramble} 当前轮各项目打乱(同项目共享)', en: '{event:scramble} current-round scramble per event (shared)' } }, { name: 'players JSONB', note: { zh: '{pid:{name,seen,ph,at,event}} 心跳 + 实时状态 + 所选项目', en: '{pid:{name,seen,ph,at,event}} heartbeat + live phase + chosen event' } }, { name: 'results JSONB', note: { zh: '{round:{pid:{t,p}}} 当前轮成绩', en: '{round:{pid:{t,p}}} current-round results' } }, { name: 'history JSONB', note: { zh: '[{round,scrambles,playerEvents,results,winners}] 最近 100 轮', en: '[{round,scrambles,playerEvents,results,winners}], last 100 rounds' } }, { name: 'scores JSONB' }, { name: 'player_auth JSONB', note: { zh: '{pid:SHA-256} 私有玩家 capability 的摘要；绝不进入房间状态响应', en: '{pid:SHA-256} digests of private player capabilities; never included in room-state responses' } }, { name: 'admin, sync_start, start_at', note: { zh: '房主 pid(离场回落最早加入者)+「同时开始计时」开关 + 本轮同时起表时刻', en: 'host pid (falls back to the earliest joiner) + synchronized-start toggle + this round’s shared start instant' } },
  ] },
  { name: 'paint_drawings', domain: 'studio', origin: '0055', purpose: { zh: '/paint 矢量画作云存(doc + 缩略图)', en: 'Cloud-stored /paint vector drawings' }, cols: [
    { name: 'wca_id, title' }, { name: 'doc', note: { zh: '扁平文档 JSON', en: 'flat document JSON' } }, { name: 'thumbnail, byte_size' },
  ] },
  { name: 'calendars', domain: 'studio', origin: '0099', purpose: { zh: '/calendar 的日历容器(名字 / 颜色 / 缺省时区);每人一个不可删的主日历', en: '/calendar containers (name, colour, default zone); one undeletable default per person' } },
  { name: 'calendar_events', domain: 'studio', origin: '0099', purpose: { zh: '日程。存的是「主事件 + 重复规则」而不是展开后的每一次 —— 无限重复本来就存不下,改一次规则也不该回改上万行;时刻用绝对毫秒 + 事件自己的 IANA 时区,因为重复必须按墙上钟点推进(每周三 9:00 换季后还是 9:00)', en: 'Events. Stored as “master + recurrence rule”, never as expanded occurrences — an unbounded series does not fit, and editing the rule must not rewrite thousands of rows. Times are absolute ms plus the event’s own IANA zone, because recurrence advances by wall-clock (a Wednesday 9:00 meeting stays 9:00 across a DST change)' }, cols: [
    { name: 'status', note: { zh: '已确认或待定，默认已确认', en: 'Confirmed or tentative, defaulting to confirmed' } },
    { name: 'rrule, exdates', note: { zh: 'RFC 5545 规则 + 被删掉 / 被覆盖的那几次', en: 'RFC 5545 rule plus the occurrences deleted or overridden' } },
    { name: 'series_id, occurrence_ms', note: { zh: '「只改这一次」生成的覆盖行:指回主事件 + 替换的是哪一次', en: 'Override row from “this event only”: points back at the master and which occurrence it replaces' } },
    { name: 'reminders', note: { zh: '提前分钟数列表,提醒扫描器每分钟按它算该不该发', en: 'Minutes-before list; the sweep reads it every minute to decide what fires' } },
  ] },
  { name: 'calendar_imports', domain: 'studio', origin: '0101', purpose: { zh: '一次 .ics / .zip 导入记一行,事件和它新建的日历都挂这个 id。有它才能整批撤销 —— 否则只能按时间戳猜哪些是一起进来的,用户在导入前后手建的日程会被误伤', en: 'One row per .ics / .zip import; the events and any calendars it created carry the id. This is what makes a whole import undoable — without it you could only guess by timestamp which rows arrived together, and anything the user typed in around the import would be swept up with it' } },
  { name: 'calendar_shares', domain: 'studio', origin: '0099', purpose: { zh: '对外展示设置,一人一行。detail=busy 时服务端只发时间段,标题 / 说明 / 地点 / 参与者根本不出库 —— 脱敏在服务端做,不指望前端不渲染', en: 'Public-share settings, one row per person. With detail=busy the server sends only the time ranges; titles, notes, location and guests never leave the database — redaction happens server-side, not by hoping the front end skips them' } },
  { name: 'calendar_guests', domain: 'studio', origin: '0099', purpose: { zh: '站内嘉宾:被邀请者在自己的 /calendar 里看得到这条,并能接受 / 拒绝', en: 'In-site guests: invitees see the event on their own /calendar and can accept or decline' } },
  { name: 'calendar_reminder_log', domain: 'studio', origin: '0099', purpose: { zh: '提醒去重:(事件, 第几次, 提前几分钟, 收件人) 抢占式插入,进程重启与补发窗口重叠都不会轰炸两遍', en: 'Reminder dedupe: an insert race on (event, occurrence, minutes, recipient), so restarts and overlapping catch-up windows cannot double-fire' } },

  // ── commerce & feedback ─────────────────────────────────
  { name: 'membership_benefits', domain: 'commerce', origin: '0257', purpose: { zh: '可在线编辑的会员权益展示，中文为主、英文可空；版本号防止并发覆盖。', en: 'Editable membership benefit copy with optional English and optimistic versioning.' }, cols: [{ name: 'id (PK), revision, items JSONB, updated_at' }] },
  { name: 'membership_plans', domain: 'commerce', origin: '0046', purpose: { zh: '会员套餐:月 / 年 / 永久 + perks', en: 'Membership plans: monthly / yearly / lifetime + perks' }, cols: [
    { name: 'slug (PK)', note: { zh: 'monthly | yearly | lifetime', en: 'monthly | yearly | lifetime' } }, { name: 'period, currency' }, { name: 'perks JSONB' },
  ] },
  { name: 'membership_orders', domain: 'commerce', origin: '0046', purpose: { zh: '会员订单(我方单号 + provider / channel)', en: 'Membership orders (out_trade_no + provider/channel)' } },
  { name: 'membership_contracts', domain: 'commerce', origin: '0222', purpose: { zh: '微信续费合约与核验状态；未终止合约阻止账号注销', en: 'WeChat renewal contracts and verification state; unterminated contracts block account deletion' }, cols: [{ name: 'last_sync_attempt_at' }] },
  { name: 'memberships', domain: 'commerce', origin: '0046', evolved: [212], purpose: { zh: '会员编号与有效期', en: 'Stable member IDs and active membership validity' }, cols: [
    { name: 'wca_id (PK)' }, { name: 'vip_number (UNIQUE)', note: { zh: '对外格式为 VIP + 至少 6 位数字', en: 'Public format is VIP plus at least six digits' } }, { name: 'plan_slug, started_at, expires_at' },
  ] },
  { name: 'wca_teachers', domain: 'commerce', origin: '0114', evolved: [185], naturalKey: true, purpose: { zh: '选手按项目登记老师或自学：有效会员自报，管理员可代填', en: 'Per-event teacher or self-taught learning sources with member self-reporting and admin override' }, cols: [
    { name: 'student_wca_id + event_id (PK)' }, { name: 'teacher_wca_id, teacher_name', note: { zh: '两者同时为空表示自学', en: 'Both null means self-taught' } }, { name: 'created_by, updated_by' },
  ] },
  { name: 'wca_teacher_named_students + wca_teacher_named_student_events', domain: 'commerce', origin: '0174', evolved: [177], purpose: { zh: '尚无 WCA ID 的学生名册：姓名、必填国籍与老师教授的项目分别保存', en: 'Teacher rosters for students without WCA IDs, with names, required nationalities, and taught events stored separately' }, family: [
    'wca_teacher_named_students', 'wca_teacher_named_student_events',
  ] },
  { name: 'sponsors', domain: 'commerce', origin: '0043', evolved: [188], purpose: { zh: '/support 致谢 / 赞助墙及公开认领状态', en: 'Sponsor / support wall and public claim status' } },
  { name: 'sponsor_claims', domain: 'commerce', origin: '0188', purpose: { zh: '赞助认领申请、私密资料快照与审核历史', en: 'Supporter claims, private profile snapshots, and review history' } },
  { name: 'contributors', domain: 'commerce', origin: '0075', purpose: { zh: '/support 贡献者名单:score = 贡献次数(admin 点数字 +1),contributions = 每次贡献的内容明细 [{ zh, en, date? }]', en: 'Contributor wall on /support: score = contribution count (admin clicks to +1), contributions = per-contribution content details [{ zh, en, date? }]' } },
  { name: 'feedback', domain: 'commerce', origin: '0049', evolved: [58], purpose: { zh: '桌宠反馈帖:类型 / 正文 / 环境快照', en: 'Desk-pet feedback threads: kind, body, environment' }, cols: [
    { name: 'kind', note: { zh: 'need | bug | other', en: 'need | bug | other' } }, { name: 'body, wca_id, contact' }, { name: 'page_url, lang, theme, viewport' }, { name: 'status', note: { zh: 'new | triaged | done', en: 'new | triaged | done' } },
  ] },
  { name: 'feedback_media', domain: 'commerce', origin: '0049', purpose: { zh: '反馈媒体:截图存 bytea,视频落磁盘', en: 'Feedback media: screenshots in bytea, video on disk' } },
  { name: 'feedback_messages', domain: 'commerce', origin: '0058', purpose: { zh: '反馈多轮对话(body 是开帖,往来存这)', en: 'Threaded replies on a feedback item' } },

  // ── community & ops ─────────────────────────────────────
  { name: 'article', domain: 'community', origin: '0026', purpose: { zh: '/article 社区长文正文', en: 'Community long-form article body' } },
  { name: 'article_image', domain: 'community', origin: '0026', purpose: { zh: '长文配图', en: 'Article images' }, cols: [
    { name: 'ai_check', note: { zh: '服务端原文件核验结果。marked 检出标识，none 未检出，unreadable 未能完整读取，旧文件为 NULL。', en: 'Server check of original bytes. marked means a marker was found, none means none found, unreadable indicates an incomplete check. Legacy uploads are NULL.' } },
  ] },
  { name: 'article_report', domain: 'community', origin: '0027', purpose: { zh: '长文举报 / 审核(防滥用)', en: 'Article reports / moderation queue' } },
  { name: 'comments', domain: 'community', origin: 'snapshot', purpose: { zh: '评论', en: 'Comments' } },
  { name: 'recon_featured_solves', domain: 'community', origin: '0263', purpose: { zh: '管理员精选复盘，与首页置顶独立管理', en: 'Administrator-featured solves, independent of homepage pins' } },
  { name: 'recon_home_pins', domain: 'community', origin: '0262', purpose: { zh: '管理员设置的唯一首页置顶复盘', en: 'Single administrator-selected homepage reconstruction pin' } },
  { name: 'recon_favorites', domain: 'community', origin: '0275', purpose: { zh: '登录账号的复盘收藏，随账号或复盘删除级联清理', en: 'Account-scoped reconstruction favorites with cascading deletion' } },
  { name: 'recon_comment_votes', domain: 'community', origin: '0261', purpose: { zh: '复盘评论赞踩，每账号每条评论一票，删除评论或账号时级联清理', en: 'One vote per account per reconstruction comment, cascading on comment or account deletion' } },
  { name: 'edits', domain: 'community', origin: 'snapshot', evolved: [446], purpose: { zh: '编辑记录', en: 'Edit records' } },
  { name: 'edit_history', domain: 'community', origin: 'snapshot', purpose: { zh: '编辑历史', en: 'Edit history' } },
  { name: 'wiki_terms', domain: 'community', origin: '0009', purpose: { zh: '/wiki 术语表(713 条 seed,软删审计)', en: 'Glossary terms (713 seeded, soft-delete)' } },
  { name: 'wiki_additions', domain: 'community', origin: '0009', purpose: { zh: '术语增补(他人在条目下补充)', en: 'User additions to a glossary term' } },
  { name: 'colpi_words', domain: 'community', origin: 'snapshot', evolved: [3, 4], purpose: { zh: '记忆训练词库(word + note)', en: 'Memo-training word bank (word + note)' } },
  { name: 'colpi_votes', domain: 'community', origin: 'snapshot', purpose: { zh: '词库投票', en: 'Word-bank votes' } },
  { name: 'forum_categories', domain: 'community', origin: '0066', purpose: { zh: '/forum 论坛分类(首页分组标题)', en: 'Forum categories (index group headers)' } },
  { name: 'forum_forums', domain: 'community', origin: '0066', purpose: { zh: '论坛子版(发帖目的地,seed 16 版)', en: 'Forum boards (16 seeded)' } },
  { name: 'forum_threads', domain: 'community', origin: '0066', purpose: { zh: '论坛主题(置顶 / 锁帖 / 软删 + 末帖缓存)', en: 'Forum threads (pin / lock / soft-delete + last-post cache)' } },
  { name: 'forum_posts', domain: 'community', origin: '0066', purpose: { zh: '论坛帖子（Markdown 正文，软删保留楼层号）', en: 'Forum posts (Markdown body, soft deletion preserves post numbers)' }, cols: [
    { name: 'ai_generated', note: { zh: 'BOOLEAN NOT NULL DEFAULT FALSE。作者声明本帖含 AI 生成内容。主题沿用首帖声明，回复各自声明。', en: 'BOOLEAN NOT NULL DEFAULT FALSE. The author declares AI-generated content in this post. A thread uses its first post’s disclosure. Each reply has its own.' } },
    { name: 'ai_detected', note: { zh: 'BOOLEAN NOT NULL DEFAULT FALSE。发布或编辑正文时根据附件核验记录计算，独立于作者声明。', en: 'BOOLEAN NOT NULL DEFAULT FALSE. Derived from attachment checks on publication or body edits, independently of the author disclosure.' } },
  ] },
  { name: 'forum_videos', domain: 'community', origin: '0163', purpose: { zh: '论坛短视频上传元数据，发布前归属账号，发布时原子绑定首帖', en: 'Forum short-video upload metadata, owned before publishing and atomically attached to the first post' }, cols: [
    { name: 'ai_check', note: { zh: '服务端原文件核验结果。marked 检出标识，none 未检出，unreadable 未能完整读取，旧文件为 NULL。', en: 'Server check of original bytes. marked means a marker was found, none means none found, unreadable indicates an incomplete check. Legacy uploads are NULL.' } },
  ] },
  { name: 'forum_reactions', domain: 'community', origin: '0066', purpose: { zh: '帖子反应(一人一帖一条,可换类型)', en: 'Post reactions (one per user per post)' } },
  { name: 'forum_reports', domain: 'community', origin: '0066', purpose: { zh: '帖子举报(一人一帖一条,resolved_at 空 = 待处理)', en: 'Post reports (one per user per post, null resolved_at = open)' } },
  { name: 'quiz_questions', domain: 'community', origin: '0100', purpose: { zh: '/quiz 社区题:登录用户自己出的题,直接上线,与内置题库同池出场', en: '/quiz community questions — written by members, live immediately, drawn alongside the built-in bank' }, cols: [
    { name: 'status', note: { zh: 'published / hidden 两态。没有前置审核,把关靠举报', en: 'published / hidden only — no pre-moderation; reports do the policing' } },
    { name: 'q_zh / q_en', note: { zh: '成对语言列,允许一侧为空:缺的一侧答题页回落并标注,管理员后补', en: 'Paired language columns, either side may be empty: the missing one falls back with a note for an admin to translate' } },
    { name: 'accept', note: { zh: '问答题的判对关键词。作者自己的参考答案必须能被它判对(shared/quiz 校验)', en: 'Short-answer keywords — the author’s own reference answer must be accepted by them (validated in shared/quiz)' } },
  ] },
  { name: 'quiz_question_reports', domain: 'community', origin: '0100', purpose: { zh: '社区题举报(一人一题一条,resolved_at 空 = 待处理,同 forum_reports)', en: 'Community-question reports (one per user per question, null resolved_at = open, same shape as forum_reports)' } },
  { name: 'notifications', domain: 'community', origin: '0070', purpose: { zh: '站内通知（社区互动、好友申请与系统消息；read_at 空 = 未读）', en: 'Site notifications for community activity, friend requests, and system messages; null read_at means unread' }, cols: [
    { name: 'id (PK)' }, { name: 'user_key', note: { zh: '收件人 ownerKey,同 comments.author_id 语义', en: 'recipient ownerKey, same semantics as comments.author_id' } },
    { name: 'kind', note: { zh: '复盘、论坛、好友、日程等通知类型', en: 'Notification kind for recon, forum, friends, calendar, and other domains' } },
    { name: 'actor_key, actor_name' }, { name: 'title, excerpt, link' }, { name: 'created_at, read_at' },
  ] },
  { name: 'nav_sites', domain: 'community', origin: '0001', evolved: [2, 170], purpose: { zh: '/site 网址导航(group_id 避 SQL 关键字)', en: 'The /site link directory' } },
  { name: 'nav_topics', domain: 'community', origin: '0237', purpose: { zh: '导航话题，支持无关联站点的话题', en: 'Directory topics, including topics without associated sites' } },
  { name: 'home_card_positions', domain: 'community', origin: '0213', purpose: { zh: '管理员定义的首页各分组卡片顺序', en: 'Admin-defined homepage card order within each directory group' }, cols: [
    { name: 'group_id + item_id (PK)' }, { name: 'position' }, { name: 'updated_at' },
  ] },
  { name: 'teacher_directory_entries', domain: 'community', origin: '0126', purpose: { zh: '统一讲师的公开资料与培训机构目录；讲师资格由 platform_instructors 决定，隐藏资料与历史未认证资料保留', en: 'Canonical public teaching profiles and school directory; instructor access is controlled by platform_instructors, and hidden or unverified legacy profiles are retained' }, cols: [
    { name: 'kind', note: { zh: 'teacher / organization', en: 'teacher / organization' } },
    { name: 'name_zh / name_en, location_zh / location_en, description_zh / description_en' },
    { name: 'specialties_zh / specialties_en JSONB, teaching_mode, contacts JSONB, images JSONB, contact (legacy), website, wca_id' },
    { name: 'is_curated, is_visible', note: { zh: '管理员认证与作者控制的公开状态', en: 'admin curation and owner-controlled public visibility' } },
    { name: 'owner_key, owner_name', note: { zh: '作者身份与显示名;公开列表不返回 owner_key', en: 'author identity and display name; the public list omits owner_key' } },
  ] },
  { name: 'teacher_profile_mcp_tokens', domain: 'community', origin: '0388', purpose: { zh: '讲师本人主页的作用域密钥，仅存 SHA-256 摘要', en: 'Instructor-owned homepage keys with scoped access and SHA-256 digests' }, cols: [
    { name: 'user_id, teacher_entry_id', note: { zh: '限定密钥账号与唯一主页', en: 'Bind each key to one account and one profile' } },
    { name: 'token_prefix, token_hash, scopes, expires_at, last_used_at, revoked_at' },
  ] },
  { name: 'creator_gallery_captions', domain: 'community', origin: '0176', purpose: { zh: '/ruimin-yan 个人图库的双语照片说明;图片本体作为前端静态资源保存', en: 'Bilingual captions for the /ruimin-yan personal gallery; image files remain frontend static assets' }, cols: [
    { name: 'image_key', note: { zh: '固定对应 photo-01 至 photo-08', en: 'Fixed to photo-01 through photo-08' } },
    { name: 'caption_zh, caption_en' },
    { name: 'updated_at' },
  ] },
  { name: 'teacher_live_scripts', domain: 'community', origin: '0160', purpose: { zh: '老师与培训机构名下的结构化直播话术;公开读取同时受话术和资料可见性控制', en: 'Structured livestream scripts owned by teacher and school profiles; public reads require both the script and profile to be visible' }, cols: [
    { name: 'teacher_entry_id', note: { zh: '关联 teacher_directory_entries,删除资料时级联删除', en: 'References teacher_directory_entries and cascades when the profile is deleted' } },
    { name: 'title_zh / title_en, summary_zh / summary_en, duration_minutes' },
    { name: 'content JSONB', note: { zh: '准备清单、分段话术、提示、备注与参考链接', en: 'Preparation, sections, cues, notes, and reference links' } },
    { name: 'is_visible, created_at, updated_at' },
  ] },
  { name: 'teaching_advanced_lessons', domain: 'community', origin: '0127', purpose: { zh: '/courses 的 CFOP 后续课程池;管理员维护三阶和二阶路线的双语内容', en: 'Post-CFOP lesson pool for /courses; administrators maintain bilingual 3×3 and 2×2 tracks' }, cols: [
    { name: 'track, position', note: { zh: 'track 为 333 / 222,position 控制路线内顺序', en: 'track is 333 / 222; position controls order within a track' } },
    { name: 'title_zh / title_en', note: { zh: '两种语言标题均必填', en: 'both language titles are required' } },
    { name: 'description_zh / description_en', note: { zh: '课程说明或口播提纲,允许留空', en: 'optional lesson notes or narration outlines' } },
    { name: 'minutes', note: { zh: '管理员可调的预计时长,范围 1–60 分钟', en: 'administrator-editable estimate from 1 to 60 minutes' } },
  ] },
  { name: 'teaching_trial_lesson_overrides', domain: 'community', origin: '0133', evolved: [134], purpose: { zh: '/courses 试听课的双语覆盖层;管理员维护中文，AI 按待同步状态更新英文', en: 'Bilingual overrides for trial lessons on /courses; administrators maintain Chinese and AI updates English when marked stale' }, cols: [
    { name: 'lesson_id (PK)', note: { zh: '对应前端试听课稳定编号', en: 'stable identifier of the frontend trial lesson' } },
    { name: 'title_zh, outcome_zh, minutes', note: { zh: '可直接修改的中文标题、目标与时长', en: 'editable Chinese title, goal, and duration' } },
    { name: 'shots_zh JSONB, script_zh JSONB', note: { zh: '按顺序保存拍摄清单与完整口播段落', en: 'ordered shot-list items and complete narration paragraphs' } },
    { name: 'title_en, outcome_en, shots_en JSONB, script_en JSONB', note: { zh: 'AI 同步后的英文内容；英文数组与中文保持逐项对应', en: 'AI-synced English content; English arrays stay aligned item by item with Chinese' } },
    { name: 'english_stale', note: { zh: '中文保存后置为 true，英文同步成功后置为 false', en: 'set true after a Chinese save and false after a successful English sync' } },
    { name: 'content_revision', note: { zh: '每次中文保存递增，阻止旧翻译覆盖更新后的中文', en: 'increments on each Chinese save to stop stale translations from overwriting newer content' } },
  ] },
  { name: 'site_assistant_daily_usage', domain: 'community', origin: '0251', purpose: { zh: '全站 AI 提问每日共用 1000 次额度；按北京时间计数，重启不清零，不保存问题或个人信息', en: 'Durable site-wide allowance of 1000 AI questions per Beijing calendar day; no questions or personal data stored' }, cols: [{ name: 'day, questions' }] },
  { name: 'video_meet_codes', domain: 'studio', origin: '0252', purpose: { zh: '跨进程分配快速会议和预约会议码', en: 'Cross-process quick and scheduled meeting code reservations' }, cols: [{ name: 'code, expires_at' }] },
  { name: 'video_meetings', domain: 'studio', origin: '0252', purpose: { zh: '个人会议预约、时区、周期与取消状态', en: 'Personal meeting schedules, time zones, recurrence and cancellation' }, cols: [{ name: 'id, owner_key, code, title' }, { name: 'start_ms, end_ms, tz, rrule, cancelled, created_at' }] },
  { name: 'ops_commands', domain: 'community', origin: '0010', evolved: [11], purpose: { zh: '/dev/ops runbook 命令 + 提示词模板', en: 'Commands + prompts behind the /dev/ops runbook' } },
  { name: 'page_notices', domain: 'community', origin: '0073', purpose: { zh: '按路径与展示位管理顶部通知、首页焦点新闻及其生效时间窗', en: 'Manage top notices and homepage featured news by path and placement, including active windows' } },
  { name: 'pattern_examples', domain: 'community', origin: '0091', purpose: { zh: '/scramble/pattern/search 的示例预设:管理员在页面上摆好图案就能存一条,q 存的就是可分享的 ?q= 编码', en: 'Example presets for /scramble/pattern/search: an admin lays out a pattern and saves it; q holds the same shareable ?q= encoding the page uses' }, cols: [
    { name: 'position, name_zh, name_en' }, { name: 'q', note: { zh: '45 位色类 + 5×2 位面分配掩码', en: '45 class digits + 5 two-hex face masks' } }, { name: 'continuous' },
  ] },
  { name: 'sim_masks', domain: 'community', origin: '0095', purpose: { zh: '/sim 遮罩下拉的管理员覆盖层(改名 / 排序 / 隐藏)+ 点选贴纸存出来的自建遮罩', en: 'Admin override layer for the /sim mask select (label / order / hidden) plus admin-built masks saved from a sticker pick' }, cols: [
    { name: 'mask_key (UNIQUE)', note: { zh: '内置 = 下拉里的阶段名;自建 = preset:<slug>', en: 'builtin = the stage name in the select; custom = preset:<slug>' } },
    { name: 'kind, cube_size, position, hidden' }, { name: 'label_en, label_zh', note: { zh: '空 = 用代码里的默认标签', en: 'empty = keep the code default label' } },
    { name: 'sids, pick, rest', note: { zh: '自建遮罩的贴纸清单,同 ?stickeringMask= 编码', en: 'the sticker list of a custom mask — same encoding as ?stickeringMask=' } },
  ] },

];

const MIGRATIONS: { n: number; slug: string; desc: Bi }[] = [
  { n: 448, slug: 'cubingnow_nav_site', desc: { zh: '在比赛导航中加入 CubingNow。', en: 'Add CubingNow to competition links.' } },
    { n: 449, slug: 'recon_public_wca_result_unique', desc: { zh: '防止同一选手的同一把 WCA 成绩重复生成公开复盘。', en: 'Prevent duplicate public reconstructions of the same WCA result.' } },
  { n: 447, slug: 'live_record_notifications', desc: { zh: '重新检查新版 Live 首次同步时跳过的近期纪录，并为原全选订阅补上 FTO。', en: 'Recheck recent records skipped on the first Live sync and include FTO in existing all-event subscriptions.' } },
  { n: 446, slug: 'recon_solution_only', desc: { zh: '复盘解法统一存入 solution，打乱和统计单独保存。', en: 'Store moves and annotations in solution and keep scrambles and statistics separate.' } },
  { n: 445, slug: 'recon_video_runs', desc: { zh: '保留每次视频复盘的校验结果，删除源复盘时清除历史。', en: 'Keep verified video results until the source reconstruction is deleted.' } },
  { n: 444, slug: 'comp_chat', desc: { zh: '保存比赛聊天消息、引用、提及、回复和表情回应。', en: 'Store competition chat messages, result quotes, replies and reactions.' } },
  { n: 443, slug: 'app_link_return', desc: { zh: '临时保存 App 语言、返回方式和一次性回执摘要，旧版保留网页确认。', en: 'Keep the app language, return mode and a one-time receipt hash for pending links. Older apps keep browser confirmation.' } },
  { n: 442, slug: 'store_membership_contact', desc: { zh: '商店会员的续费提醒联系方式仅随账号保存，注销时删除。', en: 'Keep store renewal contacts private to the account and delete them on account deletion.' } },
  { n: 441, slug: 'app_identity_links', desc: { zh: '增加 App 绑定临时表，由发起账号单次确认第三方身份。', en: 'Store temporary third-party authorization for one-time confirmation by the initiating App account.' } },
  { n: 400, slug: 'restore_approved_platform_video_lessons', desc: { zh: '补发已上线课程中通过审核的历史视频课时，沿用原观看权限和顺序。', en: 'Restore first publication for approved video lessons in live courses, preserving viewing permissions and order.' } },
  { n: 401, slug: 'platform_course_visibility', desc: { zh: '整门课程的学员访问开关，独立于审核状态。', en: 'Course-wide learner visibility independent of publication review.' } },
  { n: 398, slug: 'platform_course_working_drafts', desc: { zh: '保留已发布课程的编辑草稿，撤回归档课程遗留的待审项。', en: 'Keep working drafts for published courses and withdraw stranded reviews for archived courses.' } },
  { n: 399, slug: 'platform_lesson_working_drafts', desc: { zh: '允许已发布课时保存独立的编辑草稿。', en: 'Allow published lessons to retain separate working drafts.' } },
  { n: 381, slug: 'cubiq_nav_site', desc: { zh: '网址导航收录 CFOP 视频复盘工具 cubiq。', en: 'List cubiq in the directory for CFOP video reconstruction.' } },
  { n: 380, slug: 'guest_competition_push', desc: { zh: '游客设备按国家订阅公开比赛公示。', en: 'Country subscriptions for competition announcements on guest devices.' } },
  { n: 379, slug: 'competition_late_cube_connection', desc: { zh: '记录打乱发放后才连接的智能魔方，沿用本把原始截止时间。', en: 'Preserve the original attempt deadline when a smart cube connects after scramble release.' } },
  { n: 381, slug: 'competition_result_verification', desc: { zh: '保存双败申报和裁判核验、逐局录像、赛事取消资格及周赛复核索引。', en: 'Store duel claims and judge verification, game evidence, event disqualifications, and an index for weekly reviews.' } },
  { n: 382, slug: 'weekly_arena_review_quarantine', desc: { zh: '暂挂待复核的周赛记录并重算受影响的 Top 20。', en: 'Quarantine weekly solves under review and recalculate affected Top 20 standings.' } },
  { n: 385, slug: 'calendar_delete_undo', desc: { zh: '保留最近删除的日程及其关联记录，供撤回时恢复。', en: 'Restore the last deleted calendar event and its related records.' } },
  { n: 386, slug: 'notification_push_wakeup', desc: { zh: '站内消息入箱后立即唤醒系统推送。', en: 'Wake the push worker when an inbox notification is committed.' } },
  { n: 384, slug: 'historical_rank_pb_details', desc: { zh: '压缩历年排名快照中的重复个人最佳成绩详情。', en: 'Deduplicate personal-best details across annual ranking snapshots.' } },
  { n: 389, slug: 'workspace_communication', desc: { zh: '增加员工交流信息与回复，复用工作台成员权限。', en: 'Add employee posts and replies under the existing workspace member policy.' } },
  { n: 390, slug: 'workspace_announcement_pins', desc: { zh: '记录每条公告的手动置顶时间，支持同时置顶多条公告。', en: 'Record when announcements are manually pinned, allowing multiple pins.' } },
  { n: 391, slug: 'drive_membership_sharing', desc: { zh: '文件夹明确选择后才向全体会员共享，既有共享目录保留原范围。', en: 'Require explicit folder sharing with all members and preserve existing share audiences.' } },
  { n: 414, slug: 'competition_base_fee', desc: { zh: '每位选手每场比赛只收一次基础报名费，分项费用沿用项目票价。', en: 'Charge the base fee once per competitor and competition, with separate event fees.' } },
  { n: 415, slug: 'platform_video_publication', desc: { zh: '视频审核通过后自动发布课程，保留原课时权限和学员权益。', en: 'List courses after video approval while preserving lesson access and learner entitlements.' } },
  { n: 416, slug: 'platform_timer_manual_completions', desc: { zh: '独立保存课时作业的手动完成记录。', en: 'Record manual lesson task completions separately.' } },
  { n: 417, slug: 'platform_course_distribution', desc: { zh: '允许下架课程时保留学习权益，撤回历史待审版本。', en: 'Delist courses without cancelling learner access and withdraw pending submissions.' } },
  { n: 419, slug: 'platform_learning_skills', desc: { zh: '按账号和项目记录技术掌握程度与课程反馈。', en: 'Track skills and course feedback by learner and puzzle.' } },
  { n: 420, slug: 'trail_films', desc: { zh: '为已绑定 WCA ID 的会员生成本人的参赛轨迹影片', en: 'Produce personal competition films for members with a linked WCA ID.' } },
  { n: 425, slug: 'teaching_attendance_only', desc: { zh: '排课与补课支持只记出勤，不扣课时。', en: 'Record attendance without charging credits for lessons and makeups.' } },
  { n: 426, slug: 'teaching_session_groups', desc: { zh: '课次可关联同机构班级，考勤名单独立保存。', en: 'Link sessions to a class in the same school while keeping attendance independent.' } },
  { n: 427, slug: 'teaching_campus_scope', desc: { zh: '校区管理班级，学员可加入多个班级，老师与助教可绑定多个授课校区。', en: 'Require a campus for classes and support multiple class memberships and teaching campuses.' } },
  { n: 428, slug: 'teaching_group_invites', desc: { zh: '老师可签发和撤销班级邀请，学员登录确认后加入。', en: 'Teachers can issue or revoke class invitations. Students sign in and confirm to join.' } },
  { n: 434, slug: 'teaching_report_task_groups', desc: { zh: '查看学员周报时核对共同布置作业的所有班级。', en: 'Check every contributing class before showing a weekly report.' } },
  { n: 433, slug: 'teaching_task_groups', desc: { zh: '多班共同布置作业时保存所有来源班级。', en: 'Preserve all selected source classes at assignment publication.' } },
  { n: 432, slug: 'teaching_optional_campus', desc: { zh: '新建班级可不指定校区。', en: 'Allow new classes without a campus.' } },
  { n: 431, slug: 'teaching_smart_cube_tasks', desc: { zh: '机构训练支持内置练习和智能魔方达标计数。', en: 'Built-in exercises and smart cube progress for schools.' } },
  { n: 430, slug: 'student_binding_recipients', desc: { zh: '通过站内通知向指定账号邀请绑定学员档案。', en: 'Invite a specific account to link a student profile via notifications.' } },
  { n: 429, slug: 'teaching_direct_booking', desc: { zh: '直接按学员排课，保留历史无班级课次的访问权限。', en: 'Schedule students directly and preserve access rules for legacy sessions.' } },
  { n: 421, slug: 'workspace_meetings', desc: { zh: '归档微信输入法会议纪要，支持团队检索和共同编辑。', en: 'Archive WeType summaries for team search and editing.' } },
  { n: 422, slug: 'membership_lifetime_free', desc: { zh: '将个人永久会员方案设为永久免费且仅限管理员手动开通。', en: 'Configure the personal lifetime membership plan as permanently free and admin-granted only.' } },
  { n: 423, slug: 'restore_pro_benefits', desc: { zh: '恢复独立的 Pro 权益条目，保留管理员的自定义内容。', en: 'Restore individual Pro benefits and preserve admin edits.' } },
  { n: 437, slug: 'timing_reports', desc: { zh: '数帧举报快照及公开画面', en: 'Published frame count snapshots and images' } },
  { n: 438, slug: 'timing_photo_shares', desc: { zh: '数帧图片私密共享', en: 'Private frame count photo sharing' } },
  { n: 439, slug: 'timing_review_shares', desc: { zh: '数帧附件和备注持续共享', en: 'Ongoing sharing of frame count media and notes' } },
  { n: 440, slug: 'wiki_glossary_review', desc: { zh: '校对词典中英文条目，保留用户修改', en: 'Proofread bilingual glossary entries and preserve user edits' } },
  { n: 436, slug: 'timing_reviews', desc: { zh: '超级管理员私密核对和附件', en: 'Private superadmin reviews and attachments' } },
  { n: 435, slug: 'timer_sync', desc: { zh: '按账号同步新增计时成绩', en: 'Sync new timer solves by account' } },
  { n: 424, slug: 'verified_fto_stages', desc: { zh: '更新已校验的 FTO 分阶段公式。', en: 'Update verified algorithms for FTO stages.' } },
  { n: 418, slug: 'workspace_employee_profiles', desc: { zh: '绑定应聘记录、维护员工资料、审核收款变更，项目分配后直接开始', en: 'Link applications, maintain profiles, review payout changes and start projects upon assignment.' } },
  { n: 413, slug: 'platform_continuity_metrics', desc: { zh: '保存慢拧步数、最长停顿和轨迹摘要。', en: 'Store slow-turn move counts, longest gaps and trace digests.' } },
  { n: 412, slug: 'platform_timer_assignments', desc: { zh: '学习首页主练项目和按课时作业版本去重的计时记录。', en: 'Practice preferences and versioned, deduplicated lesson timer results.' } },
  { n: 407, slug: 'workspace_admin_grants', desc: { zh: '员工账号的分项管理员权限。', en: 'Delegated administrator permissions for employees.' } },
  { n: 408, slug: 'timer_boot_trace', desc: { zh: '在 timer_boot_events.trace 中记录计时器启动耗时、资源摘要和超时后的恢复情况。', en: 'Store timer startup timings, resource summaries and recovery after timeouts in timer_boot_events.trace.' } },
  { n: 409, slug: 'android_huawei_getui', desc: { zh: '允许华为 Android 独立包登记个推设备。', en: 'Allow Getui device registration for the Huawei Android package.' } },
  { n: 411, slug: 'forum_media_ai_check', desc: { zh: '记录图片和论坛视频的服务端 AI 标识核验结果，分开保存帖子附件命中状态和作者声明。', en: 'Store server checks for image and video markers separately from forum author disclosures.' } },
  { n: 410, slug: 'forum_ai_generated', desc: { zh: '新增 forum_posts.ai_generated，记录每层作者的 AI 生成声明，已有帖子默认为 false。', en: 'Add forum_posts.ai_generated for each author’s AI disclosure. Existing posts default to false.' } },
  { n: 406, slug: 'competition_milestone_reminders', desc: { zh: '保存游客设备的比赛提醒选项与赛事报名暂停状态。', en: 'Store guest milestone choices and observed registration pauses.' } },
  { n: 405, slug: 'workspace_shared_html', desc: { zh: '员工发布的 HTML、版本及撤下状态，两站共享同一公开版本。', en: 'Employee HTML publications, versions and withdrawals served on both sites.' } },
  { n: 404, slug: 'workspace_expense_settings', desc: { zh: '保存本公司员工报销助手的设置及版本。', en: 'Store company expense assistant settings and revision.' } },
  { n: 403, slug: 'workspace_team_rooms', desc: { zh: '项目群聊、群成员、项目总结及员工周报。', en: 'Project groups, membership, summaries and weekly reports.' } },
  { n: 402, slug: 'collaborative_document_search', desc: { zh: '按已保存文档版本缓存正文和单元格文本，按当前文档权限检索。', en: 'Cache searchable rich text and cell contents by saved revision under document permissions.' } },
  { n: 397, slug: 'platform_stage_assessment', desc: { zh: '为账号学习阶段偏好保存最近一次五把定档测试。', en: 'Store the latest five-solve assessment with the account learning stage.' } },
  { n: 396, slug: 'workspace_git_activity', desc: { zh: '工作台成员增加 Git 作者绑定，并保存 Dev App 同步的个人提交汇总。', en: 'Add Git author binding to workspace members and store Dev App commit summaries.' } },
  { n: 395, slug: 'career_application_cubing', desc: { zh: '招聘申请记录 WCA ID 或三阶魔方平均还原时间。', en: 'Store a WCA ID or average 3×3 solve time with career applications.' } },
  { n: 394, slug: 'workspace_daily_goals', desc: { zh: '团队协作新增纯文本今日目标。', en: 'Add plain-text daily goals to team collaboration.' } },
  { n: 392, slug: 'workspace_message_images', desc: { zh: '团队消息和回复保存有序图片附件。', en: 'Store ordered image attachments on team messages and replies.' } },
  { n: 393, slug: 'workspace_employee_role', desc: { zh: '将原工作台负责人迁移为员工，保留员工启用状态和历史记录。', en: 'Convert the former workspace manager role to employee while retaining access status and history.' } },
  { n: 388, slug: 'teacher_profile_mcp_tokens', desc: { zh: '保存讲师主页的作用域密钥摘要与吊销状态。', en: 'Store scoped instructor homepage key digests and revocation state.' } },
  { n: 387, slug: 'teacher_profile_layout', desc: { zh: '保存讲师主页模板和模块布局。', en: 'Store the template and block layout for instructor profiles.' } },
  { n: 383, slug: 'competition_supervisor_pool', desc: { zh: '支持机构裁判池、独立 Ao5 席位与按桌分配双败裁判。', en: 'Support organization referee pools, independent Ao5 seats, and table assignments.' } },
  { n: 378, slug: 'competition_completion', desc: { zh: '区分参赛截止和实际完赛时间，记录自动收尾与对局完成。', en: 'Track automatic closure and actual completion separately from the competition deadline.' } },
  { n: 377, slug: 'competition_abandoned_attempt', desc: { zh: '记录选手主动放弃产生的 DNF。', en: 'Record participant-initiated DNFs.' } },
  { n: 376, slug: 'wca_person_dual_round', desc: { zh: '为个人成绩镜像添加双重轮合并名次。', en: 'Add combined Dual Round placements to the person results mirror.' } },
  { n: 375, slug: 'product_analytics_reports', desc: { zh: '保存最近一次成功的产品使用统计，并记录待同步的事件变更。', en: 'Store the last successful product analytics reports and queue event changes.' } },
  { n: 374, slug: 'magic_stew_nav_site', desc: { zh: '将 Magic Stew 加入复盘工具目录。', en: 'Add Magic Stew to the reconstruction tools directory.' } },
  { n: 373, slug: 'inbox_push', desc: { zh: '支持五端设备注册和所有站内消息的系统通知。', en: 'Register devices across five platforms for inbox notifications.' } },
  { n: 372, slug: 'weekly_arena', desc: { zh: '新增独立的周擂台赛季、地区榜、逐把成绩与智能魔方复盘。', en: 'Add weekly seasons, regional standings, attempts and smart cube replays.' } },
  { n: 371, slug: 'account_site_settings', desc: { zh: '按账号保存网站通用及外观设置。', en: 'Save general and appearance settings per account.' } },
  { n: 370, slug: 'vault_item_order', desc: { zh: '保存每位用户的资料库条目顺序及排序版本。', en: 'Store each user’s vault item order and its revision.' } },
  { n: 369, slug: 'competition_duel_seats', desc: { zh: '记录对局报到时间、弃权原因和监考房版本。', en: 'Track duel readiness deadlines, forfeits and supervision room generations.' } },
  { n: 368, slug: 'competition_checkin_gate', desc: { zh: '记录同步赛场就绪状态，扩大双败实况通知范围。', en: 'Persist arena readiness and notify live duel clients of more phase changes.' } },
  { n: 367, slug: 'smart_cube_last_device', desc: { zh: '保存账号上次成功连接的智能魔方浏览器设备 ID。', en: 'Save the browser device ID of the last smart cube successfully connected for an account.' } },
  { n: 366, slug: 'competition_result_sessions', desc: { zh: '按匿名验证会话记录不同比赛的成绩读取次数。', en: 'Count distinct competitions read by each anonymous verification session.' } },
  { n: 365, slug: 'competition_test_mode', desc: { zh: '标记测试赛，将其排除在公开目录与正式统计之外。', en: 'Mark test competitions for exclusion from public directories and official statistics.' } },
  { n: 364, slug: 'single_home_recon_pin', desc: { zh: '保留最近一条可展示的首页置顶复盘，限制同时置顶一条。', en: 'Keep the newest eligible homepage reconstruction pin and enforce a single pin.' } },
  { n: 363, slug: 'competition_arena', desc: { zh: '记录统一发乱、阶段时间、DNF 原因与实时轮次通知。', en: 'Persist shared rounds, stage clocks, DNF reasons and live round notifications.' } },
  { n: 362, slug: 'platform_quiz_content_reviews', desc: { zh: '增加测验发布审核，并校验所属课时及前后修订。', en: 'Add quiz publication reviews and validate lesson ownership and both revisions.' } },
  { n: 361, slug: 'platform_course_presentation_defaults', desc: { zh: '增加课程展示默认值字段，保留已封存的历史修订。', en: 'Store course display defaults while preserving sealed historical revisions.' } },
  { n: 360, slug: 'platform_lesson_type_and_order', desc: { zh: '新增显式课时类型并支持原子交换课时顺序。', en: 'Add explicit lesson types and support atomic lesson reordering.' } },
  { n: 358, slug: 'competition_timing_and_review', desc: { zh: '记录对战观察与起表时间，并将抽检录像关联到单把尝试。', en: 'Persist duel inspection and solve starts and link review clips to individual attempts.' } },
  { n: 357, slug: 'competition_double_elimination', desc: { zh: '保存双败签表、同步开赛时间、小局结果和智能魔方证据。', en: 'Store double-elimination brackets, synchronized starts, game results and smart-cube evidence.' } },
  { n: 356, slug: 'competition_unified_workflow', desc: { zh: '统一赛事审核、赛型、项目票种、默认场次和自助成绩。', en: 'Unify competition reviews, supervision modes, ticket divisions, default sessions and self-service results.' } },
  { n: 355, slug: 'competition_draft_project_fee', desc: { zh: '保存线上比赛草稿的项目与报名费。', en: 'Persist the event and entry fee for online competition drafts.' } },
  { n: 354, slug: 'competition_draft_setup', desc: { zh: '保存线上比赛草稿的赛制、设备类型和参赛人数上限。', en: 'Persist format, device type and the entry limit for online competition drafts.' } },
  { n: 353, slug: 'membership_benefit_copy', desc: { zh: '精简订阅页的权益说明，保留自定义条目和编辑顺序。', en: 'Condense subscription benefits while preserving custom entries and ordering.' } },
  { n: 352, slug: 'membership_pro_names', desc: { zh: '统一个人及企业订阅的中英文套餐名称为 Pro。', en: 'Use Pro for individual and business subscription names in both languages.' } },
  { n: 351, slug: 'calendar_event_status', desc: { zh: '为日程保存已确认或待定状态，已有日程默认已确认。', en: 'Store confirmed or tentative status for calendar events. Existing events default to confirmed.' } },
  { n: 349, slug: 'platform_content_reviews', desc: { zh: '课程及课时发布审核，线上版本在审核期间保持不变。', en: 'Course and lesson publication review, preserving live revisions while pending.' } },
  { n: 350, slug: 'platform_learning_stage_preferences', desc: { zh: '按账号保存学习推荐阶段，本机旧记录仅在账号尚无选择时导入，注销时级联删除。', en: 'Persist account-owned learning recommendations, import a legacy device choice only when absent, and delete preferences with the account.' } },
  { n: 348, slug: 'platform_unified_instructor_profiles', desc: { zh: '统一讲师身份与公开资料，保留隐藏设置并对明确归属的历史资料建立关联。', en: 'Unify instructor identity and public profiles, preserving visibility and linking unambiguous legacy ownership.' } },
  { n: 347, slug: 'vault_trash', desc: { zh: '添加资料库回收站时间戳，支持恢复和清空。', en: 'Add a vault Trash timestamp for restore and purge operations.' } },
  { n: 346, slug: 'remove_legacy_gan_team', desc: { zh: '删除无成员的旧 GAN 占位战队，保留三支子队的归属。', en: 'Remove the empty legacy GAN entry and preserve memberships in its three rosters.' } },
  { n: 345, slug: 'workspace_payroll', desc: { zh: '按日薪快照与已验收项目汇总月度报酬并记录付款确认', en: 'Monthly payroll from snapshotted day rates and accepted projects, with payment confirmations' } },
  { n: 344, slug: 'workspace_project_tasks', desc: { zh: '私有项目任务卡，保存金额、交付日期、验收标准和奖金确认', en: 'Private project task cards with amounts, delivery dates, acceptance criteria and bonus confirmation' } },
  { n: 343, slug: 'platform_homepage_recommendations', desc: { zh: '首页精选推荐与自动栏目配置，以及课程有效学员统计索引', en: 'Homepage featured and automatic recommendations, with an active-course-learner index' } },
  { n: 342, slug: 'workspace_contract_drafts', desc: { zh: '超级管理员从模板复制合同草稿，发布后归档到员工名下', en: 'Super administrator contract drafts copied from templates and filed under an employee on publication' } },
  { n: 341, slug: 'platform_ruimin_public_practice', desc: { zh: '公开颜瑞民课程原有的两节试听课。', en: 'Make the two former trial lessons in Yan Ruimin’s course public.' } },
  { n: 340, slug: 'workspace_member_requests', desc: { zh: '登录账号申请员工权限及管理员审批状态', en: 'Account-bound employee access requests and administrator review state' } },
  { n: 339, slug: 'workspace_contracts', desc: { zh: '员工私有合同与不可覆盖的文件版本，仅本人和超级管理员可读', en: 'Private employee contracts with immutable file versions, readable by the owner and super administrators' } },
  { n: 338, slug: 'workspace_announcement', desc: { zh: '管理员共享团队公告，带版本冲突保护', en: 'Administrator team announcements with version conflict protection' } },
  { n: 337, slug: 'workspace_checklist_sections', desc: { zh: '清单内独立分类，保留原事项正文与状态', en: 'Explicit checklist sections, preserving existing task text and states' } },
  { n: 336, slug: 'dev_preview_worker_lease', desc: { zh: '开发网址双机协调、到期接管及共享恢复进度，不授予审批权限', en: 'Coordinate preview workers with lease expiry and shared recovery; no approval permission' } },
  { n: 335, slug: 'assistant_durable_queue', desc: { zh: '持久聊天收件、执行租约、工具检查点与恢复', en: 'Durable chat inbox, execution leases, tool checkpoints and recovery' } },
  { n: 334, slug: 'assistant_run_control', desc: { zh: '聊天执行状态、跨进程停止与会话串行约束', en: 'Chat run state, cross-worker cancellation and serialized conversations' } },
  { n: 333, slug: 'membership_payment_enrollment', desc: { zh: '支付中签约首期订单、收银台类型与签约方式，防止重复扣首期', en: 'Payment enrollment method and first checkout, preventing duplicate initial debits' } },
  { n: 332, slug: 'workspace_remove_projects', desc: { zh: '删除工作台项目及归属，保留全部报告、清单与排期', en: 'Remove workspace projects and associations, preserving all reports, checklists and schedules' } },
  { n: 331, slug: 'workspace_work_calendar', desc: { zh: '管理员每周工作时间、生效区间和临时调整；账号删除级联清理', en: 'Administrator weekly working hours, effective periods and day overrides; cascade on account deletion' } },
  { n: 330, slug: 'timer_live_shares', desc: { zh: '计时器实时分享的独立发布/观看凭证哈希、到期与撤销状态；不保存实况成绩。', en: 'Timer live-share publisher/viewer capability hashes, expiry and revocation; no live solve storage.' } },
  { n: 329, slug: 'cubicle_roster', desc: { zh: '加入 Cubicle 战队及已核对身份的成员，保留原战队归属。', en: 'Add Cubicle and verified roster members, preserving their other teams.' } },
  { n: 328, slug: 'wca_multiple_teams', desc: { zh: '选手可同时加入多个战队，保留既有归属和成员编号。', en: 'Allow multiple teams per cuber while preserving existing memberships and member IDs.' } },
  { n: 325, slug: 'assistant_share_versions', desc: { zh: '按内容版本保存回答分享快照，保留切换公式前的公开链接。', en: 'Version answer snapshots by content while preserving links shared before algorithm changes.' } },
  { n: 327, slug: 'assistant_knowledge_metadata', desc: { zh: '知识片段章节与来源元数据、发布完整性及上一完整版本回退。', en: 'Knowledge section and source metadata, publication readiness and previous snapshot rollback.' } },
  { n: 326, slug: 'assistant_context', desc: { zh: '服务端私有证据记忆，与请求归属和 30 天内容保留期限绑定。', en: 'Private server evidence memory bound to request ownership and 30-day content retention.' } },
  { n: 324, slug: 'wca_annual_participation', desc: { zh: '按项目、年份与参赛时地区统计成功、尝试和参赛轮次。', en: 'Annual per-event solves, attempts and rounds by represented country.' } },
  { n: 323, slug: 'recon_solution_html', desc: { zh: '为复盘保存与纯文本解法对应的指法标记。', en: 'Store inline finger annotations alongside the plain reconstruction solution.' } },
  { n: 321, slug: 'diansheng_zhang_anyu', desc: { zh: '按维护者确认将张安宇（2012ZHAN08）加入点盛战队，保留其他队员归属。', en: 'Assign Anyu Zhang (2012ZHAN08) to DianSheng as confirmed by the maintainer, preserving all other memberships.' } },
  { n: 322, slug: 'vault_merge_capacity', desc: { zh: '私密资料库单条密文上限提升至 4 MiB，支持合并原图附件。', en: 'Raise the private vault encrypted item limit to 4 MiB for merging original image attachments.' } },
  { n: 319, slug: 'yj_diansheng_teams', desc: { zh: '登记永骏与点盛品牌，尚不分配队员。', en: 'Register YongJun and DianSheng brands without assigning members.' } },
  { n: 320, slug: 'refresh_ops_commands', desc: { zh: '更新运维手册的打乱统计入口与本地 SQL 导入示例，保留后续人工编辑。', en: 'Refresh scramble-stat runbook commands and the local SQL import example, preserving later manual edits.' } },
  { n: 307, slug: 'qiyi_team_to_mfg', desc: { zh: '奇艺战队整体更名为 MFG，保留原编号及全部成员', en: 'Rename QiYi team to MFG, retaining its original ID and all members' } },
  { n: 305, slug: 'wca_team_members_without_wca', desc: { zh: '战队成员使用独立编号，支持尚无 WCA ID 的成员', en: 'Independent team member IDs, including members without a WCA ID' } },
  { n: 306, slug: 'gan_roster_20261102_non_wca', desc: { zh: '导入维护者确认尚未参赛的 38 位 GAN 战队成员', en: 'Import 38 GAN team members confirmed by the maintainer as not yet competing' } },
  { n: 304, slug: 'wca_historical_countries', desc: { zh: '历史参赛和复原次数按参赛时国家地区分桶', en: 'Partition historical participation and solve totals by represented country' } },
  { n: 303, slug: 'competition_group_awards', desc: { zh: '独立保存赛事分组获奖快照和选手索引', en: 'Persist organizer category awards separately with a person index' } },
  { n: 302, slug: 'comp_absences', desc: { zh: '管理员确认不参加的比赛选手及恢复操作', en: 'Restorable administrator-confirmed competition absences' } },
  { n: 301, slug: 'gallery_publication', desc: { zh: '图库照片默认私密及公开审核', en: 'Private gallery photos and publication review' } },
  { n: 300, slug: 'account_deskpet_selection', desc: { zh: '账号桌宠选择跨设备同步', en: 'Account companion selection across devices' } },
  { n: 299, slug: 'calendar_competitions', desc: { zh: '个人比赛日程唯一关联与删除记录', en: 'Personal competition event identity and deletion records' } },
  { n: 298, slug: 'recon_capture', desc: { zh: '私有视频采集样本、原始动作绑定和人工时间对齐版本', en: 'Private video captures, original move bindings and human alignment revisions' } },
  { n: 297, slug: 'recon_intake_source', desc: { zh: '记录复盘收录来源及快照，防止重复收录', en: 'Record reconstruction intake source and snapshot to prevent duplicates' } },
  { n: 296, slug: 'wechat_instructor_payouts', desc: { zh: '微信讲师提现转账状态与账号注销保护', en: 'WeChat instructor payout transfer state and account deletion protection' } },
  { n: 295, slug: 'career_applications', desc: { zh: '招聘申请与私人附件', en: 'Private career applications and attachments' } },
  { n: 294, slug: 'assistant_message_shares', desc: { zh: '可撤销的聊天单条消息公开分享', en: 'Revocable public single-message shares' } },
  { n: 293, slug: 'workspace_remove_checklist_categories', desc: { zh: '移除清单分类字段，保留清单名称、事项与共享权限', en: 'Remove checklist categories while retaining names, items and sharing permissions' } },
  { n: 292, slug: 'workspace_schedules', desc: { zh: '可复用团队排期、分组任务及里程碑', en: 'Reusable team schedules, grouped tasks and milestones' } },
  { n: 291, slug: 'workspace_checklists', desc: { zh: '按分类共享公司与项目清单，完成状态和版本冲突保护', en: 'Categorized company and project checklists with completion and version checks' } },
  { n: 288, slug: 'multiple_home_features', desc: { zh: '首页支持多个独立置顶内容', en: 'Multiple independent homepage features' } },
  { n: 287, slug: 'alg_mark_tombstones', desc: { zh: '保留学习标记清除时间，阻止旧设备迟到写入复活标记', en: 'Retain learning-mark deletion timestamps to reject stale device writes' } },
  { n: 282, slug: 'workspace_account_deletion', desc: { zh: '员工账号注销：清理私有数据、撤销权限并保留匿名团队记录', en: 'Employee account deletion: purge private data and retain anonymous team records' } },
  { n: 281, slug: 'workspace', desc: { zh: 'CubeRoot 独立员工权限、项目、工作记录、评论与审计', en: 'CubeRoot employee access, projects, reports, comments and audit' } },
  { n: 286, slug: 'recon_intake', desc: { zh: '智能魔方复盘收录与 AI 处理队列', en: 'Smart cube reconstruction intake and AI queue' } },
  { n: 278, slug: 'recon_test_runs', desc: { zh: '持久保存复盘自动检查结果', en: 'Persist automated reconstruction check results' } },
  { n: 279, slug: 'enterprise_membership_prices', desc: { zh: '本期购买定价：个人 39.99/月、399/年；企业 399/月、3999/年', en: 'Update one-time personal and enterprise membership prices' } },
  { n: 285, slug: 'smart_cube_macs', desc: { zh: '智能魔方 MAC 地址随账号同步', en: 'Account sync for smart cube MAC addresses' } },
  { n: 284, slug: 'workspace_admin_access', desc: { zh: '管理员自动员工权限，与手工授权独立', en: 'Automatic administrator employee access, separate from explicit grants' } },
  { n: 283, slug: 'enterprise_membership_renewal', desc: { zh: '企业自动续费套餐及协议约束，模板审核后独立启用', en: 'Enterprise renewal offers and contract constraints; template approval remains required' } },
  { n: 277, slug: 'assistant_monitoring', desc: { zh: '私有聊天问答、响应时间、状态、模型用量及工具统计', en: 'Private chat content, latency, status, model usage and tool metrics' } },
  { n: 276, slug: 'membership_renewal_pipeline', desc: { zh: '微信签约同意快照、签约序列与幂等续费扣款记录', en: 'WeChat enrollment consent, request sequence and idempotent renewal debits' } },
  { n: 0, slug: 'bootstrap_updated_at_function', desc: { zh: '为全新数据库预先创建共用 updated_at trigger 函数，修复历史迁移 0001 早于 0010 引用它的重放缺口。', en: 'Bootstrap the shared updated_at trigger function so fresh replays can run historical migration 0001 before 0010.' } },
  { n: 1, slug: 'nav_sites', desc: { zh: '/site 导航站表初建', en: 'Create nav_sites for the /site directory' } },
  { n: 2, slug: 'seed_nav_sites', desc: { zh: '从旧静态数组一次性导入导航数据', en: 'One-off seed of nav sites' } },
  { n: 3, slug: 'add_note_to_colpi_words', desc: { zh: 'colpi_words 加 note 列', en: 'Add note column to colpi_words' } },
  { n: 4, slug: 'backfill_colpi_notes', desc: { zh: '括号内容搬进 note,word 去括号', en: 'Move parenthesised text into note' } },
  { n: 5, slug: 'normalize_recon_solution_slashes', desc: { zh: '规范化 recons.solution 里 // 注释空格', en: 'Normalise // comment spacing in solutions' } },
  { n: 6, slug: 'historical_ranks_pb_context', desc: { zh: 'persons 排名补 PB 来源比赛 / 日期 / 五把 6 列', en: 'Add PB-context columns to persons ranks' } },
  { n: 7, slug: 'wrt_prior_pr_index', desc: { zh: '赛前 PR 查询专用索引,58s→105ms', en: 'Pre-comp PR lookup index, 58s→105ms' } },
  { n: 8, slug: 'traffic_analytics', desc: { zh: '自建流量:pageviews + traffic_daily', en: 'Self-hosted analytics tables' } },
  { n: 9, slug: 'wiki', desc: { zh: '/wiki 术语表 + 增补(713 条 seed)', en: 'Glossary wiki, 713 seeded terms' } },
  { n: 10, slug: 'ops_commands', desc: { zh: '/dev/ops runbook 命令表', en: 'Table behind the ops runbook' } },
  { n: 11, slug: 'seed_ops_commands', desc: { zh: '导入初始 6 条命令 / 提示词', en: 'Seed the first 6 ops commands' } },
  { n: 12, slug: 'cn_comp_zh', desc: { zh: '中国比赛中文地点 + 报名时间缓存', en: 'Cache Chinese comp localisation' } },
  { n: 13, slug: 'person_ranks_best_final_pos', desc: { zh: '领奖台口径改为决赛实际名次', en: 'Fix podium semantics to real placement' } },
  { n: 14, slug: 'comp_snapshots', desc: { zh: '直播比赛持久化 L2 缓存', en: 'Persistent L2 cache for live results' } },
  { n: 15, slug: 'comp_dump_state', desc: { zh: '比赛 dump 增量水位状态机', en: 'Per-comp incremental dump watermark' } },
  { n: 16, slug: 'comp_dump_content_hash', desc: { zh: '增量决策改用成绩内容指纹', en: 'Switch dump diff to content hash' } },
  { n: 17, slug: 'person_dump_state', desc: { zh: '选手 dump 增量状态', en: 'Per-person dump state' } },
  { n: 18, slug: 'historical_best_ranks', desc: { zh: '选手生涯最佳名次专表', en: 'Career-best rank table' } },
  { n: 19, slug: 'drop_dead_monthly_indexes', desc: { zh: '清理已废弃的月级快照索引', en: 'Drop unused monthly-snapshot indexes' } },
  { n: 20, slug: 'timer_backups', desc: { zh: '计时器成绩云备份', en: 'Timer cloud backup' } },
  { n: 21, slug: 'comp_schedule_cache', desc: { zh: '比赛赛程服务端缓存', en: 'Server-side schedule cache' } },
  { n: 22, slug: 'sor_combo_count', desc: { zh: '名次和 best_events 改多组合列表', en: 'SoR best_events → multi-combo list' } },
  { n: 23, slug: 'monitor_pushed_state', desc: { zh: '监控推送去重状态', en: 'Monitor push dedup state' } },
  { n: 24, slug: 'watched_persons', desc: { zh: '成绩监控对象 + PR 基线表', en: 'Watched persons + PR baseline' } },
  { n: 25, slug: 'seed_watched_persons', desc: { zh: '导入初始监控选手', en: 'Seed initial watched persons' } },
  { n: 26, slug: 'article', desc: { zh: '/article 社区长文发布系统', en: 'Community article publishing' } },
  { n: 27, slug: 'article_report', desc: { zh: '长文举报 / 审核入口', en: 'Article reporting / moderation' } },
  { n: 28, slug: 'wca_fun_stats', desc: { zh: '/wca/fun-stats 趣味统计 15 张表', en: '15 fun-stats derived tables' } },
  { n: 29, slug: 'recons_add_city', desc: { zh: 'recons 加 city 列', en: 'Add city column to recons' } },
  { n: 30, slug: 'sor_pb_incl_cancelled', desc: { zh: '名次和区分是否含废止项', en: 'SoR: flag cancelled-events inclusion' } },
  { n: 31, slug: 'sor_census_yearly_no_podium', desc: { zh: '名次和年度普查加「无领奖台」口径', en: 'SoR census: no-podium variant' } },
  { n: 32, slug: 'recons_co_persons', desc: { zh: 'recons 加 co_persons 合作署名', en: 'Add co_persons (co-solver) to recons' } },
  { n: 33, slug: 'sor_historical_best', desc: { zh: '名次和历史最佳专表', en: 'SoR historical-best table' } },
  { n: 34, slug: 'sor_historical_best_total', desc: { zh: '历史最佳同存总和 + 排名', en: 'Store total + rank for SoR best' } },
  { n: 35, slug: 'wca_scrambles', desc: { zh: 'WCA 真实打乱语料表', en: 'Real WCA scramble corpus' } },
  { n: 36, slug: 'wca_scrambles_random_index', desc: { zh: '随机抽打乱索引(替 11.8s 全扫)', en: 'Index for random scramble sampling' } },
  { n: 37, slug: 'wca_scrambles_rnd_index', desc: { zh: '把洗牌烤进 (event,rnd,id) 索引', en: 'Bake shuffle into a dart-throw index' } },
  { n: 38, slug: 'person_ranks_continent', desc: { zh: '选手排名加洲际维度', en: 'Add continental dimension to ranks' } },
  { n: 39, slug: 'person_ranks_21', desc: { zh: '排名 21 项口径(缺项罚分)', en: '21-event rank parity with subsets' } },
  { n: 40, slug: 'person_ranks_continent_array', desc: { zh: '本洲口径自选组合求和数据基', en: 'Continental-scope custom-combo data' } },
  { n: 41, slug: 'scramble_marks', desc: { zh: '打乱公开标记 + feed(六元自然键)', en: 'Public scramble marks + feed' } },
  { n: 42, slug: 'rename_wca_results_top_to_flat', desc: { zh: '扁平成绩表改名 wca_results_flat', en: 'Rename the flat results table' } },
  { n: 43, slug: 'sponsors', desc: { zh: '/support 致谢 / 赞助墙', en: 'Sponsor / support wall' } },
  { n: 44, slug: 'cn_comp_zh_name', desc: { zh: '当天公示 CN 比赛中文标题即时缓存', en: 'Same-day Chinese title cache' } },
  { n: 45, slug: 'comp_follows', desc: { zh: '登录用户比赛关注', en: 'Logged-in comp follows' } },
  { n: 46, slug: 'membership', desc: { zh: '会员订阅:套餐 / 订单 / 会员三表', en: 'Membership: plans / orders / memberships' } },
  { n: 47, slug: 'wca_scramble_optimal', desc: { zh: '最优打乱(invert 最优解)表', en: 'Optimal scrambles table' } },
  { n: 48, slug: 'wca_result_changes', desc: { zh: '往期成绩变更:快照 + append-only 变更链', en: 'Past-result change monitor + change log' } },
  { n: 49, slug: 'feedback', desc: { zh: '桌宠反馈:正文 + 媒体', en: 'Desk-pet feedback: body + media' } },
  { n: 50, slug: 'wca_live_person_results', desc: { zh: '官方收录前的直播成绩', en: 'Pre-official live results' } },
  { n: 51, slug: 'wca_result_changes_manual', desc: { zh: '管理员手动标注成绩更改', en: 'Admin-curated manual result edits' } },
  { n: 52, slug: 'wca_persons_directory_sort', desc: { zh: '选手名录按首字母 / 名长排序', en: 'Person directory sort keys' } },
  { n: 53, slug: 'wca_person_aka', desc: { zh: '选手曾用名(former_names JSONB)', en: 'Person former names' } },
  { n: 54, slug: 'wca_person_aka_detail', desc: { zh: '曾用名细节(含国籍变更)另存', en: 'Former-name detail incl. nationality' } },
  { n: 55, slug: 'paint_drawings', desc: { zh: '/paint 矢量画作云存', en: 'Cloud-stored paint drawings' } },
  { n: 56, slug: 'wca_result_changes_status', desc: { zh: '成绩变更加 status 状态', en: 'Add status to result changes' } },
  { n: 359, slug: 'wca_result_watch_round_evidence', desc: { zh: '保存整轮成绩版本及名次变更证据。', en: 'Preserve round standings and evidence for placement changes.' } },
  { n: 57, slug: 'wca_scramble_steps', desc: { zh: '按难度抽真题:逐阶段最优步数 + 热列', en: 'Per-step optimal lengths for difficulty' } },
  { n: 58, slug: 'feedback_conversation', desc: { zh: '反馈加多轮对话', en: 'Threaded replies for feedback' } },
  { n: 59, slug: 'alg_submission_reads', desc: { zh: '公式投稿已读状态(admin 红点)', en: 'Read state for alg submissions' } },
  { n: 60, slug: 'wca_championship_podiums', desc: { zh: '锦标赛领奖台专表', en: 'Championship podium table' } },
  { n: 61, slug: 'wss_difficulty_indexes', desc: { zh: '打乱难度子集查询补索引', en: 'Indexes for difficulty subset queries' } },
  { n: 62, slug: 'wss_covering_and_rare', desc: { zh: '难度查询覆盖索引(index-only)+ 稀有档侧表', en: 'Covering index (index-only) + rare-bin side table for difficulty' } },
  { n: 62, slug: 'wca_persons_gender', desc: { zh: 'wca_persons 加 gender 列,支撑 /wca 排名页性别筛选', en: 'Add gender column to wca_persons for the rankings gender filter' } },
  { n: 63, slug: 'recons_dup_reason', desc: { zh: 'recons 加 dup_reason 列,支撑同选手+同打乱有理由重复提交', en: 'Add dup_reason column to recons for intentional duplicate submissions' } },
  { n: 64, slug: 'user_accounts', desc: { zh: '内部账号体系:app_users + auth_identities(多身份绑定)+ auth_codes(邮箱/手机验证码),从 wca_users 回填', en: 'Internal accounts: app_users + auth_identities (multi-provider) + auth_codes (email/phone), backfilled from wca_users' } },
  { n: 65, slug: 'recon_official_enum', desc: { zh: 'recons.official 从 0/1 布尔改为三值枚举 wca / non_wca / practice', en: 'Change recons.official from 0/1 boolean to three-value enum wca / non_wca / practice' } },
  { n: 66, slug: 'forum', desc: { zh: '论坛 6 表:分类 / 子版 / 主题 / 帖子 / 反应 / 举报 + 种子分类(6 类 16 版)', en: 'Forum: categories, boards, threads, posts, reactions, reports + seeded taxonomy (6 categories, 16 boards)' } },
  { n: 67, slug: 'forum_import_articles', desc: { zh: '已发布长文并入论坛「教程与指南」版(每篇 → 一主题 + 首帖),/article 前端退役', en: 'Import published articles into the forum tutorials board (one thread + first post each); retire the /article frontend' } },
  { n: 68, slug: 'account_password', desc: { zh: 'app_users 加可选密码(password_hash / password_updated_at,scrypt),支撑邮箱 + 密码登录', en: 'app_users gains an optional password (password_hash / password_updated_at, scrypt) for email + password sign-in' } },
  { n: 69, slug: 'alg_cases_meta', desc: { zh: 'alg_cases 加 meta JSONB:OLLCP 名 / 数字号 / 六套打乱 / 四套最优解 / 镜像、逆、镜像逆编号 / 对称性 / 生成元,供 1LLL 公式库迁移用', en: 'alg_cases gains meta JSONB: OLLCP name, numeric id, six scrambles, four optimal solutions, mirror/inverse/inverse-mirror ids, symmetry, generators — for the 1LLL migration' } },
  { n: 70, slug: 'notifications', desc: { zh: '站内通知:recon 另解 / 评论 / 回复 → 管理员 + 被回复者(未读红点 + Resend 邮件)', en: 'Site notifications: recon alternatives / comments / replies → admins + the person replied to (unread badge + Resend email)' } },
  { n: 71, slug: 'email_notify_pref', desc: { zh: 'app_users 加 email_notify:邮件通知开关(退订),默认开;只关邮件,站内红点照常', en: 'app_users gains email_notify: the email-notification opt-out (default on); mutes email only, in-site badge unaffected' } },
  { n: 72, slug: 'user_lang', desc: { zh: 'app_users 加 lang:通知邮件按收件人语言发;未读角标轮询搭车上报,NULL(没见过这人)回落双语', en: 'app_users gains lang: notification emails follow the recipient’s language; reported by the unread-badge poll, NULL (never seen) falls back to bilingual' } },
  { n: 73, slug: 'page_notices', desc: { zh: '新表 page_notices:每页顶部管理员通知条(维护中/WIP/bug),按路径匹配(精确/前缀 /*),分级 info/warning/维护', en: 'New page_notices table: per-page admin notice bars (maintenance/WIP/bug), matched by path (exact or /* prefix), levels info/warning/maintenance' } },
  { n: 74, slug: 'forum_review', desc: { zh: 'forum_threads / forum_posts 加 status(approved/pending/rejected)+ review_note:新用户前 N 帖先审后发,待审仅作者与管理员可见', en: 'forum_threads / forum_posts gain status (approved/pending/rejected) + review_note: new users’ first N posts are held for review, visible only to the author and admins' } },
  { n: 75, slug: 'contributors', desc: { zh: '新表 contributors:/support 贡献者名单,score = 贡献次数(admin 点数字 +1)', en: 'New contributors table: the /support contributor wall, score = contribution count (admin clicks the number to +1)' } },
  { n: 76, slug: 'alg_case_marks', desc: { zh: '新表 alg_case_marks:公式训练器 per-case 学习标记(学习中/已掌握/搁置 + 星标),登录用户跨设备同步', en: 'New alg_case_marks table: per-case learning marks in the alg trainer (learning/mastered/paused + star), synced across devices for signed-in users' } },
  { n: 77, slug: 'trainer_rooms', desc: { zh: '新表 trainer_rooms:公式训练器协同房间,多设备在线复习分工 —— 房间持有共享 case 队列 + 领取游标,原子出队保证不重不漏、支持乱序', en: 'New trainer_rooms table: online coop rooms for the alg trainer — the room holds a shared case queue + claim cursor, atomic dequeue guarantees no overlap/no gaps and supports shuffled order' } },
  { n: 78, slug: 'one_email_per_account', desc: { zh: 'auth_identities 加偏唯一索引 uq_auth_identity_one_email:一个账号只能绑一个邮箱(原先只有 (provider, provider_uid) 全局唯一,同一账号可绑多个邮箱)。手机仍可多绑,WCA 由 app_users.wca_id 镜像列保证单例', en: 'Partial unique index uq_auth_identity_one_email on auth_identities: one email per account (previously only (provider, provider_uid) was unique globally, so one account could bind several emails). Phone stays multi-bindable; WCA singularity is enforced by the app_users.wca_id mirror column' } },
  { n: 79, slug: 'wiki_bilingual', desc: { zh: 'wiki_terms 加 head_en/head_zh/body_en/body_zh 四列:词条从中英混排单字段升级为结构化双语,网页上分 en/zh 两框编辑,显示为中英对照;原 head/body 保留供搜索/slug/兜底', en: 'wiki_terms gains head_en/head_zh/body_en/body_zh: terms upgrade from a single mixed EN/ZH field to structured bilingual, edited via separate en/zh boxes and shown side-by-side; original head/body kept for search/slug/fallback' } },
  { n: 80, slug: 'wiki_backfill_bilingual', desc: { zh: '把 713 条 seed 词条的中英混排 head/body 自动拆分回填进 0079 的四个新列(首汉字切分,实测零误拆)', en: 'Backfill: auto-split the 713 seed terms’ mixed EN/ZH head/body into the four new columns from 0079 (split at first CJK char, zero mis-splits in testing)' } },
  { n: 81, slug: 'zbll_subgroup_direction_slugs', desc: { zh: 'ZBLL 子组 slug 数字制→方向制(U1→UR 等 40 组,取自子组内 ollcp 前缀方向),URL 从 /zbll/u1 变语义化的 /zbll/ur;旧数字 URL 靠 client 别名表兼容。CASE 幂等,已迁移的行走 ELSE 原样', en: 'ZBLL subgroup slugs go numeric→directional (U1→UR etc., 40 groups, from each subgroup’s ollcp direction prefix), so URLs become semantic (/zbll/u1 → /zbll/ur); old numeric URLs kept working via a client alias table. Idempotent CASE — already-migrated rows fall through ELSE' } },
  { n: 82, slug: 'wso_whole_solve_index', desc: { zh: 'wca_scramble_optimal 加 rnd 随机序列 + (event_id, htm, rnd) 索引:/timer 真题难度筛新增「整体」方法(整解最优 HTM),谓词落 htm 而非 steps[] 槽位,飞镖采样复用同款索引', en: 'wca_scramble_optimal gains a rnd sampling column + (event_id, htm, rnd) index: the /timer difficulty filter adds a whole-solve method (optimal HTM), predicating on htm instead of a steps[] slot and reusing the same dart-sampling index' } },
  { n: 83, slug: 'wca_scrambles_length_index', desc: { zh: 'wca_scrambles 加「打乱招式数」表达式索引(3x3 族 partial):/timer 真题难度筛新增「打乱」方法,按原始打乱长度取题;长度不落列(避免重写全表),查询谓词与索引同形', en: 'wca_scrambles gains an expression index on scramble move count (partial, 3x3 family): the /timer difficulty filter adds a length method drawing scrambles by raw length; length is not materialized as a column (avoids a full table rewrite) — the query predicate mirrors the index expression' } },
  { n: 84, slug: 'contributor_contributions', desc: { zh: 'contributors 加 contributions JSONB 明细列 [{ zh, en, date? }]:/support 贡献者卡片除了贡献次数,还能展开看每次贡献的具体内容;与 score 解耦(明细可空,+1 不必带文字)', en: 'contributors gains a contributions JSONB column [{ zh, en, date? }]: /support contributor cards can expand to show the content of each contribution, not just the count — decoupled from score (details are optional, a +1 need not carry text)' } },
  { n: 85, slug: 'recons_visibility', desc: { zh: 'recons 加 visibility 三态列(public / unlisted / private):YouTube 风格可见性——公开列出 / 不公开列出(仅直链)/ 私享(仅本人),列表过滤 + 详情鉴权在 routes/recon.ts', en: 'recons gains a three-state visibility column (public / unlisted / private): YouTube-style sharing — listed, unlisted (link-only), or private (owner-only); list filtering + detail auth live in routes/recon.ts' } },
  { n: 86, slug: 'battle_rooms', desc: { zh: '新表 battle_rooms:/timer 联机对战房间(多设备,各自设备计时,同一条打乱)—— 房间持有当前轮打乱 + 玩家实时状态(jsonb)+ 每轮成绩 + 累计胜场,1s 轮询 + 单行 jsonb 原子合并,开下一轮 CAS 结算胜者', en: 'New battle_rooms table: /timer online battle rooms (multi-device, everyone times on their own device with the same scramble) — the room holds the current scramble + live player status (jsonb) + per-round results + win tallies; 1s polling with single-row atomic jsonb merges, next-round CAS settles the winner' } },
  { n: 87, slug: 'page_notice_icon', desc: { zh: 'page_notices 增加可选图标键，空值继续按通知级别使用默认图标。', en: 'Add an optional icon key to page_notices while empty values continue to use the level default.' } },
  { n: 87, slug: 'page_notice_icon_color', desc: { zh: 'page_notices 加可选 icon + color 两列(空=按 level 回退):每页顶部通知条不再永远蓝色圆圈 i,预设与图标/色板选择器让每条通知带自己的语义图标与横幅颜色', en: 'page_notices gains optional icon + color columns (empty = fall back to the level defaults): the per-page notice bar is no longer always a blue circle-i — presets plus icon/color pickers let each notice carry its own semantic icon and banner color' } },
  { n: 88, slug: 'battle_rooms_admin', desc: { zh: 'battle_rooms 加 admin / sync_start / start_at 三列:联机对战有了房主(建房者首任,可转让、可踢人,离场自动由最早加入者接任)+ 房设「同时开始计时」——全员点准备后服务端落 start_at,各端按时钟偏移换算到本机同一时刻起表', en: 'battle_rooms gains admin / sync_start / start_at: online battles now have a host (the creator; transferable, can kick, and the earliest joiner takes over if they leave) plus a “synchronized start” room setting — once everyone taps ready the server stamps start_at and every device converts it through its clock offset to start at the same instant' } },
  { n: 89, slug: 'alg_case_srs', desc: { zh: '新表 alg_case_srs + alg_srs_daily:公式记忆(间隔重复)——per-case 到期时刻 / 间隔 / 难度因子 / 遗忘次数 / 最近 12 次评分,外加每日复习量日志(热力图与连续天数)。与手动标记(0076)分表:标记是人的判断,调度是算出来的状态,互不覆盖', en: 'New alg_case_srs + alg_srs_daily tables: spaced repetition for algs — per-case due/interval/ease/lapses/last-12-grades, plus a daily review log (heatmap and streak). Deliberately separate from the manual marks of 0076: marks are the user’s judgement, the schedule is computed state, and neither should clobber the other' } },
  { n: 90, slug: 'alg_3bld_comm', desc: { zh: '3BLD 换位子字典入库:两套 3x3 set(comm-corner 378 + comm-edge 440,共 818 条)从 client 里的静态 JSON 迁进 alg_sets / alg_cases —— 进了库 /alg/3bld/comm 才吃得上 admin 三件套(编辑 / 校验 / 拖拽换序)。顺带修掉上游 4 条打错一个 token 的公式(CG / DC / XF / XQ,原文照录在迁移头注),它们本来会扰动另一个 orbit', en: 'The 3BLD commutator dictionary moves into the DB: two 3x3 sets (comm-corner 378 + comm-edge 440, 818 entries) migrate from static JSON in the client into alg_sets / alg_cases — only in the DB can /alg/3bld/comm get the admin trio (edit / validate / drag-reorder). Also fixes 4 upstream algs with a single mistyped token (CG / DC / XF / XQ, originals recorded in the migration header); each of them disturbed the other orbit' } },
  { n: 91, slug: 'pattern_examples', desc: { zh: '新表 pattern_examples:/scramble/pattern/search 的「示例」按钮从 page.tsx 里的硬编码常量搬进库 —— 管理员在图案编辑器里摆好一个图案就能存成示例,并直接改名 / 删 / 排序,不用再发一次版。存的 q 就是页面 ?q= 那串可分享编码(45 位色类 + 5 个面分配掩码),连 continuous 一起存,因为同一图案开不开「连续」结果集不同;迁移自带原来那 4 个(棋盘 / 六点 / 十字 / 条纹)当种子', en: 'New pattern_examples table: the example buttons on /scramble/pattern/search move out of a hardcoded constant in page.tsx and into the DB — an admin lays out a pattern in the editor, saves it as an example, and can rename / delete / reorder it without shipping a release. The stored q is exactly the shareable ?q= encoding the page already uses (45 class digits + 5 face masks), and continuous rides along because the same pattern yields a different result set with it on; the migration seeds the original four (checkerboard / six spots / crosses / stripes)' } },
  { n: 92, slug: 'alg_case_mirror', desc: { zh: 'alg_cases 加 mirror_case_id:指向「把这个 case 左右镜过去、再把最后一槽转回 FR」得到的那个 case。互指,自镜像指自己。建链判据是状态指纹不是名字 —— 实测 f2l 的 ± 命名与状态判据 38/38 全对,zbls 只有 32/296 对得上。计划脚本 scripts/mirror-link-plan.mts 只算不写', en: 'alg_cases gains mirror_case_id: it points at the case you get by mirroring this one left-right and turning the last slot back to FR. The link is mutual; a self-mirror points at itself. Pairing is decided by state fingerprint, never by name — measured, f2l’s ± naming agrees 38/38 while zbls agrees only 32/296. The planning script scripts/mirror-link-plan.mts computes and writes nothing' } },
  { n: 93, slug: 'drop_paused_mark', desc: { zh: '退役 alg_case_marks 的「搁置」状态:勾选与否本身就是「练不练这个 case」的开关,再来一套搁置只是第二条互相打架的路径。存量只有状态的整行删掉(回到「未学」),带星标的留行清状态,updated_at 推到现在好让老设备本地那份在 LWW 里输掉;CHECK 收窄成 learning/mastered', en: 'Retire the paused status on alg_case_marks: whether a case is selected already decides whether you drill it, and a second, competing switch only fought with it. Existing rows carrying only that status are deleted (back to unseen), starred ones keep the row and lose the status, and updated_at is bumped so a stale device loses the last-write-wins race; the CHECK narrows to learning/mastered' } },
  { n: 94, slug: 'lsll_cases', desc: { zh: '新表 lsll_cases:LSLL 那 148,384 个 case 的整方 HTM 最优解落库,case 页那块「待批量求解管道回填」终于有东西可显示。数据不进 migration —— 本地 solver/lsll 用 cubeopt/h48 跑完,export_cases.mjs 出 CSV,update_lsll.mts 按 sha1 行清单增量灌。关键是 exhaustive 这一列诚实:h48 的 wasm 吐不出全部最优解(它那个第三参数是「同时解几条」,不是解数上限),所以阶段 1 每个 case 只有一条最优解,qtm 是这一条的 qtm 而不是并列里最小的,前端照实说', en: 'New lsll_cases table: whole-cube HTM-optimal solutions for all 148,384 LSLL cases, so the case page’s “pending the batch pipeline” placeholder finally has something to show. The rows never ride in a migration — the local solver/lsll run (cubeopt/h48) produces them, export_cases.mjs writes a CSV, and update_lsll.mts loads only the lines whose sha1 changed. The load-bearing column is exhaustive: the h48 wasm cannot enumerate every optimal solution (its third argument is “how many at once”, not a solution cap), so stage 1 stores one solution per case and qtm is that solution’s, not the minimum across ties — and the page says so' } },
  { n: 95, slug: 'sim_masks', desc: { zh: '新表 sim_masks:/sim 阶段遮罩下拉的管理员覆盖层。清单本体仍是代码资产(引擎的坐标谓词 + visualcube 位串,单一源),表里只存差异 —— 改双语名字、组内顺序、藏起不想露的条目;删掉一行就等于该条恢复代码默认,所以不需要种子数据。另一类行是自建遮罩:管理员在 /sim 点选贴纸,存成一条带名字的遮罩(sids/pick/rest 就是 ?stickeringMask= 那套可分享编码),下拉里单独一组、URL 走 ?stickering=preset:…', en: 'New sim_masks table: an admin override layer over the /sim stage-mask select. The list itself stays a code asset (the engine’s coordinate predicates plus visualcube bit strings — one source), and the table stores only the differences: bilingual labels, order within a group, and which entries to hide. Deleting a row restores that entry’s code default, which is why no seed data is needed. The other kind of row is an admin-built mask: pick stickers in /sim and save them under a name (sids/pick/rest are the same shareable encoding as ?stickeringMask=), shown in its own optgroup and addressed by ?stickering=preset:…' } },
  { n: 96, slug: 'alg_set_progress', desc: { zh: '新表 alg_set_progress:训练器的「过遍」进度,每用户每 set 一行。alg_case_marks 与 alg_case_srs 都是一 case 一行 —— 1LLL 3915 个怎么存都行,LSLL 149,188 个练满就是 29.8 万行、~52 MB 一个人,而两条路由都卡每用户 20,000 条,按每天一轮 302 个算第 66 天就撞墙,撞了还只在 console 里 warn。但「这一轮 302 个我过完了」一整轮只要一个数:记在这里之后,那一轮里没有手动标记的记忆排期就可以折叠掉(POST /v1/alg/sweep/:p/:s/fold),存量掉到几千行。手动标过的永远不折 —— 那是用户自己的判断。folded_at 是多设备收敛的关键:折叠真删行,另一台设备本地还留着那批,不记这个时刻它下次合并就把它们原样传回去', en: 'New alg_set_progress table: the trainer’s sweep progress, one row per user per set. alg_case_marks and alg_case_srs are both one row per case — fine for 1LLL’s 3915, but LSLL’s 149,188 means 298k rows and ~52 MB for a single user, and both routes cap a user at 20,000 rows, so a round-a-day (302 cases) practice plan hits the wall on day 66 — silently, with only a console warning. Yet “I finished this round of 302” needs one number for the whole round: once it lives here, that round’s unmarked schedules can be folded away (POST /v1/alg/sweep/:p/:s/fold), cutting the footprint to a few thousand rows. Anything the user marked by hand is never folded — that is their own judgement. folded_at is what makes multi-device converge: folding really deletes rows, and without that timestamp the other device would just re-upload its stale copies on the next merge' } },
  { n: 97, slug: 'reset_lsll_progress', desc: { zh: '清空 LSLL 的 per-case 进度(alg_case_marks + alg_case_srs 里 3x3/lsll 那批)。训练器从这天起在一条两步路线的 ≤4 个 mid-AUF 变体里挑整方最优最短的那个出题 —— 同一条路线换了 canonical key,旧的标记 / 记忆全指向不再出题的 case,既迁不过去也没意义。本机那半由 client 的一次性重置删,且必须先于任何一次云端合并跑,否则本地那份会在 LWW 里原样飞回来。alg_set_progress 不动:「过遍」按 scope 计数,302 条路线本身一条没变', en: 'Wipe LSLL’s per-case progress (the 3x3/lsll rows in alg_case_marks and alg_case_srs). From this day the trainer drills, out of a two-look route’s ≤4 mid-AUF variants, the one whose whole-cube optimum is shortest — the route is the same but its canonical key is not, so every old mark and schedule points at a case that is no longer served, with nothing to migrate them to. The local half is cleared by a one-time reset in the client, which must run before any cloud merge or that copy would sail straight back up under last-write-wins. alg_set_progress is untouched: sweeps count scopes, and not one of the 302 routes changed' } },
  { n: 98, slug: 'wca_person_results', desc: { zh: '新表 wca_person_results:选手页那一整页数据从此出自本站库,不再由浏览器直连 WCA 官网。原来首屏三个源(资料 / 成绩 / 比赛)都是浏览器直接打官网,官网从国内不通时整页就卡在「加载中…」。为什么不复用已有的 wca_results_flat:那张表是排行榜口径,只写有效成绩、单次与平均拆成两行、且没有轮次名次 —— 而选手页恰好要它扔掉的那部分。实测一位选手官方 736 条成绩里有 7 条是整轮 DNF(3 条盲拧),flat 里一条都没有,连带 15 个尝试槽;名次则关系到里程碑的首金 / 首银和成绩表按名次排序。负值也绝不能塞回 flat:全站排行榜都是按成绩升序取,-1 会排到世界第一。所以另开一张「一条成绩一行」的表,flat 一个字节不动,灌数据复用同一套 per-comp 指纹增量。顺带给 wca_competitions 补 city 与 iso2,「点亮城市」和国旗也就不必再问官网', en: 'New wca_person_results table: the person page now gets its whole dataset from our own database instead of the browser calling the WCA site directly. All three first-paint sources (profile / results / competitions) used to be direct browser calls, so when that site is unreachable the page just sat at “Loading…”. Why not reuse the existing wca_results_flat: that table is built for leaderboards — valid results only, single and average split across two rows, no round position — and the person page needs precisely what it throws away. Measured on one competitor, 7 of 736 official results are whole-round DNFs (3 of them blindfolded), none of which exist in flat, taking 15 attempt slots with them; and position drives the first-gold / first-silver milestones and sorting the results table. Negatives can never go back into flat either: every leaderboard on the site reads results in ascending order, so a -1 would rank first in the world. Hence a separate one-row-per-result table, with flat untouched, loaded through the same per-competition fingerprint delta. wca_competitions also gains city and iso2, so lit-up cities and flags stop needing the upstream site as well' } },
  { n: 99, slug: 'calendar', desc: { zh: '新表 calendars / calendar_events / calendar_shares / calendar_guests / calendar_reminder_log:/calendar 个人日历。事件存的是「主事件 + RRULE」而不是展开后的每一次 —— 一条「每周三」没有终点,落地展开就是无限行,而且改一次规则要回改上万行;「只改这一次」另存一条 series_id 覆盖行,主事件把那一次记进 exdates。时刻用绝对毫秒 + 事件自己的 IANA 时区两列,不用 TIMESTAMPTZ:重复必须按墙上钟点推进(每周三 9:00 换季后仍是本地 9:00),写入时把时区折算掉就再也还原不出这条规则。对外展示是一人一行的 token + 档位,busy 档由服务端 redactBusy 抹掉标题 / 说明 / 地点 / 参与者,不指望前端不渲染。提醒扫描每分钟跑一次,靠 calendar_reminder_log 的主键抢占去重', en: 'New calendars / calendar_events / calendar_shares / calendar_guests / calendar_reminder_log tables for the /calendar personal calendar. Events are stored as “master + RRULE”, never as expanded occurrences — a weekly series has no end, so materialising it means unbounded rows, and one rule edit would have to rewrite thousands of them; “this event only” writes a separate override row via series_id while the master records that occurrence in exdates. Times are absolute milliseconds plus the event’s own IANA zone rather than TIMESTAMPTZ: recurrence advances by wall clock (a Wednesday 9:00 meeting is still local 9:00 after a DST change), and folding the zone away at write time would destroy the rule. Sharing is one token+level row per person, with the busy level redacted server-side (redactBusy strips title, notes, location and guests) instead of trusting the front end to skip them. The reminder sweep runs every minute and dedupes by racing an insert into calendar_reminder_log' } },
  { n: 100, slug: 'quiz_questions', desc: { zh: '新表 quiz_questions / quiz_question_reports:/quiz 允许登录用户自己出题并给答案。上线策略是「直接上线 + 举报」而不是先审后发 —— 一道题只有被答到才谈得上对错,压在审核队列里没人答,反而是举报把真正的错题挑出来最快,所以 status 只有 published / hidden 两态,下架时带理由并通知作者。语言列成对(q_zh/q_en、answer_zh/answer_en……)且允许一侧为空串:强制双语会劝退大半中文用户,而空的一侧在答题页回落到已有那侧并标注「仅中文 / English only」,管理员之后补译。校验不写成 DB 的 CHECK 而是放在 @cuberoot/shared/quiz,与出题表单同一份实现 —— 内置题库那条红线(参考答案自己得能被 accept 判对)社区题一样要过,而错误码要能翻成人话给用户看', en: 'New quiz_questions / quiz_question_reports tables: /quiz now lets signed-in members write their own questions and answers. They go live immediately and are policed by reports rather than pre-moderation — a question is only proved right or wrong by being answered, and one sitting in a queue is answered by nobody, so status has just two states, published and hidden, with a reason attached and the author notified on takedown. Language columns come in pairs (q_zh/q_en, answer_zh/answer_en, …) and either side may be empty: demanding both would turn away most Chinese-speaking contributors, while an empty side falls back to the written one at play time with a “Chinese only / English only” note for an admin to translate later. Validation lives in @cuberoot/shared/quiz rather than in DB CHECKs, shared verbatim with the authoring form — community questions must clear the same red line as the built-in bank (your own reference answer has to be accepted by your own keywords), and the error codes have to be translatable into something a person can read' } },
  { n: 101, slug: 'calendar_imports', desc: { zh: '新表 calendar_imports + calendar_events / calendars 各加一列 import_id:让一次 .ics / .zip 导入可以整批撤销。一次导入跨很多请求(每个日历一批、每批最多 500 条),所以批次先建出来、id 带在后续每个请求上,而不是事后按时间戳猜哪些是一起进来的 —— 猜的话用户在导入前后手建的日程会被误伤。撤销删事件,再删这次导入新建**且此刻仍然空着**的日历:人家后来往里写过东西就该留着,撤销导入不是清空日历。批次行本身不删,只记 undone_at,这样界面能说「这次已撤销」而不是记录凭空消失', en: 'New calendar_imports table plus an import_id column on calendar_events and calendars, so a whole .ics / .zip import can be undone in one go. An import spans many requests (one batch per calendar, up to 500 events each), so the batch is opened first and its id rides along on every later request rather than being inferred from timestamps afterwards — inferring it would sweep up anything the user typed in around the import. Undo deletes the events, then deletes only those calendars the import created **and** that are still empty: if someone has since written into one, it stays, because undoing an import is not emptying a calendar. The batch row itself is kept with undone_at set, so the UI can say “this one was undone” instead of the record vanishing' } },
  { n: 102, slug: 'fix_1lll_meta_assignment', desc: { zh: '数据修正,不动结构:8 张 1LLL case 的 meta 挂错了行。phase0 的 row→case 是状态轨道 join,但有 7 行一条对的公式都没有,只能靠组内消去 + CP 约束 + 多数派投票落位,这 8 张落错 —— 表现为 12 张 case 页顶上的「逆」「镜像」缩略图指错人,外加这 8 张的 OLLCP 名 / 角换 / 最优步数 / 出现概率全是别人的。搬 meta 时 gen 保留原值(它是本 case 首条公式的转动集合,跟着 case 不跟着行),每条打乱按新态重过一遍轨道判据,验不过的直接剔除。改完 Mirror / Inv / IM 三列在状态判据下残差为零,CP 标签在每个(朝向类, 角置换类)里唯一', en: 'Data correction, no schema change: eight 1LLL cases carried another row’s meta. The phase0 row→case mapping is a state-orbit join, but seven rows have no correct algorithm at all, so they could only be placed by within-group elimination, CP constraints and majority vote — and these eight landed wrong. The symptom was twelve case pages whose «inverse» and «mirror» thumbnails pointed at the wrong case, plus OLLCP name, corner permutation, optimal move count and probability all belonging to someone else on these eight. Moving the meta keeps gen at its original value (it describes the case’s first algorithm’s move set, so it follows the case rather than the row), and every scramble is re-checked against the new state, with the ones that fail dropped. Afterwards the Mirror / Inv / IM columns have zero residual under the state predicate and the CP label is unique within each (orientation class, corner-permutation class)' } },
  { n: 103, slug: 'one_phone_per_account', desc: { zh: '偏唯一索引 uq_auth_identity_one_phone:一个账号只能绑一个手机号。0078 给邮箱建过同形状的索引,当时特意留了「手机保持可多绑」—— 现在改口径,因为病症一模一样:账号面板会同时出现「手机 +86… 解绑」和「手机 绑定」两行,看着像重复渲染。索引必须带 WHERE provider = \'phone\',不带就退化成「每人至多一条身份」,邮箱 / WCA / 三方全绑不上。它也是这条规矩唯一的真保证:应用层的先行检查读完再写,并发两次绑定会双双通过,晚到的那条只能由索引在事务里拒掉。配套的出口是原地 UPDATE 的换绑(replaceCredentialIdentity):唯一凭据不许解绑,少了这个口子,只有手机号的账号就永远换不了号', en: 'Partial unique index uq_auth_identity_one_phone: one phone number per account. 0078 built the same shape for email and explicitly left phones multi-bindable — that changes here, because the symptom is identical: the account panel shows both a “Phone +86… Unlink” row and a “Phone Link” row, which reads as a double render. The WHERE provider = \'phone\' clause is not optional; without it the index degrades into “at most one identity per person” and email, WCA and social logins all become unbindable. It is also the only real guarantee behind the rule: the application-level pre-check reads before it writes, so two concurrent binds both pass it and only the index can reject the later one inside its transaction. The matching escape hatch is an in-place UPDATE (replaceCredentialIdentity) — your only login method cannot be unlinked, so without it an account holding just a phone number could never change that number' } },
  { n: 104, slug: 'best_2x2_algs', desc: { zh: '数据迁移:把 Best 2x2 Algs 的 17 张公式表并入二阶公式库。保留 CLL、EG、Ortega PBL 的原名称和用户进度键,新增 LEG-1、TCLL±、LS-1 至 LS-9、TEG2+;斜杠分支全部展开,每条公式经站内二阶状态模型对齐验证,17 条不能解本格的来源分支留在移植记录中而不进入训练器。', en: 'Data migration: merge all 17 Best 2x2 Algs sheets into the 2x2 library. Existing CLL, EG and Ortega PBL names and progress keys stay intact; LEG-1, TCLL±, LS-1 through LS-9 and TEG2+ are added. Slash branches are fully expanded and every formula is aligned and checked with the site’s 2x2 state model; 17 source branches that do not solve their listed case remain in the port log instead of entering the trainer.' } },
  { n: 105, slug: 'recon_ground_truth', desc: { zh: '新表 recon_ground_truth_cases:把复盘测试样本从工作簿迁到管理员管理器。候选范围由服务端固定为颜瑞民发布的标准三阶，只有文字解法与 replay 都完整复原、且人工确认的记录才进入确定性导出；来源快照用于提示复盘后来被编辑。', en: 'New recon_ground_truth_cases table: moves reconstruction regression cases from a workbook into an admin manager. The server fixes the candidate scope to standard 3x3 reconstructions published by Ruimin Yan; only manually confirmed rows whose source text and replay both solve completely enter the deterministic export, while source snapshots flag later edits.' } },
  { n: 106, slug: 'recon_ground_truth_candidates', desc: { zh: '新表 recon_ground_truth_candidate_checks:持久化候选复盘的元数据与真实魔方状态校验。DNF、DNS、Fail、成绩为空、打乱异常、解法缺失或不能完整复原的记录不进候选池；来源改动时自动重算。', en: 'New recon_ground_truth_candidate_checks table: persists metadata and real cube-state validation for candidate reconstructions. DNF, DNS, Fail, missing results, invalid scrambles, missing solutions, and solutions that do not fully solve are excluded; changed sources are recalculated automatically.' } },
  { n: 107, slug: 'sq1_cubingapp_csp', desc: { zh: '数据迁移：用 CubingApp 补齐 SQ1 CS 的 1 个缺失情况、修正 1 条左右重复公式并补 5 条备用公式；新增 CSP 全部 179 个情况、203 条公式。', en: 'Data migration: complete SQ1 CS from CubingApp with its one missing case, correct one duplicated left/right algorithm and add five alternatives; add all 179 CSP cases and 203 algorithms.' } },
  { n: 108, slug: 'sq1_cubingapp_stages', desc: { zh: '数据迁移：补齐 SQ1 CP、EO、EP 的 CubingApp 分类与缺项，保留本站已有情况 ID、名称和备用公式；新增 OBL 全部 185 个情况与 185 条公式。', en: 'Data migration: supplement SQ1 CP, EO and EP with CubingApp taxonomy and missing entries while preserving existing case ids, names and alternative algorithms; add all 185 OBL cases and 185 algorithms.' } },
  { n: 109, slug: 'cubingapp_beginner_ll', desc: { zh: '数据迁移：新增 CubingApp 的 2 步 OLL（9 个情况 / 9 条公式）和 2 步 PLL（6 个情况 / 10 条公式）；逐情况补入 4×4 PLL Parity 缺少的 17 条公式，原有 22 个情况、40 条公式和用户进度不覆盖。', en: 'Data migration: add CubingApp’s 2 Look OLL (9 cases / 9 algorithms) and 2 Look PLL (6 cases / 10 algorithms); merge the 17 missing 4×4 PLL Parity formulas case by case while preserving all 22 existing cases, 40 existing alternatives and user progress.' } },
  { n: 110, slug: 'cubingapp_roux_pyraminx', desc: { zh: '数据迁移：新增 2 步 CMLL（9 / 9）、经状态审计的单手 CMLL（42 / 99）与 LSE EOLR（46 / 48），逐状态补齐本站 CMLL 和 LSE EO；Pyraminx 末层的 5 条上游公式已包含于现有 L3E，并把 L4E 缺少的 12 个情况和 15 条公式并入原集合。', en: 'Data migration: add 2 Look CMLL (9/9), state-audited OH CMLL (42/99), and LSE EOLR (46/48), then merge state-audited CMLL and LSE EO gaps; all five upstream Pyraminx Last Layer formulas already exist in L3E, and 12 missing L4E cases plus 15 formulas are merged into the existing set.' } },
  { n: 111, slug: 'wca_kinch', desc: { zh: '新表 wca_kinch：统计管道按同一份共享公式预计算每位活跃选手的世界 / 大洲 / 国家 Kinch 综合分；逐项明细继续复用现有 PB 与当前纪录表。', en: 'New wca_kinch table: the stats pipeline precomputes every active person’s world, continental and national Kinch totals with the shared formula; per-event detail continues to reuse the existing PB and current-record tables.' } },
  { n: 112, slug: 'recons_unsolved_reason', desc: { zh: 'recons 加 unsolved_reason：服务端执行真实魔方状态校验；完整复原直接提交，未复原必须由提交者说明有意保留不完整复盘的原因。', en: 'recons gains unsolved_reason: the API evaluates the real puzzle end state; solved reconstructions submit normally, while incomplete ones require the submitter to explain why they are intentionally preserved.' } },
  { n: 113, slug: 'recons_completion_status', desc: { zh: 'recons 加 completion_status：全库复盘按项目审计终态，持久化已还原、未还原、记号无效和无法校验四种状态，供列表与详情页标记。', en: 'recons gains completion_status: audit every reconstruction by puzzle and persist solved, unsolved, invalid, or unchecked for list and detail markers.' } },
  { n: 114, slug: 'wca_teachers', desc: { zh: '新表 wca_teachers：每位选手每个项目可有不同老师；有效会员只能登记自己，管理员可指定或替换任意老师。', en: 'New wca_teachers table: each cuber may have a different teacher per event; active members may only register themselves, while admins may assign or replace any teacher.' } },
  { n: 115, slug: 'keep_sexy_in_english', desc: { zh: '数据修正：公式备注与 Wiki 术语中的 sexy 统一保留英文，不再翻译。', en: 'Data correction: keep sexy in English in algorithm notes and Wiki terminology instead of translating it.' } },
  { n: 116, slug: 'psf2l', desc: { zh: '数据迁移：把 PSF2L.docx 的 33 个伪槽情况与公式加入三阶公式库；每条 setup 由公式严格取逆并经三阶状态模型验证。', en: 'Data migration: add all 33 Pseudoslotting cases and algorithms from PSF2L.docx to the 3x3 library; every setup is the exact inverse of its algorithm and is verified with the 3x3 state model.' } },
  { n: 117, slug: 'psf2l_f2l_names', desc: { zh: '数据修正：伪槽情况改用首选解去掉首尾 D 层转动后所对应的 F2L 情况名，例如 PSF2L 01 改为 A+。', en: 'Data correction: name each Pseudoslotting case after the F2L case matched by its primary algorithm with the outer D turns removed, for example PSF2L 01 becomes A+.' } },
  { n: 118, slug: 'update_wrap_up_prompt_for_codex', desc: { zh: '数据修正：收尾审查提示词改用当前的 AGENTS.md、skill、memory 与 hook 交接约定。', en: 'Data correction: update the wrap-up prompt to use the current AGENTS.md, skill, memory, and hook handoff conventions.' } },
  { n: 119, slug: 'fix_zbls_mirror_auf', desc: { zh: '数据修正：为 3 个自镜像 ZBLS 的自动镜像公式补齐目标视角所需的起手 U 层调整。', en: 'Data correction: add the starting U-layer alignment required by three auto-mirrored self-symmetric ZBLS algorithms.' } },
  { n: 120, slug: 'drop_alg_mark_starred', desc: { zh: '退役公式训练器星标：删除纯星标记录，收紧 status 为非空，并移除 starred 列。', en: 'Retire alg-trainer stars: delete star-only rows, require a status, and remove the starred column.' } },
  { n: 121, slug: 'lowcubes_fto_megaminx', desc: { zh: '数据迁移：导入 LowCubes / Raul Low 的 216 个 FTO L3T 情况与 151 个 Megaminx Full PLL 情况，setup 按上游记号规则严格取逆。', en: 'Data migration: import 216 LowCubes / Raul Low FTO L3T cases and 151 Megaminx Full PLL cases, with each setup exactly inverted under the upstream notation rules.' } },
  { n: 122, slug: 'collaborative_documents', desc: { zh: '新增通用实时协作文档与成员权限表，正文以 Yjs 状态持久化。', en: 'Add general real-time collaborative documents and member roles, persisting body content as Yjs state.' } },
  { n: 123, slug: 'collaborative_resource_kinds', desc: { zh: '协作资源增加 document / spreadsheet 类型，在同一权限与 Yjs 实时同步底座上支持在线表格。', en: 'Add document / spreadsheet resource kinds so online spreadsheets share the existing permissions and Yjs real-time foundation.' } },
  { n: 124, slug: 'document_subscriptions', desc: { zh: '为协作文档与表格增加按用户保存的修改订阅、最后查看时间与通知节流。', en: 'Add per-user change subscriptions, last-seen timestamps, and throttled notifications for collaborative documents and spreadsheets.' } },
  { n: 125, slug: 'drop_traffic_analytics', desc: { zh: '退役自建流量统计并删除 pageviews 与 traffic_daily。', en: 'Retire self-hosted traffic analytics and drop pageviews and traffic_daily.' } },
  { n: 126, slug: 'teacher_directory', desc: { zh: '新增魔方老师与培训机构目录,预置颜瑞民老师资料,支持作者自主管理与管理员管理。', en: 'Add the cube teacher and training-school directory, seed Ruimin Yan’s profile, and support owner and admin management.' } },
  { n: 127, slug: 'teaching_advanced_lessons', desc: { zh: '新增 CFOP 后续课程表,预置 48 节三阶和 10 节二阶双语课程,由管理员增删改与排序。', en: 'Add the post-CFOP lesson table, seed 48 bilingual 3×3 lessons and 10 bilingual 2×2 lessons, and provide administrator CRUD and ordering.' } },
  { n: 128, slug: 'teacher_directory_visibility', desc: { zh: '老师与机构资料新增公开开关，作者可隐藏自己的资料；颜瑞民资料先设为仅本人可见。', en: 'Add owner-controlled visibility to teacher and school profiles, initially hiding Ruimin Yan’s entry from the public directory.' } },
  { n: 129, slug: 'alg_chain_orders', desc: { zh: '新增公式集连拧顺序表，登录用户可按公式集和子集跨设备保存自定义顺序。', en: 'Add per-set and per-subset time-attack orders so signed-in users can keep custom orders across devices.' } },
  { n: 130, slug: 'teacher_directory_contacts', desc: { zh: '老师与机构资料增加按平台存储的多种公开联系方式，并保留原有联系方式。', en: 'Add platform-specific public contact methods to teacher and school profiles while preserving existing contact data.' } },
  { n: 131, slug: 'alg_preferred_algs', desc: { zh: '新增公式记忆主公式偏好表，登录用户可跨设备同步每个 case 的主公式。', en: 'Add primary algorithm preferences so signed-in users can sync one primary algorithm per case across devices.' } },
  { n: 132, slug: 'alg_top_layer_no_leading_y', desc: { zh: '修正顶层公式开头的 y 转体，并由数据库阻止标准公式与用户投稿再次写入此类数据。', en: 'Rewrite leading y rotations in last-layer algorithms and prevent canonical or community data from reintroducing them.' } },
  { n: 133, slug: 'teaching_trial_lesson_overrides', desc: { zh: '新增试听课中文覆盖表，管理员可在课程页直接维护标题、目标、时长、拍摄清单与完整口播。', en: 'Add Chinese overrides for trial lessons so administrators can edit titles, goals, durations, shot lists, and full narration directly on the course page.' } },
  { n: 134, slug: 'teaching_trial_english_sync', desc: { zh: '为试听课覆盖表增加英文内容与待同步状态，支持 AI 在中文修改后按需翻译回写。', en: 'Add English content and a stale flag to trial lesson overrides so AI can translate and write back Chinese edits on demand.' } },
  { n: 135, slug: 'alg_3x3_lowercase_wide', desc: { zh: '把三阶公式的 Rw 等宽层记号统一为 r 等小写写法，并在数据库写入时自动规范化。', en: 'Normalize 3×3 wide moves such as Rw to lowercase notation such as r, including automatic normalization on database writes.' } },
  { n: 136, slug: 'alg_f2l_setup_required', desc: { zh: '要求 F2L 与非标 F2L case 保存非空且可解析的打乱，避免缩略图退回不完整的五面投影。', en: 'Require F2L and Advanced F2L cases to store a non-empty, parseable setup so thumbnails never fall back to incomplete five-face projections.' } },
  { n: 137, slug: 'sq1_cs_squanmate_alignment', desc: { zh: '把 SQ1 形状复原的 170 个 case 全量对齐 Squanmate，并迁移受影响的训练状态与公式偏好键。', en: 'Align all 170 SQ1 Cube Shape cases with Squanmate and migrate affected trainer-state and algorithm-preference keys.' } },
  { n: 138, slug: 'recon_generic_scramble', desc: { zh: '复盘增加普通打乱字段，用于既非 WCA 真实打乱也非最优打乱的输入。', en: 'Add a generic reconstruction scramble field for input that is neither a WCA real scramble nor an optimal scramble.' } },
  { n: 139, slug: 'auth_web_session_tickets', desc: { zh: '新增短时单次票据表，让小程序原生登录态安全衔接网站登录态；只保存 SHA-256，并在核销时原子删除。', en: 'Add short-lived single-use tickets to bridge Mini Program and website sessions safely; store only SHA-256 hashes and delete atomically on exchange.' } },
  { n: 140, slug: 'sq1_pbl', desc: { zh: '数据迁移：把 Daniel 的 967 个可执行 SQ1 PBL 情况导入标准公式库，并保留分类、推荐状态与来源助记。', en: 'Data migration: import Daniel’s 967 executable SQ1 PBL cases into the standard algorithm library, preserving categories, recommendation status, and source mnemonics.' } },
  { n: 141, slug: 'teacher_directory_images', desc: { zh: '老师与机构资料支持按顺序保存多张个人、机构与教学照片。', en: 'Let teacher and school profiles keep an ordered set of portrait, organization, and teaching photos.' } },
  { n: 142, slug: 'teaching_foundation', desc: { zh: '新增多租户教学底座：机构成员、学员、监护关系、追加式审计与幂等写入。', en: 'Add the multi-tenant teaching foundation: organization members, students, guardian links, append-only audit, and idempotent writes.' } },
  { n: 143, slug: 'teaching_platform_bridge', desc: { zh: '新增旧教学平台账号桥接与登录断言防重表，并允许账号注销时仅匿名化审计操作者。', en: 'Add the legacy teaching-platform account bridge and assertion replay guard, and allow only actor anonymization during account deletion.' } },
  { n: 144, slug: 'teaching_idempotency_rate_limit_index', desc: { zh: '为教学写入限流增加操作者、操作与创建时间的复合索引；过期清理由既有到期时间索引支持。', en: 'Add a composite actor, operation, and creation-time index for teaching mutation limits; expiry cleanup uses the existing expiration index.' } },
  { n: 145, slug: 'teaching_mutation_rate_limits', desc: { zh: '新增教学写入尝试限流表，使失败和回滚请求也进入原子计数窗口。', en: 'Add durable teaching mutation-attempt windows so rejected and rolled-back writes are still counted atomically.' } },
  { n: 146, slug: 'teaching_student_pagination_index', desc: { zh: '新增机构学员按姓名分页的匹配索引。', en: 'Add an index matching organization-wide student pagination by display name.' } },
  { n: 147, slug: 'teaching_packages_and_sessions', desc: { zh: '新增课包产品、学员课包与只追加课时账本，并以课堂、教师快照、考勤和只追加事件完成履约闭环。', en: 'Add package products, student-package snapshots, and an append-only credit ledger, then close the fulfilment loop with sessions, teacher snapshots, attendance, and append-only events.' } },
  { n: 148, slug: 'fix_teaching_owner_guard', desc: { zh: '修复机构 owner 延迟约束 trigger：按触发表安全读取 NEW/OLD，并锁定机构行以串行校验并发 owner 变更。', en: 'Fix the deferred organization-owner guard by safely branching before reading NEW or OLD and locking organization rows to serialize concurrent owner changes.' } },
  { n: 149, slug: 'teaching_campuses_groups_assignments', desc: { zh: '新增校区、班级、学员班级关系与老师负责范围；以复合租户外键、永久关系锁和有效期约束阻止跨租户引用与并发重叠。', en: 'Add campuses, groups, student memberships, and teacher scopes with composite tenant foreign keys, permanent relation locks, and effective-range guards against cross-tenant references and concurrent overlap.' } },
  { n: 150, slug: 'teaching_training_foundation', desc: { zh: '新增版本化训练模板、发布时任务目标、只追加证据与批改、可信来源每日汇总，以及哈希学员账号绑定邀请底座。', en: 'Add versioned training templates, publish-time assignment targets, append-only evidence and reviews, provenance-aware daily rollups, and hashed student account-binding invitations.' } },
  { n: 151, slug: 'wca_verified_display_names', desc: { zh: '把已绑定 WCA 的账号展示名回填为 WCA 官方姓名，统一实名展示。', en: 'Backfill WCA-linked account display names from verified WCA profiles.' } },
  { n: 152, slug: 'fold_recon_auf', desc: { zh: '把复盘中单独成行的 AUF 转动合并进上一条阶段公式，主解法与另解统一处理。', en: 'Fold standalone AUF moves into the preceding reconstruction stage for both primary and alternative solutions.' } },
  { n: 153, slug: 'oll_docx_import', desc: { zh: '按站长整理的 DOCX 重排 OLL 分类与情况，优先导入 269 条公式，并补齐 ETM、最优步数、打乱关系与状态镜像元数据。', en: 'Reorder OLL categories and cases from the owner-curated DOCX, prepend 269 algorithms, and add ETM, optimal-length, scramble-link, and state-mirror metadata.' } },
  { n: 154, slug: 'teaching_lesson_feedback', desc: { zh: '为已完课课堂增加按学员修订的只追加反馈历史、发布可见性与作者匿名化。', en: 'Add append-only per-student feedback revisions, publication visibility, and author anonymization for completed sessions.' } },
  { n: 155, slug: 'teaching_weekly_reports', desc: { zh: '新增按学员与周修订的教学周报，草稿可重算，发布后冻结聚合、总结、计划与可见性。', en: 'Add revisioned weekly teaching reports with recomputable drafts and immutable published aggregates, summaries, plans, and visibility.' } },
  { n: 156, slug: 'teaching_learner_portal', desc: { zh: '为监护关系增加账号绑定时间与哈希邀请，并建立按学员或监护身份读取已发布周报和课堂反馈的门户契约。', en: 'Add guardian account-link timestamps and hashed invitations, plus portal contracts for learners and guardians to read published weekly reports and lesson feedback.' } },
  { n: 157, slug: 'fix_fto_pair_formation_setups', desc: { zh: '修正 FTO Pair Formation 的阶段 setup，使公式结束于所有三元组已配对的 Top Layer 起始态，而不是整颗还原。', en: 'Correct FTO Pair Formation setups so algorithms finish at the all-triples-paired Top Layer starting state instead of a solved puzzle.' } },
  { n: 158, slug: 'teaching_conversations', desc: { zh: '新增家校沟通会话、连续消息序号、每账号单调已读游标，以及同事务去重的站内提醒。', en: 'Add family communication threads, continuous message sequences, per-account monotonic read cursors, and transactionally deduplicated inbox reminders.' } },
  { n: 159, slug: 'fix_fto_top_layer_setups', desc: { zh: '修正 FTO Top Layer 的阶段 setup，使公式结束于 Last Triangles 起始态，而不是整颗还原。', en: 'Correct FTO Top Layer setups so algorithms finish at the Last Triangles starting state instead of a solved puzzle.' } },
  { n: 160, slug: 'teacher_live_scripts', desc: { zh: '新增老师与培训机构名下的结构化直播话术，并迁移魔方根首次直播完整话术。', en: 'Add structured livestream scripts owned by teacher and school profiles, and migrate the complete first CubeRoot livestream script.' } },
  { n: 161, slug: 'expand_first_live_script', desc: { zh: '依据原直播字幕扩充魔方根首次直播中文整理稿，恢复个人经历、教学案例、直播幕后与未来规划。', en: 'Expand the first CubeRoot livestream script from its transcript, restoring personal history, teaching stories, behind-the-scenes details, and future plans.' } },
  { n: 162, slug: 'recon_video_uploads', desc: { zh: '新增会员复盘视频上传元数据，以归属、格式、大小和创建时间约束服务器文件。', en: 'Add member recon-video upload metadata, constraining server files by owner, format, size, and creation time.' } },
  { n: 163, slug: 'forum_videos', desc: { zh: '新增论坛短视频上传元数据；任意登录账号可上传，发布主题时原子绑定首帖，时长由服务端读取媒体容器并校验。', en: 'Add forum short-video upload metadata; any signed-in account may upload, thread creation atomically attaches it to the first post, and the server validates duration from the media container.' } },
  { n: 164, slug: 'teaching_credit_adjustments', desc: { zh: '强化课时账本：以课包父行串行化所有写入，约束退款来源与等额撤销，并禁止余额降至负数。', en: 'Harden the credit ledger by serializing every write on its package, constraining refund sources and exact reversals, and preventing negative balances.' } },
  { n: 165, slug: 'teaching_leave_makeups', desc: { zh: '新增可审计的请假与补课状态机：批准请假原子同步考勤，补课复用未来考勤且仅在到课完成时扣课，课堂取消会释放待履约补课。', en: 'Add auditable leave and makeup state machines: leave approval atomically synchronizes attendance, makeups reuse future attendance and consume only on attended completion, and session cancellation releases scheduled makeups.' } },
  { n: 166, slug: 'timer_boot_events', desc: { zh: '新增匿名计时器启动统计：按单次打开去重，只保留粗粒度运行环境分桶，并自动清理 90 天前数据。', en: 'Add anonymous timer startup telemetry deduplicated per opening, retaining only coarse runtime buckets and pruning data older than 90 days.' } },
  { n: 167, slug: 'platform_core', desc: { zh: '新增主站 Platform 的目录、学习、交易、内容、讲师、QR、隐私、审计、outbox 与幂等 PostgreSQL 底座；复用统一账号，不恢复旧 SQLite 双写。', en: 'Add the main-site Platform PostgreSQL foundation for catalog, learning, commerce, content, instructors, QR, privacy, audit, outbox, and idempotency on canonical accounts, without restoring legacy SQLite dual-write.' } },
  { n: 168, slug: 'platform_account_deletion', desc: { zh: '以账号删除触发器原子覆盖 Platform 的 48 张直接关联表：删除私有数据、擦除个人资料，并在 12 张只追加版本、账本和审计表中保留不可伪造的墓碑证据。', en: 'Atomically cover all 48 directly linked Platform tables from an account-delete trigger: purge private data, erase personal information, and retain unforgeable tombstoned evidence across 12 append-only revision, ledger, and audit tables.' } },
  { n: 169, slug: 'page_notice_placements', desc: { zh: 'page_notices 增加展示位、目标链接与生效时间窗，使同一路径可同时承载顶部运维通知和首页焦点新闻；并预置 WCA 4-pad 计时公告。', en: 'Add placement, target-link, and active-window fields to page_notices so one path can carry both a top operational notice and homepage featured news; seed the WCA 4-pad timing announcement.' } },
  { n: 170, slug: 'nav_sites_github', desc: { zh: 'nav_sites 增加 GitHub 链接', en: 'Add GitHub links to nav sites' } },
  { n: 171, slug: 'cube_pb', desc: { zh: '新增 CubePB 个人最好成绩主页、进步历史、公开分享设置与当前 PB 排行榜。', en: 'Add CubePB personal-best profiles, improvement history, public sharing settings, and current PB leaderboards.' } },
  { n: 172, slug: 'account_avatars', desc: { zh: '新增账号头像来源契约，支持 Clawd 预设、自有上传与 WCA 官方头像自动刷新。', en: 'Add the account-avatar source contract for Clawd presets, owned uploads, and automatic WCA profile-photo refreshes.' } },
  { n: 173, slug: 'pb_ao10000', desc: { zh: '个人最好成绩新增 Ao10000 档位，并统一平均成绩的 Mo/Ao 简写。', en: 'Add the Ao10000 personal-best tier and standardize mean/average labels as Mo/Ao.' } },
  { n: 174, slug: 'wca_teacher_named_students', desc: { zh: '新增无 WCA ID 学生名册，老师或管理员可按姓名和授课项目登记，且不伪造 WCA 参赛身份。', en: 'Add teacher rosters for students without WCA IDs, stored by name and taught events without fabricating a WCA competition identity.' } },
  { n: 175, slug: 'friends', desc: { zh: '新增好友申请、双向好友和单向黑名单；拉黑会原子清理双方现有关系。', en: 'Add friend requests, two-way friendships, and directed blocks; blocking atomically clears the pair relationship.' } },
  { n: 176, slug: 'creator_gallery_captions', desc: { zh: '新增颜瑞民个人页图库的双语说明表，由管理员直接在前端维护。', en: 'Add bilingual captions for Ruimin Yan’s profile gallery, maintained by an admin directly in the frontend.' } },
  { n: 177, slug: 'named_student_nationality', desc: { zh: '无 WCA ID 学生名册增加必填国籍，以老师的 WCA 国籍回填已有记录，并阻止同一老师重复添加同名学生。', en: 'Require nationality for named student rosters, backfill existing entries from each teacher’s WCA nationality, and prevent duplicate names within one teacher’s roster.' } },
  { n: 178, slug: 'wca_friend_contacts', desc: { zh: '好友列表可保存尚未注册 CubeRoot 的 WCA 选手，并明确区分私有条目与双向好友关系。', en: 'Allow friend lists to save WCA cubers who have not registered for CubeRoot, while clearly separating private entries from mutual friendships.' } },
  { n: 179, slug: 'mobile_auth_pkce', desc: { zh: '复用短时单次票据表，为 Android/iOS 系统浏览器登录增加用途隔离与 PKCE challenge 绑定。', en: 'Reuse the short-lived ticket table for Android/iOS browser sign-in with purpose isolation and PKCE challenge binding.' } },
  { n: 180, slug: 'membership_auto_renew_plan', desc: { zh: '把尚未上线的连续包月和连续包年登记为独立套餐，默认不公开并复用会员后台的公开开关。', en: 'Register the unreleased monthly and annual auto-renewal offers as separate hidden plans controlled by the membership admin visibility toggles.' } },
  { n: 181, slug: 'enterprise_membership_plans', desc: { zh: '把现有月度和年度套餐标为个人用户，并增加沿用单账号开通流程的企业用户月度和年度套餐。', en: 'Label the existing monthly and annual offers as individual plans, then add enterprise plans using the single-account membership checkout.' } },
  { n: 182, slug: 'membership_plan_perks', desc: { zh: '统一个人套餐权益，并让企业套餐在个人权益基础上增加师生展示、企业介绍页、云端资料存储和课程方案定制。', en: 'Unify individual plan entitlements and add teacher-student presentation, an enterprise profile, cloud content storage, and course customization to enterprise plans.' } },
  { n: 183, slug: 'platform_physical_bundle_codes', desc: { zh: '为实体商品随包课程码增加批量生成、单次兑换、外部订单绑定和售后权益撤销审计。', en: 'Add batch generation, single redemption, external order binding, and audited after-sales entitlement reversal for course codes packed with physical goods.' } },
  { n: 184, slug: 'drive', desc: { zh: '新增 20 GB 共享配额的私人网盘、访问白名单、7 天断点上传会话、回收站与磁盘对象元数据。', en: 'Add a private Drive with a shared 20 GB quota, access list, seven-day resumable uploads, Trash, and disk-object metadata.' } },
  { n: 185, slug: 'wca_self_taught', desc: { zh: 'WCA 选手可按项目明确登记为自学，并与尚未填写老师区分。', en: 'Allow WCA cubers to mark individual events as self-taught, distinct from having no learning source set.' } },
  { n: 186, slug: 'account_basic_profile', desc: { zh: '账号增加私密生日、性别和国籍；WCA 绑定账号的国籍由认证资料同步。', en: 'Add private birth date, gender, and nationality fields, with WCA-linked nationality synced from the verified profile.' } },
  { n: 187, slug: 'sq1_ep_pkfeng_complete', desc: { zh: '补全 SQ1 EP 的 100 个 case 和来源文档中的 118 条公式，固定 50 个无特与 50 个有特，并保留已有学习进度。', en: 'Complete SQ1 EP with 100 cases and all 118 source-document algorithms, lock the 50/50 parity split, and preserve existing learning progress.' } },
  { n: 188, slug: 'sponsor_claims', desc: { zh: '赞助记录增加账号认领、WCA 精确匹配自动通过、管理员审核与可撤销审计链。', en: 'Add account claims for supporter entries, exact-WCA auto-approval, administrator review, and a revocable audit trail.' } },
  { n: 189, slug: 'drive_shares', desc: { zh: '网盘文件增加可撤销的公开下载链接；移入回收站时立即停止分享。', en: 'Add revocable public download links for Drive files and revoke them immediately when moved to Trash.' } },
  { n: 190, slug: 'sq1_ep_complete_layer_alignment', desc: { zh: '补齐 5 条 SQ1 EP 公式末尾缺失的 U/D 层对齐，并在遇到非预期数据状态时整笔回滚。', en: 'Complete the missing final U/D alignment in five SQ1 EP algorithms and roll back the migration on any unexpected data state.' } },
  { n: 191, slug: 'sq1_ep_physical_setups', desc: { zh: '替换 7 条切片路径不合法的 SQ1 EP 公式及其 setup，保证所有 EP 缩略图均从正方形态绘制。', en: 'Replace seven SQ1 EP algorithms with physically invalid slice paths and their setups, ensuring every EP thumbnail starts from cube shape.' } },
  { n: 192, slug: 'private_vault', desc: { zh: '新增端到端加密的私密资料库；会员和管理员可把单条密文只读分享给指定好友。', en: 'Add an end-to-end encrypted private vault whose members and administrators can share individual ciphertext items read-only with selected friends.' } },
  { n: 193, slug: 'alg_catalog_positions', desc: { zh: '新增公式库首页卡片顺序，包含十字和 LSLL 等虚拟入口。', en: 'Add alg catalog card ordering, including virtual entries such as Cross and LSLL.' } },
  { n: 194, slug: 'account_location', desc: { zh: '账号基本资料增加省份和城市，并约束国家、省份、城市的层级关系。', en: 'Add state or province and city to private account profiles with country-region-city hierarchy constraints.' } },
  { n: 195, slug: 'battle_room_player_auth', desc: { zh: '联机对战为每位玩家增加只存摘要的私有 capability，所有心跳、写操作和视频凭证都同时验证 pid 与 capability。', en: 'Give every online-battle player a private hash-only capability and require pid plus capability for heartbeats, mutations, and video credentials.' } },
  { n: 196, slug: 'battle_room_revision', desc: { zh: '联机对战房间增加单调 revision，Web 与全部 App 宿主统一拒绝延迟到达的旧轮询快照。', en: 'Add a monotonic battle-room revision so Web and every App host consistently reject delayed stale polling snapshots.' } },
  { n: 197, slug: 'battle_room_video_generation', desc: { zh: '为自托管 LiveKit 增加房间媒体 generation；踢人或离开时轮换，使旧 token 只能回到隔离的旧媒体房。', en: 'Add a media-room generation for self-hosted LiveKit; rotate it on kick or leave so old tokens can only rejoin an isolated media room.' } },
  { n: 198, slug: 'battle_room_round_roster', desc: { zh: '同步起表时冻结本轮参赛者名单，避免离线回归或中途加入者未经准备自动起表、卡住结算。', en: 'Freeze synchronized-round participants so reconnecting or mid-round players neither auto-start unprepared nor block settlement.' } },
  { n: 199, slug: 'account_last_devices', desc: { zh: '记录账号最近使用设备的粗粒度类型、系统、浏览器和时间，不保存原始 User-Agent 或设备指纹。', en: 'Record coarse latest-device type, OS, browser, and time without retaining raw User-Agent or a device fingerprint.' } },
  { n: 200, slug: 'app_user_admin_role', desc: { zh: 'app_users 增加可撤销的管理员角色；站主账号保留不可移除的权限兜底。', en: 'Add a revocable administrator role to app_users while keeping the site owner as an immutable access fallback.' } },
  { n: 201, slug: 'public_member_profiles', desc: { zh: '账号增加公开个人介绍和图片；仅有效会员可编辑并在 WCA 人物页展示。', en: 'Add public profile text and images to accounts, editable and visible on WCA person pages only while membership is active.' } },
  { n: 202, slug: 'qr_card_designs', desc: { zh: '按二维码追加保存可打印卡片设计版本，保留每次管理员修改的快照。', en: 'Append versioned printable card-design snapshots for each QR code and retain every administrator update.' } },
  { n: 203, slug: 'qr_landing_content', desc: { zh: '二维码补回内部备注、独立的跳转/落地页类型与严格链接列表；简介和术语继续读取最新卡片设计。', en: 'Restore internal QR labels, independent redirect/landing types, and strict link lists while projecting intro and term from the latest card design.' } },
  { n: 204, slug: 'qr_card_account_deletion', desc: { zh: '保留二维码卡片版本历史，账号注销时将创建者身份替换为墓碑键。', en: 'Keep QR card design history while replacing its creator identity with a tombstone when an account is deleted.' } },
  { n: 205, slug: 'music_tracks', desc: { zh: '新增会员音乐上传、LRC 歌词、封面和管理员发布审核表，文件实体保存在独立音乐目录。', en: 'Add member music uploads, LRC lyrics, covers, and administrator publishing review with files stored in a dedicated music directory.' } },
  { n: 206, slug: 'account_full_name', desc: { zh: '账号增加私密姓名；公开用户名仍独立设置。', en: 'Add a private account name while keeping the public username separate.' } },
  { n: 207, slug: 'music_static_overrides', desc: { zh: '保存静态曲库的管理员信息覆盖与可恢复下架状态。', en: 'Store administrator metadata overrides and reversible removals for the static music library.' } },
  { n: 208, slug: 'app_boot_diagnostics', desc: { zh: '保存脱敏的页面启动错误，管理员可按用户看到的诊断编号查询，并自动清理 90 天前数据。', en: 'Store redacted page-startup errors searchable by the user-visible diagnostic code and prune data older than 90 days.' } },
  { n: 209, slug: 'wechat_browser_login', desc: { zh: '扩展单次会话票据，支持 iPhone 浏览器发起、微信小程序确认后原子换取网站登录态。', en: 'Extend single-use session tickets so an iPhone browser can start sign-in and atomically exchange it after Mini Program approval.' } },
  { n: 210, slug: 'membership_listing_visibility', desc: { zh: '会员默认展示在首页会员名单中，并可在个人资料中主动关闭。', en: 'Show active members on the homepage by default with a profile opt-out.' } },
  { n: 211, slug: 'wca_pr_streaks', desc: { zh: '新增全体选手连续取得个人纪录的最多参赛场数表，供世界 / 大洲 / 国家分页排名。', en: 'Add longest personal-record competition streaks for every cuber, supporting paginated worldwide, continental, and national rankings.' } },
  { n: 212, slug: 'membership_vip_id', desc: { zh: '为每位会员分配唯一且稳定的 VIP 编号，撤销权益时保留编号。', en: 'Assign every member a unique stable VIP ID and retain it when entitlement is revoked.' } },
  { n: 213, slug: 'home_card_positions', desc: { zh: '保存管理员设置的首页各分组卡片顺序。', en: 'Store admin-defined homepage card order within each directory group.' } },
  { n: 214, slug: 'account_merge', desc: { zh: '账号增加合并重定向墓碑,使旧登录态自动归到保留账号。', en: 'Add account-merge redirect tombstones so old sessions resolve to the retained account.' } },
  { n: 215, slug: 'recon_timing', desc: { zh: '支持仅录起表和拍表动作耗时，之后在同一记录补充复盘。', en: 'Save pickup and putdown durations and add a reconstruction to the same record later.' } },
  { n: 216, slug: 'drive_member_folders', desc: { zh: '增加可撤销的网盘成员只读共享文件夹；现有文件保持私有。', en: 'Add revocable read-only folder sharing with Drive members; existing files remain private.' } },
  { n: 217, slug: 'role_preview', desc: { zh: '增加独立测试身份、短效可撤销角色测试会话与写入审计。', en: 'Add separate test identities, revocable short-lived role sessions and mutation audit.' } },
  { n: 218, slug: 'drive_compressions', desc: { zh: '增加保留原片与帧率的视频压缩队列，支持原分辨率和 1080P 两种输出。', en: 'Add a video compression queue preserving originals and frame timing, with original-resolution and 1080p outputs.' } },
  { n: 219, slug: 'platform_lesson_grants', desc: { zh: '课程授权流水记录限定课时，分别兑换试听课和正式课。', en: 'Scope immutable course grants to selected lessons for separate trial and full-lesson codes.' } },
  { n: 220, slug: 'platform_review_titles', desc: { zh: '课程评价支持选填标题。', en: 'Support optional titles for course reviews.' } },
  { n: 221, slug: 'home_card_locks', desc: { zh: '保存管理员设置的首页卡片锁定状态。', en: 'Persist administrator-controlled homepage card locks.' } },
  { n: 222, slug: 'membership_contracts', desc: { zh: '保存微信续费合约，以账号锁防止签约与注销并发绕过。', en: 'Store WeChat renewal contracts and serialize contract writes with account deletion.' } },
  { n: 223, slug: 'sim_mask_layouts', desc: { zh: '按阶数保存阶段分组顺序与跨组归属。', en: 'Store stage group order and membership per cube size.' } },
  { n: 224, slug: 'online_competitions', desc: { zh: '增加线上赛事配置、监督排班、报名名额、逐把成绩与争议处理。', en: 'Add online competition configuration, supervision, registration capacity, attempts and disputes.' } },
  { n: 225, slug: 'competition_evidence', desc: { zh: '增加私密争议录像，未结争议暂停到期清理。', en: 'Add private dispute videos; unresolved disputes pause expiration.' } },
  { n: 226, slug: 'competition_settlement_ledger', desc: { zh: '登记已完成的主办方转账与追回，冻结结算快照并追踪后续退款调整。', en: 'Record completed organizer transfers and recoveries with frozen statements and subsequent refund adjustments.' } },
  { n: 227, slug: 'competition_device_reports', desc: { zh: '智能魔方采集场次绑定服务器已下发打乱，动作和计时作为监督确认的辅助证据。', en: 'Bind smart cube runs to server-issued scrambles and retain moves and timings as supporting evidence for supervision.' } },
  { n: 228, slug: 'platform_provider_refunds', desc: { zh: '记录退款批准、固定渠道请求号及异步对账状态。', en: 'Persist refund approval, stable provider request numbers and asynchronous reconciliation.' } },
  { n: 229, slug: 'organizer_applications', desc: { zh: '主办方申请关联已有组织或审核后创建组织，明确平台批准后方可办赛。', en: 'Organizer applications reuse existing organizations or create an organization on approval; competition hosting requires explicit platform approval.' } },
  { n: 230, slug: 'forum_bans', desc: { zh: '管理员在帖子页拉黑或解除拉黑账号，保留历史内容。', en: 'Let administrators ban or unban forum accounts from a post while retaining existing content.' } },
  { n: 231, slug: 'auth_apple_token', desc: { zh: '在已有登录身份中加密保存 Apple 撤销凭据与密钥版本，仅供解绑和注销撤销授权，不进入身份列表响应。', en: 'Keep an encrypted Apple revocation credential and key version on the existing identity for unlinking and account deletion; never expose it in identity-list responses.' } },
  { n: 232, slug: 'auth_identity_pending', desc: { zh: '首次第三方授权后暂存短期认证尝试，明确选择新建或验证已有账号后才事务核销；不按邮箱自动关联。', en: 'Keep short-lived first-time provider attempts until explicit creation or verified account linking, then consume them transactionally; never auto-link by email.' } },
  { n: 233, slug: 'role_preview_complete_profile', desc: { zh: '新增资料完整的普通用户测试身份，复用论坛资料校验，不授予管理员或网盘权限。', en: 'Add an ordinary test persona with a complete profile using forum validation, without administrator or Drive access.' } },
  { n: 234, slug: 'auth_identity_choice_providers', desc: { zh: '将邮箱、手机号和抖音纳入既有首次身份确认机制；验证成功不再隐式创建账号。', en: 'Extend existing first-time identity confirmation to email, phone and Douyin; successful verification no longer implicitly creates accounts.' } },
  { n: 236, slug: 'pet_adoptions', desc: { zh: '账号领养关系与服务端养成存档。', en: 'Account-owned adoptions and server-side pet care.' } },
  { n: 235, slug: 'deskpet_catalog', desc: { zh: '桌宠名称、锁定、移除及排序配置，版本检查避免覆盖他人的修改。', en: 'Pet names, locks, removal and ordering with revision checks to prevent lost updates.' } },
  { n: 237, slug: 'nav_topics', desc: { zh: '管理员管理导航话题，同步站点标签。', en: 'Administrator topic management with synchronized site tags.' } },
  { n: 238, slug: 'record_notifications', desc: { zh: '纪录订阅、首次同步基线及持久化投递去重。', en: 'Record subscriptions, initial snapshot baselines, and persistent delivery deduplication.' } },
  { n: 239, slug: 'record_push', desc: { zh: 'Android 推送设备绑定、退出撤销及持久化投递队列。', en: 'Android device bindings, logout revocation, and a durable push queue.' } },
  { n: 265, slug: 'home_onboarding', desc: { zh: '按账号保存首页导览已看标记，跨设备读取。', en: 'Account-owned homepage tour status across devices.' } },
  { n: 240, slug: 'mcp_oauth', desc: { zh: '管理员只读 MCP 的单次授权码、短效访问令牌、刷新轮换与撤销。', en: 'Single-use codes, short-lived access tokens, refresh rotation and revocation for administrator read-only MCP.' } },
  { n: 241, slug: 'fix_alg_grouping_parentheses', desc: { zh: '修正两条公式及关联打乱中缺失或多余的分组括号。', en: 'Fix missing or extra grouping parentheses in two algorithms and a related scramble.' } },
  { n: 241, slug: 'wechat_wca_link', desc: { zh: '增加微信内浏览器绑定 WCA 账号的专用会话票据用途。', en: 'Add a dedicated session-ticket purpose for linking WCA accounts inside WeChat.' } },
  { n: 242, slug: 'alg_submission_tags', desc: { zh: '为用户投稿公式增加单手、脚拧、最少步、高阶和键盘标签。', en: 'Add one-handed, feet, FMC, big-cube, and keyboard tags to user-submitted algorithms.' } },
  { n: 243, slug: 'auth_code_delivery', desc: { zh: '验证码发送状态；旧码兼容，邮箱成功发送后才可验证。', en: 'Verification delivery state; preserve old codes and activate email codes only after acceptance.' } },
  { n: 244, slug: 'platform_lesson_covers', desc: { zh: '课时修订可关联独立视频封面，支持上传图片或从视频截取画面。', en: 'Let lesson revisions reference a dedicated video cover uploaded directly or captured from a video frame.' } },
  { n: 245, slug: 'role_preview_expiry', desc: { zh: '把旧的无限角色测试会话收敛为创建后 30 分钟到期。', en: 'Cap legacy unlimited role-test sessions at 30 minutes after creation.' } },
  { n: 246, slug: 'user_impersonation', desc: { zh: '增加超级管理员指定用户只读查看会话、理由记录与服务端写入拦截。', en: 'Add superadministrator specific-user read-only sessions, recorded reasons, and server-side write blocking.' } },
  { n: 247, slug: 'auth_identity_pending_attempts', desc: { zh: '限制六位账号绑定码的尝试次数，防止反复猜测。', en: 'Limit attempts on six-digit account-link codes to prevent repeated guessing.' } },
  { n: 248, slug: 'timer_replay_shares', desc: { zh: '计时器复盘分享。', en: 'Timer replay shares.' } },
  { n: 250, slug: 'chat_stickers', desc: { zh: '好友聊天图片表情包、私有图片读取和账号收藏；消息以图片 ID 保留动画和幂等重试。', en: 'Private chat stickers and account favorites, with authenticated image access and image IDs preserving animation and idempotent retries.' } },
  { n: 249, slug: 'friend_chat', desc: { zh: '新增好友私聊会话与文字消息，包含递增序号、双方已读位置、发送幂等约束和账号注销级联删除。', en: 'Add private friend conversations and text messages with ordered sequences, participant read positions, send idempotency, and cascades on account deletion.' } },
  { n: 251, slug: 'site_assistant_daily_usage', desc: { zh: '全站 AI 提问每日 100 次持久额度，跨进程原子扣减，北京时间零点恢复。', en: 'Atomic, durable site-wide quota of 100 AI questions per Beijing calendar day.' } },
  { n: 252, slug: 'video_meetings', desc: { zh: '会议预约、时区与周期规则，持久化会议码分配。', en: 'Meeting schedules, time zones, recurrence and durable meeting code allocation.' } },
  { n: 253, slug: 'site_assistant_quota_1000', desc: { zh: '全站问答每日额度提高至 1000 次，保留当天已用次数与原子扣减。', en: 'Raise the site-wide assistant quota to 1000 per day, preserving existing usage and atomic reservations.' } },
  { n: 254, slug: 'apple_membership', desc: { zh: 'Apple 自动续费独立账本、账号绑定和有效会员视图；不覆盖网站支付权益。', en: 'Separate Apple subscription ledger, account binding and effective membership view; website grants remain intact.' } },
  { n: 255, slug: 'ios_record_push', desc: { zh: '推送设备增加 APNs 通道与开发／生产环境隔离，兼容 Android。', en: 'Add APNs device targets and sandbox/production isolation while retaining Android compatibility.' } },
  { n: 256, slug: 'google_membership', desc: { zh: 'Google Play 订阅独立账本、账号归属与统一有效会员视图。', en: 'Google Play subscription ledger, account ownership and unified effective membership view.' } },
  { n: 257, slug: 'membership_benefits', desc: { zh: '会员权益在线编辑、可空英文、翻译失效与并发版本保护。', en: 'Editable membership benefits with optional English, translation invalidation and revision protection.' } },
  { n: 258, slug: 'platform_qr_daily_scans', desc: { zh: '按 UTC 日保留二维码扫描与当日访客去重，补齐卡面模板和五维提示积木。', en: 'Store QR scans and daily visitor deduplication by UTC day; restore card templates and prompt blocks.' } },
  { n: 259, slug: 'platform_learning_completion', desc: { zh: '课程结构化介绍、证书加密验证凭据和学习奖励防重。', en: 'Structured course presentation, encrypted certificate verification credentials and unique learning rewards.' } },
  { n: 260, slug: 'platform_commerce_completion', desc: { zh: '商品分类、会员专享和展示资料，活动日程及新闻分类摘要。', en: 'Product categories, member exclusivity and presentation; event programs and news excerpts.' } },
  { n: 263, slug: 'recon_featured_solves', desc: { zh: '独立保存管理员精选复盘，删除复盘时级联清理。', en: 'Persist featured solves independently, cascading on reconstruction deletion.' } },
  { n: 262, slug: 'recon_home_pins', desc: { zh: '首页多条复盘置顶，复盘删除时级联清理。', en: 'Multiple homepage reconstruction pins, cascading on reconstruction deletion.' } },
  { n: 264, slug: 'face_verification', desc: { zh: '独立实名认证流水，保存同意与服务端核验结果，不留存明文证件及人脸。', en: 'Separate identity verification attempts with consent and provider results; no raw identity number or facial data.' } },
  { n: 261, slug: 'recon_comment_votes', desc: { zh: '复盘评论与回复支持互斥的点赞和点踩，按账号持久保存。', en: 'Persistent, mutually exclusive likes and dislikes on reconstruction comments and replies.' } },
  { n: 266, slug: 'public_content_revisions', desc: { zh: '可编辑公开内容的事务版本号，让浏览器核对更新并复用服务端缓存。', en: 'Transactional versions for editable public content, conditional requests, and server cache reuse.' } },
  { n: 267, slug: 'assistant_public_analysis', desc: { zh: '助手现场分析使用的公开数据视图与只读权限，隔离账号和私有内容。', en: 'Public data projections and read-only permissions for assistant analysis, excluding accounts and private content.' } },
  { n: 268, slug: 'wca_teams', desc: { zh: '选手战队及可复用的自定义战队目录。', en: 'Cuber team assignments and a reusable custom team directory.' } },
  { n: 269, slug: 'wca_training_institutions', desc: { zh: '独立培训机构归属；预置上海魔方根科技有限公司并关联颜瑞民现有学生。', en: 'Independent training affiliations; seed Shanghai CubeRoot and associate Yan Ruimin’s existing students.' } },
  { n: 270, slug: 'assistant_knowledge', desc: { zh: '公开资料分段、中文全文与向量混合检索，索引原子更新。', en: 'Public passages with Chinese lexical and vector retrieval and atomic index publication.' } },
  { n: 271, slug: 'enterprise_verification', desc: { zh: '企业对公打款认证、私密材料、到账复核及退款审计。', en: 'Corporate transfer verification, encrypted documents, receipt review and refund audit.' } },
  { n: 273, slug: 'dev_preview_requests', desc: { zh: '开发网址一键申请、负责人批准与自动接入。', en: 'Preview enrollment, owner approval and automatic device setup.' } },
  { n: 275, slug: 'recon_favorites', desc: { zh: '所有登录用户可收藏复盘，按账号持久保存。', en: 'Persistent reconstruction favorites for every signed-in account.' } },
  { n: 274, slug: 'dev_preview_health', desc: { zh: '独立记录开发网址的连通验收与检查时间，过期不显示可用。', en: 'Track independent preview connectivity checks; stale evidence does not imply availability.' } },
  { n: 272, slug: 'remote_access', desc: { zh: '员工远程连接申请、负责人审批及主机同步确认。', en: 'Employee remote access requests, host-owner approval and host acknowledgements.' } },
  { n: 289, slug: 'wca_translations', desc: { zh: 'WCA 官方英中翻译与来源状态，原子同步及检索。', en: 'Official WCA English–Chinese translations with provenance, atomic sync and retrieval.' } },
  { n: 308, slug: 'assistant_private_attachments', desc: { zh: 'AI 私有会话图片附件', en: 'Private AI conversation image attachments' } },
  { n: 309, slug: 'product_analytics', desc: { zh: '复用产品事件与授权表，为全站分析增加聚合和授权查询索引。', en: 'Index existing product events and consents for website analytics.' } },
  { n: 318, slug: 'competition_push', desc: { zh: '推送设备能力版本，旧客户端仅接收纪录。', en: 'Push capability version; legacy clients receive records only.' } },
  { n: 317, slug: 'competition_notifications', desc: { zh: '比赛公示订阅、报名提醒与持久化调度。', en: 'Competition announcement subscriptions, registration reminders, and persistent scheduling.' } },
  { n: 316, slug: 'alg_6x6', desc: { zh: '收录六阶最后两中心与最后两棱：35 种情况、40 条公式。', en: 'Add six-layer last-two-center and last-two-edge sets: 35 cases and 40 algorithms.' } },
  { n: 315, slug: 'document_sharing', desc: { zh: '协作文件常规访问权限、评论者、编辑者共享授权及导出限制。', en: 'General access, commenter roles, editor sharing permissions and export restrictions for collaborative files.' } },
  { n: 314, slug: 'career_application_links', desc: { zh: '招聘申请保存选填的 GitHub 仓库和个人网站。', en: 'Store optional GitHub repository and personal website links with career applications.' } },
  { n: 313, slug: 'career_application_ai_usage', desc: { zh: '招聘申请保存 AI 模型或工具与套餐总费用。', en: 'Store AI models or tools and total subscription cost with career applications.' } },
  { n: 312, slug: 'career_application_devices', desc: { zh: '招聘申请保存电脑、手机系统与具体型号。', en: 'Store computer and phone operating systems and exact models with career applications.' } },
  { n: 311, slug: 'teacher_signature', desc: { zh: '老师对外署名：姓名、机构简称或两者。', en: 'Public teacher attribution: name, organization short name, or both.' } },
  { n: 310, slug: 'wca_final_winners_index', desc: { zh: '为决赛冠军建立局部索引，避免按日期查询冠军时扫描全部历史成绩。', en: 'Index final-round winners to avoid scanning all historical results for dated winner queries.' } },
];

type SchemaEntry = { name: string; category: string; zh: string; en: string } & (
  | { kind: 'table'; table: Table }
  | { kind: 'migration'; migration: typeof MIGRATIONS[number] }
);
const migrationNumber = (n: number) => String(n).padStart(4, '0');
const migrationName = (m: typeof MIGRATIONS[number]) => `${migrationNumber(m.n)}_${m.slug}`;
const CATEGORIES = [
  ...DOMAINS.map(domain => ({ id: domain.key, ...domain.name })),
  { id: 'migrations', zh: '迁移记录', en: 'Migrations' },
];
const ENTRIES: SchemaEntry[] = [
  ...TABLES.map((table): SchemaEntry => ({ kind: 'table', table, name: table.name, category: table.domain, ...table.purpose })),
  ...[...MIGRATIONS].sort((a, b) => b.n - a.n || a.slug.localeCompare(b.slug)).map((migration): SchemaEntry => ({
    kind: 'migration', migration, name: migrationName(migration), category: 'migrations', ...migration.desc,
  })),
];
const LATEST_MIGRATION = Math.max(...MIGRATIONS.map(migration => migration.n));

function searchText(entry: SchemaEntry) {
  if (entry.kind === 'migration') return 'migration 迁移记录';
  const table = entry.table;
  const domain = DOMAINS.find(domain => domain.key === table.domain)!;
  return `${domain.name.zh} ${domain.name.en} ${domain.sub.zh} ${domain.sub.en} ${table.origin}
    ${table.family?.join(' ') ?? ''} ${table.evolved?.map(migrationNumber).join(' ') ?? ''}
    ${table.cols?.map(col => `${col.name} ${col.note?.zh ?? ''} ${col.note?.en ?? ''}`).join(' ') ?? ''}
    ${table.naturalKey ? '自然键 natural key no foreign key' : ''}`;
}

function migrationLink(number: number | string) {
  return `/dev/schema?domain=migrations&q=${String(number).padStart(4, '0')}`;
}

export default function SchemaPage() {
  const t = useT();
  return <main className="dev-reference-page schema-reference">
    <DevTopbar />
    <header className="dev-reference-page-heading">
      <h1>{t('数据库 Schema', 'Database schema')}</h1>
      <InfoTooltip iconSize={18} ariaLabel={t('数据库目录说明', 'About this schema catalog')}
        content={t('PostgreSQL 表目录与迁移记录。WCA 镜像从官方导出重建，其余分类覆盖派生统计和站点业务。可按表名、关键字段、用途或迁移编号检索；空格分隔的关键词需同时匹配。目录列举关键字段，完整结构以 SQL 源码为准。', 'PostgreSQL tables and migrations. WCA mirrors are rebuilt from official exports; other categories cover derived statistics and site features. Search tables, key columns, purposes or migration numbers; space-separated terms must all match. The catalog lists key columns; SQL sources define the complete schema.')} />
      <div className="schema-mini-relation" aria-hidden="true">
        <span>recons<code>id</code></span><i /><span>recon_home_pins<code>recon_id</code></span>
      </div>
    </header>
    <ReferenceCatalog entries={ENTRIES} categories={CATEGORIES} categoryParam="domain" entryParam="t"
      directoryLabel={t('数据库目录', 'Schema directory')}
      searchPlaceholder={t('搜索表名、字段、用途或迁移编号', 'Search schema')}
      searchText={searchText}
      sortCategory={(a, b) => a.kind === 'migration' && b.kind === 'migration'
        ? b.migration.n - a.migration.n || a.name.localeCompare(b.name)
        : a.name.localeCompare(b.name, 'en', { sensitivity: 'base', numeric: true })}>
      {entry => entry.kind === 'table' ? <>
        <dl className="dev-reference-facts">
          <div><dt>{t('分类', 'Category')}</dt><dd>{tr(DOMAINS.find(domain => domain.key === entry.table.domain)!.name)}</dd></div>
          <div><dt>{t('创建来源', 'Origin')}</dt><dd>{entry.table.origin === 'snapshot' ? <code>schema.pg.sql</code>
            : <Link href={migrationLink(entry.table.origin)}>{entry.table.origin}</Link>}</dd></div>
          {entry.table.naturalKey && <div><dt>{t('约束', 'Constraints')}</dt><dd>{t('业务自然键，无外键', 'Natural keys, no foreign keys')}</dd></div>}
          {entry.table.family && <div><dt>{t('表族', 'Table family')}</dt><dd>{t(`${entry.table.family.length} 张表`, `${entry.table.family.length} tables`)}</dd></div>}
        </dl>
        {entry.table.cols && <>
          <h3>{t('关键字段', 'Key columns')}</h3>
          <dl className="schema-reference-columns">{entry.table.cols.map((col, index) => <div key={`${col.name}-${index}`}>
            <dt><code>{col.name}</code></dt>{col.note && <dd>{tr(col.note)}</dd>}
          </div>)}</dl>
        </>}
        {entry.table.family && <>
          <h3>{t('包含的数据表', 'Tables in this family')}</h3>
          <ul className="schema-reference-list">{entry.table.family.map(name => <li key={name}><code>{name}</code></li>)}</ul>
        </>}
        {!!entry.table.evolved?.length && <>
          <h3>{t('后续迁移', 'Later migrations')}</h3>
          <ul className="schema-reference-list">{entry.table.evolved.map(number => <li key={number}>
            <Link href={migrationLink(number)}>{migrationNumber(number)}</Link>
          </li>)}</ul>
        </>}
        <h3>{t('完整结构', 'Full definition')}</h3><p><code>core/apps/api/src/db/schema.pg.sql</code></p>
        <p>{t('迁移文件是部署时实际执行的结构变更；快照用于阅读和核对。', 'Migration files define the changes applied on deployment; the snapshot is for reading and comparison.')}</p>
      </> : <>
        <dl className="dev-reference-facts">
          <div><dt>{t('迁移编号', 'Migration')}</dt><dd>{migrationNumber(entry.migration.n)}</dd></div>
          {entry.migration.n === LATEST_MIGRATION && <div><dt>{t('目录位置', 'Catalog position')}</dt><dd>{t('最新迁移', 'Latest migration')}</dd></div>}
        </dl>
        <h3>{t('SQL 文件', 'SQL file')}</h3><pre><code>core/apps/api/migrations/{entry.name}.sql</code></pre>
        {TABLES.some(table => table.origin === migrationNumber(entry.migration.n) || table.evolved?.includes(entry.migration.n)) && <>
          <h3>{t('关联表条目', 'Related table entries')}</h3>
          <ul className="schema-reference-list">{TABLES.filter(table => table.origin === migrationNumber(entry.migration.n) || table.evolved?.includes(entry.migration.n)).map(table => <li key={table.name}>
            <Link href={`/dev/schema?domain=${table.domain}&t=${encodeURIComponent(table.name)}`}>{table.name}</Link>
          </li>)}</ul>
        </>}
        <h3>{t('应用规则', 'Application rules')}</h3>
        <p>{t('按文件名顺序应用，已执行文件由 _schema_migrations 记录 SHA-256；修改已应用文件会中止部署，后续变更需新增迁移。本目录不代表线上已应用状态。', 'Files are applied in filename order. _schema_migrations records their SHA-256 hashes; editing an applied file aborts deployment, so later changes require a new migration. This catalog does not indicate production application status.')}</p>
      </>}
    </ReferenceCatalog>
    <footer className="dev-reference-page-footer">
      <Link href="/dev/api">{t('API 端点', 'API endpoints')}</Link>
      <Link href="/dev/wca-export">{t('WCA 数据导出', 'WCA data export')}</Link>
      <Link href="/dev/wcif">WCIF</Link>
      <details className="dev-reference-maintenance">
        <MoreToggle as="summary">{t('迁移与结构约定', 'Migration & schema conventions')}</MoreToggle>
        <p>{t('CI 先同步并通过 apply_migrations.sh 应用未执行的迁移，再重启 API。每个文件独立事务，ON_ERROR_STOP 使出错文件回滚并停止后续执行；先前已成功的迁移不会随之回滚。', 'CI syncs files and runs pending migrations through apply_migrations.sh before restarting the API. Each file has its own transaction; ON_ERROR_STOP rolls back the failed file and stops later files. Earlier successful migrations remain applied.')}</p>
        <p>{t('已应用文件保持不变；需要修正时追加新迁移，恢复数据可按备份流程处理。schema.pg.sql 是便于阅读的结构快照，migrations/ 是部署权威。目录中的自然键标记表示没有外键约束，由业务逻辑维护关联。', 'Applied files remain immutable; corrections use a new migration, and data recovery follows the backup procedure. schema.pg.sql is a readable snapshot; migrations/ is authoritative for deployment. Natural-key markers indicate relations maintained by application logic without foreign-key constraints.')}</p>
      </details>
    </footer>
  </main>;
}
