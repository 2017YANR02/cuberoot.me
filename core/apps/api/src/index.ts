import { durableAssistantWorker } from './utils/site_assistant_worker.js';
import { drawRoutes } from './routes/draw.js';
import { startWechatPayoutRecovery } from './platform/wechat_payout.js';
import { workspaceRoutes } from "./routes/workspace.js";
import { Hono } from 'hono';
import { contestsRoutes } from './routes/contests.js';
import { RateLimitError } from './utils/rate_limit.js';
import { bodyLimit } from 'hono/body-limit';
import { verifyAutomation } from './utils/automation.js';
import { checkCompetitionAccess, requireCompetitionAccess, verifyWalkSample } from './utils/competition_access.js';
import { issueCompetitionCaptcha, submitCompetitionCaptcha, VERIFICATION_BODY_LIMIT } from './utils/competition_captcha.js';
import { startRecordPushSweep } from './utils/record_push.js';
import { startRecordNotificationSweep } from './utils/record_notifications.js';
import { startCompetitionRegistrationReminders } from './utils/competition_notifications.js';
import { requestDiagnostics } from './observability/request.js';
import { publicContentCache } from './utils/public_content_cache.js';
import { revalidateForumMutation } from './utils/forum_revalidate.js';
import { startRuntimeDiagnostics } from './observability/runtime.js';
import { serve } from '@hono/node-server';
import { createNodeWebSocket } from '@hono/node-ws';
import { apiCors } from './api_cors.js';
import { authRoutes, browserSessionGuard, rolePreviewGuard } from './routes/auth.js';
import { accountFaceRoutes } from './routes/account_face.js';
import { onboardingRoutes } from './routes/onboarding.js';
import { accountAuthRoutes } from './routes/account_auth.js';
import { progressRoutes } from './routes/progress.js';
import { healthRoutes } from './routes/health.js';
import { startAssistantMonitorCleanup } from './utils/site_assistant_monitor.js';
import { siteAssistantRoutes } from './routes/site_assistant.js';
import { siteAssistantSharesRoutes } from './routes/site_assistant_shares.js';
import { cubeAgentRoutes } from './routes/cube_agents.js';
import { mcpRoutes } from './routes/mcp.js';
import { mcpOauthRoutes, mcpDiscoveryRoutes } from './routes/mcp_oauth.js';
import { adminDiskRoutes } from './routes/admin_disk.js';
import { adminAssistantRoutes } from './routes/admin_assistant.js';
import { adminDashboardRoutes } from './routes/admin_dashboard.js';
import { geoRoutes } from './routes/geo.js';
import { reconRoutes } from './routes/recon.js';
import { reconVideoRuns } from './routes/recon_video_runs.js';
import { reconGroundTruthRoutes } from './routes/recon_ground_truth.js';
import { reconIntakeRoutes } from './routes/recon_intake.js';
import { reconCaptureRoutes } from './routes/recon_capture.js';
import { smartCubeMacRoutes } from './routes/smart_cube_macs.js';
import { cubeRoutes } from './routes/cube.js';
import { publicToolsRoutes } from './routes/public_tools.js';
import { publicDataRoutes } from './routes/public_data.js';
import { algPhotoRoutes } from './routes/alg_photo.js';
import { algRoutes } from './routes/alg.js';
import { algSetsRoutes } from './routes/alg_sets.js';
import { algLsllRoutes } from './routes/alg_lsll.js';
import { colpiRoutes } from './routes/colpi.js';
import { historicalRanksRoutes } from './routes/historical_ranks.js';
import { wcaStatsExtraRoutes } from './routes/wca_stats_extra.js';
import { wcaPersonRoutes } from './routes/wca_person.js';
import { wcaFunStatsRoutes } from './routes/wca_fun_stats.js';
import { petRoutes } from './routes/pets.js';
import { navSitesRoutes } from './routes/nav_sites.js';
import { nemesizerRoutes } from './routes/nemesizer.js';
import { competitionGroupAwardsRoutes } from './routes/competition_group_awards.js';
import { cubingLiveRoutes } from './routes/cubing_live.js';
import { cnCompNamesRoutes } from './routes/cn_comp_names.js';
import { wikiRoutes } from './routes/wiki.js';
import { articleRoutes } from './routes/article.js';
import { scramble555Routes } from './routes/scramble_555.js';
import { opsRoutes } from './routes/ops.js';
import { devPreviewRoutes } from './routes/dev_preview.js';
import { remoteAccessRoutes } from './routes/remote_access.js';
import { pageNoticesRoutes } from './routes/page_notices.js';
import { patternExamplesRoutes } from './routes/pattern_examples.js';
import { creatorGalleryRoutes } from './routes/creator_gallery.js';
import { simMasksRoutes } from './routes/sim_masks.js';
import { wcaFormatRoutes } from './routes/wca_format.js';
import { cubingNewsRoutes } from './routes/cubing_news.js';
import { wcaRecentRecordsRoutes, startRecentRecordsPoller } from './routes/wca_recent_records.js';
import { wcaTeamRoutes } from './routes/wca_teams.js';
import { wcaTranslationRoutes } from './routes/wca_translations.js';
import { startTranslationSync } from './utils/wca_translations.js';
import { wcaTrainingInstitutionRoutes } from './routes/wca_training_institutions.js';
import { wcaTeacherRoutes } from './routes/wca_teachers.js';
import { timerBackupsRoutes } from './routes/timer_backups.js';
import { timerBootTelemetryRoutes } from './routes/timer_boot_telemetry.js';
import { startMiniReports } from './observability/mini_reports.js';
import { downloadRoutes } from './routes/downloads.js';
import { appReleaseRoutes } from './routes/app_releases.js';
import { searchDiagnosticRoutes } from './routes/search_diagnostics.js';
import { appBootDiagnosticRoutes } from './routes/app_boot_diagnostics.js';
import { timerPresenceRoutes } from './routes/timer_presence.js';
import { timerReplaySharesRoutes } from './routes/timer_replay_shares.js';
import { timerLiveSharesRoutes, timerLiveRelay } from './routes/timer_live_shares.js';
import { calendarRoutes, startCalendarReminderSweep } from './routes/calendar.js';
import { wcaScheduleRoutes } from './routes/wca_schedule.js';
import { wcaScramblesRoutes } from './routes/wca_scrambles.js';
import { warmWcaDifficultyIndex, wcaDifficultyMemory } from './utils/wca-difficulty-index.js';
import { scrambleMarksRoutes } from './routes/scramble_marks.js';
import { announcedCompsRoutes, startAnnouncedCompsPoller } from './routes/announced_comps.js';
import { sponsorsRoutes } from './routes/sponsors.js';
import { membershipAppleRoutes } from './routes/membership_apple.js';
import { membershipGoogleRoutes } from './routes/membership_google.js';
import { membershipBenefitsRoutes } from './routes/membership_benefits.js';
import { membershipRoutes } from './routes/membership.js';
import { membershipGalleryRoutes } from './routes/membership_gallery.js';
import { membershipSubscriptionRoutes } from './routes/membership_subscriptions.js';
import { compFollowsRoutes } from './routes/comp_follows.js';
import { algMarksRoutes } from './routes/alg_marks.js';
import { algTimeAttackOrderRoutes } from './routes/alg_time_attack_order.js';
import { algPreferredAlgsRoutes } from './routes/alg_preferred_algs.js';
import { algSrsRoutes } from './routes/alg_srs.js';
import { algSweepRoutes } from './routes/alg_sweep.js';
import { wcaProxyRoutes } from './routes/wca_proxy.js';
import { wcaResultWatchRoutes } from './routes/wca_result_watch.js';
import { feedbackRoutes } from './routes/feedback.js';
import { careerApplicationRoutes } from './routes/career_applications.js';
import { cubeoptSolveRoutes } from './routes/cubeopt_solve.js';
import { paintRoutes } from './routes/paint.js';
import { pbRoutes } from './routes/pb.js';
import { forumRoutes } from './routes/forum.js';
import { friendRoutes } from './routes/friends.js';
import { compChatRoutes } from './routes/comp_chat.js';
import { chatRoutes } from './routes/chat.js';
import { privateVaultRoutes } from './routes/private_vault.js';
import { authorizeRelay, relayEvents } from './utils/trail_film_relay.js';
import { trailFilmRoutes } from './routes/trail_films.js';
import { notificationRoutes } from './routes/notifications.js';
import { trainerRoomsRoutes } from './routes/trainer_rooms.js';
import { authorizeBattleRoomLivePlayer, battleRoomsRoutes } from './routes/battle_rooms.js';
import { videoRoomsRoutes } from './routes/video_rooms.js';
import { wechatJssdkRoutes } from './routes/wechat_jssdk.js';
import { wechatPcOpenSdkRoutes } from './routes/wechat_pc_opensdk.js';
import { quizRoutes } from './routes/quiz.js';
import { teacherDirectoryRoutes } from './routes/teacher_directory.js';
import { teacherProfileMcpRoutes } from './routes/teacher_profile_mcp.js';
import { teachingRoutes } from './routes/teaching.js';
import { enterpriseVerificationRoutes } from './routes/enterprise_verification.js';
import { teachingSaasRoutes } from './routes/teaching_saas.js';
import { platformCatalogRoutes } from './routes/platform_catalog.js';
import { platformContentRoutes } from './routes/platform_content.js';
import { weeklyArenaRoutes } from './routes/weekly_arena.js';
import { startWeeklyArenaMaintenance } from './platform/weekly_arena.js';
import { platformCompetitionRoutes } from './routes/platform_competitions.js';
import { platformCompetitionAttemptRoutes } from './routes/platform_competition_attempts.js';
import { platformCompetitionEvidenceRoutes } from './routes/platform_competition_evidence.js';
import { platformCompetitionSettlementRoutes } from './routes/platform_competition_settlements.js';
import { platformCompetitionBracketRoutes, startCompetitionBracketScheduling } from './routes/platform_competition_brackets.js';
import { platformCompetitionDeviceReportRoutes } from './routes/platform_competition_device_reports.js';
import { platformOrganizerApplicationRoutes } from './routes/platform_organizer_applications.js';
import { platformLearningRoutes } from './routes/platform_learning.js';
import { productAnalyticsRoutes } from './routes/product_analytics.js';
import { startProductAnalyticsReports } from './platform/product_analytics_scheduler.js';
import { startProductAnalyticsCleanup } from './platform/product_analytics.js';
import { platformDb } from './platform/db.js';
import { platformCommerceRoutes } from './routes/platform_commerce.js';
import { platformRefundRoutes, startPlatformRefundReconciliation } from './routes/platform_refunds.js';
import { platformQrRoutes } from './routes/platform_qr.js';
import { smsReceiptRoutes } from './routes/sms_receipt.js';
import { documentRoutes } from './routes/documents.js';
import { driveRoutes } from './routes/drive.js';
import { timingReviewRoutes } from './routes/timing_reviews.js';
import { musicRoutes } from './routes/music.js';
import { collaborativeDocuments } from './documents/realtime.js';
import { smartCubeRelay } from './smart_cube/relay.js';
import { authorizeCompetitionPublisher, authorizeCompetitionWatch, competitionLiveRelay, startCompetitionLiveNotifications } from './platform/competition_live.js';
import { battleRoomLiveRelay } from './battle_live_relay.js';
import { calcLiveRelay } from './calc/live_relay.js';
import { ensureDaemon as ensureCubeoptDaemon, isEnabled as cubeoptEnabled } from './cubeopt/daemon.js';
import { startWcaPastResultsMonitor } from './monitors/wca_past_results.js';
import { startWatchedForeignRegMonitor } from './monitors/watched_foreign_reg.js';
import { loadNemesizerDataset } from './nemesizer/loader.js';
import { getCurrentRecords } from './utils/current_records.js';
import { getIp } from './utils/analytics_helpers.js';
import { warmCnCompZh } from './utils/cn_comp_zh_cache.js';
import { startPrewarmCron } from './routes/cubing_live.js';
import { startMonitors } from './monitors/index.js';
import { startIdentityChoiceCleanup } from './utils/identity_choice.js';
import { startDouyinOrderSync } from './platform/douyin_order_sync.js';
import { startMembershipContractSync } from './payment/membership-contract-sync.js';
import { startMembershipRenewals } from './payment/membership-renewals.js';

