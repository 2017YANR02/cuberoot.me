'use client';

import { useEffect, useRef, useState } from 'react';
import BoolToggle from '@/components/BoolToggle';
import SettingsDialog from '@/components/SettingsDialog';
import { VideoCropSelection } from '@/components/VideoCropSelection';
import { VideoTrimTimeline } from '@/components/VideoTrimTimeline';
import { useT } from '@/hooks/useT';
import { timecode, trimRange, type SolveRange } from '@/lib/video-recon/engine/solve-range';
import { cropPixels, type PixelCrop } from '@/lib/video-recon/engine/source-crop';
import {
  isIdentityVideoTransform,
  transformVideoDimensions,
  videoImageTransformCss,
  type VideoImageTransform,
} from '@cuberoot/timer-ui/video/image-tools';

export interface ReconExportSelection { range: SolveRange; crop?: PixelCrop; captions?: boolean }

export function ReconExportEditor({ file, duration, initial, editing, fps, thumbnails, transform, onClose, onExport }: {
  editing?: boolean; file: File; duration: number; initial: ReconExportSelection; fps: number; thumbnails?: string[];
  transform?: VideoImageTransform;
  onClose: () => void; onExport: (selection: ReconExportSelection) => void;
}) {
  const t = useT();
  const video = useRef<HTMLVideoElement>(null);
  const [range, setRange] = useState(initial.range);
  const [crop, setCrop] = useState(initial.crop);
  const [captions, setCaptions] = useState(true);
  const [selecting, setSelecting] = useState(false);
  const [position, setPosition] = useState(range.start);
  const [rawSize, setRawSize] = useState({ width: 0, height: 0 });
  const size = transformVideoDimensions(rawSize.width, rawSize.height, transform);
  const transformed = !isIdentityVideoTransform(transform);
  const quarter = Boolean(transform && transform.rotation % 180 !== 0);
  const rawAspect = rawSize.width > 0 && rawSize.height > 0 ? rawSize.width / rawSize.height : 1;
  const displayAspect = size.width > 0 && size.height > 0 ? size.width / size.height : undefined;
  useEffect(() => {
    const url = URL.createObjectURL(file);
    if (video.current) video.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  useEffect(() => {
    // Both dialogs listen for Escape. Dismiss only the innermost editing step.
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (selecting) setSelecting(false);
      else onClose();
    }
    window.addEventListener('keydown', escape, true);
    return () => window.removeEventListener('keydown', escape, true);
  }, [onClose, selecting]);
  function seek(value: number) {
    setPosition(value);
    if (video.current?.readyState) video.current.currentTime = value;
  }
  function trim(edge: 'start' | 'end', value: number) {
    const next = trimRange(range, edge, value, duration, fps);
    setRange(next);
    seek(next[edge]);
  }
  const labels = { start: t('片段起点', 'Trim start'), end: t('片段终点', 'Trim end'), seek: t('视频进度', 'Video position') };
  const transformCss = transformed ? videoImageTransformCss(transform!) : undefined;
  return <SettingsDialog label={editing ? t('截取片段与裁切画面', 'Trim and crop') : t('自定义导出', 'Custom export')} heading onClose={onClose}>
    <div className="recon-caption-editor" style={{ display: 'grid', gap: '1rem' }}>
      <div style={{
        position: 'relative', overflow: 'hidden', justifySelf: 'center', maxWidth: '100%',
        ...(transformed && displayAspect ? { width: `min(100%, calc(40dvh * ${displayAspect}))`, aspectRatio: `${displayAspect}` } : {}),
      }}>
        <video ref={video} muted playsInline preload="auto" style={transformed ? (quarter ? {
          position: 'absolute', left: '50%', top: '50%',
          width: `${rawAspect * 100}%`, height: `${100 / rawAspect}%`,
          maxWidth: 'none', maxHeight: 'none', objectFit: 'contain',
          transform: `translate(-50%, -50%) ${transformCss}`,
        } : {
          display: 'block', width: '100%', height: '100%', maxHeight: '40dvh', objectFit: 'contain',
          transform: transformCss,
        }) : { display: 'block', maxWidth: '100%', maxHeight: '40dvh' }}
          onLoadedMetadata={({ currentTarget }) => {
            setRawSize({ width: currentTarget.videoWidth, height: currentTarget.videoHeight });
            currentTarget.currentTime = position;
          }} />
        {crop && size.width > 0 && !selecting && <div className="video-crop-selection" style={{
          left: crop.x / size.width * 100 + '%', top: crop.y / size.height * 100 + '%',
          width: crop.width / size.width * 100 + '%', height: crop.height / size.height * 100 + '%',
        }} />}
        {selecting && <VideoCropSelection onCancel={() => setSelecting(false)} onSelect={bounds => {
          setCrop(cropPixels({ x: bounds.left, y: bounds.top, width: bounds.right - bounds.left,
            height: bounds.bottom - bounds.top }, size.width, size.height));
          setSelecting(false);
        }} />}
      </div>
      <div className="recon-caption-actions">
        <button type="button" className="btn-secondary" disabled={!size.width} onClick={() => setSelecting(!selecting)}>
          {selecting ? t('取消框选', 'Cancel selection') : t('裁切画面', 'Crop')}</button>
        <button type="button" className="btn-secondary" disabled={!crop && !selecting}
          onClick={() => { setSelecting(false); setCrop(undefined); }}>{t('完整画面', 'Full frame')}</button>
      </div>
      <VideoTrimTimeline total={duration} start={range.start} end={range.end} position={position} timeLabel={timecode(position)}
        step={1 / fps} labels={labels} onSeek={seek} onTrim={(edge, value) => trim(edge === 'left' ? 'start' : 'end', value)}
        thumbnails={thumbnails?.map((src, i) => <div className="video-timeline-thumb" key={i}>
          {/* eslint-disable-next-line @next/next/no-img-element -- Local video thumbnails. */}
          <img src={src} alt="" draggable={false} />
        </div>)} />
      <div className="recon-caption-actions">
        {(['start', 'end'] as const).map(edge => <label key={edge} className="video-recon-inline-label">
          {edge === 'start' ? t('开始（秒）', 'Start (s)') : t('结束（秒）', 'End (s)')}
          <input type="number" key={range[edge]} defaultValue={Number(range[edge].toFixed(3))} min={0} max={duration} step="any"
            onBlur={e => { if (e.currentTarget.value && Number(e.currentTarget.value) !== Number(range[edge].toFixed(3))) trim(edge, e.currentTarget.valueAsNumber); }}
            onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
        </label>)}
        <button type="button" className="btn-secondary" onClick={() => setRange({ start: 0, end: duration })}>
          {t('完整时长', 'Full duration')}</button>
      </div>
      {!editing && <BoolToggle label={t('嵌入复盘字幕和动画', 'Include reconstruction overlays')} value={captions} onChange={setCaptions} />}
      <button type="button" className="btn-primary" disabled={selecting} onClick={() => onExport({ range, crop, captions })}>
        {editing ? t('应用', 'Apply') : t('导出', 'Export')}</button>
    </div>
  </SettingsDialog>;
}
