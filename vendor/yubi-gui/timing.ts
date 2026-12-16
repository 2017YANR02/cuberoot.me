interface ClockEvent extends Span {
  wait?: number;
  resource_wait?: Record<string, number>;
  ready_times?: Record<string, number>;
  cube_segments?: FrameSegment[];
}
type Warp = Span & { want: number };
const clockFields = ['t_end', 't_turn_end', 't_task_end', 't_motion_end', 'playback_start', 'origin'] as const;

import { clone } from './core.ts';
import type { Route, Schedule, Regrip, Pin, Interval, FrameSegment, Span } from './types.ts';
/* ── 回転（x・y・z）の表示時間 ──
   探索が出す時刻では y・y'・y2 が約3.5秒（普通の一手の3倍以上）で、再生が止まって見える。
   これは単調な区分線形写像で「普通の一手の長さの中央値」へ縮める（前後の時刻もまとめてずらす）。

   x・x' は別物で、`execution:'hold_only'`・`resources:[]`・`cube_segments:[]` の長さ0。
   記法の読み替えだけなので、**この動作そのものには手の動きが1つも入っていない**（キューブも回らない）。
   ここへ時間を差し込むと、ただの無音区間が増えるだけになる。そこで x には時間を差し込まず、
   すでに動いている区間（同時刻に走る持ち替えのクリップ、または直前のストローク）の中へ
   「最短の一手」ぶんの幅を置く。持ち替えはスケジュールどおりの長さのまま動き、全体の尺も変わらない。
   評価値（cost・preference_score）と順位は触らない。元の時刻は route.schedule_times に残す。 */
const ROTATION = /^[xyz]/;
const WARP_EPS = 1e-6;
const moveToken = (m: Schedule['moves'][number]) => String(m?.input_move || m?.move || m?.row?.move || '');
function warpRoute<T extends Schedule>(source: T): T {
  if (!source || source.time_warped) return source;
  if (!Array.isArray(source.moves) || !source.moves.some((m) => ROTATION.test(moveToken(m)))) {
    return { ...source, time_warped: true, continuation_state_version: 1 };
  }
  const route = clone(source);
  const plain = route.moves
    .filter((m) => !ROTATION.test(moveToken(m)))
    .map((m) => (+m.end || 0) - (+m.start || 0))
    .filter((d) => d > 1e-9)
    .sort((a, b) => a - b);
  const middle = plain.length
    ? plain.length % 2
      ? plain[(plain.length - 1) / 2]
      : (plain[plain.length / 2 - 1] + plain[plain.length / 2]) / 2
    : 0.35;
  const shortest = plain.length ? plain[0] : 0.2;
  const spans: Warp[] = [];
  for (const m of route.moves
    .filter((m) => ROTATION.test(moveToken(m)))
    .sort((a, b) => (+a.start || 0) - (+b.start || 0))) {
    const start = +m.start || 0,
      end = +m.end || start;
    /* 長さ0の回転（x・x'）は写像では扱わない。時刻をずらさず、あとで置き場所だけ決める。 */
    if (end - start < WARP_EPS) continue;
    const want = moveToken(m)[0] === 'x' ? shortest : middle;
    if (spans.length && start < spans[spans.length - 1].end) continue;
    if (Math.abs(end - start - want) < 1e-9) continue;
    spans.push({ start, end, want });
  }
  route.schedule_times = {
    t_end: route.t_end,
    t_turn_end: route.t_turn_end,
    t_task_end: route.t_task_end,
    t_motion_end: route.t_motion_end,
    playback_start: route.playback_start,
  };
  if (spans.length) applyTimeMap(route, spans);
  placeInstantRotations(route, shortest);
  /* レーンの回復の尻尾は元から t_end より後ろにあり（t_motion_end）、chart と stage は displayEnd() で見ている。
     ここで t_end に混ぜると回転のある経路だけ値が伸びるので、手と持ち替えの終端だけで押し上げる。 */
  route.t_end = Math.max(
    +route.t_end || 0,
    ...route.moves.map((m) => m.end),
    ...(route.regrips || []).map((r) => r.end)
  );
  route.time_warped = true;
  route.continuation_state_version = 1;
  return route;
}
/* 長さ0の回転に、時間を差し込まずに表示上の幅を与える。
   ・その瞬間をまたいで動いているもの（持ち替えのクリップなど）があれば、その中に前向きに置く。
   ・無ければ、その瞬間で終わる動き（直前のストローク）の末尾に後ろ向きに置く。
   ・どちらも無ければ（実データでは出ていない）そこだけ伸ばす。
   持ち替えの開始・終了は動かさないので、同時刻の持ち替えが潰れることも押し出されることもない。 */
