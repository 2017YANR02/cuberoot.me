import { ChevronLeft, ChevronRight, Download, FolderDown, Redo2, Undo2 } from '@app-foundation/icons/lucide';
import { useEffect, useEffectEvent, useRef, useState, type CSSProperties, type Dispatch, type PointerEvent, type ReactNode } from 'react';
import { Tooltip } from '@/components/Tooltip';
import { useT } from '@/hooks/useT';
import { userErrorMessage } from '@/lib/user-error';
import { downloadBlob } from '@/lib/scramble-dist/download';
import { VideoTimingError } from '@/lib/video-tools/export-timing';
import { canPickVideoFolder, hasVideoHandle, saveCut } from './cut-files';
import { keptRanges, trimLimits, type Edge, type Segment, type editCuts } from './cut-project';
import { allowsVideoShortcut } from './frame-shortcuts';
import './cut.css';

type StripProps = Pick<Props, 'segments' | 'total' | 'frame' | 'current' | 'time' | 'seek' | 'edit'> & {
  children: ReactNode;
  disabled: boolean;
  selection?: Set<number>;
};

function CutMarquee({ segments, total, frame, seek, edit }: Pick<StripProps, 'segments' | 'total' | 'frame' | 'seek' | 'edit'>) {
  const layer = useRef<HTMLDivElement>(null);
  const gesture = useRef<{ id: number; x: number; scrub: boolean; selecting: boolean; above?: number } | null>(null);
  const [box, setBox] = useState<CSSProperties | null>(null);

  function cancel() {
    if (!gesture.current) return;
    gesture.current = null;
    setBox(null);
    edit({ type: 'select' });
  }

  function track(event: Pick<PointerEvent, 'pointerId' | 'clientX' | 'clientY' | 'type'>) {
    const active = gesture.current;
    if (!active || event.pointerId !== active.id) return;
    const { left, top, width } = layer.current!.getBoundingClientRect();
    const x = Math.max(0, Math.min(width, event.clientX - left));
    const done = event.type === 'pointerup';
    if (Math.abs(active.x - x) >= 4) active.selecting = true;
    if (active.scrub || !active.selecting) {
      if (done || active.scrub) seek(Math.round(x / width * (total - 1)));
    } else {
      const from = Math.min(active.x, x);
      const to = Math.max(active.x, x);
      const selection = new Set<number>();
      if (active.above === undefined || event.clientY >= top) {
        // Narrow clips have grips wider than the clip. Hit-test the visible grips too.
        const grip = layer.current!.parentElement?.querySelector('.fc-cut-handle')?.getBoundingClientRect().width ?? 0;
        segments.forEach(({ start, end }, i) => {
          const l = start / total * width;
          const r = end / total * width;
          if (from <= Math.max(r, l + grip) && to >= Math.min(l, r - grip)) selection.add(i);
        });
      }
      edit({ type: 'select', selection });
      setBox(done ? null : {
        left: from, width: Math.max(2, to - from),
        ...(active.above !== undefined && { top: active.above - top, bottom: 'auto', height: Math.max(0, event.clientY - active.above) }),
      });
    }
    if (done) gesture.current = null;
  }

  // Leave a normal video click alone. Transfer only a downward drag to the rail.
  const enterFromAbove = useEffectEvent((event: globalThis.PointerEvent, x: number, y: number) => {
    const el = layer.current!;
    el.focus({ preventScroll: true });
    el.setPointerCapture(event.pointerId);
    gesture.current = { id: event.pointerId, x: x - el.getBoundingClientRect().left, above: y, scrub: false, selecting: true };
    track(event);
  });
  useEffect(() => {
    const el = layer.current!;
    const surface = el.closest<HTMLElement>('.fc-video-surface');
    if (!surface) return;
    let origin: globalThis.PointerEvent | null = null;
    function down(event: globalThis.PointerEvent) {
      origin = null;
      if (event.pointerType !== 'mouse' || event.button !== 0 || !event.isPrimary || gesture.current) return;
      if (!(event.target instanceof Element) || event.target.closest('button, input, a, .fc-panning')) return;
      const rect = el.getBoundingClientRect();
      if (rect.width && event.clientY < rect.top) origin = event;
    }
    function move(event: globalThis.PointerEvent) {
      if (!origin || origin.pointerId !== event.pointerId || !(event.buttons & 1) || event.clientY - origin.clientY < 6) return;
      enterFromAbove(event, origin.clientX, origin.clientY);
      origin = null;
    }
    function clear() { origin = null; }
    surface.addEventListener('pointerdown', down, true);
    surface.addEventListener('pointermove', move, true);
    surface.addEventListener('pointerup', clear, true);
    surface.addEventListener('pointercancel', clear, true);
    return () => {
      surface.removeEventListener('pointerdown', down, true);
      surface.removeEventListener('pointermove', move, true);
      surface.removeEventListener('pointerup', clear, true);
      surface.removeEventListener('pointercancel', clear, true);
    };
  }, []);

  return <div className="fc-cut-marquee" ref={layer} tabIndex={-1}
    onPointerDown={event => {
      if (event.button !== 0 || !event.isPrimary || gesture.current) return;
      event.preventDefault();
      const { left, width } = event.currentTarget.getBoundingClientRect();
      const x = event.clientX - left;
      const scrub = Math.abs(x - frame / Math.max(1, total - 1) * width) < 5;
      event.currentTarget.focus({ preventScroll: true });
      event.currentTarget.setPointerCapture(event.pointerId);
      gesture.current = { id: event.pointerId, x, scrub, selecting: false };
      edit({ type: 'select' });
    }}
    onPointerMove={track} onPointerUp={track} onPointerCancel={cancel} onLostPointerCapture={cancel}
    onKeyDown={event => { if (event.key === 'Escape' && allowsVideoShortcut(event.nativeEvent)) cancel(); }}>
    {box && <span style={box} />}
  </div>;
}

