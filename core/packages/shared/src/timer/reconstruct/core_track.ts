/**
 * 中心核的轨迹 —— 姿态流回答的那一个问题:「核心转了没有」。
 * ==========================================================================
 *
 * 陀螺仪装在**中心核**里。这一句话决定了三件事,而这三件事正好是谱子里所有写不
 * 出来的东西的来源:
 *
 *   - **面转**(R / U / …):核心不动,姿态流一动不动。
 *   - **转体**(x / y / z):人把整颗魔方转了,核心跟着转 —— 但一手也不报。
 *   - **中层**(M / E / S):手按住两侧、把中间那层拧过去,**实际是核心转了**;
 *     于是两侧相对核心各转了一下,魔方报成一对相对面(见 `humanize.ts`)。
 *
 * 所以「核心在这一小段里换格了没有」这一个布尔量,恰好把两处一直只能靠猜的地方
 * 钉死。
 *
 * ## 一、这一对相对面,是中层还是两手真转?
 *
 * `humanize.ts` 原来只能靠时间猜(两手挨得够近就当一个动作)。那条判据没法做对:
 * 挨得近的两手和一个中层在动作流里**逐字相同**,阈值往哪边挪都会错一类。
 *
 * 而它们在姿态流里天差地别:中层**必然**伴随核心换格,两手真转**必然**不伴随。
 * 这不是相关性,是同一件事的两个面 —— 中层的定义就是核心转过去。所以录了姿态的
 * 把不再猜;没录姿态的把才退回时间那条。
 *
 * ## 二、哪些是人做的转体?
 *
 * `rotation_detect.ts` 把姿态流里每一次核心换格都认下来 —— 它分不出这一次是手转的
 * 还是中层带的。分开它们的是动作流:落在某一对相对面**时间窗**里的那一次,是那个
 * 中层带的,已经写成 `M` 了,不能再写一个 `x'`;剩下的才是人做的转体。
 *
 * 减法做在**时间窗**上而不是记号上,是故意的:记号的轴向要靠 `BRAND_SENSOR_BASIS`
 * (至今全表 UNVERIFIED),而「有没有换格」不要。标定哪天错了,顶多把 `x` 写成 `z`,
 * 不会把一个中层错认成转体、也不会漏掉一个。
 *
 * ## 时间窗为什么两头都要放宽
 *
 * 两个时刻量的不是同一件事:动作的时刻是**编码器跨过卡位**的那一下(一次转动快
 * 结束了),而转体的时刻是**新朝向第一次被采到**的那一下(转过六十来度就到了,见
 * `rotation_detect` 的 `ENTER_RAD`)。同一个中层,姿态那边通常比动作那边早一点点。
 * 所以窗口前后各放宽 `CORE_EVENT_SLACK_MS`,量的是「同一个手势」而不是「同一毫秒」。
 *
 * ## 一次换格可以给相邻两对同时背书
 *
 * `M2` 是一个手势,核心一次转 180°,姿态流那边多半只认下来**一次**(`x2`)。而动作
 * 流那边它可能报成 `R L' R L'` 四手 —— 两对。所以「背书」不是独占的:窗口里有换格
 * 就够,两对可以指同一次。反过来,**划掉**是独占的(每次换格只该抵掉一次),否则
 * 中层带的那次会漏出来,在谱子里多长出一个 `x'`。
 */

import type { GyroSample } from '../../smart_cube/gyro_track';
import { sliceSplitTable } from '../../recon_slice';

import { detectRotations } from './rotation_detect';
import type { RotationEvent } from './rotation_detect';
import { conjugateToken, notationQuaternion } from './gyro_orient';
import type { FacePerm } from './gyro_orient';
import { quatMul, quatAngleTo, type Quat } from '../../smart_cube/orientation';

/** 时间窗前后各放宽这么多毫秒,见文件头。 */
export const CORE_EVENT_SLACK_MS = 250;

export interface CoreTrack {
  frame?: 'scramble';
  /** Layer motion is observable. Require positive evidence to infer slices. */
  layerMotionMeasured?: boolean;
  /** 姿态流里认下来的每一次核心换格,按时刻。中层带的那些也在里面。 */
  events: readonly RotationEvent[];
}

export interface BuildCoreTrackOptions {
  /** 录这条流的魔方牌子。只影响记号的轴向,不影响「换没换格」,见文件头。 */
  brand?: string | null;
  /** Raw encoder moves, in the same physical frame as the gyro samples. */
  moves?: readonly { m: string; ts: number }[];
}

/** Raw encoder playback needs all core motion, including motion absorbed into M/E/S. */
export function coreTrackPoseAt(track: CoreTrack | null, initialRotation: string, tMs: number): Quat {
  let pose = notationQuaternion(initialRotation);
  for (const event of track?.events ?? []) {
    if ((event.startMs ?? event.tMs) <= tMs) pose = quatMul(pose, notationQuaternion(event.token));
  }
  return pose;
}