function placeInstantRotations(route: Schedule, target: number) {
  const kinds = ['stroke', 'regrip', 'recovery', 'carry', 'manual'];
  const motion = [
    ...(route.regrips || []),
    ...route.moves.filter((m) => !ROTATION.test(moveToken(m)) && (+m.end || 0) - (+m.start || 0) > WARP_EPS),
    ...Object.values(route.lanes || {})
      .filter(Array.isArray)
      .flat()
      .filter((e) => kinds.includes(e.kind)),
  ].filter((e) => Number.isFinite(e.start) && Number.isFinite(e.end));
  for (const m of route.moves) {
    if (!ROTATION.test(moveToken(m))) continue;
    const at = +m.start || 0;
    if ((+m.end || at) - at >= WARP_EPS) continue;
    const across = motion.filter((e) => e.start <= at + 1e-9 && e.end > at + 1e-9);
    const before = motion.filter((e) => e.end >= at - 1e-9 && e.start < at - 1e-9);
    if (across.length) {
      m.start = at;
      m.end = Math.min(at + target, Math.max(...across.map((e) => e.end)));
    } else if (before.length) {
      /* 直前の持ち替えより前へは出さない。holdsAt() が持ち替えの前後関係を start で見ているため。 */
      const floor = Math.max(
        Math.min(...before.map((e) => e.start)),
        ...(route.regrips || []).filter((r) => r.end <= at + 1e-9).map((r) => r.end),
        -Infinity
      );
      m.end = at;
      m.start = Math.max(at - target, floor);
    } else {
      m.start = at;
      m.end = at + target;
    }
    if (m.end - m.start < 1e-9) m.end = m.start + target;
  }
}
/* 単調な区分線形写像。B は非減少、T も非減少。B[0] より前は素通し、最後の区切りより後ろは平行移動。 */
function timeMapper(B: number[], T: number[]): (t: number) => number {
  const tail = T[T.length - 1] - B[B.length - 1];
  return (t) => {
    if (!Number.isFinite(t)) return t;
    if (t <= B[0]) return t;
    for (let i = 1; i < B.length; i++)
      if (t <= B[i])
        return B[i] > B[i - 1] ? T[i - 1] + ((t - B[i - 1]) / (B[i] - B[i - 1])) * (T[i] - T[i - 1]) : T[i];
    return t + tail;
  };
}
function applyTimeMap(route: Schedule, spans: Warp[]) {
  const B: number[] = [],
    T: number[] = [];
  let shift = 0;
  for (const span of spans) {
    B.push(span.start);
    T.push(span.start + shift);
    shift += span.want - (span.end - span.start);
    B.push(span.end);
    T.push(span.end + shift);
  }
  remapRoute(route, timeMapper(B, T));
}
function remapRoute(route: Schedule, map: (t: number) => number) {
  for (const field of clockFields) if (Number.isFinite(route[field])) route[field] = map(route[field]!);
  // end_state is the physical continuation contract, never a display clock.
  const shiftEvent = (event: ClockEvent) => {
    const start = map(+event.start || 0),
      end = map(Math.max(+event.end || 0, +event.start || 0));
    if (event.wait !== undefined && Number.isFinite(event.wait))
      event.wait = Math.max(0, start - map((+event.start || 0) - event.wait));
    if (event.resource_wait && typeof event.resource_wait === 'object')
      for (const key of Object.keys(event.resource_wait))
        event.resource_wait[key] = Math.max(
          0,
          start - map((+event.start || 0) - (+event.resource_wait[key] || 0))
        );
    if (event.ready_times && typeof event.ready_times === 'object')
      for (const key of Object.keys(event.ready_times))
        if (Number.isFinite(event.ready_times[key])) event.ready_times[key] = map(event.ready_times[key]);
    for (const segment of event.cube_segments || []) {
      const s = map(+segment.start || 0),
        e = map(Math.max(+segment.end || 0, +segment.start || 0));
      segment.start = s;
      segment.end = e;
      if (Number.isFinite(segment.offset)) segment.offset = s - start;
      if (Number.isFinite(segment.finish)) segment.finish = e - start;
    }
    event.start = start;
    event.end = end;
  };
  for (const m of route.moves) shiftEvent(m);
  for (const r of route.regrips || []) shiftEvent(r);
  for (const events of Object.values(route.lanes || {}))
    if (Array.isArray(events)) for (const e of events) shiftEvent(e);
}
/* ── 等間隔再生 ──
   譜面の「等間隔」と同じスロットで時間を引き直す。1手＝1スロット、持ち替えも1スロット
   （selectionIntervals がそのまま使える）。スロットの幅は D＝その経路の回転以外の手の長さの
   中央値（取れなければ 0.5）。スロットの中は「動き share・間 1-share」の一定比で割るので、
   どの手・どの持ち替えも同じ長さ share*D になる。スロットに入らない空き（キューブが止まって
   いる区間）はその比に押し込まれて潰れる。
   スロットの境目は譜面の等間隔の境目と同じ時刻に来るので、再生ヘッドは一定の速さで譜面を横切る。
   実時間（x・y・z 補正後）は route.schedule_times.real に数値の列として控える。経路そのものは
   複製してから書き換えるので、実時間へ戻すと元の値に完全に一致する。 */
