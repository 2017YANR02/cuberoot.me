import { persistItem } from '@/lib/safe-storage';
import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import BoolToggle from '@/components/BoolToggle';
import { CompactSelect } from '@/components/CompactSelect';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { useT } from '@/hooks/useT';
import { Slider } from './LabSlider';
import {
  cameraParsers, choices, devices, initialPlan, limits, mirrorSetup, positionCm, recordingMove, recordingMoves, reflectPlan, shot, slots,
  type CameraPlan, type Placement, type Shot, type Slot, type Technique,
} from './cameraPlan';
import type { StudyState } from './studyState';

const { cams } = cameraParsers;
const storageKey = (key: string, version = 2) => `sim.hand.cameras.v${version}.${key}`;

function readPlan(take: Shot) {
  try {
    const read = (key: string) => cams.parse(localStorage.getItem(storageKey(key)) ?? '')
      ?? cams.parse(localStorage.getItem(storageKey(key, 1)) ?? '');
    const saved = read(take.key);
    if (saved || take.mirror === take.move) return saved;
    // Plans made on the other side before the pairs were grouped.
    const prior = read(take.mirror + ':' + take.trick);
    return prior && reflectPlan(prior);
  } catch { return null; }
}

type Change = (patch: Partial<StudyState>) => void;

export function useCameraPlan(query: StudyState, patch: Change, update: Change) {
  const take = useMemo(() => shot(query.move, query.trick), [query.move, query.trick]);
  const source = useMemo(() => take.move === take.recording ? take : shot(take.recording, take.trick), [take]);
  const lastTrick = useRef(new Map<string, Technique>());
  const recent = useRef(new Map<string, CameraPlan>());
  const [write, setWrite] = useState<{ key: string; plan: CameraPlan; failed: boolean }>();
  const stored = useMemo(() => query.mode === 'shoot' ? readPlan(source) : null, [query.mode, source]);
  const canonical = write?.key === source.key ? write.plan : stored;
  const saved = useMemo(() => canonical && take.move !== source.move ? reflectPlan(canonical) : canonical,
    [canonical, take.move, source.move]);
  const preset = useMemo(() => initialPlan(take), [take]);
  const plan = query.cams ?? saved ?? preset;
  // Keep the mirror switch on while trying other strokes. Placement follows A.
  const mirror = useMemo(() => query.mode === 'shoot' && query.mirror ? mirrorSetup(plan[0], take) : undefined,
    [query.mode, query.mirror, plan, take]);

  function select(move: string, trick = lastTrick.current.get(recordingMove(move)) ?? 'auto') {
    lastTrick.current.set(source.move, take.trick);
    if (query.mode === 'shoot' || query.cams) recent.current.set(source.key, take.move === source.move ? plan : reflectPlan(plan));
    const recording = recordingMove(move);
    const previous = recent.current.get(recording + ':' + trick);
    update({ mode: 'shoot', move, trick, cams: previous && move !== recording ? reflectPlan(previous) : previous ?? null });
  }

  // Following a shared link is read-only until a local adjustment or explicit save.
  function save(next: CameraPlan) {
    const value = take.move === source.move ? next : reflectPlan(next);
    try {
      if (!persistItem(storageKey(source.key), cams.serialize(value))) throw new Error('Storage unavailable');
      setWrite({ key: source.key, plan: value, failed: false });
    } catch {
      setWrite({ key: source.key, plan: value, failed: true });
    }
    patch({ cams: next });
  }
  function place(index: number, placement: Placement) {
    const next: CameraPlan = [...plan];
    next[index] = placement;
    save(next);
  }
  const status = write?.key === source.key && write.failed ? 'temporary'
    : cams.serialize(saved ?? preset) !== cams.serialize(plan) ? 'import'
    : cams.serialize(plan) === cams.serialize(preset) ? 'preset' : 'saved';
  return { take, plan, select, save, place, status, active: query.cam, choose: (cam: Slot) => patch({ cam }),
    mirror, toggleMirror: (enabled: boolean) => patch({ mirror: enabled, ...(enabled && { cam: 'A' }) }) };
}

type Planner = ReturnType<typeof useCameraPlan>;
type Translate = ReturnType<typeof useT>;

function trickLabel({ driver, move, trick }: Shot, t: Translate) {
  const left = t('左手', 'Left '), right = t('右手', 'Right ');
  if (driver.kind === 'weld') {
    if (driver.hands.length === 2) return t('双手转体', 'Both hands');
    return driver.hands[0] === 'L' ? t('左手转腕', 'Left wrist') : t('右手转腕', 'Right wrist');
  }
  const digit = { thumb: t('拇指', 'thumb'), index: t('食指', 'index'), middle: t('中指', 'middle'),
    ring: t('无名指', 'ring'), pinky: t('小指', 'pinky') };
  const extra = trick === 'under' ? t('下握', 'low grip') : trick === 'nail' ? t('指甲', 'nail')
    : trick === 'push' ? t('推', 'push') : trick === 'auto' && (move === 'F' || move === "F'") ? t('中握', 'home grip') : '';
  return (driver.hand === 'L' ? left : right) + digit[driver.finger]
    + (driver.finger2 ? ' + ' + digit[driver.finger2] : '') + (extra ? ' ' + extra : '');
}