const app = new Hono();
app.use('*', requestDiagnostics);
const { injectWebSocket, upgradeWebSocket } = createNodeWebSocket({ app });

// CORS 配置——允许前端跨域请求
// NOTE: Vercel/Next 服务的 cuberoot.me 跨域调 api.cuberoot.me,所以页面 origin 是 cuberoot.me。
// maxAge 缓存 preflight 一天,减少 edge 端的 OPTIONS 来回。
// Phase 4 (2026-05-27): 主域全员切 Next; vite.cuberoot.me 已下线。
// *.vercel.app 用 function 形式兜底,Vercel preview 每 PR 一个新 URL 全开。
app.use('*', apiCors);
app.get('/_internal/verify-walk', verifyWalkSample);
app.get('/_internal/verify-automation', verifyAutomation);
app.get('/v1/competition-access/check', checkCompetitionAccess);
app.get('/v1/competition-access/challenge', issueCompetitionCaptcha);
app.post('/v1/competition-access/verify', bodyLimit({ maxSize: VERIFICATION_BODY_LIMIT }), submitCompetitionCaptcha);
app.use('/v1/cubing-live/*', requireCompetitionAccess);
app.use('/v1/cubing-live-stream/*', requireCompetitionAccess);
app.use('/v1/*', browserSessionGuard);
app.use('/v1/*', rolePreviewGuard);
app.use('/v1/*', publicContentCache());
app.use('/v1/forum/*', revalidateForumMutation);

