import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { CompactSelect } from '@/components/CompactSelect';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { useT } from '@/hooks/useT';
import { Slider } from './LabSlider';
import {
  cameraParsers, choices, cubeMm, devices, horizontalFov, initialPlan, limits, recordingMove, recordingMoves, reflectPlan, shot, slots,
  type CameraPlan, type Placement, type Shot, type Slot, type Technique,
} from './cameraPlan';
import type { StudyState } from './studyState';

const { cams } = cameraParsers;
const storageKey = (key: string) => 'sim.hand.cameras.v1.' + key;

function readPlan(take: Shot) {
  try {
    const saved = cams.parse(localStorage.getItem(storageKey(take.key)) ?? '');
    if (saved || take.mirror === take.move) return saved;
    // Plans made on the other side before the pairs were grouped.
    const prior = cams.parse(localStorage.getItem(storageKey(take.mirror + ':' + take.trick)) ?? '');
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
      localStorage.setItem(storageKey(source.key), cams.serialize(value));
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
  return { take, plan, select, save, place, status, active: query.cam, choose: (cam: Slot) => patch({ cam }) };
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
    + (driver.finger2 ? ' + ' + digit[driver.finger2] : '') + (extra ? ' · ' + extra : '');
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
        ? t(`拍一次即可，${take.mirror} 可用镜像。`, `Film once. Mirror for ${take.mirror}.`)
        : <button onClick={() => select(take.recording, take.trick)}>
          {t(`镜像预览 · 切到 ${take.recording} 拍摄`, `Mirrored view · Film ${take.recording}`)}
        </button>}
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
  const direction = directionLabel(placement, t);
  const name = slot + ' · ' + devices[index] + ' · ' + direction;
  return <button ref={view} data-monitor={slot} className="hl-monitor" aria-label={name} aria-pressed={main}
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
  </div>;
}

// The real phones can be anywhere in a broad sector. Only the virtual
// viewfinder needs a precise pose. Distance never changes the setup advice.
function bearing([azimuth]: Placement) {
  const a = Math.abs(azimuth);
  const band = a < 27 ? 0 : a < 60 ? 1 : a < 120 ? 2 : a < 153 ? 3 : 4;
  return (8 + Math.sign(azimuth) * band) % 8;
}

function directionLabel(p: Placement, t: Translate) {
  const elevation = p[1];
  if (elevation >= 65) return t('上方俯拍', 'Overhead');
  if (elevation <= -65) return t('下方仰拍', 'From below');
  const side = [t('前方', 'Front'), t('右前方', 'Front right'), t('右侧', 'Right'), t('右后方', 'Back right'),
    t('后方', 'Back'), t('左后方', 'Back left'), t('左侧', 'Left'), t('左前方', 'Front left')][bearing(p)];
  const pitch = elevation >= 20 ? t('斜向下拍', 'aim down')
    : elevation <= -20 ? t('斜向上拍', 'aim up') : t('平拍', 'level');
  return side + ' · ' + pitch;
}

export function CameraGuide({ planner }: { planner: Planner }) {
  const t = useT();
  const { active, plan, status, save } = planner;
  // View from above, solver at the bottom. The arcs cover directions,
  // not measured distances. Keep near-vertical cameras close to the center.
  const sectors = plan.map(p => Math.abs(p[1]) >= 65 ? 8 : bearing(p));
  return <section className="hl-cameras">
    <div className="hl-row">
      <h2>{t('机位参考', 'Where to film')}</h2>
      <button className="hl-reset" onClick={() => save(initialPlan(planner.take))}>{t('恢复推荐', 'Reset layout')}</button>
    </div>
    <div className="hl-floor">
      <svg viewBox="-68 -79 136 158" role="img" aria-label={t('机位示意图，前方是你所在的一侧', 'Rough positions from above, front is your side')}>
        <circle r="56" stroke="var(--border-strong)" strokeDasharray="2 3" fill="none" />
        <text y="-65">{t('对面', 'Back')}</text><text y="75">{t('F · 你这侧', 'F · You')}</text>
        {slots.map((slot, i) => {
          const sector = sectors[i];
          if (sector === 8) return null;
          return <g key={slot} data-slot={slot} transform={'rotate(' + -45 * sector + ')'}>
            <path d="M0 0L-21 52A56 56 0 0 0 21 52Z" fill="currentColor" opacity={slot === active ? .23 : .11} />
            <path d="M-21 52A56 56 0 0 0 21 52" stroke="currentColor" strokeWidth="2.5" fill="none" />
          </g>;
        })}
        <rect x="-8" y="-8" width="16" height="16" rx="2" fill="var(--card)" stroke="currentColor" />
        <path d="M-8 -2.7H8M-8 2.7H8M-2.7 -8V8M2.7 -8V8" stroke="var(--border-strong)" />
        <path d="M-7 8H7" stroke="var(--signal-success)" strokeWidth="2.5" />
        {slots.map((slot, i) => {
          const sector = sectors[i];
          const n = sectors.slice(0, i).filter(v => v === sector).length;
          // Stagger letters on the same bearing without shifting the sector.
          const a = (sector === 8 ? n * 120 : sector * 45 + [0, 15, -15][n]) * Math.PI / 180;
          const r = sector === 8 ? 21 : n === 1 ? 26 : n === 2 ? 53 : 43;
          return <g key={slot} data-slot={slot} transform={'translate(' + r * Math.sin(a) + ',' + r * Math.cos(a) + ')'}>
            <circle r="9" fill="currentColor" stroke={slot === active ? 'var(--foreground)' : 'var(--card)'} strokeWidth="1.2" />
            <text y="3.6" className="hl-marker">{slot}</text>
          </g>;
        })}
      </svg>
      <div>
        {slots.map((slot, i) => <button key={slot} data-slot={slot} aria-pressed={slot === active} onClick={() => planner.choose(slot)}>
          <b>{slot}</b><span>{directionLabel(plan[i], t)}</span>
        </button>)}
      </div>
    </div>
    <p>{t('先试转一次。魔方别出画，尽量让两个机位都看清手指怎么拨动魔方。',
      'Try one turn. Keep the cube in frame and aim to see the finger make contact from two views.')}</p>
    {status !== 'preset' && <div className="hl-plan-notes">
      {status === 'import' ? <button onClick={() => save(plan)}>{t('保存到本机', 'Save on this device')}</button>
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
    <div className="hl-plan-notes">{t('模拟画面', 'Preview')} · {cubeMm} mm · {t('水平视场', 'Horizontal FOV')} {horizontalFov}°</div>
  </section>;
}
