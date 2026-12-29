import { useRef, useState, type Dispatch, type SetStateAction } from 'react';
import BoolToggle from '@/components/BoolToggle';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { useT } from '@/hooks/useT';
import type { MovieLabel, MovieLabels, paintMovieLabels } from '@/lib/video-tools/movie-labels';

const result = { x: .84, y: .22, size: 6, text: '' };
const timer = { x: .84, y: .09, size: 8, text: '' };
export function initialMovieLabels({ startMs, elapsedMs }: Pick<MovieLabels, 'startMs' | 'elapsedMs'>): MovieLabels {
  return { startMs, elapsedMs, timer, watermark: true, title: { x: .5, y: .39, size: 5, text: '' } };
}

type Props = { labels: MovieLabels; update: Dispatch<SetStateAction<MovieLabels>> };
type Key = 'title' | 'timer' | 'result';

export function MovieHandles({ boxes, update }: Pick<Props, 'update'> & { boxes: ReturnType<typeof paintMovieLabels> }) {
  const t = useT();
  const grip = useRef<{ x: number; y: number } | null>(null);
  const names = { title: t('移动文字', 'Move text'), result: t('移动成绩', 'Move result'), timer: t('移动计时', 'Move timer') };
  function move(key: Key, x: number, y: number) {
    update(prev => ({ ...prev, [key]: { ...prev[key], moved: true, x: Math.max(0, Math.min(1, x)), y: Math.max(0, Math.min(1, y)) } }));
  }
  return boxes.map(box => <button type="button" key={box.key} className="recon-caption-text-handle"
    aria-label={names[box.key]} style={{ left: box.x * 100 + '%', top: box.y * 100 + '%',
      width: box.width * 100 + '%', height: box.height * 100 + '%' }}
    onPointerDown={e => {
      if (!e.isPrimary || e.button !== 0) return;
      const rect = e.currentTarget.parentElement!.getBoundingClientRect();
      grip.current = { x: e.clientX - box.x * rect.width, y: e.clientY - box.y * rect.height };
      e.currentTarget.setPointerCapture(e.pointerId);
    }}
    onPointerMove={e => {
      if (!grip.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
      const rect = e.currentTarget.parentElement!.getBoundingClientRect();
      move(box.key, (e.clientX - grip.current.x) / rect.width, (e.clientY - grip.current.y) / rect.height);
    }}
    onLostPointerCapture={() => { grip.current = null; }}
    onKeyDown={e => {
      if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      move(box.key, box.x + (e.key === 'ArrowLeft' ? -.01 : e.key === 'ArrowRight' ? .01 : 0),
        box.y + (e.key === 'ArrowUp' ? -.01 : e.key === 'ArrowDown' ? .01 : 0));
    }} />);
}

export function MovieControls({ labels, update, cube, setCube, subtitles, setSubtitles, scale, setScale, canAnimate, timed }: Props & {
  cube: boolean; setCube(value: boolean): void; subtitles: boolean; setSubtitles(value: boolean): void;
  scale: number; setScale(value: number): void; canAnimate: boolean; timed: boolean;
}) {
  const t = useT();
  const [template, setTemplate] = useState<'simple' | 'classic' | 'race'>('classic');
  function change(key: Key, patch: Partial<MovieLabel>) {
    update(prev => ({ ...prev, [key]: { ...prev[key], ...patch } }));
  }
  function size(key: Key, label: string) {
    return labels[key] && <input type="range" min={3} max={14} value={labels[key].size} aria-label={label}
      onChange={e => change(key, { size: e.target.valueAsNumber })} />;
  }
  return <>
    <LiquidGlassChips items={['simple', 'classic', 'race']} value={template} ariaLabel={t('模板', 'Template')}
      getLabel={key => key === 'simple' ? t('简洁', 'Simple') : key === 'classic' ? t('经典复盘', 'Classic') : t('竞速', 'Race')}
      onChange={key => {
        setTemplate(key);
        setCube(key === 'classic' && canAnimate);
        setSubtitles(true);
        update(prev => ({ ...prev, result: undefined,
          timer: key === 'simple' ? undefined : prev.timer ?? timer }));
      }} />
    <div className="recon-movie-setting"><BoolToggle label={t('跟随解法', 'Follow moves')} value={subtitles} onChange={setSubtitles} /></div>
    <div className="recon-movie-setting"><BoolToggle label={t('魔方动画', 'Cube animation')} value={cube} disabled={!canAnimate} onChange={setCube} />
      {cube && <input type="range" min={.4} max={2.2} step={.05} value={scale} aria-label={t('魔方大小', 'Cube size')}
        onChange={e => setScale(e.target.valueAsNumber)} />}</div>
    <div className="recon-movie-setting"><BoolToggle label={t('实时计时', 'Live timer')} value={!!labels.timer}
      onChange={show => update(prev => ({ ...prev, timer: show ? timer : undefined }))} />
      {size('timer', t('计时字号', 'Timer size'))}</div>
    <div className="recon-movie-setting"><BoolToggle label={t('固定成绩', 'Final time')} value={!!labels.result}
      onChange={show => update(prev => ({ ...prev, result: show ? result : undefined }))} />
      {size('result', t('成绩字号', 'Result size'))}</div>
    <div className="recon-movie-setting"><BoolToggle label={t('署名水印', 'Watermark')} value={labels.watermark}
      onChange={watermark => update(prev => ({ ...prev, watermark }))} /></div>
    <input type="text" value={labels.title.text} maxLength={80} aria-label={t('自定义文字', 'Custom text')}
      placeholder={t('添加文字或署名', 'Add text or a credit')} onChange={e => change('title', { text: e.target.value })} />
    {labels.title.text && size('title', t('文字大小', 'Text size'))}
    <small>{timed ? t('拖动画面上的内容调整位置，点解法可改字幕样式。', 'Drag to reposition. Select the moves to style captions.')
      : t('部分转动缺少时间，只高亮已知转动，魔方动画不可用。', 'Some move timings are missing. Only timed moves highlight. Cube animation is unavailable.')}</small>
  </>;
}