// NOTE: 全局错误处理——把未捕获的 throw new Error(...) 转成 JSON 格式
// requireAuth / requireAdmin / checkRateLimit 都用 throw，没有全局处理器会变成空 500
app.onError((err, c) => {
  const msg = err instanceof Error ? err.message : String(err);
  // NOTE: 根据错误消息推断 HTTP 状态码
  let status: 400 | 401 | 403 | 429 | 500 = 500;
  if (msg.includes('Authentication required') || msg.includes('token')) status = 401;
  else if (msg.includes('Admin access required') || msg.includes('Drive access required') || msg.includes('Music membership required') || msg.includes('Vault membership required') || msg.includes('Cannot edit') || msg.includes('Cannot delete') || msg.includes('suspended')) status = 403;
  else if (msg.includes('Rate limit')) status = 429;
  else if (msg.includes('Validation') || msg.includes('No valid')) status = 400;
  console.error(`[${status}] ${msg} ${c.req.method} ${c.req.path}`);
  // 限流窗口是 60s 滑动窗口 —— 明确告诉客户端多久后重试,别让它当成业务失败
  if (status === 429) c.header('Retry-After', String(err instanceof RateLimitError ? err.retryAfterSeconds : 5));
  return c.json({ error: msg }, status);
});

// 注册路由 — 全部挂在 /v1 下，对外即 https://api.cuberoot.me/v1/*
app.route('/v1', authRoutes);
app.route('/v1', accountAuthRoutes);
app.route('/v1', onboardingRoutes);
app.route('/v1', accountFaceRoutes);
app.route('/v1', driveRoutes);
app.route('/v1', timingReviewRoutes);
app.route('/v1', musicRoutes);
app.route('/v1', progressRoutes);
app.route('/v1', healthRoutes);
app.route('/v1', contestsRoutes);
app.route('/v1', workspaceRoutes);
app.route('/v1', siteAssistantRoutes);
app.route('/v1', siteAssistantSharesRoutes);
app.route('/v1', cubeAgentRoutes);
app.route('/v1', mcpRoutes);
app.route('/v1', mcpOauthRoutes);
app.route('/', mcpDiscoveryRoutes);
app.route('/v1', adminDiskRoutes);
app.route('/v1', adminDashboardRoutes);
app.route('/v1', adminAssistantRoutes);
app.route('/v1', geoRoutes);
app.route('/v1', reconRoutes);
app.route('/v1', reconVideoRuns);
app.route('/v1', reconGroundTruthRoutes);
app.route('/v1', reconIntakeRoutes);
app.route('/v1', reconCaptureRoutes);
app.route('/v1', cubeRoutes);
app.route('/v1', publicToolsRoutes);
app.route('/v1', publicDataRoutes);
app.route('/v1', smartCubeMacRoutes);
app.route('/v1', algPhotoRoutes);
app.route('/v1', algRoutes);
app.route('/v1', algSetsRoutes);
app.route('/v1', algLsllRoutes);
app.route('/v1', colpiRoutes);
app.route('/v1', historicalRanksRoutes);
app.route('/v1', wcaStatsExtraRoutes);
app.route('/v1', wcaPersonRoutes);
app.route('/v1', wcaFunStatsRoutes);
app.route('/v1', navSitesRoutes);
app.route('/v1', petRoutes);
app.route('/v1', nemesizerRoutes);
app.route('/v1', cubingLiveRoutes);
app.route('/v1', competitionGroupAwardsRoutes);
app.route('/v1', drawRoutes);
app.route('/v1', cnCompNamesRoutes);
app.route('/v1', wikiRoutes);
app.route('/v1', articleRoutes);
app.route('/v1', scramble555Routes);
app.route('/v1', opsRoutes);
app.route('/v1', remoteAccessRoutes);
app.route('/v1', devPreviewRoutes);
app.route('/v1', pageNoticesRoutes);
app.route('/v1', patternExamplesRoutes);
app.route('/v1', creatorGalleryRoutes);
app.route('/v1', simMasksRoutes);
app.route('/v1', wcaFormatRoutes);
app.route('/v1', wcaRecentRecordsRoutes);
app.route('/v1', cubingNewsRoutes);
app.route('/v1', wcaTeacherRoutes);
app.route('/v1', wcaTeamRoutes);
app.route('/v1', wcaTranslationRoutes);
app.route('/v1', wcaTrainingInstitutionRoutes);
app.route('/v1', timerBackupsRoutes);
app.route('/v1', timerBootTelemetryRoutes);
app.route('/v1', downloadRoutes);
app.route('/v1', appReleaseRoutes);
app.route('/v1', appBootDiagnosticRoutes);
app.route('/v1', searchDiagnosticRoutes);
app.route('/v1', timerPresenceRoutes);
app.route('/v1', timerReplaySharesRoutes);
app.route('/v1', timerLiveSharesRoutes);
app.route('/v1', calendarRoutes);
app.route('/v1', wcaScheduleRoutes);
app.route('/v1', wcaScramblesRoutes);
app.route('/v1', scrambleMarksRoutes);
app.route('/v1', announcedCompsRoutes);
app.route('/v1', sponsorsRoutes);
app.route('/v1', membershipRoutes);
app.route('/v1', membershipGalleryRoutes);
app.route('/v1', membershipBenefitsRoutes);
app.route('/v1', membershipAppleRoutes);
app.route('/v1', membershipGoogleRoutes);
app.route('/v1', membershipSubscriptionRoutes);
app.route('/v1', compFollowsRoutes);
app.route('/v1', algMarksRoutes);
app.route('/v1', algTimeAttackOrderRoutes);
app.route('/v1', algPreferredAlgsRoutes);
app.route('/v1', algSrsRoutes);
app.route('/v1', algSweepRoutes);
app.route('/v1', wcaProxyRoutes);
app.route('/v1', wcaResultWatchRoutes);
app.route('/v1', feedbackRoutes);
app.route('/v1', careerApplicationRoutes);
app.route('/v1', cubeoptSolveRoutes);
app.route('/v1', paintRoutes);
app.route('/v1', pbRoutes);
app.route('/v1', forumRoutes);
app.route('/v1', friendRoutes);
app.route('/v1', compChatRoutes);
app.route('/v1', chatRoutes);
app.route('/v1', privateVaultRoutes);
app.route('/v1', notificationRoutes);
app.get('/v1/trail-films/relay', authorizeRelay, upgradeWebSocket(relayEvents));
app.route('/v1/trail-films', trailFilmRoutes);
app.route('/v1', trainerRoomsRoutes);
app.route('/v1', battleRoomsRoutes);
app.route('/v1', videoRoomsRoutes);
app.route('/v1', wechatJssdkRoutes);
app.route('/v1', wechatPcOpenSdkRoutes);
app.route('/v1', quizRoutes);
app.route('/v1', teacherDirectoryRoutes);
app.route('/v1', teacherProfileMcpRoutes);
app.route('/v1', teachingRoutes);
app.route('/v1', teachingSaasRoutes);
app.route('/v1', enterpriseVerificationRoutes);
app.route('/v1', platformCatalogRoutes);
app.route('/v1', platformContentRoutes);
app.route('/v1', weeklyArenaRoutes);
app.route('/v1', platformCompetitionRoutes);
app.route('/v1', platformCompetitionAttemptRoutes);
app.route('/v1', platformCompetitionEvidenceRoutes);
app.route('/v1', platformCompetitionSettlementRoutes);
app.route('/v1', platformCompetitionDeviceReportRoutes);
app.route('/v1', platformCompetitionBracketRoutes);
app.route('/v1', platformOrganizerApplicationRoutes);
app.route('/v1/platform', platformLearningRoutes);
app.route('/v1/platform', productAnalyticsRoutes);
app.route('/v1/platform', platformCommerceRoutes);
app.route('/v1', platformRefundRoutes);
app.route('/v1/platform', platformQrRoutes);
app.get('/v1/documents/realtime', upgradeWebSocket((c) => {
  let connection: ReturnType<typeof collaborativeDocuments.handleConnection> | undefined;
  return {
    onOpen(_event, ws) {
      if (!ws.raw) return;
      ws.raw.binaryType = 'arraybuffer';
      connection = collaborativeDocuments.handleConnection(ws.raw, c.req.raw, {} as never);
    },
    onMessage(event) {
      const data = event.data;
      if (typeof data === 'string') return;
      connection?.handleMessage(new Uint8Array(data as ArrayBuffer));
    },
    onClose() {
      connection?.handleClose();
    },
  };
}));
app.get('/v1/smart-cube/relay', upgradeWebSocket((c) => {
  let connection: { handleMessage(data: unknown): void; handleClose(): void } | undefined;
  return {
    onOpen(_event, ws) {
      const socket = {
        get bufferedAmount() {
          return ws.raw?.bufferedAmount ?? 0;
        },
        send(data: string) {
          ws.send(data);
        },
        close(code?: number, reason?: string) {
          ws.close(code, reason);
        },
      };
      const mode = c.req.query('mode');
      if (mode === 'competition') connection = competitionLiveRelay.connect(socket, authorizeCompetitionPublisher, getIp(c));
      else if (mode === 'competition-watch') connection = competitionLiveRelay.connect(socket, authorizeCompetitionWatch, getIp(c));
      else if (mode === 'battle') connection = battleRoomLiveRelay.connect(socket, authorizeBattleRoomLivePlayer, getIp(c));
      else connection = smartCubeRelay.connect(socket, getIp(c));
    },
    onMessage(event) {
      connection?.handleMessage(event.data);
    },
    onClose() {
      connection?.handleClose();
    },
  };
}));
app.get('/v1/calc/live', upgradeWebSocket((c) => {
  let connection: ReturnType<typeof calcLiveRelay.connect> | undefined;
  return {
    onOpen(_event, ws) {
      connection = calcLiveRelay.connect({
        get bufferedAmount() {
          return ws.raw?.bufferedAmount ?? 0;
        },
        send(data) {
          ws.send(data);
        },
        close(code, reason) {
          ws.close(code, reason);
        },
      }, getIp(c));
    },
    onMessage(event) {
      connection?.handleMessage(event.data);
    },
    onClose() {
      connection?.handleClose();
    },
  };
}));
app.get('/v1/timer/live-shares/socket', upgradeWebSocket((c) => {
  let connection: ReturnType<typeof timerLiveRelay.connect> | undefined;
  return {
    onOpen(_event, ws) {
      connection = timerLiveRelay.connect({
        get bufferedAmount() { return ws.raw?.bufferedAmount ?? 0; },
        send(data) { ws.send(data); }, close(code, reason) { ws.close(code, reason); },
      }, getIp(c));
    },
    onMessage(event) { connection?.handleMessage(event.data); },
    onClose() { connection?.handleClose(); },
  };
}));
app.route('/v1', smsReceiptRoutes);
app.route('/v1', documentRoutes);

