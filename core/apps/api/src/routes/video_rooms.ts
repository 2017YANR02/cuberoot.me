import { competitionAssignedJudge, competitionEntrant } from '../platform/competitions.js';
import { pooledMatchJudge } from '../platform/competition_supervisor_pool.js';
import { competitionCheckInWindow } from '../platform/competition_checkin.js';
import { Hono, type Context } from 'hono';
import { COMPETITION_STREAM_MBPS, NET_BATTLE_TOKEN_HEADER } from '@cuberoot/shared/timer';
import { ParticipantInfo_State, RoomConfiguration } from '@livekit/protocol';
import { AccessToken, RoomServiceClient, TrackSource } from 'livekit-server-sdk';
import { getIp } from '../utils/analytics_helpers.js';
import { query, withTransaction } from '../db/connection.js';
import { battlePlayerTokenMatchesHash } from '../utils/battle_room_auth.js';
import { checkRateLimit, requireAuth } from '../utils/recon_helpers.js';
import { ROOM_CODE_RE } from '../utils/room_code.js';
import { validateMeetingDraft } from '@cuberoot/shared/meeting';
import { createMeetingPlan, listMeetingPlans, meetingJson, reserveMeetingCode, type MeetingRow } from '../utils/video_meetings.js';
import { requirePlatformActor } from '../platform/auth.js';
import { platformErrorHandler } from '../platform/errors.js';

/**
 * /v1/video — 全站视频通话的凭证签发(LiveKit SFU)。两种房,同一套带宽闸:
 *
 *   GET  /video/config      — 视频功能是否可用、两种房各自的人数上限
 *   POST /video/token       — 对战房(/timer 联机):{code,pid}+玩家 capability → {url,token,…}
 *   POST /video/meet/code   — 会议室(/meet):     Bearer          → {code}
 *   POST /video/meet/token  — 会议室(/meet):     {code} + Bearer → {url,token,…}
 *
 * 媒体面完全由自建的 LiveKit 服务器承担(信令 + SFU 转发),本服务只做两件事:
 * **签发凭证** 和 **守带宽预算**。因此这里没有 WebSocket —— LiveKit 客户端拿到 token 后
 * 直连 LIVEKIT_URL,与本进程再无关系。
 *
 * 两种房的授权模型是**不同**的,这是本文件最要紧的一处区别:
 *
 *   对战房 `battle-<code>-<generation>` 免账号登录。房间码和 pid 都可从公开房态得到,
 *                           不能当凭据 —— 必须回库验证 create/join 单次签发的私有 capability。
 *                           踢人/离开时轮换随机 generation,隔离自托管 LiveKit 的旧 token。
 *                           identity = pid,显示名取房里的昵称(不接受客户端自报)。
 *   会议室 `meet-<code>`    **必须登录**。进哪一间由 4 位数字会议码决定;新建时服务端会避开
 *                           活跃房与刚分配的码,但短码不是秘密。identity 与
 *                           显示名一律取自 token 里的账号 —— 客户端只报会议码,报不了自己是谁,
 *                           所以会议里不可能出现顶着别人名字的画面。
 *
 * 带宽:实例峰值 200 Mbps,预算按 140 留出站点自身 HTTP 流量。SFU 要把每人的流转发给其余
 * n-1 人,故单房出向 ≈ n*(n-1)*单路码率 —— 二人 6、四人 36、六人 90 Mbps,会议室再加一路
 * 屏幕共享的 (n-1)*1.5。签 token 前先向 LiveKit 查一遍在线房间算总占用,超预算直接拒发
 * (而不是放进去把所有人一起拖卡)。房间数不写死:二人房便宜、六人房贵,按预算算出来的
 * 并发数自然随人数浮动。
 *
 * 人数上限有两道:签 token 前的快照(为了给出「已满」这种能看懂的文案)和 token 里的
 * roomConfig.maxParticipants。后者才是真闸 —— LiveKit 在首个参与者真正连接、自动创建房间
 * 时原子应用配置,不会留下并发超编窗口,也不会让一次 HTTP 请求凭空制造无人房间。
 *
 * 注意:query() 会把 SQL 里所有 `?` 重写成 $n,jsonb 存在性判断必须用 jsonb_exists() 函数
 * 形式,不能写 `players ? pid` 操作符(与 battle_rooms 同一约束)。
 */
export const videoRoomsRoutes = new Hono();
videoRoomsRoutes.onError(platformErrorHandler);

const LIVEKIT_URL = process.env.LIVEKIT_URL ?? '';
const LIVEKIT_API_KEY = process.env.LIVEKIT_API_KEY ?? '';
const LIVEKIT_API_SECRET = process.env.LIVEKIT_API_SECRET ?? '';
const lanOrigin = process.env.NODE_ENV === 'development' && process.env.CUBEROOT_LOCAL_DB === '1'
  && process.env.NEXT_PUBLIC_CUBEROOT_LAN_ORIGIN ? new URL(process.env.NEXT_PUBLIC_CUBEROOT_LAN_ORIGIN) : undefined;