function directedRotationQuarters(token: string): { axis: string; quarters: number } | null {
  const match = /^([xyz])(2)?(')?$/.exec(token);
  if (!match) return null;
  return {
    axis: match[1],
    quarters: (match[2] ? 2 : 1) * (match[3] ? -1 : 1),
  };
}

function inverseRotation(token: string): string {
  return token.endsWith("'") ? token.slice(0, -1) : `${token}'`;
}

/** One detected half-turn can physically back two adjacent quarter-turn pairs. */
function supportsRotation(observed: string, expected: string): boolean {
  const have = directedRotationQuarters(observed);
  const need = directedRotationQuarters(expected);
  return !!have && !!need
    && have.axis === need.axis
    && Math.sign(have.quarters) === Math.sign(need.quarters)
    && Math.abs(have.quarters) >= Math.abs(need.quarters);
}

/**
 * 从一条姿态流建一条核心轨迹。空录像 → `null`。
 *
 * 「没录」和「录了个一动不动的」必须分开:前者要退回时间判据去猜中层,后者是真的
 * 一次核心都没转,那些相对面就都是两手真转。
 */
export function buildCoreTrack(
  samples: readonly GyroSample[],
  opts: BuildCoreTrackOptions = {},
): CoreTrack | null {
  if (samples.length === 0) return null;
  const calibrated = samples[0].frame === 'scramble';
  const brand = calibrated ? null : opts.brand ?? null;
  const convert = (event: RotationEvent): RotationEvent => {
    if (calibrated && event.token !== '?') return {
      ...event, token: event.token.endsWith("'") ? event.token.slice(0, -1) : `${event.token}'`,
    };
    // GAN v4/16ui's real gyro stream has the yaw sign opposite to its face-turn
    // convention. Keep this at the reconstruction boundary: the 3D renderer's
    // absolute orientation basis is a separate concern.
    if (brand === 'gan-v4' && event.token === 'y') return { ...event, token: "y'" };
    if (brand === 'gan-v4' && event.token === "y'") return { ...event, token: 'y' };
    if (brand === 'gan-v4' && event.token === 'y2') return { ...event, token: "y2'" };
    if (brand === 'gan-v4' && event.token === "y2'") return { ...event, token: 'y2' };
    return event;
  };
  const events = detectRotations(samples, { brand }).map(convert);
  // A long solve can drift away from the detector's initial grip reference.
  // Recover only a closed local excursion backed by an encoder slice pair:
  // matching axis/direction, a stable quarter-turn, then its inverse before
  // any already-detected rotation. Never replace the global reference or
  // infer a slice merely from two notifications arriving close together.
  const moves = opts.moves ?? [];
  const pairs = sliceSplitTable();
  for (let i = 0; i + 1 < moves.length; i++) {
    const a = moves[i], b = moves[i + 1];
    const split = pairs.get(`${a.m} ${b.m}`);
    if (!split || coreTurnsIn({ events, ...(calibrated ? { frame: 'scramble' as const } : {}) }, a.ts, b.ts, split.rotation).length) continue;
    let before = -1;
    for (let j = 0; j < samples.length && samples[j].tMs < a.ts; j++) before = j;
    if (before < 0 || a.ts - samples[before].tMs > CORE_EVENT_SLACK_MS) continue;
    const next = events.find(event => event.tMs >= a.ts - CORE_EVENT_SLACK_MS);
    const until = next ? (next.startMs ?? next.tMs) : Infinity;
    const local = samples.slice(before).filter(sample => sample.tMs < until);
    const recovered = detectRotations(local, { brand }).map(convert);
    const [first, back] = recovered;
    if (!first || !back || first.token !== (calibrated ? inverseRotation(split.rotation) : split.rotation)) continue;
    if (!coreTurnsIn({ events: [first], ...(calibrated ? { frame: 'scramble' as const } : {}) }, a.ts, b.ts, split.rotation).length) continue;
    const inverse = first.token.endsWith("'") ? first.token.slice(0, -1) : `${first.token}'`;
    if (back.token !== inverse || back.tMs > (local.at(-1)?.tMs ?? 0) - 120) continue;
    // The return must also have encoder support on this axis (a compensating
    // outer/wide turn or the inverse slice), rather than an unrelated regrip.
    if (!moves.some(move => Math.abs(move.ts - back.tMs) <= CORE_EVENT_SLACK_MS
      && (move.m[0] === a.m[0] || move.m[0] === b.m[0]))) continue;
    events.push(first, back);
    events.sort((left, right) => left.tMs - right.tMs);
  }
  // Global yaw drift can split a closed wide-turn trigger into extra regrips.
  // Recover only a locally closed excursion with two opposite encoder turns:
  // both gyro transitions must coincide with those turns, and the measured
  // endpoint must return to the starting grip. Raw samples remain untouched.
  if (calibrated) for (let i = 1; i < moves.length - 2; i++) {
    const a = moves[i];
    if (!/^[UDFBLR]'?$/.test(a.m) || a.ts - moves[i - 1].ts < 500) continue;
    const j = moves.findIndex((move, index) => index > i && move.m[0] === a.m[0]);
    if (j <= i + 1) continue;
    const b = moves[j];
    if (b.m !== inverseRotation(a.m) || b.ts - a.ts > 10000) continue;
    const axis = 'LR'.includes(a.m[0]) ? 'x' : 'UD'.includes(a.m[0]) ? 'y' : 'z';
    const negative = a.m.endsWith("'") !== 'RUF'.includes(a.m[0]);
    const expectedRotation = axis + (negative ? "'" : '');
    let from = -1;
    for (let index = 0; index < samples.length && samples[index].tMs <= moves[i - 1].ts; index++) from = index;
    // Prefer a settled grip during the encoder pause. Dead-zone compression
    // records that grip once, followed by a gap before the hand starts moving.
    for (let index = Math.max(0, from); index + 1 < samples.length && samples[index + 1].tMs < a.ts; index++) {
      if (samples[index + 1].tMs - samples[index].tMs >= CORE_EVENT_SLACK_MS) from = index;
    }
    if (from < 0) continue;
    const until = Math.min(b.ts + 500, moves[j + 1]?.ts ?? Infinity);
    const local = samples.slice(from).filter(sample => sample.tMs <= until);
    if (local.length < 3 || quatAngleTo(local[0].q, local.at(-1)!.q) > 35 * Math.PI / 180) continue;
    const recovered = detectRotations(local).map(convert);
    if (recovered.length !== 2) continue;
    const [first, back] = recovered;
    if (first.token !== expectedRotation || back.token !== inverseRotation(first.token)
      || Math.abs(first.tMs - a.ts) > 120 || Math.abs(back.tMs - b.ts) > 120) continue;
    const existing = events.filter(event => event.tMs >= local[0].tMs && event.tMs <= until);
    if (existing.some(event => event.token[0] !== axis)) continue;
    if (existing.length === 2 && existing[0].token === first.token && existing[1].token === back.token
      && Math.abs((existing[0].notationMs ?? existing[0].tMs) - a.ts) <= 120
      && Math.abs((existing[1].notationMs ?? existing[1].tMs) - b.ts) <= 120) continue;
    for (const event of existing) events.splice(events.indexOf(event), 1);
    events.push({ ...first, notationMs: a.ts }, { ...back, notationMs: b.ts });
    events.sort((left, right) => left.tMs - right.tMs);
    i = j;
  }
  return { events, ...(calibrated ? { frame: 'scramble' as const } : {}) };
}

/**
 * 落在 `[fromMs, toMs]`(两头已放宽)里的核心换格,返回下标。空数组 = 这段时间里
 * 核心没动过。
 */
export function coreTurnsIn(
  track: CoreTrack,
  fromMs: number,
  toMs: number,
  expectedToken?: string,
): number[] {
  const lo = fromMs - CORE_EVENT_SLACK_MS;
  const hi = toMs + CORE_EVENT_SLACK_MS;
  const out: number[] = [];
  for (let i = 0; i < track.events.length; i++) {
    if (track.events[i].wide) continue;
    // A core change only belongs to a slice when it is the rotation required by
    // that exact opposite-face pair. Time establishes order; it cannot turn an
    // unrelated y rotation into an M/S gesture merely because both overlapped.
    // Slice tables store the encoder frame compensation, the inverse of the
    // physical core motion recorded by calibrated v2 tracks.
    if (expectedToken !== undefined && track.events[i].regripOnly) continue;
    if (expectedToken !== undefined && !supportsRotation(track.events[i].token,
      track.frame === 'scramble' ? inverseRotation(expectedToken) : expectedToken)) continue;
    const event = track.events[i];
    if (expectedToken !== undefined && event.exactSliceCommits
      && (fromMs !== event.startMs || toMs !== event.tMs)) continue;
    const start = event.sliceStartMs !== undefined && expectedToken !== undefined
      ? event.sliceStartMs : event.startMs !== undefined && event.tMs - event.startMs <= 1200
      ? event.startMs : event.tMs;
    if (event.tMs >= lo && start <= hi) out.push(i);
  }
  return out;
}

/**
 * 把整条轨迹的记号搬到另一个视角。
 *
 * 姿态流是魔方**自己的配色系**里的,而谱子写在 `orient.ts` 转过的「十字朝下」视角
 * 里 —— 动作流已经逐记号换过名,转体不跟着换就会和它旁边那些动作对不上(谱子里
 * 出现一个 `x`,后面的动作却还按没转之前写)。
 *
 * 只换记号,不碰时刻和角度:换视角是换个角度看同一把。认不出来的记号原样留着,
 * 和 `conjugateToken` 的失败方式一致。
 */
export function conjugateCoreTrack(track: CoreTrack, perm: FacePerm): CoreTrack {
  return {
    ...track,
    events: track.events.map(e => ({ ...e, token: conjugateToken(e.token, perm) ?? e.token })),
  };
}