// Kick off nemesizer dataset load asynchronously — the worker would otherwise
// block the listener from coming up. Routes return 503 until ready (~5s).
loadNemesizerDataset().catch(err => {
  console.error('[nemesizer] startup load failed, routes will keep returning 503:', err);
});

// cube555 5x5 daemon is now LAZY (was boot-spawned). It and the CubeOpt table
// are the two heavy in-process tenants on the small box; the memory arbiter
// (mem-arbiter.ts) keeps only one resident, so we spawn cube555 on the first
// /v1/scramble/555-rs request and let it idle-unload. First request pays the JVM
// cold start (~3s); CUBE555_DISABLED=1 still skips it entirely.

// cube48opt optimal-solve daemon: lazy by default — it holds a multi-GB table
// resident, and boot is the peak-memory window (current-records full scan +
// nemesizer + cubing-live prewarm all warm at once), so we do NOT want to add
// the selected table here. The daemon spawns on the first /v1/scramble/optimal-solve request
// instead (idle-unload + memory watchdog manage it thereafter). Set
// CUBEOPT_WARM_ON_BOOT=1 to pre-warm anyway when the selected table fits safely.
if (cubeoptEnabled() && process.env.CUBEOPT_WARM_ON_BOOT === '1') {
  ensureCubeoptDaemon().catch(err => {
    console.error('[cubeopt] startup warm failed:', err);
  });
}