const PACE_SHARE_MIN = 0.35;
const median = (list: number[]) => {
  const v = [...list].sort((a, b) => a - b);
  if (!v.length) return 0;
  return v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2;
};
/* 時刻フィールドを決まった順に並べる。控えを経路の複製ではなく数値の列にして、保存を太らせない。 */
function timeSlots(route: Route) {
  const slots: { read: () => number; write: (v: number) => void }[] = [];
  function num<K extends string>(obj: Partial<Record<K, number>>, key: K) {
    if (obj && Number.isFinite(obj[key]))
      slots.push({
        read: () => obj[key]!,
        write: (v) => {
          obj[key] = v;
        },
      });
  }
  for (const field of clockFields) num(route, field);
  num(route.end_state, 't');
  const event = (e: ClockEvent) => {
    num(e, 'start');
    num(e, 'end');
    num(e, 'wait');
    if (e.resource_wait && typeof e.resource_wait === 'object')
      for (const key of Object.keys(e.resource_wait).sort()) num(e.resource_wait, key);
    if (e.ready_times && typeof e.ready_times === 'object')
      for (const key of Object.keys(e.ready_times).sort()) num(e.ready_times, key);
    for (const segment of e.cube_segments || []) {
      num(segment, 'start');
      num(segment, 'end');
      num(segment, 'offset');
      num(segment, 'finish');
    }
  };
  for (const m of route.moves || []) event(m);
  for (const r of route.regrips || []) event(r);
  for (const key of Object.keys(route.lanes || {}).sort()) for (const e of route.lanes[key] || []) event(e);
  return slots;
}
function uniformRoute(source: Route): Route {
  if (!source || !Array.isArray(source.moves) || !source.moves.length) return source;
  const slots = selectionIntervals(source);
  if (slots.length < 2) return source;
  const plain = source.moves
    .filter((m) => !ROTATION.test(moveToken(m)))
    .map((m) => (+m.end || 0) - (+m.start || 0))
    .filter((d) => d > 1e-9);
  const D = plain.length ? median(plain) : 0.5;
  if (!(D > 1e-9)) return source;
  const starts = slots.map((s) => +s.start || 0);
  const spans = [];
  for (let i = 0; i + 1 < starts.length; i++)
    if (starts[i + 1] > starts[i]) spans.push(starts[i + 1] - starts[i]);
  /* 最後のスロットには次の手が無いので、スロット幅の中央値ぶんを与える（末尾の回復もこの中に入る）。 */
  const typical = spans.length ? median(spans) : D;
  const ends = starts
    .slice(1)
    .concat([Math.max(+slots[slots.length - 1].own || 0, starts[starts.length - 1] + typical)]);
  const share = Math.max(PACE_SHARE_MIN, Math.min(1, typical > 1e-9 ? D / typical : 1));
  const route = clone(source);
  const real = timeSlots(route).map((slot) => slot.read());
  const B: number[] = [],
    T: number[] = [];
  const push = (b: number, t: number) => {
    if (B.length && b <= B[B.length - 1] + 1e-12) {
      T[T.length - 1] = Math.max(T[T.length - 1], t);
      return;
    }
    B.push(b);
    T.push(t);
  };
  let u = starts[0];
  for (let k = 0; k < starts.length; k++) {
    const own = Math.min(Math.max(+slots[k].own || starts[k], starts[k]), ends[k]);
    push(starts[k], u);
    push(own, u + D * share);
    push(ends[k], u + D);
    u += D;
  }
  remapRoute(route, timeMapper(B, T));
  route.t_end = Math.max(
    +route.t_end || 0,
    ...route.moves.map((m) => m.end),
    ...(route.regrips || []).map((r) => r.end)
  );
  route.pace = 'even';
  route.schedule_times = { ...(route.schedule_times || {}), real };
  return route;
}
/* 実時間へ戻す。控えた数値を同じ順に書き戻すので、往復しても値は1ビットも変わらない。 */
function restoreRealTimes(route: Route) {
  const real = route?.schedule_times?.real;
  if (!Array.isArray(real)) return route;
  const slots = timeSlots(route);
  if (slots.length !== real.length) return route;
  slots.forEach((slot, i) => slot.write(real[i]));
  delete route.schedule_times?.real;
  delete route.pace;
  return route;
}
/* 譜面のセルは「次のセルが始まるまで」を占める。同じ時刻に2つ始まると前のセルが幅0になるので
   （x と、それを実現する持ち替えがまさにこれ）、その組だけは自分の長さで順に並べる。 */
