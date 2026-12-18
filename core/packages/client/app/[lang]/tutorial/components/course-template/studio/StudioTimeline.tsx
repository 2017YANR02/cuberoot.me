'use client';

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { Tooltip } from '@/components/Tooltip';
import { usePanelClamp } from '@/hooks/usePanelClamp';
import { tr } from '@/i18n/tr';
import { tutorialTurnMs, type CalloutCopy, type TeachingCue, type Text } from '../lesson';
import { useMoveSelection, type MoveRange } from './useMoveSelection';
import { useTimelineSort } from './useTimelineSort';
import { bilingual as t } from './studio-model';
import { packCueRows, segmentAtTime, shiftCueRange, snapCueRange, type CueRange, type StageSegment, type StageTimelineItem } from './studio-stage-timeline';

export const cueLabel = (kind: TeachingCue['kind']) => kind === 'highlight' ? t('高亮', 'Highlight') : t('气泡', 'Callout');

function pauseDuration(item: StageTimelineItem | undefined) {
  if (item?.kind === 'opening-pause') return item.durationMs;
  if (item?.kind === 'pause') return item.pause.durationMs;
}

function DurationField({ label, ms, min, max, onCommit }: {
  label: Text;
  ms: number;
  min: number;
  max: number;
  onCommit: (ms: number) => void;
}) {
  return <label className="studio-timeline-duration">
    <span>{tr(label)}</span>
    <input className="studio-input" type="number" inputMode="decimal"
      min={min / 1000} max={max / 1000} step="any" defaultValue={ms / 1000}
      aria-description={tr(t(`可输入 ${min / 1000} 到 ${max / 1000} 秒`, `Enter ${min / 1000} to ${max / 1000} seconds`))}
      onKeyDown={event => {
        const field = event.currentTarget;
        if (event.key === 'Enter') {
          event.preventDefault();
          if (field.reportValidity()) field.blur();
        }
      }}
      onBlur={event => {
        const field = event.currentTarget;
        const value = Math.round(field.valueAsNumber * 1000);
        if (field.validity.valid && Number.isFinite(value) && value !== ms) onCommit(value);
        else field.value = String(ms / 1000);
      }} />
  </label>;
}

function stepLabel(step: number, items: readonly StageTimelineItem[]) {
  const item = items[step - 1];
  if (!item) return t('起始状态', 'Starting state');
  if (item.kind === 'checkpoint') return item.label;
  if (item.kind === 'opening-pause') return t('开场停顿结束', 'After the opening pause');
  if (item.kind === 'pause') {
    const afterMove = item.pause.beforeMove;
    return afterMove ? t(`第 ${afterMove} 步后的停顿结束`, `After the pause following move ${afterMove}`)
      : t('开场停顿结束', 'After the opening pause');
  }
  const number = item.moveIndex + 1;
  return t(`第 ${number} 步 ${item.move} 之后`, `After move ${number} (${item.move})`);
}

export type TimelineCue = CueRange & {
  key: string;
  sceneId: string;
  localKey: string;
  timed: boolean;
  kind: TeachingCue['kind'];
  label: string;
  relativeTo?: number;
  tone?: CalloutCopy['tone'];
};
export type CueDragPreview = { id: string; range: CueRange; guide?: number };
type Edge = 'move' | 'start' | 'end';
type Drag = { key: string; pointer: number; x: number; gripOffset: number; edge: Edge; range: CueRange };

function pixelAtTime(segments: readonly StageSegment[], edges: readonly number[], time: number) {
  const index = segmentAtTime(segments, time);
  if (index < 0) return edges.at(-1) ?? 0;
  const { start, end } = segments[index];
  return edges[index] + (edges[index + 1] - edges[index]) * (Math.max(0, time - start) / (end - start));
}

function timeAtPixel(segments: readonly StageSegment[], edges: readonly number[], x: number) {
  const index = edges.findIndex(edge => edge > x) - 1;
  if (x < edges[0]) return 0;
  if (index < 0) return segments.at(-1)?.end ?? 0;
  const { start, end } = segments[index];
  return Math.round(start + (end - start) * (x - edges[index]) / (edges[index + 1] - edges[index]));
}