const moveItems = recordingMoves.map(value => ({ value, label: value }));

export function ShotSelect({ planner }: { planner: Planner }) {
  const t = useT();
  const { take, select } = planner;
  const items = useMemo(() => choices(take.move).map(value => ({
    value, label: trickLabel(shot(take.move, value), t),
  })), [take.move, t]);
  const title = t('三阶转动', '3×3 move'), trick = t('指法', 'Finger trick');
  return <div className="hl-shot-pick">
    <div>
      <span>{title}</span>
      <CompactSelect ariaLabel={title} label={take.move} items={moveItems} value={take.recording}
        align="start" popupClassName="hl-moves-menu" onChange={move => select(move)} />
    </div>
    <div>
      <span>{trick}</span>
      <CompactSelect ariaLabel={trick} label={trickLabel(take, t)} value={take.trick} disabled={items.length < 2}
        keyboardListNavigation items={items} onChange={value => select(take.move, value)} />
    </div>
    {take.move !== take.mirror && <div className="hl-mirror-note">
      {take.move === take.recording
        ? t(`左右翻转即可复用，不用再拍 ${take.mirror}。`, `Flip left to right to reuse for ${take.mirror}.`)
        : <>
          <span>{t('镜像预览', 'Mirrored preview')}</span>
          <button type="button" data-hl-button onClick={() => select(take.recording, take.trick)}>
            {t(`切换到 ${take.recording}`, `Switch to ${take.recording}`)}
          </button>
        </>}
    </div>}
  </div>;
}

const clamp = (n: number, index: number) => Math.min(limits[index][1], Math.max(limits[index][0], Math.round(n)));

function Monitor({ planner, index }: { planner: Planner; index: number }) {
  const t = useT();
  const { plan, active, place, choose } = planner;
  const slot = slots[index], main = slot === active;
  const placement = plan[index];
  const view = useRef<HTMLButtonElement>(null);
  const points = useRef(new Map<number, {x: number; y: number}>());
  const drag = useRef<{ start: Placement; pinch: number; moved: boolean }>({ start: placement, pinch: 0, moved: false });
  // Accumulate fractional trackpad deltas so a slight pinch cannot instantly
  // traverse the whole distance range. Wheel input stays local to its frame.
  const zoom = useEffectEvent((step: number) => {
    const [a, b, distance] = placement;
    const next = clamp(distance + step, 2);
    if (next !== distance) place(index, [a, b, next]);
  });
  useEffect(() => {
    const button = view.current!;
    let remainder = 0;
    function wheel(e: WheelEvent) {
      e.preventDefault();
      remainder += e.deltaY * (e.deltaMode ? 1 : e.ctrlKey ? .25 : .035);
      const step = Math.trunc(remainder);
      remainder -= step;
      if (step) zoom(Math.max(-5, Math.min(5, step)));
    }
    button.addEventListener('wheel', wheel, { passive: false });
    return () => button.removeEventListener('wheel', wheel);
  }, []);
  const direction = slot === 'A' && planner.mirror ? t('实物和倒影', 'Cube + reflection') : directionLabel(placement, t);
  const name = slot + ' ' + devices[index] + ' ' + direction;
  return <button data-hl-button ref={view} data-monitor={slot} className="hl-monitor" aria-label={name} aria-pressed={main}
    onClick={e => { if (!e.detail || !drag.current.moved) choose(slot); }}
    onPointerDown={e => {
      if (e.button || points.current.size >= 2) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      const [first] = points.current.values();
      points.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      drag.current = { start: placement, moved: !!first,
        pinch: first ? Math.max(1, Math.hypot(first.x - e.clientX, first.y - e.clientY)) : 0 };
    }}
    onPointerMove={e => {
      const point = points.current.get(e.pointerId);
      if (!point) return;
      const { start: [a, b, d], pinch } = drag.current;
      if (pinch) {
        point.x = e.clientX;
        point.y = e.clientY;
        const [p, q] = points.current.values();
        const distance = clamp(d * pinch / Math.max(1, Math.hypot(p.x - q.x, p.y - q.y)), 2);
        if (distance !== placement[2]) place(index, [a, b, distance]);
        return;
      }
      const dx = e.clientX - point.x, dy = e.clientY - point.y;
      if (!drag.current.moved && Math.hypot(dx, dy) < 3) return;
      drag.current.moved = true;
      const scale = 165 / Math.max(165, e.currentTarget.clientWidth);
      const az = ((Math.round(a - dx * scale) + 180) % 360 + 360) % 360 - 180;
      const el = clamp(b + dy * scale, 1);
      if (az !== placement[0] || el !== placement[1]) place(index, [az, el, d]);
    }}
    onLostPointerCapture={() => points.current.clear()}>
    <span className="hl-caption"><b>{slot}</b><span>{devices[index]}</span></span>
    <span className="hl-bearing">{direction}</span>
  </button>;
}