/**
 * 单路视频码率(Mbps)。1080p30 取 LiveKit h1080 预设的 3 Mbps。
 * **与客户端 lib/video-room-api.ts 的 VIDEO_MAX_BITRATE 同口径,改一处必须改两处** ——
 * 这里估低了会超卖带宽,估高了会白白拒掉本可以开的房间。
 */
const PER_STREAM_MBPS = 3;

/**
 * 口径提醒:这个数以及整个预算算的是**出向**(SFU 转发给订阅者的那一侧),而 SFU 对每个
 * 订阅者只转一层,所以每路出向确实 ≤ 3 Mbps。入向是另一回事:simulcast 会额外推 180p 和
 * 540p 两层,每个发布者的上行约 3 + 0.8 + 0.16 ≈ 3.96 Mbps —— 六人满员时入向约 24 Mbps。
 * 两个方向各走各的,别把入向加进 BANDWIDTH_BUDGET_MBPS 里重复计算。
 */

/**
 * 屏幕共享的码率上限(Mbps)。只有会议室有这个功能,而且同一时刻通常只有一个人在共享 ——
 * 但它是**额外**的一路,不在 n*(n-1) 那个模型里,漏算就等于把预算悄悄超发。
 */
const SCREEN_SHARE_MBPS = 1.5;

/** 服务端出向带宽预算(Mbps):实例峰值 200,留 30% 给站点自身 HTTP 流量。 */
const BANDWIDTH_BUDGET_MBPS = 140;

/** 对战房视频人数上限(对战房本身允许 8 人,但视频只做小房间)。最坏 4*3*3 = 36 Mbps。 */
const MAX_VIDEO_PARTICIPANTS = 4;

/**
 * 会议室人数上限。最坏 6*5*3 + 5*1.5 = 97.5 Mbps(摄像头 + 一路屏幕共享),140 的预算里
 * 还剩得下一间四人对战房(36)。再放一档到 8 人光摄像头就是 8*7*3 = 168 —— 一间房吃穿
 * 整个预算。人数要再往上,只能同时降码率(PER_STREAM_MBPS 是二次项的系数),这两个数
 * 不能各调各的。
 */
const MAX_MEET_PARTICIPANTS = 6;

/**
 * 初始 token 短 TTL。自托管 LiveKit 连接后仍会发可重连的刷新 token，所以撤权边界不是
 * 这个 1m，而是 battle room 的随机 video_generation 轮换。
 */
const TOKEN_TTL = '1m';

/** 房间在最后一个人离开后保留多久(秒),方便短暂断线后回到原房。 */
const ROOM_EMPTY_TIMEOUT = 300;

const PID_RE = /^[a-z0-9]{6,16}$/;

/**
 * 会议码固定为 4 位数字。客户端也持有同一格式用于粘贴归一与入会前校验，守卫见
 * client tests/meet-code-format.test.ts。
 */
const MEET_CODE_RE = /^\d{4}$/;

const RATE = {
  token: { bucket: 'video-token', max: 60 },
  meetCode: { bucket: 'video-meet-code', max: 20 },
} as const;

/** 视频功能是否配置齐全。缺任一项就整体关掉(而不是运行到一半才报错)。 */
function videoEnabled(): boolean {
  return !!(LIVEKIT_URL && LIVEKIT_API_KEY && LIVEKIT_API_SECRET);
}

/**
 * RoomServiceClient 要的是 http(s) 主机,而客户端连的是 wss:// —— 同一个服务,两种 scheme。
 * 只让运维配一个 LIVEKIT_URL,这里换算,免得两个 env 配不一致时出玄学问题。
 */
function httpHost(): string {
  return LIVEKIT_URL.replace(/^wss:\/\//, 'https://').replace(/^ws:\/\//, 'http://');
}

let svcClient: RoomServiceClient | null = null;
function svc(): RoomServiceClient {
  svcClient ??= new RoomServiceClient(httpHost(), LIVEKIT_API_KEY, LIVEKIT_API_SECRET);
  return svcClient;
}

/**
 * Retire the entire old media generation. Self-hosted LiveKit cannot revoke cached participant
 * tokens, so removing only the kicked identity leaves the remaining legitimate members in G1
 * where that identity can reconnect. Deleting G1 disconnects everyone; members still authorized
 * in PostgreSQL immediately mint G2, while an old G1 token can at most recreate an isolated room.
 */
export async function retireBattleVideoGeneration(code: string, videoGeneration: string): Promise<void> {
  if (!videoEnabled()) return;
  const room = `battle-${code}-${videoGeneration}`;
  let lastError: unknown;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      await svc().deleteRoom(room);
      return;
    } catch (error) {
      lastError = error;
      // Yield before a bounded retry so a transient RPC/channel failure does not turn a kick
      // response into fire-and-forget retirement. A missing room is also safe: all future valid
      // tokens already target the new generation, and no legitimate participant remains in G1.
      if (attempt < 3) await Promise.resolve();
    }
  }
  console.error('[video] failed to retire battle media generation after retries', {
    code, videoGeneration, error: lastError,
  });
}