// WCA Live recentRecords 后台 60s 轮询 — 落地页右下角列表的同步源.
// 启动立即拉一次,失败不影响 listener.
startRecentRecordsPoller();

// Warm current-records cache(WR/CR/NR from wca_results_flat,首次 ~5-10s 全扫).
// 后台跑,不阻塞 listener.正常运行期 24h TTL,/comp 页 fallback 用 peekCurrentRecords()
// 立即返;若启动后 5-10s 内有请求进来,enrich 跳过(原行为)— 仅短窗影响.
getCurrentRecords().catch(err => {
  console.error('[current_records] startup warm failed:', err);
});

// 比赛中文元数据(cubing.com 地点 + 退/重开报名时间)预热:
// 启动 30s 后扫一遍 all_upcoming_comps.json 的目标比赛,DB 缺/>7d 的串行 scrape;
// 之后每天跑一次。pm2 重启即触发,新公示比赛最坏窗口 ~24h(单条 miss 仍走写穿 fallback)。
setTimeout(() => {
  warmCnCompZh();
  setInterval(warmCnCompZh, 24 * 60 * 60 * 1000);
}, 30_000);

// /v1/cubing-live L2 缓存预热:启动 90s 后扫一遍 upcoming+recent (~700 个),之后每 10min 刷一遍.
// pm2 重启 / 新部署后第一个用户访问已结束 / 报名中比赛都秒返回.
startPrewarmCron();

