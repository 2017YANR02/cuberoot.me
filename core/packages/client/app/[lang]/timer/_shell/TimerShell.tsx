'use client';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEntryRouter as useRouter } from '@/hooks/useEntryRouter';
import { useDouyinToolSurface } from '@/lib/douyin-content';
import { installedCommunityDisabled, isInstalledCommunityHref, useInstalledCommunityDisabled } from '@/lib/installed-content';
import { douyinContentAvailable } from '@cuberoot/shared/douyin-content';
import AppLink from '@/components/AppLink';

/**
 * TimerShell — the mode host for /timer.
 *
 * ?players=2..4 | net chooses multiplayer; absence means one player.
 * The URL adapter omits the default. players=1 renders SoloView; players>=2
 * renders BattleView (2 = the original versus/side duo, 3/4 = 田字格 grid);
 * players=net renders NetBattleView (多设备联机对战:创建/加入房间,各自设备
 * 计时,同一条打乱)。?room=CODE 的邀请链接即使没带 players 也强制进联机模式。
 * The old ?mode=solo|duo param and the solo/duo segmented pill are gone — the
 * single 人数 select (rendered here, injected into each view's chrome) is the
 * only switcher. Changing player count is a genuine big-mode switch between
 * full-screen experiences, so it pushes a history entry (history:'push') →
 * browser back / iOS edge-swipe returns to the previous count.
 *
 * SSG note: useQueryState calls useSearchParams, but app/[lang]/layout.tsx wraps
 * pages in <Suspense>, so static generation does not bail. To avoid an SSR /
 * hydration mismatch, wait until mount before choosing a view. Training deep
 * links must not briefly mount the ordinary timer and its input listeners.
 */

import { TimerConfirmProvider, TimerMenuHighlights, TimerNetOutboxNotice } from '@cuberoot/timer-ui';
import { netRecordingOutbox, timerWriteFailed, exportJson } from '../_lib/storage/db';
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useQueryState, createParser, parseAsString } from 'nuqs';
import ScrambleStatistics from '@/components/ScrambleStatistics';
import SoloView, { preloadTimerDataTools } from './SoloView';
import { WebTimerDevices } from '../_shared/WebTimerDevices';
import TimerSolverPanel, { SolverTargetContext } from '@cuberoot/timer-ui/TimerSolverPanel';
import { renderStudyLink } from '../_components/SolverHintPanel';
import type { EventId, TimerPracticeContent } from '@cuberoot/shared/timer';
import { battlePracticeHref } from '@/lib/timer-practice-navigation';
import { updateSettings } from '../_lib/settings';
import { set222Type } from '@/lib/scramble-222-mode';
import { tr } from '@/i18n/tr';
import { parseTrainingAssignmentDestination } from '@/lib/training-evidence';
import { useIsAdmin } from '@/lib/auth-store';
import TimerPresencePanel from '../_components/TimerPresencePanel';
import { useTimerPresence, type TimerPresenceReport } from '../_lib/presence';
import type { BattlePlayersMenu } from './useBattleToolbar';
import { TimerPlayersSelect, type TimerPlayersValue } from '@cuberoot/timer-ui';
import './timer-training-workspace.css';
import './timer-toolbar-spacing.css';
import { stageAssessmentReturn } from '@/lib/platform-stage-assessment';
import { ClientLoadStatus } from '@/components/StartupStatus';

// 对战两个视图连同 _battle 引擎和 battle.css
// 只在真的切到 players>=2 / net 时才下载 —— 静态 import 会把它们焊进首屏那个 chunk。
const BattleView = dynamic(() => import('./BattleView'), { ssr: false });
const NetBattleView = dynamic(() => import('./NetBattleView'), { ssr: false });
const LessonTaskView = dynamic(() => import('./LessonTaskView'), {
  ssr: false, loading: () => <ClientLoadStatus />,
});
const StageAssessmentView = dynamic(() => import('./StageAssessmentView'), {
  ssr: false, loading: () => <ClientLoadStatus />,
});
const TimerTrainingWorkspace = dynamic(() => import('./TimerTrainingWorkspace'), {
  ssr: false, loading: () => <ClientLoadStatus />,
});

type PlayersMode = number | 'net';

/** ?players= 解析:1..4 本机人数,'net' 联机对战;其余值归一到 1。 */
const parseAsPlayers = createParser<PlayersMode>({
  parse: (v) => {
    if (v === 'net') return 'net';
    const n = parseInt(v, 10);
    return Number.isFinite(n) ? Math.max(1, Math.min(4, n)) : 1;
  },
  serialize: (v) => String(v),
});

export default function TimerShell() {
  return <TimerMenuHighlights.Provider value><TimerModes /></TimerMenuHighlights.Provider>;
}