/** Competition identities are account IDs; room generations are private. */
function competitionRoom(id: string, generation: string, duel = false): string {
  return `competition-${duel ? 'match-' : ''}${id.toLowerCase()}-${generation}`;
}

export async function retireCompetitionVideoGeneration(id: string, generation: string, duel = false): Promise<void> {
  if (!videoEnabled()) return;
  try { await svc().deleteRoom(competitionRoom(id, generation, duel)); }
  catch (error) { console.error('[video] competition room retirement failed', { id, error }); }
}

type SupervisionSeat = { entrant: number | string; supervisor: number | string };

async function competitionVideoReady(room: string, seats: readonly SupervisionSeat[]) {
  if (!videoEnabled() || !seats.length) return false;
  try {
    const participants = new Map((await svc().listParticipants(room))
      .filter(participant => participant.state === ParticipantInfo_State.ACTIVE)
      .map(participant => [participant.identity, participant] as const));
    return seats.every(({ entrant, supervisor }) => {
      const entrantIdentity = `u${entrant}`;
      const supervisorIdentity = `u${supervisor}`;
      return entrantIdentity !== supervisorIdentity && participants.has(supervisorIdentity) &&
        participants.get(entrantIdentity)?.tracks.some(track => track.source === TrackSource.CAMERA && !track.muted);
    });
  } catch { return false; }
}

/** Callers only supply generations for tables assigned to the current judge. */
export async function competitionMatchCameraStatus(matches: readonly { id: string; generation: string; a: string; b: string }[]) {
  if (!videoEnabled() || !matches.length) return {};
  const names = matches.map(match => competitionRoom(match.id, match.generation, true));
  try {
    const rooms = await svc().listRooms(names);
    const occupied = new Set(rooms.filter(room => room.numParticipants > 0).map(room => room.name));
    const statuses = await Promise.allSettled(matches.map(async (match, index) => {
      const name = names[index];
      const participants = occupied.has(name) ? await svc().listParticipants(name) : [];
      const cameras = new Set(participants.filter(participant =>
        participant.tracks.some(track => track.source === TrackSource.CAMERA && !track.muted)).map(participant => participant.identity));
      return [match.id, { a: cameras.has(`u${match.a}`), b: cameras.has(`u${match.b}`) }] as const;
    }));
    return Object.fromEntries(statuses.flatMap(result => result.status === 'fulfilled' ? [result.value] : []));
  } catch { return {}; }
}

/** The caller validates admission before the RPC and rechecks it when committing. */
export async function competitionSupervisionReady(id: string, generation: string, entrantId: number, supervisorId: number) {
  return competitionVideoReady(competitionRoom(id, generation), [{ entrant: entrantId, supervisor: supervisorId }]);
}

export async function competitionMatchVideoReady(id: string, generation: string, seats: readonly SupervisionSeat[]) {
  return competitionVideoReady(competitionRoom(id, generation, true), seats);
}

type CompetitionVideoAdmission = {
  id: string; user_id: number; supervisor_user_id: number | null; competition_video_generation: string; supervisor_pool: boolean;
};
const COMPETITION_VIDEO_ADMISSION = `
  SELECT r.id::text,r.user_id,c.supervisor_pool,r.competition_video_generation::text,
    CASE WHEN NOT ${competitionEntrant('e.id',competitionAssignedJudge('c','s.supervisor_user_id'))}
      THEN ${competitionAssignedJudge('c','s.supervisor_user_id')} END AS supervisor_user_id
  FROM platform_event_registrations r
  JOIN platform_competition_sessions s ON s.id=r.competition_session_id
  JOIN platform_events e ON e.id=r.event_id
  JOIN platform_competitions c ON c.event_id=e.id
  WHERE r.id=?::uuid AND c.competition_format IS DISTINCT FROM 'advancement' AND r.status IN ('confirmed','attended') AND e.status='published'
    AND s.session_kind='supervised' AND r.result_recorded_at IS NULL
    AND ${competitionCheckInWindow('s')} AND (c.supervisor_pool OR (s.supervisor_user_id<>r.user_id
      AND NOT ${competitionEntrant('e.id','s.supervisor_user_id')}))`;