export default function StudioTimeline({ items, segments, startLabel, cues, step, cursor, playing, selected, selectedItem, preview, onSeek, onSelect,
  onScrub, selection, onSelection, onAdd, onEditMove, onReorder, onRange, onDragPreview, onPause, onPauseSeek }: {
  items: readonly StageTimelineItem[];
  segments: readonly StageSegment[];
  startLabel?: Text;
  cues: readonly TimelineCue[];
  step: number;
  cursor: number;
  playing: boolean;
  selected: string | undefined;
  selectedItem?: number;
  preview: CueDragPreview | null;
  onSeek: (step: number) => void;
  onSelect: (cue: TimelineCue, time: number) => void;
  onScrub: (time: number) => void;
  selection?: MoveRange;
  onSelection: (range: MoveRange) => void;
  onAdd: (kind: TeachingCue['kind'], range: MoveRange, side?: 'before' | 'after') => void;
  onEditMove: (index: number) => void;
  onReorder: (from: number, boundary: number) => void;
  onRange: (cue: TimelineCue, range: CueRange) => void;
  onDragPreview: (preview: CueDragPreview | null) => void;
  onPause: (at: number, existing: boolean, durationMs?: number) => void;
  onPauseSeek: (step: number, pauseIndex: number) => void;
}) {
  const drag = useRef<Drag | null>(null);
  const suppressClick = useRef(false);
  const scrollFrame = useRef(0);
  const formulaTrack = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const zoomOrigin = useRef<number | null>(null);
  const [edges, setEdges] = useState<number[]>([]);
  const sort = useTimelineSort(formulaTrack, scroller, edges, !!startLabel, onReorder);
  const moves = useMoveSelection(formulaTrack, scroller, edges, items, onSelection);
  const range = moves.preview ?? selection;
  const [menu, setMenu] = useState<{ index: number; x: number }>();
  const menuPanel = useRef<HTMLDivElement>(null);
  const menuTrigger = useRef<HTMLButtonElement>(null);
  usePanelClamp(!!menu && !!selection, menuPanel, menuTrigger);
  const [sizing, setSizing] = useState<{ index: number; ms: number }>();
  const resize = useRef<{ x: number; ms: number; scale: number } | null>(null);
  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(undefined);
    const outside = (event: Event) => {
      if (!(event.target instanceof Element && event.target.closest('.studio-step-menu'))) close();
    };
    const escape = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
        menuTrigger.current?.focus({ preventScroll: true });
      }
    };
    window.addEventListener('pointerdown', outside);
    window.addEventListener('keydown', escape, true);
    window.addEventListener('scroll', outside, true);
    return () => {
      window.removeEventListener('pointerdown', outside);
      window.removeEventListener('keydown', escape, true);
      window.removeEventListener('scroll', outside, true);
    };
  }, [menu]);
  const duration = segments.at(-1)?.end ?? 0;
  const current = segmentAtTime(segments, cursor);
  const itemAtCursor = items[current];
  const turning = itemAtCursor?.kind === 'move' && (cursor > segments[current].start || playing);
  const cursorLabel = turning
    ? t(`第 ${itemAtCursor.moveIndex + 1} 步 ${itemAtCursor.move}`, `Move ${itemAtCursor.moveIndex + 1} ${itemAtCursor.move}`)
    : stepLabel(step, items);
  const callout = cues.find(cue => cue.key === selected && cue.kind === 'callout');
  // Preserve the relative width of a pause even when the whole sequence fits.
  const columnSizes = [startLabel ? 8.25 : 4, ...items.map((item, i) => {
    const ms = sizing?.index === i ? sizing.ms : pauseDuration(item);
    return ms === undefined ? item.kind === 'checkpoint' ? 8.25 : 3.25
      : Math.max(4.75, Math.min(44, ms / tutorialTurnMs * 3.25));
  })];
  const columns = columnSizes.map((size, index) => {
    const timeless = !index || items[index - 1].kind === 'checkpoint';
    return timeless ? { min: size, css: size + 'rem' }
      : { min: size * zoom, css: `minmax(${size * zoom}rem, ${size}fr)` };
  });
  const blocks = cues.map(cue => preview?.id === cue.key ? { ...cue, ...preview.range } : cue);
  const { rowsByKey, rowCount } = packCueRows(blocks.map(cue => ({
    ...cue, end: cue.start === cue.end ? cue.end + 1 : cue.end,
  })));

  useLayoutEffect(() => {
    const track = formulaTrack.current;
    if (!track) return;
    const measure = () => {
      const left = track.getBoundingClientRect().left;
      const next = Array.from(track.children, cell => cell.getBoundingClientRect().right - left);
      setEdges(previous => previous.length === next.length && previous.every((edge, index) => edge === next[index]) ? previous : next);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    for (const cell of track.children) observer.observe(cell);
    return () => observer.disconnect();
  }, [items, sizing]);

  useEffect(() => {
    const pane = scroller.current!;
    function wheel(event: WheelEvent) {
      if (!event.ctrlKey || !event.deltaY) return;
      event.preventDefault();
      zoomOrigin.current = event.clientX - pane.getBoundingClientRect().left;
      setZoom(value => Math.min(8, Math.max(1, value - Math.sign(event.deltaY) * 0.25)));
    }
    pane.addEventListener('wheel', wheel, { passive: false });
    return () => pane.removeEventListener('wheel', wheel);
  }, []);

  useLayoutEffect(() => {
    const pane = scroller.current!;
    const origin = zoomOrigin.current;
    if (origin === null) return;
    const previous = edges.at(-1);
    const track = formulaTrack.current!;
    if (previous) {
      const x = pane.getBoundingClientRect().left + origin - track.getBoundingClientRect().left;
      pane.scrollLeft += x * (track.getBoundingClientRect().width / previous - 1);
    }
    zoomOrigin.current = null;
  }, [zoom]);

  // Scroll only the tracks. scrollIntoView would also move the page or a case dialog.
  useLayoutEffect(() => {
    const pane = scroller.current;
    const cell = pane?.querySelector<HTMLElement>('.studio-timeline-cue[data-selected=true]');
    if (!pane || !cell || preview || !pane.clientHeight) return;
    const bounds = pane.getBoundingClientRect();
    const top = formulaTrack.current?.getBoundingClientRect().bottom ?? bounds.top;
    const rect = cell.getBoundingClientRect();
    if (rect.bottom > bounds.top + pane.clientHeight) pane.scrollTop += rect.bottom - bounds.top - pane.clientHeight + 2;
    else if (rect.top < top) pane.scrollTop -= top - rect.top + 3;
  }, [selected, rowCount, edges, !!preview]);

  useLayoutEffect(() => {
    const pane = scroller.current;
    const track = formulaTrack.current;
    if (!playing || !track || !pane || !pane.clientWidth || edges.length !== segments.length + 1) return;
    const x = pixelAtTime(segments, edges, cursor) + track.offsetLeft;
    const min = pane.scrollLeft + track.offsetLeft + 12;
    const max = pane.scrollLeft + pane.clientWidth - 16;
    if (x < min || x > max) pane.scrollLeft = Math.max(0, x - pane.clientWidth * .25);
  }, [cursor, playing, segments, edges]);

  const boundary = range ? range.last + 1 : step;
  const pauseIndex = selectedItem !== undefined && pauseDuration(items[selectedItem]) !== undefined
    ? selectedItem : pauseDuration(items[boundary]) !== undefined ? boundary : boundary - 1;
  const pause = items[pauseIndex];
  const durationMs = pauseDuration(pause);
  const minimumMs = pause?.kind === 'opening-pause' ? pause.fixedMs + pause.readings * 100 : 100;
  const maximumMs = pause?.kind === 'opening-pause' ? pause.fixedMs + pause.readings * 60000 : 60000;
  useEffect(() => () => cancelAnimationFrame(scrollFrame.current), []);

  function beginDrag(event: PointerEvent, cue: TimelineCue, edge: Edge) {
    suppressClick.current = false;
    const track = formulaTrack.current;
    if (event.button !== 0 || !track || !edges.length || !duration) return;
    const anchor = edge === 'end' ? cue.end : cue.start;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      key: cue.key, pointer: event.pointerId, x: event.clientX, edge,
      gripOffset: event.clientX - track.getBoundingClientRect().left - pixelAtTime(segments, edges, anchor),
      range: { start: cue.start, end: cue.end },
    };
  }

  function updateDrag(pointer: number, clientX: number, cue: TimelineCue, commit: boolean, free: boolean) {
    const current = drag.current;
    const track = formulaTrack.current;
    if (!current || current.key !== cue.key || current.pointer !== pointer || !track) return;
    if (commit) drag.current = null;
    if (Math.abs(clientX - current.x) < 3 && !suppressClick.current) return;
    suppressClick.current = true;
    const x = clientX - track.getBoundingClientRect().left - current.gripOffset;
    const anchor = current.edge === 'end' ? current.range.end : current.range.start;
    const next = timeAtPixel(segments, edges, x);
    const raw = shiftCueRange(current.range, next - anchor, current.edge, duration);
    const targets = new Set<number>();
    if (!free) {
      for (const part of segments) {
        if (part.kind !== 'scene') { targets.add(part.start); targets.add(part.end); }
      }
      for (const other of cues) {
        if (other.key !== cue.key && other.kind === cue.kind) {
          targets.add(other.start);
          targets.add(other.end);
        }
      }
    }
    const { range, guide } = snapCueRange(raw, current.edge, duration, targets, time => pixelAtTime(segments, edges, time));
    const position = current.edge === 'end' ? Math.max(range.start, range.end - 1) : range.start;
    onSelect(cue, position);
    if (commit) {
      onDragPreview(null);
      if (range.start !== current.range.start || range.end !== current.range.end) onRange(cue, range);
    } else onDragPreview({ id: cue.key, range, guide });
  }

  function scrollWhileDragging(pointer: number, x: number, cue: TimelineCue, free: boolean) {
    cancelAnimationFrame(scrollFrame.current);
    const scroll = scroller.current;
    if (!scroll || !drag.current || !suppressClick.current) return;
    const { left, right } = scroll.getBoundingClientRect();
    const delta = x < left + 28 ? -12 : x > right - 28 ? 12 : 0;
    if (!delta) return;
    const tick = () => {
      const previous = scroll.scrollLeft;
      scroll.scrollLeft += delta;
      if (scroll.scrollLeft === previous) return;
      updateDrag(pointer, x, cue, false, free);
      if (drag.current) scrollFrame.current = requestAnimationFrame(tick);
    };
    scrollFrame.current = requestAnimationFrame(tick);
  }

  function nudge(event: KeyboardEvent, cue: TimelineCue, edge: Edge) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const delta = (event.key === 'ArrowLeft' ? -1 : 1) * (event.shiftKey ? 500 : 50);
    const range = shiftCueRange(cue, delta, edge, duration);
    onRange(cue, range);
    onSelect(cue, edge === 'end' ? Math.max(range.start, range.end - 1) : range.start);
  }

  return <section className="studio-timeline" aria-label={tr(t('动作时间线', 'Action timeline'))}>
    <header><div className="studio-timeline-tools">
      <strong>{range ? tr(t('已选 ' + items.slice(range.first, range.last + 1).filter(x => x.kind === 'move').length + ' 步',
        items.slice(range.first, range.last + 1).filter(x => x.kind === 'move').length + ' moves selected')) : tr(t('动作时间线', 'Action timeline'))}</strong>
      <Tooltip content={tr(t('Ctrl + 滚轮缩放，按住 Alt 拖动可取消吸附', 'Ctrl + wheel to zoom. Hold Alt while dragging to bypass snapping'))}>
      {tip => <div className="studio-timeline-zoom" {...tip}>
        <button type="button" className="studio-icon-button" aria-label={tr(t('缩小时间线', 'Zoom out'))}
          disabled={zoom <= 1} onClick={() => setZoom(Math.max(1, zoom - 0.25))}>−</button>
        <input className="studio-zoom-range" type="range" min={1} max={8} step={0.25} value={zoom} aria-label={tr(t('时间线缩放', 'Timeline zoom'))}
          aria-valuetext={zoom * 100 + '%'} onChange={event => setZoom(event.currentTarget.valueAsNumber)} />
        <button type="button" className="studio-icon-button" aria-label={tr(t('放大时间线', 'Zoom in'))}
          disabled={zoom >= 8} onClick={() => setZoom(Math.min(8, zoom + 0.25))}>+</button>
      </div>}</Tooltip>
      {duration > 0 && <span className="studio-timeline-time">
        {tr(t(`${(cursor / 1000).toFixed(2)} / ${(duration / 1000).toFixed(2)} 秒`, `${(cursor / 1000).toFixed(2)} / ${(duration / 1000).toFixed(2)} s`))}
      </span>}
    </div>
      <div className="studio-timeline-tools">
        <span>{tr(cursorLabel)}</span>
        {callout && callout.start < duration && <DurationField
          key={`cue/${callout.key}/${callout.start}/${callout.end}`}
          label={t('气泡时长（秒）', 'Callout duration (s)')}
          ms={callout.end - callout.start} min={1} max={duration - callout.start}
          onCommit={ms => {
            onRange(callout, { start: callout.start, end: callout.start + ms });
            if (cursor >= callout.start + ms || cursor < callout.start) onSelect(callout, callout.start);
          }} />}
        {durationMs !== undefined ? <>
          <DurationField key={`pause/${pauseIndex}/${durationMs}`} label={t('停顿秒数', 'Pause in seconds')}
            ms={durationMs} min={minimumMs} max={maximumMs} onCommit={ms => onPause(pauseIndex, true, ms)} />
          <button type="button" className="studio-button" onClick={() => onPause(pauseIndex, true)}>{tr(t('删除停顿', 'Remove pause'))}</button>
        </> : <button type="button" className="studio-button" onClick={() => onPause(boundary, false, 2000)}>
          {tr(t('插入停顿', 'Insert pause'))}
        </button>}
      </div>
    </header>
    <div className="studio-timeline-scroll" ref={scroller}>
      <div className="studio-timeline-grid" style={{
        width: `calc(${zoom * 100}% - .65rem)`,
        '--timeline-width': `${columns.reduce((total, col) => total + col.min, 4.5)}rem`,
        '--timeline-track-columns': columns.map(col => col.css).join(' '),
      } as CSSProperties}>
        <span className="studio-timeline-name">{tr(t('公式', 'Algorithm'))}</span>
        <div className="studio-timeline-track" ref={formulaTrack}
          style={sort.marker !== undefined ? { '--drop-left': `${sort.marker}px` } as CSSProperties : undefined}
          data-sorting={sort.marker !== undefined || undefined}>
          <button type="button" {...sort.bind(-1)} className="studio-timeline-step" aria-pressed={!selected && selectedItem === undefined && step === 0}
            aria-label={tr(startLabel ?? stepLabel(0, items))} onClick={() => onSeek(0)}>{tr(startLabel ?? t('起点', 'Start'))}</button>
          {items.map((item, index) => {
            const ms = pauseDuration(item);
            return ms !== undefined
            ? <button key={index} type="button" {...sort.bind(index)} className="studio-timeline-step studio-timeline-pause"
              aria-pressed={!selected && index === selectedItem}
              aria-label={tr(t(`停顿 ${ms / 1000} 秒`, `Pause ${ms / 1000} s`))}
              onClick={() => {
                onPauseSeek(index, index);
              }}
              onKeyDown={event => {
                if (item.kind !== 'pause' || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
                event.preventDefault();
                onPauseSeek(event.key === 'ArrowLeft' ? index : index + 1, index);
              }}>
              {tr(t('停 ' + (sizing?.index === index ? sizing.ms : ms) / 1000 + ' 秒', 'Wait ' + (sizing?.index === index ? sizing.ms : ms) / 1000 + ' s'))}
              <Tooltip disabled={!!sizing} content={tr(t('拖动调整停顿时长', 'Drag to resize pause'))}>
              {tip => <span {...tip} className="studio-pause-grip"
                onPointerDown={event => {
                  if (event.button) return;
                  event.stopPropagation();
                  event.currentTarget.setPointerCapture(event.pointerId);
                  resize.current = { x: event.clientX, ms, scale: ms / event.currentTarget.parentElement!.getBoundingClientRect().width };
                }}
                onPointerMove={event => {
                  const origin = resize.current;
                  if (!origin || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
                  event.stopPropagation();
                  const min = item.kind === 'opening-pause' ? item.fixedMs + item.readings * 100 : 100;
                  const max = item.kind === 'opening-pause' ? item.fixedMs + item.readings * 60000 : 60000;
                  const value = Math.round((origin.ms + (event.clientX - origin.x) * origin.scale) / 100) * 100;
                  setSizing({ index, ms: Math.max(min, Math.min(max, value)) });
                }}
                onPointerUp={event => {
                  event.stopPropagation();
                  if (sizing?.index === index && sizing.ms !== ms) onPause(index, true, sizing.ms);
                  resize.current = null; setSizing(undefined);
                }}
                onLostPointerCapture={() => { resize.current = null; setSizing(undefined); }}
                onClick={event => event.stopPropagation()} />}</Tooltip>
            </button>
            : <Tooltip key={index} disabled={item.kind !== 'move' || !!moves.preview || !!menu}
              content={tr(t('拖选步骤，双击编辑，右键选择讲解时机', 'Drag to select, double-click to edit, right-click for callout timing'))}>
              {tip => {
                const handlers = item.kind === 'move' ? moves.bind(index) : sort.bind(index);
                return <button type="button" {...tip} {...handlers} onClickCapture={event => {
                  tip.onClickCapture?.(event);
                  handlers.onClickCapture?.(event);
                }}
                  className="studio-timeline-step" data-selected={range && index >= range.first && index <= range.last || undefined}
                  data-move={item.kind === 'move' || undefined} aria-current={turning && index === current ? 'step' : undefined}
                  onDoubleClick={() => { if (item.kind === 'move') onEditMove(index); }}
                  onContextMenu={event => {
                    if (item.kind !== 'move') return;
                    event.preventDefault();
                    if (!selection || index < selection.first || index > selection.last) onSelection({ first: index, last: index });
                    menuTrigger.current = event.currentTarget;
                    setMenu({ index, x: event.clientX || event.currentTarget.getBoundingClientRect().left });
                  }}
                  aria-pressed={!selected && index === selectedItem} aria-label={tr(stepLabel(index + 1, items))}
                  onClick={event => {
                    const first = selection?.first ?? selectedItem;
                    if (event.shiftKey && item.kind === 'move' && first !== undefined && items[first]?.kind === 'move') {
                      onSelection({ first: Math.min(first, index), last: Math.max(first, index) });
                    } else onSeek(index + 1);
                  }}>
                  {item.kind === 'move' ? item.move : item.kind === 'checkpoint' ? tr(item.label) : null}
                </button>;
              }}</Tooltip>;
          })}
        </div>
        {menu && selection && <div ref={menuPanel} className="studio-step-menu" data-site-surface="popover" style={{ left: menu.x, top: 0 }}
          onClick={() => setMenu(undefined)}>
          <button className="studio-step-action" onClick={() => onAdd('callout', selection, 'before')}>{tr(t('转动前停顿讲解', 'Pause to explain before'))}</button>
          <button className="studio-step-action" onClick={() => onAdd('callout', selection)}>{tr(t('转动中讲解', 'Explain during turn'))}</button>
          <button className="studio-step-action" onClick={() => onAdd('callout', selection, 'after')}>{tr(t('转动后停顿讲解', 'Pause to explain after'))}</button>
          <button className="studio-step-action" onClick={() => onAdd('highlight', selection)}>{tr(t('高亮块', 'Highlight stickers'))}</button>
          <button className="studio-step-action" onClick={() => onEditMove(menu.index)}>{tr(t('编辑动作', 'Edit move'))}</button>
          {items[selection.last + 1]?.kind !== 'pause' && <button className="studio-step-action" onClick={() => onPause(selection.last + 1, false, 2000)}>
            {tr(t('在选区后停顿', 'Pause after selection'))}</button>}
        </div>}
        {duration > 0 && edges.length === items.length + 1 && <div className="studio-seek-line"
          style={{ left: pixelAtTime(segments, edges, cursor) }}>
          <button type="button" className="studio-seek-knob" aria-label={tr(t('拖动播放指针', 'Scrub playback'))}
            onPointerDown={event => {
              if (!event.button) event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={event => {
              if (event.currentTarget.hasPointerCapture(event.pointerId) && formulaTrack.current) {
                onScrub(timeAtPixel(segments, edges, event.clientX - formulaTrack.current.getBoundingClientRect().left));
              }
            }}
            onKeyDown={event => {
              if (!['ArrowRight', 'ArrowLeft'].includes(event.key)) return;
              event.preventDefault();
              onSeek(Math.max(0, Math.min(items.length, step + (event.key === 'ArrowRight' ? 1 : -1))));
            }} />
        </div>}
        {preview?.guide !== undefined && edges.length === items.length + 1 &&
          <span className="studio-snap-guide" aria-hidden="true"
            style={{ left: pixelAtTime(segments, edges, preview.guide) }} />}
        <div className="studio-timeline-rows">{Array.from({ length: Math.max(1, rowCount) }, (_, i) => {
          const group = blocks.filter(cue => rowsByKey.get(cue.key) === i + 1);
          const name = !group.length || group.some(cue => cue.kind !== group[0].kind) ? t('提示', 'Cues')
            : group[0].kind === 'callout' ? t('讲解', 'Notes') : t('高亮', 'Highlight');
          return <span key={i} className="studio-timeline-name">{tr(name)}{rowCount > 1 && ' ' + (i + 1)}</span>;
        })}</div>
        {!rowCount ? <span className="studio-timeline-empty">{tr(t('拖选公式添加气泡或高亮，右键选择讲解时机，拖动停顿调整位置', 'Select moves to add a callout or highlight. Right-click for timing. Drag pauses to move them.'))}</span>
          : <div className="studio-timeline-track studio-timeline-cues">
            {edges.length === items.length + 1 && blocks.map(cue => {
              const { key, start, end } = cue;
              const startPx = duration ? pixelAtTime(segments, edges, start) : 0;
              const endPx = duration ? pixelAtTime(segments, edges, end) : edges[0];
              const width = start === end ? 68 : endPx - startPx;
              const left = Math.min(startPx, Math.max(0, edges.at(-1)! - width));
              const relativeTo = preview?.id === key ? 0 : cue.relativeTo ?? 0;
              const seconds = (ms: number) => String(Number((ms / 1000).toFixed(3)));
              const times = `${seconds(start - relativeTo)}–${seconds(end - relativeTo)}`;
              const label = tr(t(`${times} 秒`, `${times} s`));
              const isSelected = selected === key || preview?.id === key;
              const handle = (edge: 'start' | 'end') => <button type="button" className="studio-timeline-handle" data-edge={edge}
                aria-label={tr(edge === 'start' ? t('调整提示开始位置', 'Adjust cue start') : t('调整提示结束位置', 'Adjust cue end'))}
                onPointerDown={event => beginDrag(event, cue, edge)} onKeyDown={event => nudge(event, cue, edge)} />;
              return <div key={key} className="studio-timeline-cue" data-kind={cue.kind} data-tone={cue.tone} data-selected={isSelected}
                data-narrow={width < 40 || undefined} data-point={start === end || undefined} style={{ gridRow: rowsByKey.get(key), gridColumn: '1 / -1',
                  justifySelf: 'start', marginInlineStart: left + sort.shift(start === duration ? segments.length - 1 : segmentAtTime(segments, start)), width }}
                onPointerMove={event => {
                  updateDrag(event.pointerId, event.clientX, cue, false, event.altKey);
                  scrollWhileDragging(event.pointerId, event.clientX, cue, event.altKey);
                }}
                onPointerUp={event => {
                  cancelAnimationFrame(scrollFrame.current);
                  updateDrag(event.pointerId, event.clientX, cue, true, event.altKey);
                }}
                onLostPointerCapture={() => {
                  cancelAnimationFrame(scrollFrame.current);
                  if (drag.current?.key === key) { drag.current = null; onDragPreview(null); }
                }}>
                {isSelected && duration > 0 && handle('start')}
                <Tooltip content={cue.label + ' (' + label + ')'} disabled={!!preview}>{tip =>
                <button {...tip} type="button" className="studio-timeline-cue-label" aria-pressed={isSelected}
                  aria-label={tr({ zh: `${cue.label}，${label}`, en: `${cue.label}, ${label}` })} onPointerDown={event => beginDrag(event, cue, 'move')}
                  onClick={event => { if (!event.detail || !suppressClick.current) onSelect(cue, cue.start); }}
                  onKeyDown={event => nudge(event, cue, 'move')}>
                  <span>{cue.label}</span><span>{label}</span>
                </button>}</Tooltip>
                {isSelected && duration > 0 && handle('end')}
              </div>;
            })}

          </div>}
      </div>
    </div>
  </section>;
}
