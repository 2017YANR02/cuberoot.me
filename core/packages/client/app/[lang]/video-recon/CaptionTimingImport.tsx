import { useLayoutEffect, useRef, useState } from 'react';
import MoreToggle from '@/components/MoreToggle';
import { useT } from '@/hooks/useT';
import { pasteBoundaries, readCaptionSegments, validCaptionTiming, type CaptionCue } from '@/lib/video-tools/recon-captions';

export function CaptionTimingImport({ file, rows, duration, disabled, applied, onChange }: {
  file: File;
  rows: CaptionCue[];
  duration: number;
  disabled: boolean;
  applied: boolean;
  onChange: (cues?: CaptionCue[]) => void;
}) {
  const t = useT();
  const input = useRef<HTMLInputElement>(null);
  const request = useRef(0);
  const [times, setTimes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  useLayoutEffect(() => {
    setLoading(false);
    setError('');
    return () => { request.current++; };
  }, [file, rows, duration, disabled]);

  async function apply(source?: File) {
    const id = ++request.current;
    setError('');
    setLoading(true);
    try {
      const cues = source
        ? await readCaptionSegments(source, rows.map(row => row.text), duration)
        : pasteBoundaries(times, rows, duration);
      if (id !== request.current) return;
      if (!validCaptionTiming(cues, duration)) throw Error('bounds');
      onChange(cues);
      if (source) setTimes('');
    } catch (cause) {
      if (id !== request.current) return;
      setError(cause instanceof Error && cause.message === 'count'
        ? t(`需要 ${rows.length} 个区间，每行解法对应一个区间。`, `Expected ${rows.length} segments, one per solution line.`)
        : t('请检查时间格式。区间需按顺序排列，不能重叠或超出视频。', 'Check the format. Segments must be in order, within the video and not overlap.'));
    } finally {
      if (id === request.current) setLoading(false);
    }
  }

  return <details className="caption-time-import">
    <MoreToggle as="summary">{applied ? t('已导入字幕时间', 'Caption timing imported') : t('导入字幕时间', 'Import caption timing')}</MoreToggle>
    <p className="submit-hint">{t(`按原片时间为 ${rows.length} 行解法分别设置起止时间，可留空档。也可粘贴 ${rows.length + 1} 个连续分界点。`,
      `Enter one start and end pair per line for ${rows.length} captions. Gaps are allowed. Or paste ${rows.length + 1} consecutive boundaries. Use source video times.`)}</p>
    <input type="file" ref={input} disabled={disabled || loading} accept=".llc,.json,.json5,.csv" hidden onChange={e => {
      const picked = e.currentTarget.files?.[0];
      e.currentTarget.value = '';
      if (picked) void apply(picked);
    }} />
    <button type="button" className="btn-secondary" disabled={disabled || loading} onClick={() => input.current?.click()}>
      {t('选择 LosslessCut 或 CSV 文件', 'Choose a LosslessCut or CSV file')}
    </button>
    <textarea className="recon-caption-text" dir="ltr" rows={3} aria-label={t('粘贴时间码', 'Paste timecodes')}
      value={times} placeholder={rows.length === 1 ? '00:01.20 00:03.45' : '00:01.20 00:03.45\n00:04.00 00:06.50'}
      disabled={disabled || loading} onChange={e => { setTimes(e.target.value); setError(''); }} />
    <div className="recon-caption-actions">
      <button type="button" className="btn-primary" disabled={disabled || loading || !times.trim()} onClick={() => void apply()}>
        {t('应用时间码', 'Apply timecodes')}
      </button>
      {applied && <button type="button" className="btn-secondary" disabled={disabled || loading} onClick={() => { onChange(); setError(''); }}>
        {t('撤销导入', 'Undo import')}
      </button>}
    </div>
    {error && <p role="alert" className="submit-hint submit-hint-warn">{error}</p>}
  </details>;
}