export function CutStrip({ segments, total, frame, current, selection, time, seek, edit, disabled, children }: StripProps) {
  const t = useT();
  const rail = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; frame: number; width: number; last: number } | null>(null);
  const percent = (frame: number) => frame / total * 100 + '%';

  useEffect(() => () => edit({ type: 'cancel' }), [edit]);

  function cancel() {
    if (!drag.current) return;
    drag.current = null;
    edit({ type: 'cancel' });
  }

  function handle(index: number, edge: Edge) {
    const start = edge === 'start';
    const frame = segments[index][edge];
    const { min, max } = trimLimits(segments, index, edge, total);
    const Icon = start ? ChevronLeft : ChevronRight;
    const label = start ? t(`第 ${index + 1} 段起点`, `Clip ${index + 1} start`)
      : t(`第 ${index + 1} 段终点`, `Clip ${index + 1} end`);

    function trim(value: number, preview: boolean) {
      const next = Math.max(min, Math.min(max, value));
      edit({ type: 'trim', edge, index, frame: next, total, preview });
      // Show the first or last kept picture. The end timestamp itself is excluded.
      seek(start ? next : next - 1);
    }

    function move(event: PointerEvent<HTMLDivElement>) {
      const active = drag.current;
      if (!active || active.id !== event.pointerId) return;
      const delta = Math.round((event.clientX - active.x) / active.width * total);
      const next = Math.max(min, Math.min(max, active.frame + delta));
      const commit = event.type === 'pointerup';
      if (!commit && active.last === next) return;
      active.last = next;
      if (commit) drag.current = null;
      trim(next, !commit);
    }

    return <div className={`fc-cut-handle video-timeline-handle video-timeline-handle-${start ? 'left' : 'right'}`}
      role="slider" aria-label={label} tabIndex={disabled ? -1 : 0} aria-disabled={disabled}
      aria-valuemin={min} aria-valuemax={max} aria-valuenow={frame} aria-valuetext={timecode(time(frame))}
      onPointerDown={event => {
        const width = rail.current?.getBoundingClientRect().width;
        if (!width || disabled || drag.current || event.button !== 0 || !event.isPrimary) return;
        event.preventDefault();
        event.currentTarget.focus({ preventScroll: true });
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { id: event.pointerId, x: event.clientX, frame, width, last: frame };
        seek(start ? frame : frame - 1);
      }}
      onPointerMove={move} onPointerUp={move} onLostPointerCapture={cancel} onPointerCancel={cancel}
      onKeyDown={event => {
        if (!allowsVideoShortcut(event.nativeEvent)) return;
        if (event.key === 'Escape') { cancel(); return; }
        if (disabled || drag.current) return;
        const next = { ArrowLeft: frame - 1, ArrowRight: frame + 1, Home: min, End: max }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        trim(next, false);
      }}>
      <Icon size={14} aria-hidden />
    </div>;
  }

  function gap(start: number, end: number) {
    return end > start && <span className="fc-cut-gap" aria-hidden
      style={{ left: percent(start), width: percent(end - start) }} />;
  }

  return <>
    {!disabled && total > 0 && <CutMarquee segments={segments} total={total} frame={frame} edit={edit} seek={seek} />}
    <div className="fc-cut-strip" ref={rail}>
      {children}
      {segments.map(({ start, end }, i) => (
        <div key={i}>
          {gap(segments[i - 1]?.end ?? 0, start)}
          <div className="fc-cut-clip" data-current={selection ? selection.has(i) : i === current} data-selected={selection?.has(i)}
            style={{ left: percent(start), width: percent(end - start) }}>
            <b aria-hidden>{i + 1}</b>
            {handle(i, 'start')}
            {handle(i, 'end')}
          </div>
        </div>
      ))}
      {gap(segments.at(-1)?.end ?? 0, total)}
    </div>
  </>;
}

