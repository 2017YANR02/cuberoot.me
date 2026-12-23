import { Download, FolderDown, Redo2, Scissors, Undo2 } from '@app-foundation/icons/lucide';
import { useEffect, useRef, useState, type Dispatch, type ReactNode } from 'react';
import { Tooltip } from '@/components/Tooltip';
import { useT } from '@/hooks/useT';
import { userErrorMessage } from '@/lib/user-error';
import { downloadBlob } from '@/lib/scramble-dist/download';
import { VideoTimingError } from '@/lib/video-tools/export-timing';
import { canPickVideoFolder, hasVideoHandle, saveCut } from './cut-files';
import { keptRanges, type Segment, type editCuts } from './cut-project';
import './cut.css';

export function CutStrip({ segments, total, current, children }: {
  segments: Segment[]; total: number; current: number; children: ReactNode;
}) {
  return <div className="fc-cut-strip" aria-hidden>
    {children}
    {segments.map(({ start, end, removed }, i) => (
      <span key={start} data-removed={removed} data-current={start === current}
        style={{ left: start / total * 100 + '%', width: (end - start) / total * 100 + '%' }}>
        <b>{i + 1}</b>
      </span>
    ))}
  </div>;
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
  folderName?: string;
  folder: () => Promise<FileSystemDirectoryHandle | null>;
  notify: (message: string) => void;
}

export function CutPanel({ file, frame, total, segments, current, history, edit, seek, time, folder, folderName, notify }: Props) {
  const t = useT();
  const [separate, setSeparate] = useState(true);
  const [progress, setProgress] = useState<number | null>(null);
  const job = useRef<AbortController | null>(null);
  const activeRow = useRef<HTMLDivElement>(null);
  const busy = progress !== null;
  const direct = canPickVideoFolder();
  const kept = segments.filter(s => !s.removed);
  const duration = kept.reduce((sum, s) => sum + time(s.end) - time(s.start), 0);
  const canSplit = !!file && !busy && frame > current && frame < total;
  function split() {
    if (!canSplit) return;
    seek(frame);
    edit({ type: 'split', frame, total });
  }

  useEffect(() => () => job.current?.abort(), []);
  useEffect(() => {
    const row = activeRow.current;
    const list = row?.parentElement;
    if (!row || !list || list.scrollHeight <= list.clientHeight) return;
    const y = row.offsetTop;
    if (y < list.scrollTop) list.scrollTop = y;
    else if (y + row.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = y + row.offsetHeight - list.clientHeight;
  }, [current]);

  useEffect(() => {
    if (!file || busy) return;
    function shortcut(e: KeyboardEvent) {
      if (e.defaultPrevented || e.isComposing || e.altKey || e.repeat) return;
      if (e.target instanceof Element && e.target.closest('select, textarea, input:not([type=range]), [contenteditable], [role=dialog]')) return;
      if (e.metaKey || e.ctrlKey) {
        if (e.key.toLowerCase() !== 'z') return;
        edit({ type: e.shiftKey ? 'redo' : 'undo' });
      } else if (e.key.toLowerCase() === 's') split();
      else if (e.key === 'Backspace' || e.key === 'Delete') edit({ type: 'toggle', start: current });
      else return;
      e.preventDefault();
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  });

  async function exportClips() {
    if (!file || !kept.length || job.current) return;
    const controller = new AbortController();
    job.current = controller;
    const { signal } = controller;
    setProgress(0);
    let saved = 0;
    try {
      const directory = direct ? await folder() : null;
      if (direct && !directory) return;
      signal.throwIfAborted();
      const { renderCuts } = await import('@/lib/video-tools/export-cuts');
      const individual = !!directory && separate && kept.length > 1;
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
      job.current = null;
      setProgress(null);
    }
  }

  return <aside className="fc-cut-panel fc-panel" data-site-surface="panel">
    <div className="fc-cut-actions">
      <button type="button" className="fc-cut-btn btn-secondary" disabled={!canSplit} onClick={split} aria-keyshortcuts="S">
        <Scissors size={16} aria-hidden />{t('分割', 'Split')}<kbd>S</kbd>
      </button>
      {(['undo', 'redo'] as const).map(type => {
        const undo = type === 'undo';
        const Icon = undo ? Undo2 : Redo2;
        const label = undo ? t('撤销', 'Undo') : t('重做', 'Redo');
        return <Tooltip key={type} content={label}>{tip => <button type="button" {...tip} className="fc-cut-btn fc-cut-icon-btn" aria-label={label}
          disabled={busy || !(undo ? history.past : history.future).length}
          onClick={() => edit({ type })}><Icon size={17} aria-hidden /></button>}</Tooltip>;
      })}
    </div>
    <div className="fc-cut-list">
      {segments.map(({ start, end, removed }, i) => (
        <div className="fc-cut-row" key={start} ref={current === start ? activeRow : null}
          data-current={current === start} data-removed={removed}>
          <button type="button" className="fc-cut-btn fc-cut-jump" onClick={() => seek(start)} aria-current={start === current}>
            <b>{i + 1}</b>
            <span>{timecode(time(start))} – {timecode(time(end))}</span>
          </button>
          <button type="button" className="fc-cut-btn fc-cut-toggle" disabled={busy} onClick={() => edit({ type: 'toggle', start })}
            aria-label={removed ? t(`恢复第 ${i + 1} 段`, `Restore clip ${i + 1}`) : t(`裁掉第 ${i + 1} 段`, `Remove clip ${i + 1}`)}>
            {removed ? t('恢复', 'Restore') : t('裁掉', 'Remove')}
          </button>
        </div>
      ))}
      {segments.length < 2 && <p>{t('拖动播放头，按 S 分割，再裁掉不需要的片段。', 'Move the playhead, press S to split, then remove unwanted clips.')}</p>}
    </div>
    {file && <div className="fc-cut-footer">
      <div>
        {direct && kept.length > 1 ? <select className="fc-cut-select" disabled={busy} aria-label={t('导出方式', 'Export mode')}
          value={separate ? 'separate' : 'join'} onChange={e => setSeparate(e.target.value === 'separate')}>
          <option value="join">{t('合并导出', 'Join clips')}</option>
          <option value="separate">{t('分别导出', 'Separate files')}</option>
        </select> : <span>{t('保留时长', 'Kept duration')}</span>}
        <strong>{timecode(duration)}</strong>
      </div>
      {busy ? <button type="button" className="fc-cut-btn fc-cut-export-btn btn-secondary" onClick={() => job.current?.abort()}>
        {t('取消导出', 'Cancel export')} {progress}%
      </button> : <button type="button" className="fc-cut-btn fc-cut-export-btn btn-primary" disabled={!kept.length} onClick={exportClips}>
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