const COMPETITION_MATCH_VIDEO_ADMISSION = `
  SELECT r.id::text,r.user_id,c.supervisor_pool,m.video_generation::text AS competition_video_generation,
    CASE WHEN NOT ${competitionEntrant('e.id',pooledMatchJudge('s.supervisor_user_id'))}
      THEN ${pooledMatchJudge('s.supervisor_user_id')} END AS supervisor_user_id
  FROM platform_competition_matches m JOIN platform_events e ON e.id=m.event_id
  JOIN platform_competitions c ON c.event_id=e.id
  JOIN platform_event_registrations a ON a.id=m.player_a_registration_id AND a.status='confirmed'
  JOIN platform_event_registrations b ON b.id=m.player_b_registration_id AND b.status='confirmed'
  JOIN platform_event_registrations r ON r.id IN (a.id,b.id)
  JOIN platform_competition_sessions s ON s.id=r.competition_session_id
  WHERE m.id=?::uuid AND m.status IN ('ready','in_progress') AND e.status='published'
    AND c.competition_format='advancement' AND c.supervision_mode='supervised'
    AND ${competitionCheckInWindow('e')} AND ${competitionCheckInWindow('s')}
    AND (c.supervisor_pool OR (s.supervisor_user_id<>r.user_id AND NOT ${competitionEntrant('e.id','s.supervisor_user_id')}))
  ORDER BY r.id`;

export async function competitionEntrantCameraReady(registrationId: string, userId: number, matchId?: string) {
  if (!videoEnabled()) return false;
  const rows = await query<CompetitionVideoAdmission>(matchId ? COMPETITION_MATCH_VIDEO_ADMISSION : COMPETITION_VIDEO_ADMISSION,
    [matchId ?? registrationId]);
  const seat = rows.find(row => row.id === registrationId && Number(row.user_id) === userId);
  if (!seat) return false;
  try {
    const participants = await svc().listParticipants(competitionRoom(matchId ?? registrationId, seat.competition_video_generation, !!matchId));
    return participants.some(participant => participant.identity === `u${userId}` && participant.state === ParticipantInfo_State.ACTIVE
      && participant.tracks.some(track => track.source === TrackSource.CAMERA && !track.muted));
  } catch { return false; }
}

/** Expiry and failed post-transaction retirements are reconciled even if both browsers stay idle. */
async function reconcileCompetitionVideoRooms(): Promise<void> {
  if (!videoEnabled()) return;
  try {
    const rooms = (await svc().listRooms()).filter(room => room.name.startsWith('competition-'));
    for (const room of rooms) {
      const match = /^competition-(match-)?([0-9a-f-]{36})-([0-9a-f-]{36})$/.exec(room.name);
      if (!match) continue;
      const allowed = await query<CompetitionVideoAdmission>(
        match[1] ? COMPETITION_MATCH_VIDEO_ADMISSION : COMPETITION_VIDEO_ADMISSION, [match[2]]);
      if (!allowed.length || allowed[0].competition_video_generation !== match[3]) await svc().deleteRoom(room.name);
      else if (allowed[0].supervisor_pool) {
        const identities = new Set(allowed.flatMap(row => row.supervisor_user_id == null ? [`u${row.user_id}`] : [`u${row.user_id}`,`u${row.supervisor_user_id}`]));
        for (const participant of await svc().listParticipants(room.name)) {
          if (!identities.has(participant.identity)) await svc().removeParticipant(room.name,participant.identity);
        }
      }
    }
  } catch (error) { console.error('[video] competition room reconciliation failed', { error }); }
}
let competitionReconciliationRunning = false;
if (videoEnabled()) setInterval(() => {
  if (competitionReconciliationRunning) return;
  competitionReconciliationRunning = true;
  void reconcileCompetitionVideoRooms().finally(() => { competitionReconciliationRunning = false; });
}, 30_000).unref();

/**
 * 房间出向带宽估算(Mbps)。n 人各发一路,服务端把每路转发给其余 n-1 人 ⟹ n*(n-1) 路。
 *
 * 这是**最坏情况**:所有人都在全屏看别人的 1080p。开了 simulcast + adaptiveStream 之后,
 * 宫格里的小窗会自动订阅低分辨率层,实际占用通常只有三分之一到一半。故意按最坏算 ——
 * 少开一个房只是少一个房,超卖带宽是所有房间一起卡。
 */
function roomEgressMbps(room: string, n: number, screenShares: number): number {
  if (n <= 1) return 0;
  const camera = n * (n - 1) * streamMbps(room);
  // 屏幕共享每一路都要转发给其余 n-1 人。会议室**至少**按一路预留(随时可能有人开始讲),
  // 真开了更多路就照实算 —— 界面上已经限制同时只有一个人共享,但那是客户端的事,
  // 预算不能建立在「客户端不会乱来」上。
  return camera + screenShares * (n - 1) * SCREEN_SHARE_MBPS;
}

