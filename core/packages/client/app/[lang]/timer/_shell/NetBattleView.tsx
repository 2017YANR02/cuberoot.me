'use client';
import { useCopy } from '@/hooks/useCopy';
import { useBattleToolbar, useBattleMenuPressGuard, type BattlePlayersControl } from './useBattleToolbar';
import PageBackLink from '@/components/PageBackLink';
import type { MoveClockSample } from '@cuberoot/shared/smart-cube/move-clock';
import { STACKMAT_PAD_HOLD_MS, usesStackmatPads } from '@/components/stackmat-catalog';
import { SoloDigits } from '../_components/TimerReadout';
import { createRunningClock } from '../_shared/runningClock';
import { TimerNetPkArena, TimerRemoteLiveCube, useNetBattleLiveView } from '@cuberoot/timer-ui';

import {
  TimerNetBattleEvent,
  TimerNetBattlePage,
  browserClipboardTransport,
  useNetBattleCountdown,
  useNetRecentRooms,
  type TimerNetBattleStageProps,
} from '@cuberoot/timer-ui';

import { joinOrRestoreNetRoom, netRoomGoneReason, NetRoomController, startNetRoomPolling, startNetRoomRestore } from '@cuberoot/shared/timer';


import type { CubeMoveMetadata } from '../_lib/bluetooth';

/**
 * NetBattleView — /timer 的「联机对战」模式(?players=net)。
 *
 * 多设备对战:每人用自己的设备,一人创建房间(拿到 4 位数字房间码 / 邀请链接),其余人
 * 加入;全房共用同一条打乱,各自在本机计时,成绩与实时状态互相可见,任一玩家可开
 * 下一轮(CAS)。参照 /alg 训练器协同房间的成熟模式:HTTP 轮询(1s,no-store)+
 * PG 单行 jsonb 原子合并(见 lib/battle-room-api.ts / server routes/battle_rooms.ts);
 * 智能魔方实况单独走不落库的 WebSocket relay,不改变房间状态的权威来源。
 *
 * 本机计时完整复用 Solo 的 useTimer 状态机 + TimingSurface 呈现(观察/hold/精度/
 * 字体等沿用用户的 timer 设置);对手「计时中」的滚动读数是本地推算:status 上报
 * 起表时刻(服务器时钟),客户端用轮询响应的 now 估时钟偏移后本地滚动,停表后以
 * 上报的最终成绩为准。
 *
 * 身份:无需登录,随机 playerId;sessionStorage 使用 shared 的 NetBattleSession
 * schema 保存私有 capability，刷新页面原地恢复身份(不重复加入);昵称记 localStorage。
 *
 * 房主:建房者是首任房主,可转让、可踢人、可改房设(授权在服务端,按钮只是装饰)。
 * 房设「同时开始计时」开启后,本轮在线未交卷的人(≥2)全部点过准备,服务端落一个
 * start_at,各端按时钟偏移换算到本机同一时刻,倒计时归零 → timer.startNow() 同时起表
 * (倒计时即观察,不再走 inspection)。
 *
 * 智能魔方(蓝牙):与 Solo 共用 useBluetoothCube + BluetoothModal。房内做两件事 ——
 * ①魔方回到还原态即停表(与 Solo 完全一致);②赛前自动预备。自动预备在「同时起表」
 * 的门控期 / 倒计时期被完整禁用(理由见 autoReadyEnabled 处的长注释):那种房里按下
 * 的语义是「向全房上报准备」,不是「起自己的表」,不能交给魔方代劳。
 */

import { useQueryState } from 'nuqs';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';



import { EventIcon } from '@/components/EventIcon';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { tr, useLang } from '@/i18n/tr';
import { useAuthUser } from '@/lib/auth-store';
import { persistItem } from '@/lib/safe-storage';
import { shouldIgnoreTimerTarget } from '@/lib/timer-ignore-target';
import { getPerson, type WcaPersonLite } from '@/lib/wca-api';
import { eventDisplayName } from '@/lib/wca-events';
import { LiveSmartCubeAnchor, type LiveSmartCubeAnchorSnapshot } from '@cuberoot/shared/smart-cube/anchor';
import { formatScrambleForEvent } from '@cuberoot/shared/sq1-notation';
import {
  NetBattleAttemptRecorder,
  indexNetRecordedReplays,
  TIMER_EVENT_PICKER_GROUPS,
  netAttemptSolveId,
  timerSupportsNetBattleSmartCube,
  type NetRecordedAttempt,
} from '@cuberoot/shared/timer';
import {
  TimerCubePreview,
  timerCubePreviewAspect,
  TimerDeviceCenter,
  TimerPuzzlePicker,
  TimerPracticeContentPicker,
  TimerRoomIdentity,
  timerRoomPlayerName,
} from '@cuberoot/timer-ui';
import { useVideoRoom } from '../_battle/VideoStrip';
import BluetoothModal from '@/components/BluetoothModal';
import LiveCubeState from '../_components/LiveCubeState';
import { useBluetoothCube } from '../_lib/bluetooth';
import { useAutoReady } from '../_lib/bluetooth/auto_ready';
import { installFakeCube } from '../_lib/bluetooth/fake_cube';
import { mirrorForBrand, sensorBasisForBrand, type Quat } from '../_lib/bluetooth/orientation';
import { createSmartCubeGuidanceController, type SmartCubeGuidanceState } from '@cuberoot/shared/smart-cube/scramble-guidance';
import { smartCubeTargetFacelets } from '@cuberoot/shared/smart-cube/cubie';
import { fixupScramble } from '../_lib/bluetooth/scramble_fixup';
import { normalizeWcaScramble } from '@cuberoot/shared/normalize-wca-scramble';
import { fromFaceletString } from '../_lib/cube/state';
import { useNetBattleLiveCube, type NetBattleLiveCubePlayer } from '../_lib/net-battle-live';
import type { TimerPresenceReport } from '../_lib/presence';
import { getSettings, updateSettings, useSettings } from '../_lib/settings';
import { timerSound } from '../_lib/sound';
import { formatMs } from '../_lib/stats';
import { getActiveSessionId, loadAllSessionData, makeSolve, netRecordingOutbox, subscribeNetSolveSaved } from '../_lib/storage/db';
import type { EventId, Solve } from '../_lib/types';
import { formatInspectionDisplay, inspectionPenalty } from '../_shared/inspection';
import { useTimer, type SolveResult } from '../_shared/useTimer';

import {
  createNetRoom,
  ensureNetScramble,
  getNetRoom,
  joinNetRoom,
  leaveNetRoom,
  nextNetRound,
  postNetAdmin,
  postNetEvent,
  postNetKick,
  postNetStatus,
  postNetSyncStart,
  renameNetPlayer,
  type NetBattleCredentials,
  type NetBattleEventId,
  type NetIdentity,
  type NetPenalty,
  type NetRoomState,
} from '@/lib/battle-room-api';
import {
  NET_EVENTS,
  blendClockOffset,
  createNetAdmissionGate,
  decodeNetBattleSession,
  isNetAdmin,
  isNetBattleRoomCode,
  isNetOnline,
  isNetRoundParticipant,
  isRoundComplete,
  myScramble,
  netErrorMessage,
  netEventToSelectorId,
  normalizeNetBattleRoomCode,
  pendingCount,
  playerEventOf,
  selectorIdToNetEvent,
  syncGate,
  type NetBattleSession,
} from '@/lib/battle-room-logic';

// BluetoothModal 与打乱条(.scramble-strip / .timer-modal*)的样式都在 timer.css。
import { timerPracticeContents, type TimerPracticeContent } from '@/lib/timer-practice-navigation';
import '../timer.css';
import './net.css';
import './shell.css';

const LS_NAME = 'net_battle_name';
const SS_KEY = 'net_battle_session';
const ReconstructModal = dynamic(() => import('../_components/ReconstructModal'), { ssr: false });
const ReconstructReport = dynamic(() => import('../_components/ReconstructReport'), { ssr: false });
/** 访客不填昵称时的回落名(与服务端 sanitizeName 的默认值一致)。 */
const GUEST_NAME = 'Cuber';
type SavedSession = NetBattleSession;

/** 服务端给重名加的「 (2)」尾巴。 */
const DEDUP_SUFFIX_RE = / \(\d+\)$/;
/** 剥掉去重后缀,拿到基名。判「名字是不是已经对了」用它。 */
const baseName = (n: string) => n.replace(DEDUP_SUFFIX_RE, '');

/** Pure modifier keys and browser shortcut chords must not stop an active online solve. */
export function isNetBattleIgnoredRunningKey(
  e: Pick<KeyboardEvent, 'key' | 'metaKey' | 'ctrlKey' | 'altKey'>,
): boolean {
  return e.metaKey || e.ctrlKey || e.altKey || e.key === 'Escape'
    || e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta';
}

export function resolveNetBattlePressDownAction(opts: {
  phase: string;
  canSolve: boolean;
  hasMyResult: boolean;
  roundSettled: boolean;
  startAt: number | null;
  gated: boolean;
  cubeConnected?: boolean;
}): 'stop' | 'advance' | 'toggle-ready' | 'start-or-arm' | 'ignore' {
  if (opts.phase === 'running') return opts.cubeConnected ? 'ignore' : 'stop';
  if (!opts.canSolve) return opts.hasMyResult && opts.roundSettled ? 'advance' : 'ignore';
  if (opts.startAt !== null) return 'ignore';
  if (opts.gated) return 'toggle-ready';
  return 'start-or-arm';
}

/**
 * 房里挂出去的名字是 WCA 名册原名(`Ruimin Yan (颜瑞民)`),渲染按站内规范去括号 ——
 * 中文界面只留中文名,和 /wca 各页(displayCuberName)一个样。
 * 自由昵称原样输出:那不是 WCA 名,里头的括号是用户自己写的。
 * 去重后缀留在末尾,否则两个同名的人在名单上又长得一模一样。
 */