// wca-monitor 推送套件(WCA Live 纪录/PR + 粗饼纪录/比赛 + WCA 比赛)后台 poller.
// MONITORS_ENABLED!=1 时直接返回(休眠);MONITOR_PUSH_ENABLED!=1 时只 DRY 日志不真推.
startMonitors();
startIdentityChoiceCleanup();
startProductAnalyticsCleanup(platformDb());
startMiniReports();
const stopProductAnalyticsReports = startProductAnalyticsReports();
startAssistantMonitorCleanup();
startTranslationSync();

// /calendar 日程提醒:每分钟扫一遍「该发提醒了吗」,命中写站内通知(+ 邮件旁路)。
// 去重靠 calendar_reminder_log 的主键抢占,重启 / 窗口重叠都不会重复发。
startCalendarReminderSweep();
startRecordPushSweep();
startRecordNotificationSweep();
startCompetitionRegistrationReminders();
startWeeklyArenaMaintenance();

// 首页「今日公示」数据源:后台轮询 WCA announced_at(独立于监控门控).启动 90s 后首拉,之后每 20min.
startAnnouncedCompsPoller();

// 关注选手「往期成绩变更」监控(成绩取消 / 修正 / 纪录标记变动).独立门控 RESULT_WATCH_ENABLED,
// 慢周期(默认 6h)diff WCA /persons/:id/results 写入 wca_result_changes 供 /wca/result-watch 页只读.
startWcaPastResultsMonitor();