/** 房名前缀决定这间房有没有屏幕共享 —— 对战房没有这个功能,不该替它多留带宽。 */
function streamMbps(room: string) {
  return room.startsWith('competition-') ? COMPETITION_STREAM_MBPS : PER_STREAM_MBPS;
}

function isMeetRoom(name: string): boolean {
  return name.startsWith('meet-');
}

/**
 * 带宽准入:把「该 pid 加入 targetRoom 之后」的全局出向算出来,超预算则拒。
 *
 * 已在房里的人重连(刷新页面 / 断线重连)不该被算成新增一人,故先看 targetRoom 现有人数
 * 里是否已含此人 —— 但 listRooms 只给人数不给名单,所以用 listParticipants 单查目标房。
 * 一次 token 签发最多两个 LiveKit RPC,而签发只发生在进房那一刻,开销可以忽略。
 */
async function capacityCheck(
  targetRoom: string,
  pid: string,
  maxParticipants: number,
): Promise<{ ok: true } | { ok: false; reason: 'full' | 'bandwidth' | 'unavailable' }> {
  let rooms: Awaited<ReturnType<RoomServiceClient['listRooms']>>;
  let alreadyIn = false;
  let targetCount = 0;
  /** 目标房此刻真在推的屏幕共享路数(其余房拿不到名单,只能按模型的一路算)。 */
  let targetShares = 0;
  try {
    rooms = await svc().listRooms();
    const target = rooms.find(r => r.name === targetRoom);
    if (target) {
      const parts = await svc().listParticipants(targetRoom);
      // A disconnect between the room summary and the roster must not count as a new seat.
      targetCount = parts.length;
      alreadyIn = parts.some(p => p.identity === pid);
      targetShares = parts
        .flatMap(p => p.tracks)
        .filter(t => t.source === TrackSource.SCREEN_SHARE).length;
    }
  } catch (error) {
    // LiveKit 连不上 ⟹ 算不出占用。这里**故意 fail closed**:算不准就不发 token。
    // 反正 LiveKit 挂了客户端也连不上,提前给个明确错误比让它连超时强。
    console.error('[video] LiveKit capacity check failed', { targetRoom, error });
    return { ok: false, reason: 'unavailable' };
  }

  const nextCount = alreadyIn ? targetCount : targetCount + 1;
  if (nextCount > maxParticipants) return { ok: false, reason: 'full' };

  // 会议室至少预留一路共享;目标房实际开了几路是查得到的,取两者的大者。
  const shares = (room: string, actual = 0) => (isMeetRoom(room) ? Math.max(1, actual) : 0);

  let total = 0;
  for (const r of rooms) {
    total += r.name === targetRoom
      ? roomEgressMbps(r.name, nextCount, shares(r.name, targetShares))
      : roomEgressMbps(r.name, r.numParticipants, shares(r.name));
  }
  if (!rooms.some(r => r.name === targetRoom)) total += roomEgressMbps(targetRoom, nextCount, shares(targetRoom));

  return total > BANDWIDTH_BUDGET_MBPS ? { ok: false, reason: 'bandwidth' } : { ok: true };
}

// GET /video/config — 客户端启动时问一次:这站开没开视频、单房上限几人、码率多少。
// 没配 LiveKit 时返回 enabled:false,客户端据此完全隐藏视频入口(而不是点了才报错)。
videoRoomsRoutes.get('/video/config', (c) => {
  c.header('Cache-Control', 'no-store');
  return c.json({
    enabled: videoEnabled(),
    // maxParticipants 是**对战房**的上限(先有的字段,保持原义);会议室另给一个,
    // 免得某天两者不同还得靠调用方记住哪个是哪个。
    maxParticipants: MAX_VIDEO_PARTICIPANTS,
    meetMaxParticipants: MAX_MEET_PARTICIPANTS,
    maxBitrateMbps: PER_STREAM_MBPS,
  });
});

/**
 * 签发 LiveKit JWT。两个端点的差别全在它们各自的授权那一段,凭证本身是同一套,
 * 所以在这里合流 —— 分成两份写,迟早会一边加了 grant 另一边忘了。
 */