function netPlayerName(p: { name: string; wcaId?: string }, isZh: boolean): string {
  return timerRoomPlayerName(p, isZh ? 'zh' : 'en');
}

function readSession(): SavedSession | null {
  try {
    const raw = sessionStorage.getItem(SS_KEY);
    if (!raw) return null;
    return decodeNetBattleSession(JSON.parse(raw));
  } catch { return null; }
}

/** 联机房间项目选择器的可选项(WCA id 形式,顺序即 NET_EVENTS)。 */
const NET_SELECTOR_EVENTS = NET_EVENTS.map(netEventToSelectorId);

interface NetBattleViewProps {
  /** 人数下拉(TimerShell 构建),注入到顶栏 */
  playersControl?: BattlePlayersControl;
  onPracticeSelect: (entry: TimerPracticeContent, event: EventId) => void;
  presenceControl?: ReactNode;
  onPresenceChange?: (report: TimerPresenceReport) => void;
  /** 彻底退出联机模式(清 room + 人数回单人)。 */
  onExitNet?: () => void;
}

export default function NetBattleView({ playersControl, onPracticeSelect, presenceControl, onPresenceChange, onExitNet }: NetBattleViewProps) {
  useDocumentTitle('联机对战', 'Online Battle');
  const language = useLang();
  const isZh = language === 'zh';
  const settings = useSettings();
  const authUser = useAuthUser();

  // ── 房间状态 ────────────────────────────────────────────────
  const [roomParam, setRoomParam] = useQueryState('room');
  const [room, setRoom] = useState<NetRoomState | null>(null);
  const { rooms: recentRooms, remember: rememberRoom, forget: forgetRoom } = useNetRecentRooms();
  const [pid, setPid] = useState<string | null>(null);
  const [playerToken, setPlayerToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const activeRoomCode = room?.code;
  useEffect(() => {
    if (!err || !activeRoomCode) return;
    const timeout = setTimeout(() => setErr(null), 5_000);
    return () => clearTimeout(timeout);
  }, [err, activeRoomCode]);
  const [showStats, setShowStats] = useState(false);
  const [showTimerSettings, setShowTimerSettings] = useState(false);
  const overlayOpenRef = useRef(false);
  const [historyReplays, setHistoryReplays] = useState<ReadonlyMap<string, Solve>>(() => new Map());
  const [inspectRound, setInspectRound] = useState<number | null>(null);
  useEffect(() => {
    if (!showStats) return;
    const refresh = () => setHistoryReplays(indexNetRecordedReplays(loadAllSessionData().map(entry => entry.byEvent)));
    refresh();
    return subscribeNetSolveSaved(refresh);
  }, [showStats]);
  const [showAdmin, setShowAdmin] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  /** 邀请二维码弹窗(队友扫码直接落加入页)。建房时自动弹一次,所以要声明在 doCreate 之前。 */
  const [qrOpen, setQrOpen] = useState(false);
  const roomRef = useRef(room); roomRef.current = room;
  const roomControllerRef = useRef(new NetRoomController());
  const roomController = roomControllerRef.current;
  /** Synchronous latch + monotonic intent; React state alone cannot stop same-tick double submit. */
  const admissionGateRef = useRef<ReturnType<typeof createNetAdmissionGate> | null>(null);
  admissionGateRef.current ??= createNetAdmissionGate();
  const admissionGate = admissionGateRef.current;
  useEffect(() => () => { admissionGate.cancel(); roomController.deactivate(); }, [admissionGate, roomController]);
  const pidRef = useRef(pid); pidRef.current = pid;
  const credentialsRef = useRef<NetBattleCredentials | null>(null);
  credentialsRef.current = pid && playerToken ? { playerId: pid, playerToken } : null;
  /** 服务器时钟 - 本机时钟(EMA;对手滚动读数换算用)。 */
  const offsetRef = useRef<number | null>(null);

  // ── 大厅表单 ────────────────────────────────────────────────
  // 访客自由昵称(未选 WCA 选手时用)。同步读 localStorage 而不是挂 effect 补:扫码进来
  // 的自动加入在首个 effect pass 就要拿到昵称,effect 补的值那时还没写进 identity。
  // allow-hydration-volatile-state: NetBattleView 只在 TimerShell 的 mounted 门控后渲染(服务端永远是 SoloView),
  // 这里读 localStorage 不会造成 hydration 错配;window 判空只是防守。
  const [name, setName] = useState(() => {
    if (typeof window === 'undefined') return '';
    try { return localStorage.getItem(LS_NAME) || ''; } catch { return ''; }
  });
  const [picked, setPicked] = useState<WcaPersonLite | null>(null); // 访客选中的 WCA 选手
  const [joinCode, setJoinCode] = useState('');
  const [lobbyEvent, setLobbyEvent] = useState<NetBattleEventId>('333');
  // 登录用户名下 WCA ID 在名册上的那条记录。账号的 display_name 未必等于 WCA 姓名
  // (邮箱/手机注册、之后才绑 WCA 的账号,display_name 是自己起的),而房里该显示的是
  // WCA 名册上的名字 —— 对手照着它就能去 /person 查到人。取不到就退回账号名。
  const [wcaSelf, setWcaSelf] = useState<WcaPersonLite | null>(null);
  const selfWcaId = authUser?.wcaId || '';
  useEffect(() => {
    if (!selfWcaId) { setWcaSelf(null); return; }
    let dead = false;
    void getPerson(selfWcaId).then((p) => { if (!dead && p) setWcaSelf(p); }).catch(() => { });
    return () => { dead = true; };
  }, [selfWcaId]);

  // 身份:登录用户用 WCA 姓名+ID(不填昵称);访客选了 WCA 选手用其姓名+ID,否则用自由昵称。
  // 访客什么都不填也能开房/加入 —— 回落默认名(与服务端 sanitizeName 同一个 'Cuber',
  // 重名由服务端加 (2)(3) 后缀)。身份永不为 null:否则未登录用户会撞上「按钮灰着、
  // 房间码填满也毫无反应」的死路。
  const identity: NetIdentity = useMemo(() => {
    if (authUser) return {
      name: wcaSelf?.name || authUser.name,
      wcaId: authUser.wcaId || undefined,
      iso2: wcaSelf?.country_iso2 || authUser.country || undefined,
    };
    if (picked) return { name: picked.name, wcaId: picked.id, iso2: picked.country_iso2 || undefined };
    return { name: name.trim() || GUEST_NAME };
  }, [authUser, wcaSelf, picked, name]);
  const identityRef = useRef(identity); identityRef.current = identity;

  const adopt = useCallback((state: NetRoomState, credentials: NetBattleCredentials, nm: string) => {
    credentialsRef.current = credentials;
    pidRef.current = credentials.playerId;
    setPid(credentials.playerId);
    setPlayerToken(credentials.playerToken);
    roomController.activate(state, credentials);
    setErr(null);
    try { sessionStorage.setItem(SS_KEY, JSON.stringify({ code: state.code, ...credentials, name: nm } satisfies SavedSession)); } catch { /* ignore */ }
    if (nm) persistItem(LS_NAME, nm);
  }, [roomController]);

  // ── 计时器(复用 Solo 的状态机;设置沿用用户 timer 设置)──────
  useSyncExternalStore(netRecordingOutbox.subscribe, netRecordingOutbox.getSnapshot, netRecordingOutbox.getSnapshot);
  const myResult = room && pid ? netRecordingOutbox.result({ code: room.code, playerId: pid, round: room.round })
    ?? room.results[String(room.round)]?.[pid] : undefined;
  const myEvent = room && pid ? playerEventOf(room, pid) : (room?.event ?? '333');
  useEffect(() => {
    if (activeRoomCode && pid) rememberRoom({ code: activeRoomCode, event: myEvent });
  }, [activeRoomCode, pid, myEvent, rememberRoom]);
  const onlinePlayerCount = room
    ? Math.max(1, Object.values(room.players).filter(player => isNetOnline(player, room.now)).length)
    : 1;
  /** A synchronized countdown freezes its roster. Players outside it observe this round but
      cannot accidentally start or submit a solve until the next round. */
  const inRoundRoster = !!room && isNetRoundParticipant(room, pid);
  const canSolve = !!room && !!pid && inRoundRoster && !myResult && !!myScramble(room, pid);
  const complete = room ? isRoundComplete(room) : false;
  /** 还没交本轮成绩的在线玩家数。 */
  const waiting = room ? pendingCount(room) : 0;
  /** 本轮已无人可等(全交卷,或房里只剩我)。isRoundComplete 在「在线不足 2 人」时
      恒 false(那是同时起表门控的口径),单独用它会让一个人开好房等朋友时既看到
      「还差 0 人」,又按不动空格开下一轮。 */
  const roundSettled = !!room && (complete || waiting === 0);
  const canSolveRef = useRef(canSolve); canSolveRef.current = canSolve;

  // ── 房主 / 同时开始 ─────────────────────────────────────────
  const iAmAdmin = !!room && isNetAdmin(room, pid);
  const gate = room
    ? syncGate(room, pid)
    : { gated: false, ready: false, waiting: 0 };
  const startAt = room?.startAt ?? null;
  const settingsOpen = showTimerSettings && !(startAt !== null && inRoundRoster && !myResult);
  useEffect(() => {
    if (showTimerSettings && !settingsOpen) setShowTimerSettings(false);
  }, [showTimerSettings, settingsOpen]);
  const gateRef = useRef(gate.gated); gateRef.current = gate.gated;
  const startAtRef = useRef(startAt); startAtRef.current = startAt;

  const advance = useCallback((force = false) => {
    void roomController.advance(nextNetRound, force);
  }, [roomController]);

  // 双方交卷后不自动推进；每台设备在自己的下一次操作时独立进入下一轮。

  // 改自己的项目(仅本轮尚未交卷时可改)。服务端用共享生成器 set-if-absent 回填。
  const changeEvent = useCallback((selId: string) => {
    const r = roomRef.current, auth = credentialsRef.current;
    if (!r || !auth || netRecordingOutbox.result({ code: r.code, playerId: auth.playerId, round: r.round })) return;
    const ev = selectorIdToNetEvent(selId);
    if (!ev || ev === playerEventOf(r, auth.playerId)) return;
    void roomController.execute(() => postNetEvent(r.code, auth, ev), { onSuccess: () => timerReset() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomController]);

  const netAttemptRef = useRef(new NetBattleAttemptRecorder());
  const [recordedSolve, setRecordedSolve] = useState<NetRecordedAttempt | null>(null);
  const onSolve = useCallback((res: SolveResult) => {
    const completed = netAttemptRef.current.finish(res);
    if (!completed) return;
    if (completed.record) {
      setRecordedSolve(completed.record);
      void netRecordingOutbox.enqueue(completed.record, true).then(() => roomController.poll(getNetRoom));
    }

  }, [roomController]);

  const [runningClock] = useState(createRunningClock);
  const timer = useTimer(onSolve, (startedAtMs, cubeStart) => {
    const r = roomRef.current, auth = credentialsRef.current;
    if (!r || !auth) return;
    setRecordedSolve(null);
    const event = playerEventOf(r, auth.playerId);
    const scramble = myScramble(r, auth.playerId) ?? '';
    const identity = makeSolve({ event, scramble, timeMs: 0, penalty: 'ok' });
    const bt = btStatusRef.current;
    netAttemptRef.current.begin({
      code: r.code, playerId: auth.playerId, round: r.round,
      sessionId: getActiveSessionId(), id: netAttemptSolveId({ code: r.code, playerId: auth.playerId, round: r.round }), ts: identity.ts, event, scramble
    },
      startedAtMs, bt?.connected ? { model: bt.brand, name: bt.deviceName } : undefined, cubeStart);
    phaseRef.current = 'running';
  }, undefined, undefined, runningClock.update);
  const phaseRef = useRef(timer.phase); phaseRef.current = timer.phase;
  const cubeStartedRef = useRef(false);
  useEffect(() => {
    if (timer.phase !== 'running') cubeStartedRef.current = false;
    if (timer.phase === 'idle') netAttemptRef.current.reset();
  }, [timer.phase]);

  // 实时状态上报(观察中/计时中)— 纯装饰,失败静默
  useEffect(() => {
    const r = roomRef.current, auth = credentialsRef.current;
    if (!r || !auth) return;
    if (timer.phase === 'inspecting') void roomController.execute(() => postNetStatus(r.code, auth, 'inspecting'), { quiet: true });
    else if (timer.phase === 'running') void roomController.execute(() => postNetStatus(r.code, auth, 'solving'), { quiet: true });
  }, [timer.phase]);

  // ── 同时开始:准备开关 + 倒计时归零同时起表 ────────────────────
  const { reset: timerReset, startNow: timerStartNow } = timer;

  /** 切换自己的「准备」状态;最后一个准备的人这一跳会带回 startAt(服务端落的倒计时起点)。 */
  const toggleReady = useCallback(() => {
    const r = roomRef.current, auth = credentialsRef.current;
    if (!r || !auth) return;
    const next = r.players[auth.playerId]?.ph === 'ready' ? 'idle' : 'ready';
    if (next === 'ready' && getSettings().soundsEnabled) timerSound.warmupSound();
    void roomController.execute(() => postNetStatus(r.code, auth, next));
  }, [roomController]);

  const hasResult = myResult !== undefined;
  const countdown = useNetBattleCountdown({
    scope: room && pid ? [room.code, room.round, pid].join(':') : null,
    startAt, eligible: inRoundRoster && !hasResult, offset: offsetRef, play: timerSound.play,
    onStart: late => {
      const r = roomRef.current, id = pidRef.current;
      if (!r || !id || r.results[String(r.round)]?.[id] || phaseRef.current === 'running') return;
      timerStartNow(late);
    },
  });

  useEffect(() => {
    if (!hasResult && (phaseRef.current === 'idle' || phaseRef.current === 'stopped')) {
      void roomController.clearAbandonedPhase(postNetStatus);
    }
  }, [room, hasResult, timer.phase, roomController]);

  // 新一轮到达(自己开的或轮询收到):计时器空闲/停止时归零;计时中不打断
  const prevRoundRef = useRef<number | null>(null);
  useEffect(() => {
    if (!room) { prevRoundRef.current = null; return; }
    if (prevRoundRef.current !== null && room.round > prevRoundRef.current) {
      const ph = phaseRef.current;
      if (ph === 'idle' || ph === 'stopped') timerReset();
    }
    prevRoundRef.current = room.round;
  }, [room, timerReset]);

  // ── 轮询(1s;标签页隐藏时暂停,回来立即刷)────────────────────
  const handleRoomGone = useCallback((msg: string) => {
    admissionGate.cancel();
    setBusy(false);
    roomController.deactivate();
    timerReset();
    netAttemptRef.current.reset();
    setRecordedSolve(null);
    setRoom(null); setPid(null); setPlayerToken(null); setErr(msg);
    roomRef.current = null; credentialsRef.current = null;
    setShowAdmin(false); setShowStats(false); setInspectRound(null); setShowTimerSettings(false); setRenameOpen(false); setQrOpen(false);
    offsetRef.current = null;
    try { sessionStorage.removeItem(SS_KEY); } catch { /* ignore */ }
    void setRoomParam(null);
  }, [admissionGate, setRoomParam]);

  roomController.callbacks = {
    onState: state => {
      roomRef.current = state;
      offsetRef.current = blendClockOffset(offsetRef.current, state.now, Date.now());
      setRoom(state);
    },
    onError: error => setErr(tr(netErrorMessage(error))),
    onGone: reason => {
      const code = roomRef.current?.code;
      if (code) forgetRoom(code, reason);
      handleRoomGone(tr(netErrorMessage(new Error(reason))));
    },
    isTiming: () => phaseRef.current === 'running',
  };
  const code = room?.code ?? null;
  useEffect(() => {
    if (!code || !pid || !playerToken) return;
    return startNetRoomPolling(roomController, getNetRoom, {
      visible: () => !document.hidden,
      subscribeWake: wake => {
        document.addEventListener('visibilitychange', wake);
        window.addEventListener('online', wake);
        return () => { document.removeEventListener('visibilitychange', wake); window.removeEventListener('online', wake); };
      },
    });
  }, [code, pid, playerToken, roomController]);

  // 计时中的玩家滚动读数:rAF 直接写 span.textContent(0.01s 精度,60fps 平滑),
  // 不走 React 重渲(同 Solo 计时器的做法)—— 否则整个 NetBattleView 每帧重渲太重。
  // 读数 = 本地估算:(本机时钟 + 时钟偏移)- 该玩家上报的起表时刻。停表/离开自动停。
  useEffect(() => {
    if (!room) return;
    const anySolving = Object.values(room.players)
      .some((p) => p.ph === 'solving' && isNetOnline(p, room.now));
    if (!anySolving) return;
    let raf = 0;
    const tick = () => {
      const r = roomRef.current;
      if (r) {
        const est = Date.now() + (offsetRef.current ?? 0);
        for (const [id2, p] of Object.entries(r.players)) {
          if (p.ph !== 'solving') continue;
          const el = document.getElementById(`net-live-${id2}`);
          if (el) el.textContent = formatMs(Math.max(0, est - p.at), 2);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [room]);

  // 我的项目当前轮打乱缺失 → 请求服务端共享生成器 set-if-absent 回填。
  useEffect(() => {
    const auth = credentialsRef.current;
    if (!room || !auth) return;
    const ev = playerEventOf(room, auth.playerId);
    if (room.scrambles?.[ev]) return;
    void roomController.ensure(ev, () => ensureNetScramble(room.code, auth, ev));
  }, [room, pid, playerToken, roomController]);

  // ── 建房 / 加入 / 恢复 / 离开 ───────────────────────────────
  const doCreate = useCallback(() => {
    const id = identityRef.current;
    const intent = admissionGate.beginExclusive();
    if (intent === null) return;
    setBusy(true); setErr(null);
    const ev = lobbyEvent;
    void createNetRoom(ev, id)
      // 建完就把二维码摆出来:开房的下一步必然是喊人进来,不该还要自己去找那个按钮。
      // (加入房间不弹 —— 那边人已经在房里了。)
      .then(({ state, credentials }) => {
        if (!admissionGate.isCurrent(intent)) {
          void leaveNetRoom(state.code, credentials).catch(() => { });
          return;
        }
        adopt(state, credentials, id.name); void setRoomParam(state.code); setQrOpen(true);
      })
      .catch((e: Error) => { if (admissionGate.isCurrent(intent)) setErr(tr(netErrorMessage(e))); })
      .finally(() => { if (admissionGate.finish(intent)) setBusy(false); });
  }, [admissionGate, lobbyEvent, adopt, setRoomParam]);

  const inviteCode = roomParam ? normalizeNetBattleRoomCode(roomParam) : null;
  const attemptedInvite = useRef<{ code: string; intent: number } | null>(null);
  const doJoin = useCallback((rawCode: string) => {
    const codeUp = normalizeNetBattleRoomCode(rawCode);
    const id = identityRef.current;
    if (!isNetBattleRoomCode(codeUp)) {
      admissionGate.cancel();
      setErr(tr({ zh: '房间码必须是 4 位数字', en: 'Room code must be exactly four digits' }));
      void setRoomParam(null);
      return;
    }
    const intent = admissionGate.beginExclusive();
    if (intent === null) return;
    if (codeUp === inviteCode) attemptedInvite.current = { code: codeUp, intent };
    setBusy(true); setErr(null);
    void joinOrRestoreNetRoom({
      code: codeUp, identity: id, load: async () => readSession(),
      clear: async () => { sessionStorage.removeItem(SS_KEY); },
      current: () => admissionGate.isCurrent(intent),
      client: { getNetRoom, joinNetRoom },
    }).then(admission => {
      if (!admission) return;
      const { state, credentials, name, restored } = admission;
      if (!admissionGate.isCurrent(intent)) {
        if (!restored) void leaveNetRoom(state.code, credentials).catch(() => undefined);
        return;
      }
      if (restored) setName(name);
      adopt(state, credentials, name); setJoinCode(''); void setRoomParam(state.code);
    }).catch(error => {
      if (!admissionGate.isCurrent(intent)) return;
      forgetRoom(codeUp, netRoomGoneReason(error));
      setErr(tr(netErrorMessage(error)));
    }).finally(() => { if (admissionGate.finish(intent)) setBusy(false); });
  }, [admissionGate, adopt, forgetRoom, inviteCode, setRoomParam]);

  // 邀请链接 / 扫码 ?room=CODE:直接进房,不停确认页 —— 扫码的人要的就是「进这个房」,
  // 中间再插一屏点「加入」纯属挡路。身份取现成的(登录用户 = WCA 姓名,访客 =
  // localStorage 记的昵称,都没有就回落 Cuber,重名由服务端加 (2)(3))。
  // 先试 sessionStorage 同码恢复:刷新页面原地回到同一个 pid,不在玩家条里多一个自己。
  useEffect(() => {
    // A failed automatic join waits for an explicit retry only on that URL.
    // Supersede its request on navigation so a late response cannot reclaim the lobby.
    const previous = attemptedInvite.current;
    if (previous && previous.code !== inviteCode) {
      attemptedInvite.current = null;
      if (busy && admissionGate.isCurrent(previous.intent)) {
        admissionGate.cancel();
        setBusy(false);
      }
    }
    if (inviteCode === null || room || busy || attemptedInvite.current) return;
    const intent = admissionGate.beginBackground();
    if (intent === null) return;
    const codeUp = inviteCode;
    const stop = startNetRoomRestore({
      current: () => admissionGate.isCurrent(intent),
      load: async () => { const session = readSession(); return session?.code === codeUp ? session : null; },
      getRoom: getNetRoom,
      clear: async () => { try { sessionStorage.removeItem(SS_KEY); } catch { /* ignore */ } },
      restored: (session, state) => adopt(state, session, session.name),
      missing: () => doJoin(codeUp),
      gone: forgetRoom,
      error: error => setErr(tr(netErrorMessage(error))),
    });
    return () => {
      stop();
      if (admissionGate.isCurrent(intent)) admissionGate.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inviteCode, room, busy, admissionGate, adopt, doJoin, forgetRoom]);

  // ── 房主操作(授权在服务端;这里只管发请求 + 同步状态)────────────
  const setSyncStart = useCallback((v: boolean) => {
    const r = roomRef.current, auth = credentialsRef.current;
    if (!r || !auth) return;
    void roomController.execute(() => postNetSyncStart(r.code, auth, v));
  }, [roomController]);

  const transferAdmin = useCallback((target: string) => {
    const r = roomRef.current, auth = credentialsRef.current;
    if (!r || !auth) return;
    void roomController.execute(() => postNetAdmin(r.code, auth, target), { onSuccess: () => setShowAdmin(false) });
  }, [roomController]);

  const kickPlayer = useCallback((target: string) => {
    const r = roomRef.current, auth = credentialsRef.current;
    if (!r || !auth) return;
    void roomController.execute(() => postNetKick(r.code, auth, target));
  }, [roomController]);

  // ── 房内改名 ────────────────────────────────────────────────
  const doRename = useCallback((next: NetIdentity, onSuccess?: () => void) => {
    const r = roomRef.current, auth = credentialsRef.current;
    if (!r || !auth) return;
    void roomController.execute(() => renameNetPlayer(r.code, auth, next), { onSuccess });
    // 记的是「我要的名字」而不是服务端去重后的结果:存下 'Cuber (2)' 的话,
    // 下次进别的房就成了 'Cuber (2) (2)'。
    if (!authUser && next.name) persistItem(LS_NAME, next.name);
  }, [roomController, authUser]);

  // 登录用户的房内名字跟着账号走(所以不给他们改名入口)。建房/加入时已经用的是账号名,
  // 但 WCA 官方姓名是异步查回来的,晚到就在这儿补一次。
  // 比的是**基名**:房里已有同名时服务端会加 (2) 后缀,拿带后缀的名字去比会次次判「不等」,
  // 变成每秒一次的改名风暴(轮询每秒换一个 room 对象)。
  const nameSyncRef = useRef('');
  useEffect(() => {
    if (!authUser || !room || !pid) return;
    const want = identity.name;
    const cur = room.players[pid]?.name;
    if (!want || !cur || baseName(cur) === want) return;
    const key = `${room.code}:${want}`;
    if (nameSyncRef.current === key) return;
    nameSyncRef.current = key;
    doRename(identity);
  }, [authUser, room, pid, identity, doRename]);

  const doLeave = useCallback(() => {
    const r = roomRef.current, auth = credentialsRef.current;
    roomController.deactivate();
    admissionGate.cancel();
    setBusy(false);
    netAttemptRef.current.reset();
    setRecordedSolve(null);
    setRoom(null); setPid(null); setPlayerToken(null); setErr(null);
    roomRef.current = null; credentialsRef.current = null;
    setShowAdmin(false); setShowStats(false); setInspectRound(null); setShowTimerSettings(false); setRenameOpen(false); setQrOpen(false);
    offsetRef.current = null;
    prevRoundRef.current = null;
    try { sessionStorage.removeItem(SS_KEY); } catch { /* ignore */ }
    void setRoomParam(null);
    timerReset();
    if (r && auth) void leaveNetRoom(r.code, auth).catch(() => { });
  }, [admissionGate, setRoomParam, timerReset]);

  // ── 智能魔方(蓝牙)──────────────────────────────────────────
  // 与 Solo 同一个 hook + 同一个弹窗(不 fork BluetoothModal)。房内只接两件事:
  // 还原即停表、赛前自动预备。手动 MAC 输入沿用 Solo 那套「延迟 promise」:
  // hook 需要 MAC 时挂起,弹窗把用户输入的值 resolve 回去。
  const [bluetoothOpen, setBluetoothOpen] = useState(false);
  const bluetoothButtonRef = useRef<HTMLButtonElement>(null);
  const [bluetoothConnectAttempt, setBluetoothConnectAttempt] = useState<Promise<void> | null>(null);
  const [macPrompt, setMacPrompt] = useState<{ deviceName: string; isWrongKey?: boolean } | null>(null);
  const macResolverRef = useRef<((m: string | null) => void) | null>(null);
  const requestMac = useCallback((deviceName: string, isWrongKey?: boolean) => new Promise<string | null>((resolve) => {
    macResolverRef.current = resolve;
    setMacPrompt({ deviceName, isWrongKey });
  }), []);
  const resolveMac = useCallback((mac: string | null) => {
    macResolverRef.current?.(mac);
    macResolverRef.current = null;
    setMacPrompt(null);
  }, []);

  const [btNotice, setBtNotice] = useState<string | null>(null);

  // hook 只给一个 onMove;订阅者(自动预备、实况魔方和录制)统一从这里分发,与 Solo 的
  // bluetoothSubscribersRef 同构,避免为每条消费路径各自读一套蓝牙状态。
  const btSubscribersRef = useRef<Set<(m: string, ts: number, metadata?: CubeMoveMetadata, clock?: MoveClockSample) => void>>(new Set());
  // Orientation samples are consumed by the live cube frame loop, not by the
  // room timer. Keep them in a ref so BLE cadence never re-renders this shell.
  const gyroQuatRef = useRef<Quat | null>(null);
  const gyroCalibrationRef = useRef<Quat | null>(null);
  const gyroCalibrationPendingRef = useRef(false);
  const publishGyroRef = useRef<ReturnType<typeof useNetBattleLiveCube>['publishGyro']>(() => {});
  const [calibrateNonce, setCalibrateNonce] = useState(0);

  /**
   * 预备之后第一下转动即起表(与 Solo 同一条规则,时间取魔方自己的时钟)。
   * 这里额外挡三种房间态:门控期 / 倒计时期 / 已交卷 —— 那三种情况下起表权不在
   * 自己手上(见下面 autoReadyEnabled 那段注释),魔方不该替全房发车。
   */
  const startFromCubeRef = useRef<(ts: number, clock?: MoveClockSample) => void>(() => { });
  startFromCubeRef.current = (ts, clock) => {
    if (!timerSupportsNetBattleSmartCube(myEvent)) return;
    if (overlayOpenRef.current || gateRef.current || startAtRef.current !== null || !canSolveRef.current) return;
    if (!timer.startFromCube(ts, clock)) return;
    // useTimer has already begun the producer synchronously in onStart.
    cubeStartedRef.current = true;
    phaseRef.current = 'running';
  };

  const eventLocked = !!myResult || !inRoundRoster;
  const toolbar = useBattleToolbar(eventLocked);
  const [deviceMenuOpen, setDeviceMenuOpen] = useState(false);
  const overlayOpen = toolbar.active !== null || deviceMenuOpen || showStats || showAdmin || bluetoothOpen || renameOpen || qrOpen || settingsOpen;
  useBattleMenuPressGuard(toolbar.active !== null);
  overlayOpenRef.current = overlayOpen;
  const guidanceRef = useRef<ReturnType<typeof createSmartCubeGuidanceController> | null>(null);
  const armFromCube = () => {
    if (overlayOpenRef.current || gateRef.current || startAtRef.current !== null || !canSolveRef.current) return;
    if (phaseRef.current === 'idle' || phaseRef.current === 'stopped') timer.armFromCube();
  };
  const bluetoothCube = useBluetoothCube({
    shareConnection: true,
    onGyro: settings.gyroEnabled || settings.recordGyro ? (q) => {
      if (settings.recordGyro && phaseRef.current === 'running') netAttemptRef.current.recordGyro(q, performance.now());
      if (!settings.gyroEnabled) return;
      gyroQuatRef.current = q;
      if (gyroCalibrationPendingRef.current) {
        gyroCalibrationRef.current = { ...q };
        gyroCalibrationPendingRef.current = false;
        setCalibrateNonce(n => n + 1);
      }
      publishGyroRef.current(q, {
        basis: sensorBasisForBrand(bluetoothCube.status.brand),
        mirror: mirrorForBrand(bluetoothCube.status.brand),
        reference: gyroCalibrationRef.current,
      });
    } : undefined,
    onMove: (move, ts, facelets, metadata, clock) => {
      if (!timerSupportsNetBattleSmartCube(myEvent)) return;
      // Recovered turns only fill gaps in an active recording and live feed.
      const recovered = metadata?.futureHistory || metadata?.estimatedTime;
      if ((recovered || overlayOpenRef.current) && phaseRef.current !== 'running') return;
      if (!recovered) {
        if (myResult && roundSettled && !roomController.isAdvancing) advance(false);
        // Start before broadcasting the first move, even for a synchronous BLE batch.
        startFromCubeRef.current(ts, clock);
        const running = phaseRef.current === 'running';
        guidanceRef.current?.setRunning(running);
        if (!running && facelets && guidanceRef.current?.observe(facelets, move).completedNow
          && settings.bluetoothAutoReady === 'scrambled') armFromCube();
      }
      for (const sub of btSubscribersRef.current) {
        try { sub(move, ts, metadata, clock); } catch (e) { console.error('[bt-broadcast]', e); }
      }
    },
    // 魔方回到还原态 = 停表,与 Solo 同一条规则。只在真的在计时时停,所以别人回合里
    // 随手把魔方拧回还原不会替你交卷。结算使用最后一手的校准时刻,同时起表
    // (startNow 起的表)和普通起表仍落在同一条 useTimer 路径上。
    onSolved: (atMs, clock) => {
      if (!timerSupportsNetBattleSmartCube(myEvent)) return;
      if (phaseRef.current === 'running' && timer.stopFromCube(atMs, clock)) {
        phaseRef.current = 'stopped';
      }
    },
    onNeedMac: requestMac,
    onConnectionEvent: (ev) => {
      if (ev.kind === 'reconnected' || (ev.kind === 'disconnected' && ev.reason === 'manual')) {
        setBtNotice(null);
        return;
      }
      setBtNotice(
        ev.kind === 'disconnected'
          ? tr({ zh: '智能魔方连接断开', en: 'Smart cube disconnected' })
          : ev.kind === 'reconnecting'
            ? tr({
              zh: `正在重连智能魔方(第 ${ev.attempt}/${ev.maxAttempts} 次)`,
              en: `Reconnecting to smart cube (${ev.attempt}/${ev.maxAttempts})`,
            })
            : tr({ zh: '智能魔方重连失败,请重新配对', en: 'Smart cube reconnect failed — pair again' }),
      );
    },
  });
  const connectSmartCubeCenter = useCallback(() => {
    if (!timerSupportsNetBattleSmartCube(myEvent)) return;
    setBluetoothOpen(true);
    if (bluetoothCube.status.connected) return;
    const attempt = bluetoothCube.connect();
    setBluetoothConnectAttempt(attempt);
    void attempt.catch(() => undefined);
  }, [myEvent, bluetoothCube]);
  const cubeConnected = timerSupportsNetBattleSmartCube(myEvent) && bluetoothCube.status.connected;
  useEffect(() => { if (cubeConnected) setBtNotice(null); }, [cubeConnected]);
  useEffect(() => {
    if (!timerSupportsNetBattleSmartCube(myEvent)) setBluetoothOpen(false);
  }, [myEvent]);
  useEffect(() => {
    onPresenceChange?.({
      ...(cubeConnected ? { normal: 0, smart: 1 } : { normal: 1, smart: 0 }),
      mode: 'net',
      players: onlinePlayerCount,
      events: [myEvent],
      results: myResult ? [{ event: myEvent, timeMs: myResult.t, penalty: myResult.p }] : [],
      devices: cubeConnected ? [{
        name: bluetoothCube.status.deviceName,
        ...(bluetoothCube.status.deviceId ? { id: bluetoothCube.status.deviceId } : {}),
      }] : [],
    });
  }, [
    cubeConnected,
    bluetoothCube.status.deviceId,
    bluetoothCube.status.deviceName,
    myEvent,
    myResult?.p,
    myResult?.t,
    onlinePlayerCount,
    onPresenceChange,
  ]);

  /**
   * 智能魔方预备只在空闲或停表时进入观察或直接就绪，不打断已有的观察倒计时。
   *
   * 「同时起表」房里必须整段关掉,不是保守,是那个房设下按下的语义变了:
   *   1) 门控期(gate.gated)按下 = toggleReady,向服务端上报「我准备好了」。全员准备
   *      服务端就落 startAt,3 秒后**全房**一起起表。让魔方替人上报等于让「把魔方放
   *      桌上两秒」去替全房按发车键 —— 起身倒杯水就满足条件,把还没就位的人拖进起表。
   *   2) 上报走的是 toggle,而 useAutoReady 每次布防只 fire 一次:万一在「已准备」时
   *      打中,反而把自己的准备取消掉,房间卡在等一个不会再自己准备的人 —— 正是要
   *      避免的死锁。
   *   3) 倒计时期(startAt !== null)已无「预备」可言,起表由 startNow 接管;此时进
   *      hold 只会和它打架。
   * 交卷后(!canSolve)同样关闭:那时按下 = 开下一轮,绝不能让魔方替全房翻页。
   * 于是同时起表房里魔方只剩「还原即停表」,发车键始终在人手上;非同时起表的房
   * (默认)行为与 Solo 完全一致。
   * 顺带一个好处:enabled 随轮次翻转(交卷→关,新一轮→开),等于每轮自动重新布防,
   * useAutoReady 的「一次性 fire」正好按轮复位。
   */
  // 'scrambled'(全站默认)不走这个 hook —— 它只认转动手势,而「打乱对了」是状态,
  // 由下面的打乱校验那段直接触发预备。两条路的房间态门控是同一套。
  const autoReadyEnabled =
    (settings.bluetoothAutoReady === 'still' || settings.bluetoothAutoReady === 'double-flick')
    && !overlayOpen
    && (timer.phase === 'idle' || timer.phase === 'stopped')
    && cubeConnected
    && canSolve
    && !gate.gated
    && startAt === null;
  useAutoReady({
    enabled: autoReadyEnabled,
    mode: settings.bluetoothAutoReady === 'double-flick' ? 'double-flick' : 'still',
    onReady: armFromCube,
    onMoveSubscriber: (cb) => {
      const subs = btSubscribersRef.current;
      subs.add(cb);
      return () => { subs.delete(cb); };
    },
  });

  const btStatusRef = useRef(bluetoothCube.status);
  btStatusRef.current = bluetoothCube.status;

  // The 3D live view is driven by a move log, while the flat views use the
  // cube''s authoritative facelets. Anchor the log from that state exactly as
  // SoloView does, including reconnects and state resyncs.
  const [{ moves: liveMoves, algAnchored }, setLiveAnchor] = useState<LiveSmartCubeAnchorSnapshot>({ moves: [], algAnchored: false });
  const liveAnchor = useMemo(() => new LiveSmartCubeAnchor({
    solve: async (state) => {
      const { solve333 } = await import('../_lib/scramble/kociemba/random_state');
      return solve333(state);
    },
    onChange: setLiveAnchor,
  }), []);
  useEffect(() => {
    const subs = btSubscribersRef.current;
    const mirror = (m: string) => { liveAnchor.move(m); };
    subs.add(mirror);
    return () => { subs.delete(mirror); liveAnchor.setConnection(null); };
  }, [liveAnchor]);
  useEffect(() => {
    liveAnchor.setConnection(cubeConnected
      ? bluetoothCube.status.deviceId || bluetoothCube.status.deviceName || 'cube'
      : null);
  }, [liveAnchor, cubeConnected, bluetoothCube.status.deviceId, bluetoothCube.status.deviceName]);
  useEffect(() => {
    liveAnchor.observeFacelets(bluetoothCube.facelets);
  }, [liveAnchor, cubeConnected, bluetoothCube.facelets]);

  const liveCredentials = useMemo<NetBattleCredentials | null>(() => (
    pid && playerToken ? { playerId: pid, playerToken } : null
  ), [pid, playerToken]);
  const {
    players: liveCubePlayers,
    ready: liveRoomReady,
    publishMove: publishLiveMove,
    publishGyro: publishLiveGyro,
  } = useNetBattleLiveCube({
    code: room?.code ?? null,
    credentials: liveCredentials,
    round: room?.round ?? 1,
    localConnected: cubeConnected,
    localFacelets: bluetoothCube.facelets,
  });
  publishGyroRef.current = publishLiveGyro;
  useEffect(() => {
    gyroQuatRef.current = null;
    gyroCalibrationRef.current = null;
    gyroCalibrationPendingRef.current = false;
    publishLiveGyro(null);
  }, [bluetoothCube.status.connected, bluetoothCube.status.deviceId, bluetoothCube.status.deviceName, publishLiveGyro]);
  useEffect(() => {
    if (!settings.gyroEnabled) publishLiveGyro(null);
  }, [settings.gyroEnabled, publishLiveGyro]);
  useEffect(() => {
    const subs = btSubscribersRef.current;
    const publish = (move: string) => publishLiveMove(move);
    subs.add(publish);
    return () => { subs.delete(publish); };
  }, [publishLiveMove]);

  const { activePkLock, viewedCubePlayerId, setViewedCubePlayerId } = useNetBattleLiveView({
    room, pid, cubeConnected, localFacelets: bluetoothCube.facelets, liveCubePlayers, liveRoomReady,
    language: language,
  });
  // dev 专用假魔方(生产构建里整段是空操作)。房里这条路和 Solo 不是同一条 —— 起表
  // 门控、打乱校验、录制都是这个文件自己的 —— 所以没硬件时也要能真的走一遍。
  const scrambleForFakeRef = useRef<string>('');
  useEffect(() => { installFakeCube(() => scrambleForFakeRef.current); }, []);

  // 录制:计时中的每一手进缓冲,时刻相对起表点。和 Solo 同一个订阅位。
  useEffect(() => {
    const subs = btSubscribersRef.current;
    const recorder = (m: string, ts: number, _metadata?: CubeMoveMetadata, clock?: MoveClockSample) => {
      if (phaseRef.current !== 'running') return;
      netAttemptRef.current.recordMove(m, ts, clock);
    };
    subs.add(recorder);
    return () => { subs.delete(recorder); };
  }, []);

  // 我这一轮要拧的打乱。房里可以各选各的项目,所以是 per-player 的;没身份时退回
  // 房间项目那条(大厅预览)。
  const myScr = room && pid ? myScramble(room, pid) : (room?.scrambles[room.event] ?? null);
  scrambleForFakeRef.current = myScr ?? '';

  // ── 打乱校验 + 逐步提示 ─────────────────────────────────────
  const [guidance, setGuidance] = useState<SmartCubeGuidanceState>({
    correctionActive: false, hint: null, match: null,
  });
  useLayoutEffect(() => {
    setGuidance({ correctionActive: false, hint: null, match: null });
    if (!cubeConnected || !myScr || !canSolve) return;
    const targetFacelets = smartCubeTargetFacelets(myScr);
    if (!targetFacelets) return;
    const controller = createSmartCubeGuidanceController({
      onChange: setGuidance,
      correctionLimit: () => settings.smartCubeCorrectionLimit,
      solve: async (fromFacelets, toFacelets) => {
        const from = fromFaceletString(fromFacelets), target = fromFaceletString(toFacelets);
        return from && target ? fixupScramble(from, target) : null;
      },
    });
    controller.setConnected(true);
    controller.setContext({ id: [room?.code, room?.round, pid, myEvent].join(':'), scramble: myScr, targetFacelets });
    controller.setRunning(phaseRef.current === 'running');
    guidanceRef.current = controller;
    return () => { controller.dispose(); guidanceRef.current = null; };
  }, [cubeConnected, bluetoothCube.status.deviceId, myScr, canSolve, room?.code, room?.round, pid, myEvent, settings.smartCubeCorrectionLimit]);
  useLayoutEffect(() => { guidanceRef.current?.setRunning(timer.phase === 'running'); }, [timer.phase]);
  // A shared connection may already be partway through the scramble when
  // entering a room. A state snapshot must not manufacture a ready edge.
  useLayoutEffect(() => {
    if (!overlayOpen && bluetoothCube.facelets && !bluetoothCube.lastMoveMetadata?.futureHistory) {
      guidanceRef.current?.syncFacelets(bluetoothCube.facelets);
    }
  }, [bluetoothCube.facelets, bluetoothCube.lastMoveMetadata?.futureHistory, overlayOpen,
    cubeConnected, bluetoothCube.status.deviceId, myScr, canSolve, room?.code, room?.round,
    pid, myEvent, settings.smartCubeCorrectionLimit]);

  // ── 按压接线(pointer 在计时面板 + 空格全局)────────────────────
  const pressDown = useCallback(() => {
    const action = resolveNetBattlePressDownAction({
      phase: phaseRef.current,
      canSolve: canSolveRef.current,
      hasMyResult: Boolean(myResult),
      roundSettled,
      startAt: startAtRef.current,
      gated: gateRef.current,
      cubeConnected,
    });
    if (action === 'stop' || action === 'start-or-arm') { timer.onPressDown(); return; }
    if (action === 'advance') { advance(false); return; }
    if (action === 'toggle-ready') { toggleReady(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [advance, cubeConnected, myResult, roundSettled, toggleReady]);
  const pressDownRef = useRef(pressDown); pressDownRef.current = pressDown;
  const pressUpRef = useRef(timer.onPressUp); pressUpRef.current = timer.onPressUp;
  const pressCancelRef = useRef(timer.cancelPress); pressCancelRef.current = timer.cancelPress;

  const surfaceRef = useRef<HTMLDivElement | null>(null);
  const inRoom = !!room;
  // PK 模式切换会重新挂载计时区，需要在新节点上重新绑定。
  const pkStage = Boolean(activePkLock);
  const { snapshot, abortRun, cancelArm } = timer;
  const padInput = usesStackmatPads(settings);
  useEffect(() => {
    if (!inRoom || overlayOpen) return;
    const el = surfaceRef.current;
    if (!el) return;
    let held: number | 'Space' | null = null;
    const release = () => {
      const pointer = held;
      held = null;
      if (typeof pointer === 'number' && el.hasPointerCapture?.(pointer)) el.releasePointerCapture(pointer);
    };
    const cancelPress = () => {
      if (held === null) return;
      release();
      pressCancelRef.current();
    };
    const hidden = () => { if (document.hidden) cancelPress(); };
    const down = (e: PointerEvent) => {
      if (padInput || held !== null || e.button !== 0 || e.defaultPrevented || overlayOpenRef.current || shouldIgnoreTimerTarget(e.target)) return;
      e.preventDefault();
      held = e.pointerId;
      // 不支持捕获或指针已离开文档时，仍由窗口接收松手或失焦事件。
      try { el.setPointerCapture?.(e.pointerId); } catch { /* window fallback */ }
      pressDownRef.current();
    };
    const up = (e: PointerEvent) => {
      if (held !== e.pointerId) return;
      if (overlayOpenRef.current) return cancelPress();
      release();
      pressUpRef.current();
    };
    const cancel = (e: PointerEvent) => {
      if (held === e.pointerId) cancelPress();
    };
    const kd = (e: KeyboardEvent) => {
      if (e.repeat || e.defaultPrevented || overlayOpenRef.current || shouldIgnoreTimerTarget(e.target)) return;
      // Escape owns the entire attempt, including an unreleased pointer or Space.
      // Keep it available in pad mode without installing another pad controller.
      if (e.code === 'Escape' || e.key === 'Escape') {
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        const phase = snapshot().phase;
        if (phase === 'idle' || phase === 'stopped') return;
        e.preventDefault();
        release();
        if (phase === 'running') {
          if (abortRun()) phaseRef.current = 'stopped';
        } else {
          cancelArm();
          phaseRef.current = snapshot().phase;
        }
        return;
      }
      if (padInput || held !== null) return;
      if (phaseRef.current === 'running') {
        if (isNetBattleIgnoredRunningKey(e)) return;
        e.preventDefault();
        pressDownRef.current();
        return;
      }
      if (e.code === 'Space' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        held = 'Space';
        pressDownRef.current();
      }
    };
    const ku = (e: KeyboardEvent) => {
      if (held !== 'Space' || e.code !== 'Space') return;
      if (e.metaKey || e.ctrlKey || e.altKey || overlayOpenRef.current || shouldIgnoreTimerTarget(e.target)) return cancelPress();
      e.preventDefault();
      release();
      pressUpRef.current();
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointercancel', cancel);
    el.addEventListener('lostpointercapture', cancel);
    window.addEventListener('pointerup', up, true);
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    window.addEventListener('blur', cancelPress);
    document.addEventListener('visibilitychange', hidden);
    return () => {
      cancelPress();
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointercancel', cancel);
      el.removeEventListener('lostpointercapture', cancel);
      window.removeEventListener('pointerup', up, true);
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
      window.removeEventListener('blur', cancelPress);
      document.removeEventListener('visibilitychange', hidden);
    };
  }, [inRoom, overlayOpen, pkStage, padInput, snapshot, abortRun, cancelArm]);

  // ── 罚时调整(交卷后可改,改 = 重交同一时间新罚时)──────────────
  const adjustPenalty = useCallback((p: NetPenalty) => {
    const r = roomRef.current, id = pidRef.current;
    if (!r || !id) return;
    const cur = netRecordingOutbox.result({ code: r.code, playerId: id, round: r.round }) ?? r.results[String(r.round)]?.[id];
    if (!cur) return;
    const local = netAttemptRef.current.penalty({ code: r.code, playerId: id, round: r.round }, p);
    if (local && recordedSolve?.solve.id === local.solve.id) setRecordedSolve(local);
    const event = playerEventOf(r, id);
    const identity = { code: r.code, playerId: id, round: r.round };
    const solve = makeSolve({ event, scramble: myScramble(r, id) ?? '', timeMs: cur.t, penalty: p === 'dnf' ? 'DNF' : p });
    solve.id = netAttemptSolveId(identity);
    const record = local ?? { context: { ...identity, id: solve.id, ts: solve.ts, event, scramble: solve.scramble, sessionId: getActiveSessionId() }, solve };
    void netRecordingOutbox.enqueue(record, true).then(() => roomController.poll(getNetRoom));
  }, [recordedSolve?.solve.id, roomController]);

  // ── 邀请链接复制 ────────────────────────────────────────────
  const { copied: linkCopied, copy } = useCopy({ scope: JSON.stringify([room?.code, pid, playerToken]) });
  // 邀请链接 = 当前页 URL + ?players=net&room=CODE(队友粘进浏览器 / 扫码打开即落加入页)。
  // 复制按钮与二维码共用这一份,别各拼各的。
  const roomInviteUrl = useCallback((): string | null => {
    const r = roomRef.current;
    if (typeof window === 'undefined' || !r) return null;
    const u = new URL(window.location.href);
    u.searchParams.set('players', 'net');
    u.searchParams.set('room', r.code);
    return u.toString();
  }, []);
  const copyLink = useCallback(() => {
    const url = roomInviteUrl();
    if (!url) return;
    const membership = credentialsRef.current;
    void copy(url).then(copied => {
      if (!copied && roomRef.current?.code === room?.code && credentialsRef.current === membership) {
        setErr(tr({ en: 'Copy failed. Try again.', zh: '复制失败，请重试' }));
      }
    });
  }, [copy, roomInviteUrl, room?.code]);

  // ── 读数呈现(与 Solo 同口径)──────────────────────────────────
  const myPenalty: NetPenalty = myResult?.p ?? 'ok';
  const inspectionLimit = settings.inspectionSec > 0 ? settings.inspectionSec : 15;

  /** 同时起表倒计时正在走(且我还没交卷)→ 读数位显示 3/2/1。 */
  const showCountdown = countdown !== null;

  const colorClass = useMemo(() => {
    if (showCountdown) return 'inspection';
    if (timer.phase === 'holding') return 'holding';
    if (timer.phase === 'ready') return 'ready';
    if (timer.phase === 'running') return 'running';
    if (timer.phase === 'inspecting') {
      const penalty = inspectionPenalty(timer.inspectionDisplayMs, inspectionLimit);
      if (penalty === 'DNF') return 'inspection-dnf';
      if (penalty === '+2') return 'inspection-plus2';
      const sec = Math.floor(timer.inspectionDisplayMs / 1000);
      if (sec >= 12) return 'inspection-warn-12';
      if (sec >= 8) return 'inspection-warn-8';
      return 'inspection';
    }
    if (myResult && myPenalty === 'dnf') return 'dnf';
    return '';
  }, [showCountdown, timer.phase, timer.inspectionDisplayMs, inspectionLimit, myResult, myPenalty]);

  const digitsText = useCallback(() => {
    if (countdown !== null) return String(countdown);
    if (timer.phase === 'inspecting') {
      return formatInspectionDisplay(timer.inspectionDisplayMs, inspectionLimit);
    }
    if (timer.phase === 'running') {
      return settings.hideTime ? '' : formatMs(runningClock.read(), settings.runningPrecision);
    }
    // 已交卷:以房间里的成绩(含罚时调整)为准
    if (myResult) {
      if (myPenalty === 'dnf') return 'DNF';
      if (myPenalty === '+2') return formatMs(myResult.t + 2000, settings.precision) + '+';
      return formatMs(myResult.t, settings.precision);
    }
    return formatMs(timer.displayMs, settings.precision);
  }, [runningClock, countdown, timer.phase, timer.inspectionDisplayMs, timer.displayMs, inspectionLimit, myResult, myPenalty, settings.hideTime, settings.precision, settings.runningPrecision]);

  const fontSize = `calc(clamp(48px, 10vw, 132px) * ${settings.timerFontScale})`;

  // 视频通话。开关在顶栏、画面在玩家条下方,两处共用这一份状态。
  // code / pid 任一为空 = 身份还没落定(正在加入 / 恢复),此时签不出 token,整套 UI 不出现。
  const video = useVideoRoom(room?.code ?? null, pid, playerToken, room?.videoGeneration ?? null);

  // ── 渲染 ────────────────────────────────────────────────────
  const eventPickerGroups = TIMER_EVENT_PICKER_GROUPS.map(group => ({
    id: group.id, label: [group.nameEn, group.nameZh][Number(isZh)],
    items: group.items.filter(item => NET_SELECTOR_EVENTS.includes(item.id)).map(item => ({
      id: item.id, label: [item.nameEn, item.nameZh][Number(isZh)],
      iconClass: item.iconClass, textLabel: item.textLabel,
    })),
  }));
  const practiceEvent = room ? myEvent : lobbyEvent;
  const entries = useMemo(() => timerPracticeContents(practiceEvent), [practiceEvent]);
  const full = entries[0];
  const practiceDisabled = busy || (timer.phase !== 'idle' && timer.phase !== 'stopped');
  const topbar = {
    brand: <PageBackLink fallback="/" className="tb-btn shell-topbar-home" data-no-timer />,
    controls: <>
      {room && <TimerNetBattleEvent picker={{
        ...toolbar.menu('event'),
        dataNoTimer: true,
        groups: eventPickerGroups,
        puzzleLabel: tr({ en: 'Puzzle', zh: '项目' }),
        selectedEvent: netEventToSelectorId(myEvent),
        onSelect: changeEvent
      }} locked={eventLocked} />}
      {playersControl?.(toolbar.menu('players'))}
      {full && <TimerPracticeContentPicker {...toolbar.menu('content')}
        language={language} entries={entries} selectedId={full.id} label={full.title[language]}
        disabled={practiceDisabled} onSelect={id => {
          const entry = entries.find(item => item.id === id);
          if (!practiceDisabled && entry && entry !== full) onPracticeSelect(entry, practiceEvent);
        }} />}
    </>,
    actions: presenceControl
  };

  const identityField = <TimerRoomIdentity language={language}
    account={authUser ? identity : null} value={picked} defaultQuery={name}
    onChange={(person) => { setPicked(person); setName(''); }} onQueryChange={setName} disabled={busy} />;

  if (!room) {
    return <TimerNetBattlePage language={language} className="timer-shell net-shell" mainClassName="shell-main timer-workspace-main"
      topbar={topbar} video={video} lobby={{
        language: language,
        identity: identityField,
        event: <TimerPuzzlePicker dataNoTimer groups={eventPickerGroups} puzzleLabel={tr({ en: 'Puzzle', zh: '项目' })} selectedEvent={netEventToSelectorId(lobbyEvent)}
          scrambleTypeLabel={tr({ en: 'Scramble type', zh: '打乱类型' })}
          disabled={busy} onSelect={(id) => { const event = selectorIdToNetEvent(id); if (event) setLobbyEvent(event); }} />,
        code: joinCode,
        busy: busy,
        error: err,
        recentRooms,
        inviteCode: roomParam?.trim().toUpperCase(),
        onCodeChange: setJoinCode,
        onJoin: doJoin,
        onCreate: doCreate,
        onCancelInvite: () => { setErr(null); void setRoomParam(null); },
        onExit: onExitNet
      }} />;
  }
  const replayForRound = (round: number) => pid ? historyReplays.get(netAttemptSolveId({ code: room.code, playerId: pid, round })) : undefined;
  const historyReplay = showStats && inspectRound !== null ? replayForRound(inspectRound) : undefined;
  const openRename = !authUser ? (name: string) => {
    setName(baseName(name));
    setRenameOpen(true);
  } : undefined;
  const serverNowEst = Date.now() + (offsetRef.current ?? 0);
  const displayScramble = myScr ? formatScrambleForEvent(myEvent,
    cubeConnected && timerSupportsNetBattleSmartCube(myEvent)
      ? normalizeWcaScramble(myScr) ?? myScr
      : myScr) : '';
  const renderRemoteCubeSlot = (playerId: string, live: NetBattleLiveCubePlayer, ownerLabel?: string, reconnecting = false) => (
    <TimerRemoteLiveCube playerId={playerId} live={live} ownerLabel={ownerLabel} reconnecting={reconnecting}
      mode={settings.liveCubeView} finish={settings.liveCubeFinish} turnSound={settings.liveCubeTurnSound} language={language} />);
  const ownLiveCubeSlot = bluetoothCube.facelets ? (
    <div className="shell-corner-net">
      <div className="shell-corner-net-imgbox">
        <div
          className="timer-live-cube"
          data-no-timer
          title={tr({ zh: '智能魔方实时状态（每次拧动同步）', en: 'Live smart-cube state (updates per move)' })}
        >
          <LiveCubeState deviceName={bluetoothCube.status.deviceName}
            key={bluetoothCube.status.deviceId || bluetoothCube.status.deviceName}
            facelets={bluetoothCube.facelets}
            moves={[...liveMoves]}
            algAnchored={algAnchored}
            mode={settings.liveCubeView} finish={settings.liveCubeFinish} turnSound={settings.liveCubeTurnSound}
            useGyro={settings.gyroEnabled}
            quatRef={settings.gyroEnabled ? gyroQuatRef : undefined}
            calibrateToken={calibrateNonce}
            calibrationReference={gyroCalibrationRef.current}
            sensorBasis={sensorBasisForBrand(bluetoothCube.status.brand)}
            mirror={mirrorForBrand(bluetoothCube.status.brand)}
          />
        </div>
      </div>
      {activePkLock && (!cubeConnected || !liveRoomReady) && (
        <div className="net-cube-connection-state">
          {tr({ zh: '实况重连中…', en: 'Reconnecting live feed…' })}
        </div>
      )}
    </div>
  ) : undefined;
  const ownDefaultCubeSlot = (cubeConnected || cubeStartedRef.current) && ownLiveCubeSlot
    ? ownLiveCubeSlot
    : settings.showCubePreview && myScr ? (
      <TimerCubePreview
        event={myEvent as EventId}
        scramble={myScr}
        height="var(--timer-cube-h)"
        visualization={settings.prefer3D ? '3D' : '2D'}
        fill ariaLabel={tr({ en: 'Scramble preview', zh: '打乱预览' })} />
    ) : undefined;
  const selectedRemoteId = viewedCubePlayerId && viewedCubePlayerId !== pid
    ? viewedCubePlayerId
    : null;
  const selectedRemoteLive = selectedRemoteId ? liveCubePlayers[selectedRemoteId] : undefined;
  const selectedRemotePlayer = selectedRemoteId ? room.players[selectedRemoteId] : undefined;
  const selectedCubeSlot = selectedRemoteId
    && selectedRemoteLive?.connected
    && selectedRemoteLive.smart
    && selectedRemoteLive.round === room.round
    && selectedRemoteLive.facelets
    ? renderRemoteCubeSlot(
      selectedRemoteId,
      selectedRemoteLive,
      selectedRemotePlayer ? netPlayerName(selectedRemotePlayer, isZh) : selectedRemoteId,
    )
    : ownDefaultCubeSlot;

  const ownPkStatus = !cubeConnected || !liveRoomReady
    ? tr({ zh: '实况重连中…', en: 'Reconnecting live feed…' })
    : myResult
      ? tr({ zh: '已完成', en: 'Finished' })
      : timer.phase === 'running'
        ? tr({ zh: '计时中', en: 'Solving' })
        : timer.phase === 'inspecting'
          ? tr({ zh: '观察中', en: 'Inspecting' })
          : gate.ready
            ? tr({ zh: '已准备', en: 'Ready' })
            : tr({ zh: '待开始', en: 'Waiting' });
  /** 房内是否存在多种项目(决定玩家条/历史是否显示各自项目图标)。 */

  const ownTimingStage: TimerNetBattleStageProps = {
    copyScramble: { text: myScr ?? '', writeText: browserClipboardTransport },
    scramble: {
      font: settings.scrambleFont,
      fontScale: settings.scrambleFontScale,
      ...guidance,
      scramble: displayScramble,
    },
    timing: {
      phase: timer.phase,
      colorClass: `${colorClass} tf-${settings.timerFont}`.trim(),
      fontScale: settings.timerFontScale,
      digits: <SoloDigits clock={runningClock} format={digitsText} padHost={{ down: pressDown, up: timer.onPressUp, cancel: timer.cancelPress,
            running: () => phaseRef.current === 'running', indicator: timer.phase === 'ready' ? 'ready' : timer.phase === 'holding' ? 'holding' : 'idle', enabled: inRoom && !overlayOpen && !cubeConnected }} />,
      surfaceRef: surfaceRef,

      cornerSlot: activePkLock ? ownLiveCubeSlot : selectedCubeSlot,
      cornerAspect: !activePkLock && !(cubeConnected || cubeStartedRef.current) && selectedCubeSlot === ownDefaultCubeSlot
        ? timerCubePreviewAspect(myEvent as EventId, myScr)
        : undefined
    }, status: {
      room: room,
      currentPlayerId: pid!,
      language: language,
      idle: timer.phase === 'idle' || timer.phase === 'stopped',
      countdown: showCountdown,
      cubeAutoReadySuspended: cubeConnected && (settings.bluetoothAutoReady === 'still' || settings.bluetoothAutoReady === 'double-flick'),
      onPenalty: adjustPenalty,
      onReady: toggleReady,
      onNext: advance
    }, error: err, deviceNotice: timerSupportsNetBattleSmartCube(myEvent) ? btNotice : null
  };

  return <TimerNetBattlePage language={language} className="timer-shell net-shell" mainClassName="shell-main timer-workspace-main"
    solving={timer.phase === 'running'} topbar={topbar} video={video}
    recap={recordedSolve?.context.code === room.code && recordedSolve.solve.moves?.length
      ? <ReconstructReport key={recordedSolve.solve.id} solve={recordedSolve.solve} isZh={isZh} hideDate />
      : null}
    room={{
      devices: timerSupportsNetBattleSmartCube(myEvent) ? <TimerDeviceCenter onMenuOpenChange={setDeviceMenuOpen} triggerRef={bluetoothButtonRef} ariaLabel={tr({ en: 'Timer devices', zh: '计时设备' })}
        menuLabel={tr({ en: 'Timer devices', zh: '计时设备' })} triggerLabel={tr({ en: 'Devices', zh: '设备' })}
        items={[{
          id: 'smart-cube', kind: 'smart-cube', active: cubeConnected,
          label: tr({ en: 'Smart cube', zh: '智能魔方' }), detail: bluetoothCube.status.deviceName ?? undefined,
          onSelect: connectSmartCubeCenter
        }]} /> : null, toolbar: {
          language: language,
          copied: linkCopied,
          copyKind: "invite",
          disabled: timer.phase !== 'idle' && timer.phase !== 'stopped',
          historyOpen: showStats,
          adminOpen: showAdmin,
          timerSettingsOpen: settingsOpen,
          timerSettingsDisabled: (overlayOpen && !settingsOpen) || gate.ready || (startAt !== null && inRoundRoster && !myResult),
          onTimerSettings: () => setShowTimerSettings(true),
          onCopy: copyLink,
          onQr: () => setQrOpen(true),
          onHistory: () => setShowStats(true),
          onAdmin: iAmAdmin ? () => setShowAdmin(true) : undefined,
          onLeave: doLeave
        },
      players: activePkLock ? undefined : {
        room: room,
        currentPlayerId: pid,
        language: language,
        precision: settings.precision,
        nowMs: serverNowEst,
        viewedPlayerId: viewedCubePlayerId,
        onViewPlayer: setViewedCubePlayerId,
        canViewPlayer: (id) => {
          const live = liveCubePlayers[id];
          return id === pid ? cubeConnected && !!bluetoothCube.facelets
            : !!live?.connected && live.smart && live.round === room.round && !!live.facelets;
        },
        onRename: openRename,
        runningTime: (id, elapsed) => <span id={`net-live-${id}`}>{formatMs(elapsed, 2)}</span>,
        eventIcon: (event) => <EventIcon event={netEventToSelectorId(event)} title={eventDisplayName(netEventToSelectorId(event), isZh)} />
      },
      stage: ownTimingStage,
      renderStage: (ownTimingSurface) => (activePkLock ? (
        <TimerNetPkArena room={room} pid={pid!} lock={activePkLock} liveCubePlayers={liveCubePlayers}
          ownStatus={ownPkStatus} onRename={openRename} language={language} liveCubeView={settings.liveCubeView} liveCubeFinish={settings.liveCubeFinish} liveCubeTurnSound={settings.liveCubeTurnSound}
          timerFont={settings.timerFont} timerFontScale={settings.timerFontScale} fontSize={fontSize}
          precision={settings.precision} clockOffsetMs={offsetRef.current}>{ownTimingSurface}</TimerNetPkArena>
      ) : ownTimingSurface),
      admin: showAdmin && iAmAdmin && {
        room: room,
        currentPlayerId: pid,
        language: language,
        onSyncStart: setSyncStart,
        onTransfer: transferAdmin,
        onKick: kickPlayer,
        onClose: () => setShowAdmin(false)
      },
      history: showStats && {
        room: room,
        currentPlayerId: pid,
        language: language,
        precision: settings.precision,
        writeClipboardText: browserClipboardTransport,
        canInspectAttempt: round => !!replayForRound(round),
        onInspectAttempt: setInspectRound,
        onClose: () => { setShowStats(false); setInspectRound(null); }
      },
      settings: settingsOpen && {
        value: settings, onChange: updateSettings,
        fixedHoldMs: usesStackmatPads(settings) ? STACKMAT_PAD_HOLD_MS : undefined,
        voiceAvailable: timerSound.isVoiceAvailable(),
        onWarmup: timerSound.warmupSound,
        onPreview: () => timerSound.play('start'),
        onClose: () => setShowTimerSettings(false),
      },
      rename: renameOpen && { identity: identityField, busy, onClose: () => setRenameOpen(false), onSave: () => doRename(identityRef.current, () => setRenameOpen(false)) },
      qr: qrOpen && roomInviteUrl() ? {
        writeClipboardText: browserClipboardTransport, url: roomInviteUrl()!,
        code: room.code,
        onClose: () => setQrOpen(false)
      } : false,
    }} overlays={<>
      {historyReplay && <ReconstructModal solve={historyReplay} isZh={isZh} onClose={() => setInspectRound(null)} />}
      {bluetoothOpen && <BluetoothModal
        anchorRef={bluetoothButtonRef}
        isZh={isZh}
        cube={bluetoothCube}
        connectAttempt={bluetoothConnectAttempt}
        onResetGyro={() => {
          const q = gyroQuatRef.current;
          gyroCalibrationRef.current = q ? { ...q } : null;
          gyroCalibrationPendingRef.current = !q;
          if (q && settings.gyroEnabled) publishLiveGyro(q, {
            basis: sensorBasisForBrand(bluetoothCube.status.brand),
            mirror: mirrorForBrand(bluetoothCube.status.brand),
            reference: gyroCalibrationRef.current,
          });
          setCalibrateNonce(n => n + 1);
        }}
        macPrompt={macPrompt}
        onSubmitMac={(mac) => resolveMac(mac)}
        onCancelMac={() => resolveMac(null)}
        onClose={() => {
          if (macResolverRef.current) resolveMac(null);
          setBluetoothOpen(false);
          setBluetoothConnectAttempt(null);
        }}
        // 失败也交给弹窗:它知道断在哪一步(选设备 / GATT / 握手),说得比这里清楚,
        // 而且 Solo、对战、房间三处不会再各报各的。
        onConnect={pick => bluetoothCube.connect(pick)}
      />}
    </>} />;
}
