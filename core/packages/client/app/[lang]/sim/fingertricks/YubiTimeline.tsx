import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import { ChevronDown, ChevronUp, Eraser, LockKeyhole, Minus, Pencil, Plus, Redo2, Undo2 } from '@app-foundation/icons/lucide';
import { ResizeDivider } from '@app-foundation/navigation-ui/resize-divider';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { useFingerT as useT } from './finger-locale';
import { laneLabel, laneCode, regripCode } from './labels';
import { boundaryLabel, causeLabel, digit, fingers, gripChange, pauseText, regripLabel, roleOf, roles, side, trick } from './yubi-labels';
import type { Frame, Interval, Route, Span } from './yubi-types';
import type { Configure, Ready, Settings } from './useYubi';
import { regripBounds } from './yubi-engine';
import { YubiMenu, type Anchor } from './YubiMenu';

type Props = {
  ctl: Ready; view: Route; frame: Frame; jump(time: number, step?: number): void;
  settings: Settings; configure: Configure; yubi: boolean; notation(value: boolean): void;
};
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(v, max));
const title = (span: Span) => span.start.toFixed(2) + '–' + span.end.toFixed(2);
type Drag = { id: number; move(x: number, last?: boolean): void; stop(): void };

export function YubiTimeline({ ctl, view, frame, jump, settings, configure, yubi, notation }: Props) {
  const t = useT();
  const { doc, engine: { lib }, undo, redo, busy } = ctl;
  const { even, zoom, list, collapsed } = settings;
  const [anchor, setAnchor] = useState<Anchor>();
  const [detail, setDetail] = useState('');
  const [focusLane, setFocusLane] = useState('');
  const [moving, setMoving] = useState<{ rg: number; dest: number }>();
  const viewport = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const skipClick = useRef(false);
  const open = !collapsed;
  const items = useMemo(() => lib.selectionIntervals(view), [lib, view]);
  const end = Math.max(.01, frame.duration, view.t_end);
  const map = useMemo(() => lib.mapper(items.map(item => item.start), end, 100, even), [lib, items, end, even]);
  const index = frame.index;
  const rgNow = view.regrips.findIndex(r => r.start <= frame.time && frame.time < r.end);
  const current = Math.max(0, items.findIndex(c => rgNow >= 0 ? c.rg === rgNow : c.rg == null && c.index === index));
  const names = useMemo(() => roles(t), [t]);
  const pins = useMemo(() => new Set(doc.parts.flatMap((p, n) => p.request.constraints.map(pin =>
    (doc.route.segments?.[n].move_start ?? 0) + pin.pos))), [doc]);
  const stepOf = (c: Interval) => c.rg === undefined ? c.index : Math.min(view.moves.length - 1, view.regrips[c.rg].after_pos + 1);
  const where = ({ start, end }: Span) => ({ left: map(start) + '%', width: Math.max(0, map(end) - map(start)) + '%' });
  const place = (c: Interval, i: number) => even ? { left: (100 * i / items.length) + '%', width: 100 / items.length + '%' } : where(c);

  useLayoutEffect(() => {
    const row = viewport.current;
    if (!row || drag.current || moving || anchor) return;
    const node = row.querySelector<HTMLElement>('[aria-current=step]');
    if (!node) return;
    const a = node.getBoundingClientRect(), b = row.getBoundingClientRect();
    if (list) {
      if (a.top < b.top + 32) row.scrollTop += a.top - b.top - 32;
      else if (a.bottom > b.bottom) row.scrollTop += a.bottom - b.bottom;
    } else {
      const left = b.left + parseFloat(getComputedStyle(row).paddingLeft);
      if (a.left < left) row.scrollLeft += a.left - left - 18;
      else if (a.right > b.right) row.scrollLeft += a.right - b.right + 18;
    }
  }, [current, list, zoom, open, moving, view, anchor]);
  useEffect(() => {
    setMoving(undefined); setAnchor(undefined); setDetail(''); setFocusLane('');
    return () => { drag.current?.stop(); drag.current = null; };
  }, [doc.route, view, list, open]);

  useEffect(() => {
    function cancel(event: KeyboardEvent | FocusEvent) {
      if ('key' in event && (event.key !== 'Escape' || !drag.current)) return;
      if ('key' in event) event.preventDefault();
      skipClick.current = !!drag.current;
      drag.current?.stop();
      drag.current = null;
      setMoving(undefined);
    }
    window.addEventListener('keydown', cancel);
    window.addEventListener('blur', cancel);
    return () => {
      window.removeEventListener('keydown', cancel);
      window.removeEventListener('blur', cancel);
    };
  }, []);
  function edit(c: Interval, trigger: HTMLElement, x?: number, y?: number) {
    if (busy || !c) return;
    const rg = c.rg == null ? null : view.regrips[c.rg];
    setDetail(rg ? regripLabel(rg, t) + '  ' + title(rg) : '');
    const i = stepOf(c);
    jump(c.rg == null ? view.moves[i].start : view.regrips[c.rg].start, i);
    const rect = trigger.getBoundingClientRect();
    setAnchor({ index: i, trigger, x: x || rect.left, y: y || rect.top, rg: c.rg });
  }
  function context(c: Interval, e: MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    edit(c, e.currentTarget, e.clientX, e.clientY);
  }
  const dragged = moving && doc.route.regrips[moving.rg];
  const bounds = dragged && regripBounds(doc, dragged);
  const outside = !!(moving && bounds && (moving.dest < bounds.start || moving.dest > bounds.end));
  function moveTo(id: number, dest: number) {
    const rg = doc.route.regrips[id];
    setMoving(undefined);
    if (!rg || busy || dest === rg.after_pos + 1) return;
    const { start, end } = regripBounds(doc, rg);
    if (dest < start || dest > end) { ctl.setIssue('segment'); return; }
    void ctl.edit(Math.min(dest, view.moves.length - 1), { kind: 'move', rg, boundary: dest });
  }
  function boundaryX(pos: number) {
    if (pos === view.moves.length) return 100;
    const i = items.findIndex(c => c.rg == null && c.index === pos);
    return even ? i / items.length * 100 : map(view.moves[pos].start);
  }
  function startDrag(event: PointerEvent<HTMLElement>, id?: number) {
    if (event.button !== 0 || busy || drag.current || !inner.current || !viewport.current) return;
    const handle = event.currentTarget;
    const row = viewport.current, track = inner.current;
    const rg = id === undefined ? null : doc.route.regrips[id];
    if (rg?.initial_setup) return;
    const start = event.clientX, pointer = event.pointerId;
    const handleRect = handle.getBoundingClientRect();
    const grab = rg ? 0 : start - (handleRect.left + handleRect.width / 2);
    let raf = 0;
    let lastX = start;
    let dest = rg?.after_pos ?? 0;
    let shifted = false;
    skipClick.current = false;
    const stop = () => { cancelAnimationFrame(raf); };
    const move = (x: number, last = false) => {
      if (rg && !shifted && Math.abs(start - x) < 5) return;
      if (!shifted && rg) jump(frame.time, frame.index);
      shifted = true;
      lastX = x;
      const bounds = row.getBoundingClientRect();
      const left = bounds.left + parseFloat(getComputedStyle(row).paddingLeft);
      const delta = x < left + 26 ? -12 : x > bounds.right - 26 ? 12 : 0;
      stop();
      if (delta && !last) {
        row.scrollLeft += delta;
        raf = requestAnimationFrame(() => move(lastX));
      }
      const rect = track.getBoundingClientRect();
      const px = clamp(x - grab, Math.max(rect.left, left), Math.min(rect.right, bounds.right));
      const ratio = clamp((px - rect.left) / rect.width * 100, 0, 100);
      if (id !== undefined) {
        const at = items.findIndex((c, k) => ratio < (even ? 100 * (k + .5) / items.length : (map(c.start) + map(c.end)) / 2));
        dest = at < 0 ? view.moves.length : stepOf(items[at]);
        setMoving({ rg: id, dest });
        if (last) { skipClick.current = true; moveTo(id, dest); }
      } else {
        // Invert the same monotone map used by the bars, including setup and recovery.
        let lo = 0, hi = end;
        for (let k = 0; k < 24; k++) {
          const mid = (lo + hi) / 2;
          if (map(mid) < ratio) lo = mid;
          else hi = mid;
        }
        jump(ratio === 100 ? end : lo);
      }
    };
    handle.setPointerCapture(pointer);
    drag.current = { id: pointer, move, stop };
    if (!rg) jump(frame.time, frame.index);
  }
  function release(e: PointerEvent<HTMLElement>) {
    if (drag.current?.id !== e.pointerId) return;
    if (e.type === 'pointerup') drag.current.move(e.clientX, true);
    drag.current.stop();
    drag.current = null;
    setMoving(undefined);
  }
  const handlers = {
    onPointerMove: (e: PointerEvent<HTMLElement>) => { if (drag.current?.id === e.pointerId) drag.current.move(e.clientX); },
    onPointerCancel: release, onPointerUp: release, onLostPointerCapture: release,
  };
  // Resolve an action from the rendered segment, including the return
  // strokes with no explicit move number. Retain the original lane clock.
  function inspectLane(e: MouseEvent<HTMLDivElement>) {
    const bar = (e.target as Element).closest<HTMLElement>('[data-lane-step]');
    if (!bar) return;
    e.preventDefault();
    const column = items[Number(bar.dataset.laneStep)];
    edit(column, bar, e.clientX, e.clientY);
    setDetail(bar.title);
    setFocusLane(bar.closest<HTMLElement>('[data-lane]')?.dataset.lane ?? '');
  }
  const lanes = useMemo(() => ['R', 'L'].flatMap(h => fingers.map(f => {
    const key = h + '.' + f;
    const events = (view.lanes[key] ?? []).filter(e => e.kind !== 'wait');
    if (!events.length) return null;
    const code = h + digit[f];
    return <div key={key} className="yf-row" data-side={h} data-lane={key} data-focus={focusLane === key || undefined}>
      <div className="yf-label" title={laneLabel(code, t)}>{yubi ? laneCode(code) : laneLabel(code, t)}</div>
      {events.map((event, k) => {
        const role = roleOf(event);
        const i = event.moveIndex ?? event.i;
        const rg = event.kind === 'regrip' ? view.regrips.findIndex(r =>
          r.hand === h && r.start < event.end && event.start < r.end) : -1;
        const j = items.findIndex(c => rg >= 0 ? c.rg === rg : c.rg === undefined && c.index === i);
        const col = j >= 0 ? j : Math.max(0, items.findLastIndex(c => c.start <= event.start + 1e-6));
        const wait = event.cause ?? (i != null ? view.moves[i]?.wait_cause : undefined);
        const tooltip = [laneLabel(code, t), names[role] ?? names.preserve, title(event), causeLabel(wait, t)].filter(Boolean).join(' ');
        return <button data-finger-control data-ft-button key={k} className="yf-span" data-role={role} style={where(event)}
          data-lane-step={col} title={tooltip} aria-label={tooltip} aria-haspopup="dialog"/>;
      })}
    </div>;
  })), [view, items, map, names, t, yubi, focusLane]);
  const columns = items.map((c, i) => {
    const rg = c.rg == null ? null : view.regrips[c.rg];
    const j = stepOf(c), m = view.moves[j];
    const label = rg ? (yubi ? regripCode(rg.hand) : names.regrip + ' ' + rg.hand) : trick(m, t, yubi);
    const sym = rg ? '↻' : m.input_move || m.move;
    const hint = rg ? regripLabel(rg, t) + '  ' + title(rg)
      : [(j + 1) + '. ' + sym, trick(m, t), gripChange(m), pauseText(m, t), title(m), m.action_id].filter(Boolean).join('  ');
    const locked = pins.has(j);
    const props = {
      'data-side': rg?.hand ?? side(m), 'aria-current': current === i ? 'step' as const : undefined,
      'aria-haspopup': 'dialog' as const, title: hint,
      onContextMenu: (e: MouseEvent<HTMLButtonElement>) => context(c, e),
      onClick: (e: MouseEvent<HTMLButtonElement>) => {
        if (rg && skipClick.current && e.detail > 0) { skipClick.current = false; return; }
        if (rg || !list || current === i) edit(c, e.currentTarget);
        else jump(m.start, j);
      },
    };
    if (list) {
      const pose = (h: 'L' | 'R') => rg ? (h === rg.hand ? rg.hold_from + ' → ' + rg.hold_to : '')
        : m.holds_before[h] === m.holds_after[h] ? m.holds_after[h] : m.holds_before[h] + ' → ' + m.holds_after[h];
      return <button data-finger-control key={i} data-ft-button {...props}><small>{!rg && j + 1}</small><strong>{sym}</strong>
        <b>{label}</b><span>{title(rg ?? m)}</span><span>{pose('L')}</span><span>{pose('R')}</span>{locked && <LockKeyhole size={11}/>}</button>;
    }
    return <button data-finger-control key={i} data-ft-button {...props} className="yf-column" style={place(c, i)}
      data-changed={!rg && doc.route.moves[j]?.changed || undefined} data-regrip={rg ? c.rg : undefined} data-move={rg ? undefined : j}
      onPointerDown={e => { if (rg) startDrag(e, c.rg); }} {...handlers}
      onKeyDown={e => {
        if (c.rg == null || !rg || rg.initial_setup || e.metaKey || e.ctrlKey || e.altKey || e.nativeEvent.isComposing || drag.current) return;
        if (e.key === 'Escape') setMoving(undefined);
        else if (e.key === 'Enter' && moving) moveTo(c.rg, moving.dest);
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          const at = moving?.rg === c.rg ? moving.dest : rg.after_pos + 1;
          setMoving({ rg: c.rg, dest: clamp(at + (e.key === 'ArrowLeft' ? -1 : 1), 0, view.moves.length) });
        } else return;
        e.preventDefault(); e.stopPropagation();
      }} onBlur={() => { if (!drag.current) setMoving(undefined); }}>
      <small>{even ? i + 1 : (rg ?? m).start.toFixed(2)}</small>
      <strong data-wait={!rg && m.wait > 1e-9 || undefined}>{sym}{locked && <LockKeyhole size={10}/>}</strong>
      <span className="yf-tag">{label}</span>
    </button>;
  });
  const editLabel = t('编辑指法', 'Edit finger trick');
  return <section className="ft-time yf-time">
    {open && <ResizeDivider className="yf-height" orientation="horizontal" direction={-1}
      label={t('调整时间轴高度', 'Resize timeline', 'タイムラインの高さを変更')}
      getSize={el => el.parentElement!.offsetHeight}
      onResize={(el, px) => {
        const height = clamp(px, 162, el.parentElement!.parentElement!.clientHeight * .65);
        configure({ height }); return height;
      }}/>}
    <div className="ft-time-head">
      <button data-finger-control data-ft-button onClick={() => configure({ collapsed: open })} aria-expanded={open}>
        {open ? <ChevronDown size={16}/> : <ChevronUp size={16}/>}{t('指法时间轴', 'Finger timeline')}</button>
      <button data-finger-control data-ft-button title={t('撤销', 'Undo')} onClick={undo} disabled={!undo || busy}><Undo2 size={16}/></button>
      <button data-finger-control data-ft-button title={t('重做', 'Redo')} onClick={redo} disabled={!redo || busy}><Redo2 size={16}/></button>
      <button data-finger-control data-ft-button aria-label={editLabel} title={editLabel} disabled={busy} onClick={e => edit(items[current], e.currentTarget)}><Pencil size={15}/></button>
      {(pins.size > 0 || doc.parts.some(p => p.request.prefix)) && <button data-finger-control data-ft-button title={t('清除约束', 'Clear edits')} aria-label={t('清除约束', 'Clear edits')} disabled={busy} onClick={() => void ctl.edit(index, { kind: 'clear' })}><Eraser size={15}/>{pins.size || null}</button>}
      <button data-finger-control data-ft-button aria-pressed={list} onClick={() => configure({ list: !list, collapsed: false })}>{t('列表', 'List')}</button>
      {open && !list && <div className="yf-zoom">
        <button data-finger-control data-ft-button title={t('缩小时间轴', 'Zoom out')} disabled={zoom <= .51} onClick={() => configure({ zoom: Math.max(.5, zoom / 1.25) })}><Minus size={15}/></button>
        <button data-finger-control data-ft-button title={t('放大时间轴', 'Zoom in')} disabled={zoom >= 5} onClick={() => configure({ zoom: Math.min(5, zoom * 1.25) })}><Plus size={15}/></button>
      </div>}
      <div className="ft-time-tools">
        <LiquidGlassChips ariaLabel={t('指法记号', 'Notation')} value={yubi ? 'yubi' : 'site'}
          onChange={v => notation(v === 'yubi')} items={[{ value: 'yubi', label: 'YUBI' }, { value: 'site', label: t('本站', 'CubeRoot') }] as const}/>
        {open && !list && <LiquidGlassChips ariaLabel={t('时间轴间距', 'Spacing')} value={even ? 'even' : 'time'}
          onChange={v => configure({ even: v === 'even' })}
          items={[{ value: 'even', label: t('等距', 'Even') }, { value: 'time', label: t('按时长', 'Timing') }] as const}/>}
      </div>
    </div>
    {open && !list && <div className="yf-legend">
      {['driving', 'supporting', 'anchor', 'wrist_motion', 'repositioning', 'recovery', 'regrip', 'wait'].map(k =>
        <span key={k}><i className="yf-span" data-role={k}/>{names[k]}</span>)}
      <small data-moving={!!moving || undefined} data-invalid={outside || undefined} aria-live="polite">
        {outside ? t('换手不能移到其他分段', 'Keep the regrip in this section', '持ち替えは同じ行の中で移動してください')
          : moving ? t('移动换手', 'Move regrip', '持ち替えを移動') + ' → ' + boundaryLabel(moving.dest, t) : detail || (doc.route.moves.some(m => m.changed)
        ? t('下划线表示连带变化', 'Underlines mark dependent changes', '下線は連鎖して変わった手です')
        : t('右键或轻点指法编辑', 'Right-click or tap a finger trick', '右クリックまたはタップで編集'))}</small>
    </div>}
    {open && (list ? <div className="ft-list yf-list" ref={viewport}>
      <div><span>#</span><span>{t('转动', 'Move')}</span><span>{t('指法', 'Fingers')}</span><span>{t('时间', 'Time', '時間')}</span><span>{t('左手', 'Left')}</span><span>{t('右手', 'Right')}</span></div>
      {columns}
    </div> : <div className="yf-chart">
      <div className="yf-scroll" ref={viewport}>
        <div className="yf-grid" onClick={inspectLane} onContextMenu={inspectLane} ref={inner} style={{ width: 'max(' + zoom * 100 + '%, ' + (Math.max(1, items.length) * zoom) + ' * var(--yf-slot))' }}>
          {view.segments?.map((s, k) => <button data-finger-control data-ft-button className="yf-segment" key={k} title={s.alg}
            onClick={() => jump(view.moves[s.move_start].start, s.move_start)}
            style={{ left: boundaryX(s.move_start) + '%', width: (boundaryX(s.move_start + s.move_count) - boundaryX(s.move_start)) + '%' }}>
            {k + 1}. {s.comment || s.alg}</button>)}
          {view.segments && <div className="yf-row"><span className="yf-label">{t('分段', 'Section', '区間')}</span></div>}
          <div className="yf-cells">
            <div className="yf-label"><small>{even ? t('步号', 'Move #') : t('时间', 'Time', '時間')}</small>
              <span>{t('转动', 'Move')}</span><span>{t('指法', 'Fingers')}</span></div>
            {columns}
          </div>
          <div className="yf-row"><span className="yf-label">{t('转层', 'Turning')}</span>
            {view.moves.map((m, i) => <span key={i}>
              {m.cube_segments.map((s, k) => <span key={k} className="yf-span" data-role={s.layers.length === 3 ? 'whole' : 'turn'}
                title={(m.input_move || m.move) + ' ' + s.axis + ' ' + title(s)} style={where(s)}/>)}
              {m.wait > 1e-9 && <button data-finger-control data-ft-button className="yf-span" data-role="wait" style={where({ start: m.start - m.wait, end: m.start })}
                title={names.wait + ' +' + m.wait.toFixed(2) + ' ' + (causeLabel(m.wait_cause, t) ?? '')} onClick={e => { jump(m.start - m.wait, i); setDetail(e.currentTarget.title); }}/>}
            </span>)}
          </div>
          {lanes}
          {moving && <div className="yf-destination" data-invalid={outside || undefined} style={{ left: boundaryX(moving.dest) + '%' }}/>}
          <div className="ft-playhead" role="slider" tabIndex={0} aria-label={t('动画进度', 'Animation progress')}
            aria-valuemin={0} aria-valuemax={end} aria-valuenow={frame.time} style={{ left: map(frame.time) + '%' }}
            onKeyDown={e => {
              if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') jump(clamp(frame.time + (e.key === 'ArrowLeft' ? -.1 : .1), 0, end));
              else if (e.key === 'Home' || e.key === 'End') jump(e.key === 'Home' ? 0 : end);
              else return;
              e.preventDefault(); e.stopPropagation();
            }} onPointerDown={e => startDrag(e)} {...handlers}/>
        </div>
      </div>
    </div>)}
    {anchor && <YubiMenu anchor={anchor} ctl={ctl} close={() => { setAnchor(undefined); setDetail(''); setFocusLane(''); }}/>}
  </section>;
}