async function mintToken(c: Context, room: string, identity: string, name: string, maxParticipants: number, microphoneOnly = false) {
  const at = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, { identity, name, ttl: TOKEN_TTL });
  /**
   * 不在 HTTP 路由里 createRoom:只拿 token 却从不连接的请求不应在 LiveKit 停放空房。
   * roomConfig 会在首个参与者真正连接、LiveKit 自动创建房间时原子应用,同时解决两件事:
   * 人数上限没有快照竞态,恶意请求也不能用零带宽成本堆出成百上千间空房。
   */
  at.roomConfig = new RoomConfiguration({
    name: room,
    maxParticipants,
    emptyTimeout: ROOM_EMPTY_TIMEOUT,
    departureTimeout: ROOM_EMPTY_TIMEOUT,
  });
  at.addGrant({
    roomJoin: true,
    room,
    canPublish: true,
    canSubscribe: true,
    // 能发哪几路必须和 roomEgressMbps 的模型一致 —— 不写 canPublishSources 等于「什么都能发」,
    // 于是对战房里任何人在控制台敲一行就能推屏幕共享,而带宽闸压根没给对战房留这笔钱
    // (isMeetRoom 为假时不加那 (n-1)*1.5)。权限和模型分叉就是悄悄超发。
    canPublishSources: microphoneOnly ? [TrackSource.MICROPHONE] : isMeetRoom(room)
      ? [TrackSource.CAMERA, TrackSource.MICROPHONE, TrackSource.SCREEN_SHARE, TrackSource.SCREEN_SHARE_AUDIO]
      : [TrackSource.CAMERA, TrackSource.MICROPHONE],
    // 数据通道只有会议室要(文字聊天走它)。对战房用不上 —— 对战状态走既有的 1s 轮询 ——
    // 那就别开,少一条可滥用的路径。
    canPublishData: isMeetRoom(room),
  });

  return {
    url: lanOrigin && c.req.header('Host') === lanOrigin.host ? `wss://${lanOrigin.host}` : LIVEKIT_URL,
    // v2 的 toJwt() 是 async —— 漏 await 会把一个 Promise 当 token 发出去。
    token: await at.toJwt(),
    identity,
    room,
    maxParticipants,
    maxBitrateMbps: streamMbps(room),
  };
}

// POST /video/token — 校验 {code,pid}+私有玩家 capability,过带宽闸,签 LiveKit JWT。
videoRoomsRoutes.post('/video/token', async (c) => {
  c.header('Cache-Control', 'no-store');
  checkRateLimit(getIp(c), RATE.token);

  if (!videoEnabled()) return c.json({ error: 'video not configured' }, 503);

  let body: { code?: unknown; pid?: unknown };
  try { body = await c.req.json(); } catch { return c.json({ error: 'invalid body' }, 400); }

  const code = typeof body.code === 'string' ? body.code : '';
  const pid = typeof body.pid === 'string' ? body.pid : '';
  const playerToken = c.req.header(NET_BATTLE_TOKEN_HEADER);
  if (!ROOM_CODE_RE.test(code) || !PID_RE.test(pid)) {
    return c.json({ error: 'invalid code/pid' }, 400);
  }

  // A generation can rotate while the LiveKit capacity RPC is in flight. Retry against the new
  // room; never use a G1 capacity decision to mint a G2 token.
  for (let attempt = 0; attempt < 3; attempt++) {
    const rows = await query<{ name: string | null; auth_hash: string | null; video_generation: string }>(
      `SELECT players -> ? ->> 'name' AS name, player_auth ->> ? AS auth_hash, video_generation
         FROM battle_rooms
        WHERE code = ? AND jsonb_exists(players, ?)`,
      [pid, pid, code, pid],
    );
    if (!rows[0] || !battlePlayerTokenMatchesHash(playerToken, rows[0].auth_hash)) {
      return c.json({ error: 'not in room' }, 403);
    }

    const checkedGeneration = rows[0].video_generation;
    const roomName = `battle-${code}-${checkedGeneration}`;
    const cap = await capacityCheck(roomName, pid, MAX_VIDEO_PARTICIPANTS);

    const admission = await withTransaction<
      | { kind: 'token'; token: Awaited<ReturnType<typeof mintToken>> }
      | { kind: 'denied' }
      | { kind: 'retry' }
      | { kind: 'capacity'; reason: 'full' | 'bandwidth' | 'unavailable' }
    >(async (transactionQuery) => {
      const current = await transactionQuery<{ name: string | null; auth_hash: string | null; video_generation: string }>(
        `SELECT players -> ? ->> 'name' AS name, player_auth ->> ? AS auth_hash, video_generation
           FROM battle_rooms
          WHERE code = ? AND jsonb_exists(players, ?)
          FOR UPDATE`,
        [pid, pid, code, pid],
      );
      if (!current[0] || !battlePlayerTokenMatchesHash(playerToken, current[0].auth_hash)) {
        return { kind: 'denied' };
      }
      if (current[0].video_generation !== checkedGeneration) return { kind: 'retry' };
      // A denial calculated for G1 is not valid after membership rotated the room to G2.
      // Recheck generation under the same row lock before returning either allow or deny.
      if (!cap.ok) return { kind: 'capacity', reason: cap.reason };
      return {
        kind: 'token',
        token: await mintToken(c, roomName, pid, current[0].name ?? pid, MAX_VIDEO_PARTICIPANTS),
      };
    });
    if (admission.kind === 'denied') return c.json({ error: 'not in room' }, 403);
    if (admission.kind === 'capacity') {
      const status = admission.reason === 'unavailable' ? 503 : 429;
      return c.json({ error: admission.reason }, status);
    }
    if (admission.kind === 'token') return c.json(admission.token);
  }
  return c.json({ error: 'room changed' }, 409);
});