export function Monitors({ planner }: { planner: Planner }) {
  return <div className="hl-monitors">
    {slots.map((slot, index) => <Monitor key={planner.take.key + slot} planner={planner} index={index} />)}
    <PlacementMap planner={planner} />
  </div>;
}

// The real phones can be anywhere in a broad sector. Only the virtual
// viewfinder needs a precise pose. Distance never changes the setup advice.
function bearing(azimuth: number, t: Translate) {
  const sector = (8 + Math.round(azimuth / 45)) % 8;
  return [t('前方', 'front'), t('右前方', 'front right'), t('右侧', 'right'), t('右后方', 'back right'),
    t('后方', 'back'), t('左后方', 'back left'), t('左侧', 'left'), t('左前方', 'front left')][sector];
}

function directionLabel(p: Placement, t: Translate) {
  const elevation = p[1];
  if (elevation >= 65) return t('上方俯拍', 'Overhead');
  if (elevation <= -65) return t('下方仰拍', 'From below');
  const side = bearing(p[0], t);
  const pitch = elevation >= 20 ? t('斜向下拍', 'aim down')
    : elevation <= -20 ? t('斜向上拍', 'aim up') : t('平拍', 'level');
  return side[0].toUpperCase() + side.slice(1) + ' ' + pitch;
}

// Top view of the same optical path as the preview. Keep letter badges
// clear of the cube when a phone is directly above it.
function PlacementMap({ planner }: { planner: Planner }) {
  const t = useT();
  const { plan, mirror } = planner;
  const points = plan.map(positionCm);
  const scale = 51 / Math.max(27, ...points.map(([x, , z]) => Math.hypot(x, z)));
  const markers = points.map(([x, , z]) => ({ x: x * scale, y: z * scale }));
  const [a] = markers;
  const mx = (mirror?.center.x ?? 0) * scale, my = (mirror?.center.z ?? 0) * scale;
  const title = t('俯视摆位', 'Top view');
  return <svg className="hl-floor" viewBox="-144 -81 288 162" role="img" aria-label={mirror
    ? t(`俯视图，镜子放在魔方${bearing(mirror.bearing, t)}，把魔方反射到 A`,
      `Top view. Place the mirror at the ${bearing(mirror.bearing, t)} to reflect the cube into A.`) : title}>
    <text x="-132" y="-60" textAnchor="start">{title}</text>
    <text y="76" textAnchor="middle">{t('F 你这侧', 'F You')}</text>
    <circle r="53" stroke="var(--border-strong)" strokeDasharray="2 4" fill="none" />
    {markers.map(({ x, y }, i) => <g key={i} data-slot={slots[i]}>
      <path d={`M0 ${Math.hypot(x, y)}L-10 0H10Z`} transform={`rotate(${Math.atan2(-x, y) * 180 / Math.PI})`} fill="currentColor" opacity=".15" />
      <path d={`M${x} ${y}L0 0`} fill="none" stroke="currentColor" opacity=".85" />
    </g>)}
    {mirror && <g className="hl-glass">
      <path d={`M0 0L${mx} ${my}L${a.x} ${a.y}`} fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="4 3" />
      <g transform={`translate(${mx} ${my}) rotate(${Math.atan2(-mirror.normal.x, mirror.normal.z) * 180 / Math.PI})`}>
        <rect x="-18" y="-4" width="36" height="5" rx="2" fill="currentColor" />
        <path d="M-9 -4L-12 1M-5 -4L-8 1" stroke="var(--background)" strokeWidth="1.5" />
        <path d="M-4 4H4L0 9Z" fill="currentColor" />
      </g>
      <text x={mx < 0 ? -79 : 79} y={my + 4} textAnchor={mx < 0 ? 'end' : 'start'}>{t('镜子', 'Mirror')}</text>
      <path d={`M${mx < 0 ? -74 : 74} ${my}H${mx + Math.sign(mx) * 19}`} stroke="currentColor" opacity=".55" />
    </g>}
    <rect x="-10" y="-10" width="20" height="20" rx="2" fill="var(--card)" stroke="currentColor" />
    <path d="M-10 -3.3H10M-10 3.3H10M-3.3 -10V10M3.3 -10V10" stroke="var(--muted-foreground)" />
    <path d="M-9 10H9" stroke="var(--signal-success)" strokeWidth="2.5" />
    {markers.map(({ x, y }, i) => {
      const overhead = Math.abs(plan[i][1]) >= 65;
      const offset = overhead || Math.hypot(x, y) < 24 || (i === 1 && Math.hypot(x - a.x, y - a.y) < 23);
      // An overhead label can sit opposite the mirror. Keep side views on
      // the actual side of the cube even when A and B are close together.
      const side = overhead ? (i ? -1 : 1) * Math.sign(mx || a.x || 1) : Math.sign(x || 1);
      const tx = offset ? side * 69 : x;
      const ty = !offset ? y : overhead ? (i ? -4 : 26) : y * .86;
      return <g key={i} data-slot={slots[i]}>
        {offset && <><path d={`M${overhead ? Math.sign(tx) * 14 : x} ${overhead ? 0 : y}L${tx} ${ty}`} stroke="currentColor" strokeDasharray="2 2" />
          {overhead ? <text x={tx + Math.sign(tx) * 15} y={ty + 4} textAnchor={tx < 0 ? 'end' : 'start'}>
            {plan[i][1] > 0 ? t('俯拍', 'Above') : t('仰拍', 'Below')}
          </text> : <circle cx={x} cy={y} r="2.6" fill="currentColor" />}</>}
        <circle cx={tx} cy={ty} r="10.5" fill="currentColor" stroke={planner.active === slots[i] ? 'var(--foreground)' : 'var(--card)'} strokeWidth="1.2" />
        <text x={tx} y={ty + 4.3} className="hl-marker" textAnchor="middle">{slots[i]}</text>
      </g>;
    })}
  </svg>;
}