// 关注选手「报名国外比赛」监控(issue #34)。独立门控 FOREIGN_REG_WATCH_ENABLED,
// 慢周期(默认 3h)扫非 CN upcoming 比赛的 registrations,命中发站内通知+邮件+Bark。
startWatchedForeignRegMonitor();

// 抖店实体捆绑订单:付款后订单号可直接兑换课程,退款成功后撤回该次课程权益。
// 未配置 DOUYIN_* 环境变量时保持关闭。
startDouyinOrderSync();
startMembershipContractSync();
startMembershipRenewals();
startPlatformRefundReconciliation();
startCompetitionBracketScheduling();
startCompetitionLiveNotifications();
startWechatPayoutRecovery();

const PORT = Number(process.env.PORT) || 3001;

const localDevelopment = process.env.NODE_ENV === 'development' && process.env.CUBEROOT_LOCAL_DB === '1';
if (localDevelopment) {
  const { generateNetBattleScramble } = await import('./utils/battle_scramble.js');
  await generateNetBattleScramble('333');
}
const hostname = localDevelopment ? '127.0.0.1' : '0.0.0.0';
const server = serve({ fetch: app.fetch, port: PORT, hostname }, () => {
  console.log(`Trainer API running on port ${PORT}`);
});
const stopRuntimeDiagnostics = startRuntimeDiagnostics(wcaDifficultyMemory);
// Restore an existing snapshot immediately. Stagger a full rebuild behind
// startup to avoid competing for disk with the other cold services.
void warmWcaDifficultyIndex(true);
setTimeout(() => void warmWcaDifficultyIndex(), 30_000).unref();
const stopAssistantWorker = durableAssistantWorker.start();
let draining = false;
server.once('close', async () => {
  await Promise.allSettled([stopRuntimeDiagnostics(), stopAssistantWorker(), stopProductAnalyticsReports()]);
  if (draining) process.exit(0);
});
injectWebSocket(server);

// PM2 sends SIGINT to the retiring worker after the replacement is listening.
// Stop accepting new requests and let pending HTTP responses finish. PM2's
// kill timeout bounds the drain for streams and upgraded connections.
if (process.env.pm_id !== undefined) {
  process.once('SIGINT', () => {
    draining = true;
    server.close();
  });
}