// POST /video/meet/code — 给「新建会议」分配一个当前未占用的四位数字码。
// 不预建 LiveKit 房间:用户可能点完不入会，空房不应污染服务端状态。
videoRoomsRoutes.post('/video/meet/code', async (c) => {
  c.header('Cache-Control', 'no-store');
  checkRateLimit(getIp(c), RATE.meetCode);

  if (!videoEnabled()) return c.json({ error: 'video not configured' }, 503);
  await requireAuth(c);

  let rooms: Awaited<ReturnType<RoomServiceClient['listRooms']>>;
  try {
    rooms = await svc().listRooms();
  } catch {
    return c.json({ error: 'unavailable' }, 503);
  }

  const occupied = new Set<string>();
  for (const room of rooms) {
    const match = /^meet-(\d{4})$/.exec(room.name);
    if (match) occupied.add(match[1]!);
  }

  const code = await withTransaction(tx => reserveMeetingCode(tx, occupied, false));
  if (!code) return c.json({ error: 'unavailable' }, 503);
  return c.json({ code });
});

videoRoomsRoutes.get('/video/meet/plans', async c => {
  c.header('Cache-Control', 'no-store');
  const user = await requireAuth(c);
  return c.json({ meetings: await listMeetingPlans(user.wcaId) });
});

videoRoomsRoutes.post('/video/meet/plans', async c => {
  c.header('Cache-Control', 'no-store');
  const user = await requireAuth(c);
  checkRateLimit(user.wcaId, RATE.meetCode);
  if (!videoEnabled()) return c.json({ error: 'video not configured' }, 503);
  const draft = validateMeetingDraft(await c.req.json().catch(() => null));
  if (!draft || draft.start < Date.now() - 60_000 || draft.start > Date.now() + 366 * 86_400_000) {
    return c.json({ error: 'invalid schedule' }, 400);
  }
  let rooms: Awaited<ReturnType<RoomServiceClient['listRooms']>>;
  try { rooms = await svc().listRooms(); }
  catch { return c.json({ error: 'unavailable' }, 503); }
  const active = new Set(rooms.map(room => /^meet-(\d{4})$/.exec(room.name)?.[1]).filter((code): code is string => !!code));
  const meeting = await createMeetingPlan(user.wcaId, draft, active);
  if (!meeting) return c.json({ error: 'schedule limit reached' }, 429);
  return c.json({ meeting }, 201);
});

videoRoomsRoutes.patch('/video/meet/plans/:id', async c => {
  c.header('Cache-Control', 'no-store');
  const user = await requireAuth(c);
  checkRateLimit(user.wcaId, RATE.meetCode);
  const id = c.req.param('id');
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return c.json({ error: 'invalid id' }, 400);
  const body = await c.req.json().catch(() => null);
  // Cancellation affects the entire recurring series. Never deletes a live room or reuses its code.
  if (body?.cancelled === true) {
    const rows = await query<MeetingRow>('UPDATE video_meetings SET cancelled = TRUE WHERE id = ? AND owner_key = ? RETURNING *', [id, user.wcaId]);
    if (!rows[0]) return c.json({ error: 'not found' }, 404);
    return c.json({ meeting: meetingJson(rows[0]) });
  }
  const draft = validateMeetingDraft(body);
  if (!draft) return c.json({ error: 'invalid schedule' }, 400);
  const rows = await query<MeetingRow>(`UPDATE video_meetings SET title = ?, start_ms = ?, end_ms = ?, tz = ?, rrule = ?
    WHERE id = ? AND owner_key = ? AND cancelled = FALSE RETURNING *`,
  [draft.title, draft.start, draft.end, draft.tz, draft.rrule, id, user.wcaId]);
  if (!rows[0]) return c.json({ error: 'not found' }, 404);
  return c.json({ meeting: meetingJson(rows[0]) });
});

