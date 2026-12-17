import { useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { ChevronDown, ChevronUp, Eraser, LockKeyhole, Minus, Pencil, Plus, Redo2, Undo2 } from '@app-foundation/icons/lucide';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { useFingerT as useT } from './finger-locale';
import { grips } from '../grips/catalog';
import { at } from './sequence';
import { events, eventPosition } from './events';
import { actionLabel, colorSide, strokeInfo, face, label, laneCode, laneLabel, regripCode, strokeCode } from './labels';
import { StepMenu, type Editor, type MenuAnchor } from './StepMenu';
import type { Plan } from './search';

interface Props extends Editor {
  plans: Plan[]; plan: Plan; position: number; seek(position: number): void;
  undo?: () => void; redo?: () => void; clear(): void;
  yubi: boolean; notation(value: boolean): void;
}

export function Timeline(props: Props) {
  const { plans, plan, position, locks, edits, seek, undo, redo, clear, yubi, notation } = props;
  const t = useT();
  const [open, setOpen] = useState(true);
  const [scale, setScale] = useState<'time' | 'even'>('even');
  const [list, setList] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [anchor, setAnchor] = useState<MenuAnchor>();
  const viewport = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; move(x: number, final: boolean): void; stop(): void } | null>(null);
  const { index, fraction } = at(plan, position);
  const lanes = useMemo(() => {
    const active = new Set(plans.flatMap(p => p.steps.flatMap(s => [...s.lanes, ...s.changes.map(hand => hand + 'W')])));
    return ['R', 'L'].flatMap(side => [...'WTIMRP'].map(digit => side + digit)).filter(lane => lane.endsWith('W') || active.has(lane));
  }, [plans]);
  const columns = useMemo(() => events(plan), [plan]);
  const current = columns.findIndex(c => c.index === index && fraction <= c.end);
  const cell = columns[current];
  const widths = columns.map(c => scale === 'time' ? c.ms : 1);
  const total = widths.reduce((a, b) => a + b);
  const progress = (fraction - cell.start) / (cell.end - cell.start);
  const offset = (widths.slice(0, current).reduce((a, b) => a + b, 0) + progress * widths[current]) / total;
  useLayoutEffect(() => {
    const row = viewport.current;
    const node = row?.querySelector<HTMLElement>('[aria-current=step]');
    if (!row || !node) return;
    const reveal = () => {
      if (drag.current) return;
      if (list) {
        const y = node.getBoundingClientRect().top - row.getBoundingClientRect().top;
        if (y < 30 || y + node.offsetHeight > row.clientHeight) row.scrollTop += y - 30;
        return;
      }
      const x = node.getBoundingClientRect().left - row.getBoundingClientRect().left;
      if (x < 0) row.scrollLeft += x - 32;
      else if (x + node.offsetWidth > row.clientWidth) row.scrollLeft += x + node.offsetWidth - row.clientWidth + 32;
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(row);
    return () => observer.disconnect();
  }, [current, open, scale, zoom, plan, list]);
  useLayoutEffect(() => () => {
    drag.current?.stop();
    drag.current = null;
  }, [plan, scale, zoom, open, list]);

  function grab(e: PointerEvent<HTMLDivElement>) {
    const row = viewport.current;
    if (!row || !e.isPrimary || e.button !== 0 || drag.current) return;
    const handle = e.currentTarget;
    const track = handle.parentElement!;
    const rect = handle.getBoundingClientRect();
    const grabOffset = e.clientX - rect.left - rect.width / 2;
    const id = e.pointerId;
    let frame = 0;
    let last = performance.now();
    const stop = () => cancelAnimationFrame(frame);
    const move = (x: number, final: boolean) => {
      stop();
      const bounds = row.getBoundingClientRect();
      const edge = Math.min(24, bounds.width / 5);
      const overflow = x < bounds.left + edge ? x - bounds.left - edge : Math.max(0, x - bounds.right + edge);
      const now = performance.now();
      if (!final && overflow) {
        const before = row.scrollLeft;
        row.scrollLeft += Math.max(-1, Math.min(1, overflow / edge)) * Math.min(40, now - last) * .75;
        if (row.scrollLeft !== before) frame = requestAnimationFrame(() => move(x, false));
      }
      last = now;
      const { left, right, width } = track.getBoundingClientRect();
      // Keep the handle reachable during edge scrolling, including on release.
      const min = left < bounds.left - 1 ? bounds.left + 8 : left;
      const max = right > bounds.right + 1 ? bounds.right - 8 : right;
      const point = Math.max(min, Math.min(max, x - grabOffset));
      // Invert the same column widths and partial-step ranges used by the playhead.
      let distance = (point - left) / width * total;
      for (const [k, column] of columns.entries()) {
        if (distance <= widths[k]) {
          seek(column.index + column.start + distance / widths[k] * (column.end - column.start));
          break;
        }
        distance -= widths[k];
      }
    };
    handle.setPointerCapture(id);
    drag.current = { id, move, stop };
    seek(position);
  }
  function release(e: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id !== e.pointerId) return;
    if (e.type === 'pointerup') drag.current.move(e.clientX, true);
    drag.current.stop();
    drag.current = null;
  }
  const count = Object.keys(locks).length + Object.values(edits).reduce((sum, value) => sum + Object.keys(value).length, 0);
  const clearLabel = t('清除约束', 'Clear edits') + ' (' + count + ')';
  const editLabel = t('编辑指法', 'Edit finger trick');
  function edit(column: number, trigger: HTMLElement, x?: number, y?: number) {
    const rect = trigger.getBoundingClientRect();
    seek(current === column ? position : eventPosition(columns[column]));
    setAnchor({ index: columns[column].index, trigger, x: x || rect.left, y: y || rect.top });
  }
  return <section className="ft-time">
    <div className="ft-time-head">
      <button data-finger-control data-ft-button onClick={() => setOpen(!open)} aria-expanded={open}>
        {open ? <ChevronDown size={16}/> : <ChevronUp size={16}/>}
        {t('指法时间轴', 'Finger timeline')}
      </button>
      <button data-finger-control data-ft-button disabled={!undo} onClick={undo} title={t('撤销', 'Undo')}><Undo2 size={16}/></button>
      <button data-finger-control data-ft-button disabled={!redo} onClick={redo} title={t('重做', 'Redo')}><Redo2 size={16}/></button>
      <button data-finger-control data-ft-button aria-label={editLabel} title={editLabel} onClick={e => edit(current, e.currentTarget)}><Pencil size={15}/></button>
      {count > 0 && <button data-finger-control data-ft-button className="ft-clear" title={clearLabel} aria-label={clearLabel} onClick={clear}>
        <Eraser size={15}/><span>{clearLabel}</span>
      </button>}
      <button data-finger-control data-ft-button aria-pressed={list} onClick={() => { setList(!list); setOpen(true); }}>{t('列表', 'List')}</button>
      {open && !list && <>
        <button data-finger-control data-ft-button title={t('缩小时间轴', 'Zoom out')} disabled={zoom <= .75} onClick={() => setZoom(zoom - .25)}><Minus size={15}/></button>
        <button data-finger-control data-ft-button title={t('放大时间轴', 'Zoom in')} disabled={zoom >= 3} onClick={() => setZoom(zoom + .25)}><Plus size={15}/></button>
      </>}
      <div className="ft-time-tools">
        <LiquidGlassChips ariaLabel={t('指法记号', 'Notation')} value={yubi ? 'yubi' : 'site'}
          onChange={v => notation(v === 'yubi')} items={[{ value: 'yubi', label: 'YUBI' }, { value: 'site', label: t('本站', 'CubeRoot') }] as const}/>
        {open && !list && <LiquidGlassChips ariaLabel={t('时间轴间距', 'Spacing')} value={scale} onChange={setScale}
          items={[{ value: 'even', label: t('等距', 'Even') }, { value: 'time', label: t('按时长', 'Timing') }] as const} />}
      </div>
    </div>
    {open && !list && <div className="ft-key">
      <span>{t('发力', 'Drive')}</span><span>{t('支撑手', 'Support hand')}</span>
      <span>{t('预计回位', 'Est. recovery')}</span><span>{t('停顿', 'Pause')}</span>
      <span>{t('右键或点铅笔编辑', 'Right-click or use the pencil')}</span>
    </div>}
    {open && <div className="ft-tracks" data-list={list}>
      {list ? <div className="ft-list" ref={viewport}>
        <div><span>#</span><span>{t('转动', 'Move')}</span><span>{t('指法', 'Fingers')}</span>
          <span>{t('动作', 'Action')}</span><span>{t('左手', 'Left')}</span><span>{t('右手', 'Right')}</span></div>
        {columns.map((column, k) => {
          const { side, step, from, to, index: i } = column;
          const pose = (hand: 'L' | 'R') => from[hand] === to[hand] ? face[to[hand]] : face[from[hand]] + ' → ' + face[to[hand]];
          return <button data-finger-control data-ft-button key={i + (side ?? 'move')} aria-current={k === current ? 'step' : undefined}
            data-side={side ?? colorSide(step)} onClick={() => seek(eventPosition(column))}
            aria-haspopup="dialog" onContextMenu={e => { e.preventDefault(); edit(k, e.currentTarget, e.clientX, e.clientY); }}>
            <small>{!side && i + 1}</small>
            <strong>{side ? yubi ? '↻' : grips[to[side]][2] : step.notation}</strong>
            <b>{side ? yubi ? regripCode(side) : side : yubi ? strokeCode(step) : label(step, t, true)}</b>
            <span>{side ? t('换手', 'Regrip') : actionLabel(step, t)}</span>
            <span>{pose('L')}</span><span>{pose('R')}</span>
            {(side ? edits[i]?.[side] : locks[i]) && <LockKeyhole size={11}/>}
          </button>;
        })}
      </div> : <>
      <div className="ft-legend">
        <small>{t('步号', 'Move #')}</small>
        <span>{t('转动', 'Moves')}</span><span>{t('指法', 'Fingers')}</span>
        <span>{t('转层', 'Turning')}</span>
        {lanes.map(lane => <span key={lane} data-side={lane[0]} title={laneLabel(lane, t)}>
          {yubi ? laneCode(lane) : laneLabel(lane, t)}</span>)}
      </div>
      <div className="ft-scroll" ref={viewport}>
        <div className="ft-track" style={{ gridTemplateColumns: widths.map(w => w + 'fr').join(' '),
          width: Math.max(1, zoom) * 100 + '%', minWidth: total / Math.min(...widths) * 80 * zoom }}>
          {columns.map((column, k) => {
            const { index: i, step, side, ms } = column;
            const prep = side ? 0 : 1 - step.turn / ms;
            const move = side ? yubi ? '↻' : grips[step.entry[side]][2] : step.notation;
            const name = side ? t(side === 'R' ? '右手换手' : '左手换手', side + ' regrip') : label(step, t, true);
            const code = !yubi ? name : side ? regripCode(side) : strokeCode(step);
            const info = side ? name + ' ' + face[step.before[side]] + ' → ' + face[step.entry[side]]
              : strokeInfo(step, t);
            return <button data-finger-control data-ft-button key={i + (side ?? 'move')} className="ft-column" aria-current={k === current ? 'step' : undefined}
              data-side={side ?? colorSide(step)} data-change={side} aria-haspopup="dialog"
              title={info + '　' + t('右键编辑', 'Right-click to edit')} onClick={() => seek(eventPosition(column))}
              onContextMenu={e => { e.preventDefault(); edit(k, e.currentTarget, e.clientX, e.clientY); }}
              onKeyDown={e => {
                if (e.key === 'ContextMenu' || e.shiftKey && e.key === 'F10') {
                  e.preventDefault(); edit(k, e.currentTarget);
                }
              }}>
              <small>{side ? face[step.before[side]] + ' → ' + face[step.entry[side]] : i + 1}</small>
              <strong>{move}{(side ? edits[i]?.[side] : locks[i]) && <LockKeyhole size={11}/>}</strong>
              <span>{code}</span>
              <i className="ft-turn">
                {!side && <b style={{ left: prep * 100 + '%', right: 0 }}/>}
                {!side && step.pause > 0 && <em title={t('停顿', 'Pause')} style={{ width: 100 * step.pause / ms + '%' }}/>}
              </i>
              {lanes.map(lane => {
                const j = step.lanes.indexOf(lane);
                const n = step.driver.kind === 'weld' ? 1 : step.lanes.length;
                const width = (1 - prep) / n;
                const support = lane[1] === 'W' && (side ? side !== lane[0] : !step.lanes.some(l => l[0] === lane[0]));
                const recovery = column.start === 0 && plan.steps[i - 1]?.driver.kind === 'flick' && plan.steps[i - 1].lanes.includes(lane);
                return <i key={lane} data-side={lane[0]}>
                  {support && <b className="ft-support" title={t('支撑手', 'Support hand')} style={{ left: prep * 100 + '%', right: 0 }}/>}
                  {side && side + 'W' === lane && <b title={info} style={{ left: 0, right: 0 }}/>}
                  {recovery && <em className="ft-return" title={t('预计回位', 'Estimated recovery')} style={{ width: (side ? Math.min(ms, 105) / ms : prep) * 100 + '%' }}/>}
                  {!side && j >= 0 && <b style={{ left: 100 * (prep + (j % n) * width) + '%', width: width * 100 + '%' }} />}
                </i>;
              })}
            </button>;
          })}
          <div className="ft-playhead" style={{ left: offset * 100 + '%' }}
            role="slider" tabIndex={0} aria-label={t('播放进度', 'Playback position')}
            aria-valuemin={0} aria-valuemax={plan.steps.length} aria-valuenow={Number(position.toFixed(4))}
            onPointerDown={grab} onPointerMove={e => {
              if (drag.current?.id === e.pointerId) drag.current.move(e.clientX, false);
            }}
            onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}
            onContextMenu={e => { e.preventDefault(); edit(current, e.currentTarget, e.clientX, e.clientY); }}
            onKeyDown={e => {
              const keys: Record<string, number> = { Home: 0, End: plan.steps.length,
                ArrowLeft: position - .02, ArrowRight: position + .02, ArrowDown: position - .02, ArrowUp: position + .02 };
              if (!(e.key in keys)) return;
              e.preventDefault();
              e.stopPropagation();
              seek(Math.max(0, Math.min(plan.steps.length, keys[e.key])));
            }} />
        </div>
      </div>
      </>}
    </div>}
    {anchor && plan.steps[anchor.index] && <StepMenu {...props} anchor={anchor} step={plan.steps[anchor.index]} close={() => setAnchor(undefined)}/>}
  </section>;
}