export function CameraGuide({ planner }: { planner: Planner }) {
  const t = useT();
  const { active, plan, status, save, mirror, toggleMirror } = planner;
  return <section className="hl-cameras">
    <div className="hl-row">
      <h2>{t('两台手机', 'Two phones')}</h2>
      <button data-hl-button className="hl-reset" onClick={() => save(initialPlan(planner.take))}>{t('恢复推荐', 'Reset layout')}</button>
    </div>
    <div className="hl-positions">
      {slots.map((slot, i) => <button data-hl-button key={slot} data-slot={slot} aria-pressed={slot === active} onClick={() => planner.choose(slot)}>
        <b>{slot}</b><span>{directionLabel(plan[i], t)}</span>
      </button>)}
    </div>
    <BoolToggle label={t('加一面镜子', 'Add one mirror')} value={!!mirror} onChange={toggleMirror} />
    <p>{mirror
      ? t(`把平面镜竖在魔方${bearing(mirror.bearing, t)}，朝 A 稍微转一点，让 A 同时拍到魔方和倒影。`,
        `Stand a flat mirror at the ${bearing(mirror.bearing, t)} of the cube. Turn it toward A until A sees both the cube and its reflection.`)
      : t('先试转一次。看不清手指接触点再加镜子。', 'Try one turn. Add a mirror if the contact point is hidden.')}</p>
    {status !== 'preset' && <div className="hl-plan-notes">
      {status === 'import' ? <button data-hl-button onClick={() => save(plan)}>{t('保存到本机', 'Save on this device')}</button>
        : status === 'temporary' ? t('无法保存到本机，请复制链接', 'Storage unavailable. Copy the link to keep this plan.')
          : t('本指法的机位已保存在本机', 'Camera plan saved on this device')}
    </div>}
  </section>;
}

export function CameraSettings({ planner }: { planner: Planner }) {
  const t = useT();
  const { active, plan, place, choose } = planner;
  const i = slots.indexOf(active);
  const [a, b, d] = plan[i];
  const labels = [t('方位', 'Azimuth'), t('俯仰', 'Elevation'), t('距离', 'Distance')];
  const values = [a ? (a < 0 ? t('左 ', 'L ') : t('右 ', 'R ')) + Math.abs(a) + '°' : t('正前', 'Front'),
    b ? (b < 0 ? t('仰 ', 'Up ') : t('俯 ', 'Down ')) + Math.abs(b) + '°' : t('平视', 'Level'), d + ' cm'];
  return <section className="hl-cameras">
    <div className="hl-row">
      <h2>{devices[i]}</h2>
      <LiquidGlassChips className="hl-camera-tabs" ariaLabel={t('主画面', 'Main view')} value={active}
        items={slots.map(value => ({ value, label: <b data-slot={value}>{value}</b> }))} onChange={choose} />
    </div>
    {labels.map((label, j) => <Slider key={j} label={label} value={plan[i][j]} min={limits[j][0]} max={limits[j][1]}
      display={values[j]} onChange={n => {
        const next: Placement = [...plan[i]];
        next[j] = n;
        place(i, next);
      }} />)}
  </section>;
}