// POST /video/meet/token — 会议室凭证。**必须登录**:requireAuth 抛的
// 'Authentication required' 由全局 onError 转成 401。
//
// 身份完全取自 token,客户端只报会议码 —— 它报不了自己是谁,所以会议里不可能出现顶着
// 别人名字的画面(这也是「登录」在这里买到的东西:免登录时显示名只能靠客户端自报)。
// 房由第一个拿到 token 且真正连接的人自动创建,没人了自动关。只拿 token 不连接不会留空房;
// 预约元数据只供发起人查看；不保存通话、录音或聊天内容。
videoRoomsRoutes.post('/video/meet/token', async (c) => {
  c.header('Cache-Control', 'no-store');
  checkRateLimit(getIp(c), RATE.token);

  if (!videoEnabled()) return c.json({ error: 'video not configured' }, 503);

  const user = await requireAuth(c);

  let body: { code?: unknown };
  try { body = await c.req.json(); } catch { return c.json({ error: 'invalid body' }, 400); }

  const code = typeof body.code === 'string' ? body.code : '';
  if (!MEET_CODE_RE.test(code)) return c.json({ error: 'invalid code' }, 400);

  const [plan] = await query<{ cancelled: boolean }>('SELECT cancelled FROM video_meetings WHERE code = ?', [code]);
  if (plan?.cancelled) return c.json({ error: 'cancelled' }, 403);

  // identity 用归属键(绑了 WCA 是真 wca_id,否则 u<uid>)—— 同一个人刷新页面重连会被认成
  // 同一个参与者而不是新增一人,带宽准入才算得准。
  //
  // 代价是**一个账号只占一个席位**:同一账号从第二台设备进来时,LiveKit 会以
  // DUPLICATE_IDENTITY 把先前那条连接关掉。这是有意的 —— 六人的房本来就是按带宽算出来的,
  // 一个人开三台设备就等于挤掉两个人。客户端会把这个 reason 翻成人话(见 meet/page.tsx),
  // 不能让它静默掉线。
  const roomName = `meet-${code}`;
  const cap = await capacityCheck(roomName, user.wcaId, MAX_MEET_PARTICIPANTS);
  if (!cap.ok) {
    const status = cap.reason === 'unavailable' ? 503 : 429;
    return c.json({ error: cap.reason }, status);
  }
  return withTransaction(async tx => {
    const [current] = await tx<{ cancelled: boolean }>('SELECT cancelled FROM video_meetings WHERE code = ? FOR SHARE', [code]);
    if (current?.cancelled) return c.json({ error: 'cancelled' }, 403);
    return c.json(await mintToken(c, roomName, user.wcaId, user.name || user.wcaId, MAX_MEET_PARTICIPANTS));
  });
});

videoRoomsRoutes.post('/video/competition/token', async (c) => {
  c.header('Cache-Control', 'no-store');
  checkRateLimit(getIp(c), RATE.token);
  const actor = await requirePlatformActor(c);
  if (!videoEnabled()) return c.json({ error: 'video not configured' }, 503);
  const body = await c.req.json<{ registrationId?: unknown; matchId?: unknown }>().catch(() => null);
  const duel = body?.matchId !== undefined;
  const id = duel ? body?.matchId : body?.registrationId;
  if (typeof id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
    || (duel && body?.registrationId !== undefined)) {
    return c.json({ error: 'invalid competition seat' }, 400);
  }
  const admissionSql = duel ? COMPETITION_MATCH_VIDEO_ADMISSION : COMPETITION_VIDEO_ADMISSION;
  const allowed = (rows: CompetitionVideoAdmission[]) => actor.userId != null && rows.some(row =>
    [Number(row.user_id), Number(row.supervisor_user_id)].includes(Number(actor.userId)));
  const checked = await query<CompetitionVideoAdmission>(admissionSql, [id]);
  if (!allowed(checked)) return c.json({ error: 'not in room' }, 403);
  const name = competitionRoom(id, checked[0].competition_video_generation, duel);
  const identity = `u${actor.userId}`;
  const maxParticipants = duel ? 4 : 2;
  const capacity = await capacityCheck(name, identity, maxParticipants);
  return withTransaction(async tx => {
    await tx(duel
      ? `SELECT c.event_id FROM platform_competitions c JOIN platform_competition_matches m ON m.event_id=c.event_id
        WHERE m.id=?::uuid FOR UPDATE OF c`
      : `SELECT c.event_id FROM platform_competitions c JOIN platform_event_registrations r ON r.event_id=c.event_id
        WHERE r.id=?::uuid FOR UPDATE OF c`, [id]);
    const current = await tx<CompetitionVideoAdmission>(`${admissionSql} ${duel ? 'FOR UPDATE OF m,s,r' : 'FOR UPDATE OF s,r'}`, [id]);
    if (!allowed(current)) return c.json({ error: 'not in room' }, 403);
    if (current.length !== checked.length || current.some((row, index) => {
      const prior = checked[index];
      return row.id !== prior.id || row.competition_video_generation !== prior.competition_video_generation ||
        Number(row.supervisor_user_id) !== Number(prior.supervisor_user_id) || Number(row.user_id) !== Number(prior.user_id);
    })) return c.json({ error: 'changed' }, 409);
    if (!capacity.ok) return c.json({ error: capacity.reason }, capacity.reason === 'unavailable' ? 503 : 429);
    const supervising = !current.some(row => Number(row.user_id) === actor.userId);
    return c.json(await mintToken(c, name, identity, actor.displayName || identity, maxParticipants, supervising));
  });
});