function selectionIntervals(source: Route): Interval[] {
  const route = source;
  const events = [
    ...route.moves.map((m, index) => ({ start: m.start, own: m.end, index })),
    ...(route.regrips || []).map((r, rg) => ({
      start: r.start,
      own: r.end,
      index: Math.max(0, r.after_pos ?? 0),
      rg,
    })),
  ].sort((a, b) => a.start - b.start);
  let cursor = -Infinity;
  return events.map((e, i) => {
    const start = Math.max(e.start, cursor),
      next = events[i + 1]?.start ?? route.t_end;
    const end = Math.max(start, next > start + 1e-9 ? next : (e.own ?? start));
    cursor = end;
    return { ...e, start, end };
  });
}
/* 等間隔は区分線形写像。手の開始時刻を等間隔スロットへ写し、指レーンは写像後の時間で描く（データは変えない）。 */
function mapper(starts: number[], extent: number, W: number, even: boolean): (t: number) => number {
  if (!even) return (t) => (t / Math.max(1e-4, extent)) * W;
  const n = Math.max(1, starts.length),
    unit = W / n,
    B = [0],
    T = [0];
  starts.forEach((s, i) => {
    B.push(s);
    T.push(i * unit + unit * 0.12);
  });
  B.push(extent);
  T.push(W);
  for (let i = 1; i < B.length; i++) if (B[i] <= B[i - 1]) B[i] = B[i - 1] + 1e-6;
  return (t) => {
    if (t <= B[0]) return T[0];
    for (let i = 1; i < B.length; i++)
      if (t <= B[i]) return T[i - 1] + ((t - B[i - 1]) / (B[i] - B[i - 1])) * (T[i] - T[i - 1]);
    return T[T.length - 1];
  };
}
function movedRegripPins(
  pins: Pin[],
  oldBoundary: number,
  boundary: number,
  rg: Pick<Regrip, 'hand' | 'hold_to' | 'hold_after'>,
  count: number
) {
  // Replace only regrip fields at the two edited boundaries. Action pins may
  // share the same object and must survive; other boundaries remain fixed.
  const out = pins
    .map((pin) => {
      const p = clone(pin);
      for (const at of [oldBoundary, boundary]) {
        if (p.pos === at) {
          delete p.regrip_before;
          delete p.no_regrip_before;
        }
        if (p.pos === at - 1) delete p.regrip_after;
      }
      return p;
    })
    .filter((p) => Object.keys(p).some((key) => key !== 'pos'));
  const need = { hand: rg.hand, to_hold: rg.hold_to ?? rg.hold_after };
  out.push(boundary === count ? { pos: count - 1, regrip_after: need } : { pos: boundary, regrip_before: need });
  return out;
}

export {
  warpRoute,
  uniformRoute,
  restoreRealTimes,
  mapper,
  movedRegripPins,
  selectionIntervals,
  placeInstantRotations,
};
