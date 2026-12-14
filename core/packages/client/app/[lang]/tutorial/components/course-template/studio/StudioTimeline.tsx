'use client';

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { tr } from '@/i18n/tr';
import { calloutReadingMs, type TeachingCue, type Text } from '../lesson';
import { useTimelineSort } from './useTimelineSort';
import { bilingual as t } from './studio-model';
import { packCueRows, segmentAtTime, shiftCueRange, type CueRange, type StageSegment, type StageTimelineItem } from './studio-stage-timeline';

export const cueLabel = (kind: TeachingCue['kind']) => kind === 'highlight' ? t('高亮', 'Highlight') : t('气泡', 'Callout');

function pauseDuration(item: StageTimelineItem | undefined) {
  if (item?.kind === 'opening-pause') return item.durationMs;
  if (item?.kind === 'pause') return item.pause.durationMs;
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
};
export type CueDragPreview = { id: string; range: CueRange };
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

export default function StudioTimeline({ items, segments, startLabel, cues, step, cursor, selected, selectedItem, preview, onSeek, onSelect,
  onReorder, onRange, onDragPreview, onPause, onPauseSeek }: {
  items: readonly StageTimelineItem[];
  segments: readonly StageSegment[];
  startLabel?: Text;
  cues: readonly TimelineCue[];
  step: number;
  cursor: number;
  selected: string | undefined;
  selectedItem?: number;
  preview: CueDragPreview | null;
  onSeek: (step: number) => void;
  onSelect: (cue: TimelineCue, time: number) => void;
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
  const [edges, setEdges] = useState<number[]>([]);
  const sort = useTimelineSort(formulaTrack, scroller, edges, !!startLabel, onReorder);
  const duration = segments.at(-1)?.end ?? 0;
  const columnSizes = [3.25, ...items.map(item => Math.max(3.25, (pauseDuration(item) ?? 0) / calloutReadingMs * 6))];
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
  }, [items]);

  const pauseIndex = selectedItem ?? (items[step - 1]?.kind === 'opening-pause' || items[step]?.kind !== 'pause' ? step - 1 : step);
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

  function updateDrag(pointer: number, clientX: number, cue: TimelineCue, commit: boolean) {
    const current = drag.current;
    const track = formulaTrack.current;
    if (!current || current.key !== cue.key || current.pointer !== pointer || !track) return;
    if (commit) drag.current = null;
    if (Math.abs(clientX - current.x) < 3 && !suppressClick.current) return;
    suppressClick.current = true;
    const x = clientX - track.getBoundingClientRect().left - current.gripOffset;
    const anchor = current.edge === 'end' ? current.range.end : current.range.start;
    let next = timeAtPixel(segments, edges, x);
    let distance = 6;
    for (const [index, part] of segments.entries()) {
      if (part.kind === 'scene') continue;
      const candidates = [[edges[index], part.start], [edges[index + 1], part.end]];
      if (current.edge === 'move') {
        const length = current.range.end - current.range.start;
        candidates.push(
          [pixelAtTime(segments, edges, part.start - length), part.start - length],
          [pixelAtTime(segments, edges, part.end - length), part.end - length],
        );
      }
      for (const [pixel, time] of candidates) {
        const gap = Math.abs(x - pixel);
        if (time >= 0 && gap < distance) { distance = gap; next = time; }
      }
    }
    const range = shiftCueRange(current.range, next - anchor, current.edge, duration);
    const position = current.edge === 'end' ? Math.max(range.start, range.end - 1) : range.start;
    onSelect(cue, position);
    if (commit) {
      onDragPreview(null);
      if (range.start !== current.range.start || range.end !== current.range.end) onRange(cue, range);
    } else onDragPreview({ id: cue.key, range });
  }

  function scrollWhileDragging(pointer: number, x: number, cue: TimelineCue) {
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
      updateDrag(pointer, x, cue, false);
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
    <header><strong>{tr(t('动作时间线', 'Action timeline'))}</strong>
      <div className="studio-timeline-tools">
        <span>{tr(stepLabel(step, items))}</span>
        {durationMs !== undefined ? <>
          <label className="studio-timeline-duration">
            <span>{tr(t('停顿秒数', 'Pause in seconds'))}</span>
            <input key={`${pauseIndex}/${durationMs}`} className="studio-input" type="number"
              min={minimumMs / 1000} max={maximumMs / 1000} step="any" defaultValue={durationMs / 1000}
              onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur(); }}
              onBlur={event => {
                const field = event.currentTarget;
                const ms = Math.round(field.valueAsNumber * 1000);
                if (field.validity.valid && Number.isFinite(ms)) {
                  if (ms !== durationMs) onPause(pauseIndex, true, ms);
                } else field.value = String(durationMs / 1000);
              }} />
          </label>
          <button type="button" className="studio-button" onClick={() => onPause(pauseIndex, true)}>{tr(t('删除停顿', 'Remove pause'))}</button>
        </> : <button type="button" className="studio-button" onClick={() => onPause(step, false, 2000)}>
          {tr(t('插入停顿', 'Insert pause'))}
        </button>}
      </div>
    </header>
    <div className="studio-timeline-scroll" ref={scroller}>
      <div className="studio-timeline-grid" style={{
        '--timeline-width': `${columnSizes.reduce((total, size) => total + size, 4.5)}rem`,
        '--timeline-track-columns': columnSizes.map(size => `minmax(${size}rem, 1fr)`).join(' '),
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
                onPauseSeek(item.kind === 'opening-pause' ? index + 1 : index, index);
              }}
              onKeyDown={event => {
                if (item.kind !== 'pause' || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
                event.preventDefault();
                onPauseSeek(event.key === 'ArrowLeft' ? index : index + 1, index);
              }}>
              {tr(t(`停 ${ms / 1000} 秒`, `Wait ${ms / 1000} s`))}
            </button>
            : <button key={index} type="button" {...sort.bind(index)} className="studio-timeline-step"
              aria-pressed={!selected && index === selectedItem} aria-label={tr(stepLabel(index + 1, items))}
              onClick={() => onSeek(index + 1)}>
              {item.kind === 'move' ? item.move : item.kind === 'checkpoint' ? tr(item.label) : null}
            </button>;
          })}
        </div>
        <span className="studio-timeline-name">{tr(t('教学提示', 'Teaching cues'))}</span>
        {!rowCount ? <span className="studio-timeline-empty">{tr(t('从画布下方添加高亮或气泡', 'Add a highlight or callout below the canvas'))}</span>
          : <div className="studio-timeline-track studio-timeline-cues">
            {edges.length === items.length + 1 && blocks.map(cue => {
              const { key, start, end } = cue;
              const startPx = duration ? pixelAtTime(segments, edges, start) : 0;
              const endPx = duration ? pixelAtTime(segments, edges, end) : edges[0];
              const width = Math.max(68, endPx - startPx);
              const left = Math.min(startPx, Math.max(0, edges.at(-1)! - width));
              const relativeTo = preview?.id === key ? 0 : cue.relativeTo ?? 0;
              const seconds = (ms: number) => String(Number((ms / 1000).toFixed(3)));
              const times = `${seconds(start - relativeTo)}–${seconds(end - relativeTo)}`;
              const label = tr(t(`${times} 秒`, `${times} s`));
              const isSelected = selected === key || preview?.id === key;
              const handle = (edge: 'start' | 'end') => <button type="button" className="studio-timeline-handle" data-edge={edge}
                aria-label={tr(edge === 'start' ? t('调整提示开始位置', 'Adjust cue start') : t('调整提示结束位置', 'Adjust cue end'))}
                onPointerDown={event => beginDrag(event, cue, edge)} onKeyDown={event => nudge(event, cue, edge)} />;
              return <div key={key} className="studio-timeline-cue" data-kind={cue.kind} data-selected={isSelected}
                data-point={start === end || undefined} style={{ gridRow: rowsByKey.get(key), gridColumn: '1 / -1',
                  justifySelf: 'start', marginInlineStart: left + sort.shift(start === duration ? segments.length - 1 : segmentAtTime(segments, start)), width }}
                onPointerMove={event => {
                  updateDrag(event.pointerId, event.clientX, cue, false);
                  scrollWhileDragging(event.pointerId, event.clientX, cue);
                }}
                onPointerUp={event => {
                  cancelAnimationFrame(scrollFrame.current);
                  updateDrag(event.pointerId, event.clientX, cue, true);
                }}
                onLostPointerCapture={() => {
                  cancelAnimationFrame(scrollFrame.current);
                  if (drag.current?.key === key) { drag.current = null; onDragPreview(null); }
                }}>
                {isSelected && duration > 0 && handle('start')}
                <button type="button" className="studio-timeline-cue-label" aria-pressed={isSelected}
                  aria-label={tr({ zh: `${cue.label}，${label}`, en: `${cue.label}, ${label}` })} onPointerDown={event => beginDrag(event, cue, 'move')}
                  onClick={event => { if (!event.detail || !suppressClick.current) onSelect(cue, cue.start); }}
                  onKeyDown={event => nudge(event, cue, 'move')}>
                  <span>{cue.label}</span><span>{label}</span>
                </button>
                {isSelected && duration > 0 && handle('end')}
              </div>;
            })}
            <span className="studio-timeline-playhead" style={{ gridColumn: '1 / -1', gridRow: `1 / span ${rowCount}`,
              justifySelf: 'start', marginInlineStart: edges.length === items.length + 1 ? pixelAtTime(segments, edges, cursor) : 0 }} />
          </div>}
      </div>
    </div>
  </section>;
}