function TimerModes() {
  const communityDisabled = useInstalledCommunityDisabled();
  const douyin = useDouyinToolSurface();
  const search = useSearchParams();
  const pathname = usePathname();
  const lessonTask = search.get('lessonTask');
  const smartCubeTask = search.has('smartCubeTask');
  const assessing = !douyin && search.get('assess') === 'stage';
  const practiceAssessment = !douyin && search.get('assess') === 'practice';
  const router = useRouter();
  const [training] = useQueryState('training', parseAsString.withOptions({ history: 'push' }));
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator) || !navigator.onLine) return;
    const task = window.setTimeout(() => {
      // First-time users may not open settings or history before going offline.
      void import('@/lib/double-zbll').then(module =>
        module.cachePublicTimerShell(() => {}, false, preloadTimerDataTools),
      ).catch(() => {});
    }, 3500);
    return () => window.clearTimeout(task);
  }, []);
  const [failed, setFailed] = useState(timerWriteFailed);
  useEffect(() => {
    const refresh = () => setFailed(timerWriteFailed());
    window.addEventListener('timer-save-error', refresh);
    window.addEventListener('timer-saved', refresh);
    return () => { window.removeEventListener('timer-save-error', refresh); window.removeEventListener('timer-saved', refresh); };
  }, []);
  const notice = <>{failed && <div className="timer-save-error" role="alert" data-no-timer>
    {tr({zh:'成绩未保存。请先导出，再检查存储空间和其他计时页面。', en:'Unsaved solves. Export before checking storage or other timer tabs.'})}
    <button type="button" className="hint-btn" onClick={() => {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([exportJson()], { type:'application/json' }));
      link.download = 'cuberoot-recovery.json'; link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    }}>{tr({zh:'导出',en:'Export'})}</button>
  </div>}<TimerNetOutboxNotice outbox={netRecordingOutbox} language={tr({ en: 'en', zh: 'zh' }) as 'en' | 'zh'} /></>;
  const [mounted, setMounted] = useState(false);
  const [presenceReport, setPresenceReport] = useState<TimerPresenceReport>({
    normal: 1,
    smart: 0,
    mode: 'solo',
    players: 1,
    events: ['333'],
    results: [],
    devices: [],
  });
  const canViewPresence = useIsAdmin();
  const [playersParam, setPlayersParam] = useQueryState(
    'players',
    parseAsPlayers.withDefault(1).withOptions({ history: 'push', clearOnDefault: false }),
  );
  // ?room=CODE 邀请链接:没带 players 也进联机模式(链接可能被裁剪只剩 room)
  const [roomParam, setRoomParam] = useQueryState('room');
  const isNet = !smartCubeTask && lessonTask === null && !assessing && !practiceAssessment && !communityDisabled && !training && (playersParam === 'net' || (!!roomParam && typeof playersParam === 'number' && playersParam === 1));
  const playerCount = typeof playersParam === 'number' ? Math.max(1, Math.min(4, playersParam)) : 1;

  // 联机模式下 ?event= 没有意义(项目属于房间,各人在房里各自切)—— 清掉 Solo / Battle
  // 留下的残值。Battle 写的是「按玩家顺序逗号分隔」,4 人切过来会在地址栏留下
  // event=333,333,333,333;那串再切回单人还会被 Solo 当成已有 event 不再纠正。
  const [, setEventParam] = useQueryState('event');

  useEffect(() => { setMounted(true); }, []);
  useEffect(() => {
    if (isNet) void setEventParam(null, { history: 'replace' });
  }, [isNet, setEventParam]);

  const playersControl = (menu?: BattlePlayersMenu) => (
    <TimerPlayersSelect {...menu}
      className="timer-practice-players"
      value={menu?.value ?? (isNet ? 'net' : playerCount as TimerPlayersValue)}
      onChange={(value) => {
        if (value === 'net' && installedCommunityDisabled()) return;
        // 切离联机模式顺手清 ?room(否则 room 参数会把 players=1 又拽回联机);
        // 服务端玩家条目靠心跳超时标离线、24h TTL 清理,无需显式退房。
        if (value !== 'net') void setRoomParam(null);
        void setPlayersParam(value);
      }}
      ariaLabel={tr({ zh: '人数', en: 'Players' })}
      playerLabel={(count) => tr({ zh: `${count}人`, en: `${count}P` })}
      onlineLabel={tr({ zh: '联机', en: 'Online' })}
      onlineAvailable={!communityDisabled}
    />
  );
  const selectBattlePractice = (content: TimerPracticeContent, event: EventId) => {
    const href = pathname && battlePracticeHref(pathname, content, event);
    if (!href) return;
    if (content.timer) {
      updateSettings({ scrambleSource: 'random' });
      if (content.timer.type222) set222Type(content.timer.type222);
    }
    router.push(href, { scroll: false });
  };
  const presenceSnapshot = useTimerPresence(presenceReport, canViewPresence);
  const presenceControl = canViewPresence
    ? <TimerPresencePanel snapshot={presenceSnapshot} />
    : null;

  // A training deep link must never briefly mount Solo/Battle: those views own
  // keyboard and device listeners. Training has its own sole input owner.
  if (!mounted) return <ClientLoadStatus />;
  if (smartCubeTask && !douyin) {
    const target = parseTrainingAssignmentDestination(search.toString());
    if (search.get('smartCubeTask') !== '1' || !target?.assignmentId || lessonTask !== null
      || ['smartCubeTask', 'trainingOrg', 'trainingAssignment'].some(key => search.getAll(key).length !== 1)) {
      return <main role="alert">{tr({ zh: '任务链接无效，请从机构训练任务重新进入。', en: 'Invalid link. Reopen the assignment from your school.' })}</main>;
    }
    return <LessonTaskView lessonId={target.assignmentId} trainingOrg={target.organizationSlug} />;
  }
  if (lessonTask !== null && !douyin) return <LessonTaskView lessonId={lessonTask} version={search.get('taskVersion') ?? undefined} />;
  if (assessing) return <StageAssessmentView quick={search.get('quick') === '1'} returnTo={stageAssessmentReturn(search.get('return'))} />;
  if (communityDisabled && isInstalledCommunityHref('/timer?' + search.toString())) return <main role="status">
    <p>{tr({ zh: '此内容暂不在 App 中提供。', en: 'This content is not available in the app.' })}</p>
    <AppLink href="/timer">{tr({ zh: '计时', en: 'Timer' })}</AppLink>
  </main>;
  if (douyin && (smartCubeTask || lessonTask !== null || !douyinContentAvailable('/timer?' + search.toString()))) return <main role="status">
    <p>{tr({ zh: '抖音小程序提供基础计时，此训练模式暂不提供。', en: 'Douyin offers basic timing; this training mode is unavailable.' })}</p>
    <AppLink href="/timer">{tr({ zh: '基础计时', en: 'Basic timer' })}</AppLink>
  </main>;
  if (practiceAssessment) return <StageAssessmentView quick={search.get('quick') === '1'} eventId={search.get('event') ?? ''}
    returnTo={search.has('return') ? stageAssessmentReturn(search.get('return')) : tr({ zh: '/zh/platform', en: '/platform' })} />;
  const linkedScramble = search.get('scramble')?.trim();
  if (search.get('hints') === 'true' && linkedScramble) {
    const stage = search.get('stage');
    const target = stage ? { stage, subset: search.get('subset') ?? undefined,
      bottom: search.get('bottom') ?? undefined, optimal: search.get('optimal') ?? undefined } : null;
    return <SolverTargetContext.Provider value={target}>
      <TimerSolverPanel key={search.toString()} scramble={linkedScramble} suppressRail sheetOpen renderStudyLink={renderStudyLink}
      solutionsFooter={<ScrambleStatistics panel compId={search.get('compId')} event="333"
        scramble={search.get('statisticsScramble') || linkedScramble} solutionScramble={linkedScramble}
        optimalScramble={search.get('optimal') ?? undefined} resolveOriginal emptyContent={null} />}
      language={tr({ en: 'en', zh: 'zh' }) as 'en' | 'zh'}
      onSheetOpenChange={open => { if (!open) router.replace(pathname || '/timer'); }} />
    </SolverTargetContext.Provider>;
  }
  const timerLanguage = tr({ en: 'en', zh: 'zh' }) as 'en' | 'zh';
  if (training) {
    return <TimerConfirmProvider language={timerLanguage}><WebTimerDevices><TimerTrainingWorkspace /></WebTimerDevices></TimerConfirmProvider>;
  }

  // After mount, if
  // ?players=net we render <NetBattleView/>, ?players>=2 renders <BattleView/>;
  // the players select is injected into each view's chrome. Switching never
  // remounts the page — each view owns its own engine state.
  if (mounted && isNet) {
    return (
      <TimerConfirmProvider language={timerLanguage}>{notice}<NetBattleView
        playersControl={playersControl}
        presenceControl={presenceControl}
        onPresenceChange={setPresenceReport}
        onPracticeSelect={selectBattlePractice}
        onExitNet={() => { void setRoomParam(null); void setPlayersParam(1); }}
      /></TimerConfirmProvider>
    );
  }
  if (mounted && playerCount >= 2) {
    return (
      <TimerConfirmProvider language={timerLanguage}>{notice}<BattleView
        playerCount={playerCount}
        playersControl={playersControl}
        onPracticeSelect={selectBattlePractice}
        presenceControl={presenceControl}
        onPresenceChange={setPresenceReport}
      /></TimerConfirmProvider>
    );
  }

  return (
    <TimerConfirmProvider language={timerLanguage}><WebTimerDevices>{notice}<SoloView
      playersControl={douyin ? null : playersControl()}
      presenceControl={presenceControl}
      onPresenceChange={setPresenceReport}
    /></WebTimerDevices></TimerConfirmProvider>
  );
}