function timecode(seconds: number) {
  const ms = Math.round(seconds * 1000);
  return [Math.floor(ms / 60000), Math.floor(ms / 1000) % 60].map(n => String(n).padStart(2, '0')).join(':')
    + '.' + String(ms % 1000).padStart(3, '0');
}

interface Props {
  file: File | null;
  frame: number;
  total: number;
  segments: Segment[];
  current: number;
  history: ReturnType<typeof editCuts>;
  edit: Dispatch<Parameters<typeof editCuts>[1]>;
  seek: (frame: number) => void;
  time: (frame: number) => number;
  onBusy: (busy: boolean) => void;
  folderName?: string;
  folder: () => Promise<FileSystemDirectoryHandle | null>;
  notify: (message: string) => void;
}

export function CutPanel({ file, frame, total, segments, current, history, edit, seek, time, folder, folderName, notify, onBusy }: Props) {
  const t = useT();
  const [separate, setSeparate] = useState(true);
  const [progress, setProgress] = useState<number | null>(null);
  const job = useRef<AbortController | null>(null);
  const activeRow = useRef<HTMLDivElement>(null);
  const busy = progress !== null;
  const direct = canPickVideoFolder();
  const { selection } = history;
  const duration = segments.reduce((sum, s) => sum + time(s.end) - time(s.start), 0);
  const locked = busy || !!history.preview;
  const canMark = !!file && !locked && frame >= 0 && frame < total;
  // O in a gap can move the preceding out point forward. I starts a new clip there.
  const outIndex = current >= 0 ? current : segments.findLastIndex(s => s.start < frame);
  const canMarkOut = canMark && outIndex >= 0 && frame > segments[outIndex].start;
  const canSplit = canMarkOut && current >= 0;
  function markIn() {
    if (canMark) edit({ type: 'in', frame, total });
  }
  function markOut() {
    if (canMarkOut) edit({ type: 'trim', index: outIndex, edge: 'end', frame, total });
  }
  function split() {
    if (!canSplit) return;
    seek(frame);
    edit({ type: 'split', frame, total });
  }

  useEffect(() => () => {
    job.current?.abort();
    job.current = null;
    onBusy(false);
  }, [onBusy]);
  useEffect(() => {
    const row = activeRow.current;
    const list = row?.parentElement;
    if (!row || !list || list.scrollHeight <= list.clientHeight) return;
    const y = row.offsetTop;
    if (y < list.scrollTop) list.scrollTop = y;
    else if (y + row.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = y + row.offsetHeight - list.clientHeight;
  }, [current]);

  useEffect(() => {
    if (!file || locked) return;
    function shortcut(e: KeyboardEvent) {
      if (e.repeat || !allowsVideoShortcut(e, true)) return;
      const key = e.key.toLowerCase();
      if (e.metaKey || e.ctrlKey) {
        if (key !== 'z' || !(e.shiftKey ? history.future : history.past).length) return;
        edit({ type: e.shiftKey ? 'redo' : 'undo' });
      } else if (key === 'i') markIn();
      else if (key === 'o') markOut();
      else if (key === 's') split();
      else if (e.key === 'Escape' && selection) edit({ type: 'select' });
      else if (e.key === 'Backspace' || e.key === 'Delete') {
        const indices = selection ?? new Set(current >= 0 ? [current] : []);
        if (!indices.size) return;
        edit({ type: 'delete', indices, total });
      }
      else return;
      e.preventDefault();
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  });

  async function exportClips() {
    if (!file || !segments.length || job.current) return;
    const controller = new AbortController();
    job.current = controller;
    const { signal } = controller;
    onBusy(true);
    setProgress(0);
    let saved = 0;
    try {
      const directory = direct ? await folder() : null;
      if (direct && !directory) return;
      signal.throwIfAborted();
      const { renderCuts } = await import('@/lib/video-tools/export-cuts');
      const individual = !!directory && separate && segments.length > 1;
      const ranges = keptRanges(segments, individual).map(s => ({ start: time(s.start), end: time(s.end) }));
      const batches = individual ? ranges.map(range => [range]) : [ranges];
      let name = '';
      for (const [index, batch] of batches.entries()) {
        const base = file.name.replace(/\.[^.]+$/, '') + '-cut' + (individual ? '-' + String(index + 1).padStart(2, '0') : '');
        const result = await renderCuts(file, batch, fraction => {
          if (!signal.aborted) setProgress(p => Math.max(p ?? 0, Math.floor(100 * (index + fraction) / batches.length)));
        }, signal);
        signal.throwIfAborted();
        if (!directory) { downloadBlob(base + '.mp4', result); return; }
        name = await saveCut(directory, file, base, result, signal);
        saved++;
      }
      notify(saved === 1 ? t(`已保存到 ${directory!.name}/${name}`, `Saved to ${directory!.name}/${name}`)
        : t(`已将 ${saved} 段保存到 ${directory!.name}`, `Saved ${saved} clips to ${directory!.name}`));
    } catch (error) {
      if (!signal.aborted && !(error instanceof DOMException && error.name === 'AbortError')) {
        console.warn('[Cut]', error);
        notify(error instanceof VideoTimingError ? error.message : userErrorMessage(error, {
          zh: '导出失败，请检查文件夹权限和浏览器的编码支持。', en: 'Export failed. Check folder access and browser codec support.',
        }));
      }
    } finally {
      if (job.current === controller) {
        job.current = null;
        onBusy(false);
        setProgress(null);
      }
    }
  }

  return <aside className="fc-cut-panel fc-panel" data-site-surface="panel">
    <div className="fc-cut-actions">
      <button type="button" className="fc-cut-btn btn-secondary" disabled={!canMark} onClick={markIn} aria-keyshortcuts="I">
        {t('起点', 'In')}<kbd>I</kbd>
      </button>
      <button type="button" className="fc-cut-btn btn-secondary" disabled={!canMarkOut} onClick={markOut} aria-keyshortcuts="O">
        {t('终点', 'Out')}<kbd>O</kbd>
      </button>
      <button type="button" className="fc-cut-btn btn-secondary" disabled={!canSplit} onClick={split} aria-keyshortcuts="S">
        {t('分割', 'Split')}<kbd>S</kbd>
      </button>
      {(['undo', 'redo'] as const).map(type => {
        const undo = type === 'undo';
        const Icon = undo ? Undo2 : Redo2;
        const label = undo ? t('撤销', 'Undo') : t('重做', 'Redo');
        return <Tooltip key={type} content={label}>{tip => <button type="button" {...tip} className="fc-cut-btn fc-cut-icon-btn" aria-label={label}
          disabled={locked || !(undo ? history.past : history.future).length}
          onClick={() => edit({ type })}><Icon size={17} aria-hidden /></button>}</Tooltip>;
      })}
    </div>
    <div className="fc-cut-list">
      {segments.map(({ start, end }, i) => (
        <div className="fc-cut-row" key={i} ref={current === i ? activeRow : null}
          data-current={selection ? selection.has(i) : current === i}>
          <button type="button" className="fc-cut-btn fc-cut-jump" onClick={() => seek(start)} aria-current={i === current}>
            <b>{i + 1}</b>
            <span>{timecode(time(start))} – {timecode(time(end))}</span>
          </button>
          <button type="button" className="fc-cut-btn fc-cut-delete" disabled={locked} onClick={() => edit({ type: 'delete', indices: new Set([i]), total })}
            aria-label={t(`删除第 ${i + 1} 段`, `Delete clip ${i + 1}`)}>
            {t('删除', 'Delete')}
          </button>
        </div>
      ))}
      {selection?.size ? <p role="status">{t(`已选 ${selection.size} 段，按 Delete 删除，按 Esc 取消选择。`,
        `${selection.size} selected. Press Delete to remove or Esc to deselect.`)}</p> :
        segments.length < 2 && <p>{t('按 I 定起点，按 O 定终点。在灰色区域按 I 新建下一段。拖动两端微调，框选后按 Delete 删除。',
          'Press I to start a clip and O to end it. Press I in a gray area to start another clip. Drag edges to trim, or drag across clips and press Delete.')}</p>}
    </div>
    {file && <div className="fc-cut-footer">
      <div>
        {direct && segments.length > 1 ? <select className="fc-cut-select" disabled={busy} aria-label={t('导出方式', 'Export mode')}
          value={separate ? 'separate' : 'join'} onChange={e => setSeparate(e.target.value === 'separate')}>
          <option value="join">{t('合并导出', 'Join clips')}</option>
          <option value="separate">{t('分别导出', 'Separate files')}</option>
        </select> : <span>{t('保留时长', 'Kept duration')}</span>}
        <strong>{timecode(duration)}</strong>
      </div>
      {busy ? <button type="button" className="fc-cut-btn fc-cut-export-btn btn-secondary" onClick={() => job.current?.abort()}>
        {t('取消导出', 'Cancel export')} {progress}%
      </button> : <button type="button" className="fc-cut-btn fc-cut-export-btn btn-primary" disabled={locked || !segments.length} onClick={exportClips}>
        {direct ? <FolderDown size={17} aria-hidden /> : <Download size={17} aria-hidden />}
        {direct ? t('导出到原文件夹', 'Export to source folder') : t('下载 MP4', 'Download MP4')}
      </button>}
      {direct && !folderName && hasVideoHandle(file) && <small>
        {t('首次可授权上层文件夹，之后自动定位子文件夹。', 'Choose a parent folder once to find videos in its subfolders automatically.')}
      </small>}
      {!direct && <small>{t('此浏览器无法直接写入原文件夹。', 'This browser cannot write to the source folder.')}</small>}
    </div>}
  </aside>;
}
