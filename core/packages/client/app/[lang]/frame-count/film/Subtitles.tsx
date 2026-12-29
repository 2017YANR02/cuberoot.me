import { useEffect, useState } from 'react';
import { getReconScramble } from '@cuberoot/shared/recon-completion';
import { toWcaEventId } from '@/lib/wca-events';
import { matchRoundType } from '@/lib/wca-results-api';
import type { ManualInput } from '@/lib/video-tools/round/manual';
import MoreToggle from '@/components/MoreToggle';
import { useT } from '@/hooks/useT';
import { getRecon, listRecons } from '@/lib/recon-api';
import { buildReconAttemptMap, findReconForAttempt } from '@/lib/recon-attempt-lookup';
import { solutionCues, type CaptionCue } from '@/lib/video-tools/recon-captions';
import { bounds, type Project } from '@/lib/video-tools/round/project';

function timedLines(text: string, start: number, stop: number): CaptionCue[] {
  const lines = solutionCues(text, start);
  if (!lines.length) return [];
  if (lines.every(c => c.end > c.start && c.end <= stop + .01)) return lines;
  return lines.map(({ text }, i) => ({
    text, start: start + (stop - start) * i / lines.length, end: start + (stop - start) * (i + 1) / lines.length,
  }));
}

export function Subtitles({ project, index, apply, analyze, simulate }: {
  project: Project;
  index: number;
  apply: (cues?: CaptionCue[]) => void;
  simulate?: (input: ManualInput) => Promise<void>;
  analyze: (scramble: string) => void;
}) {
  const t = useT();
  const clip = project.clips[index];
  const { ready, start, stop, score } = bounds(clip, index === project.clips.length - 1);
  const [text, setText] = useState('');
  const [scramble, setScramble] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);
  const manual = clip.replay?.manual;
  const [offset, setOffset] = useState<number>();
  const [putdown, setPutdown] = useState<number>();
  const captionText = clip.captions?.map(c => c.text).join('\n');
  useEffect(() => {
    setText(captionText ?? clip.replay?.solution ?? '');
    setScramble(clip.replay?.scramble ?? '');
    setOffset(manual?.pickup ?? (clip.captions?.length ? clip.captions[0].start - start : undefined));
    setPutdown(manual?.putdown);
    setStatus('');
  }, [clip.captions, captionText, clip.replay?.solution, clip.replay?.scramble, manual?.pickup, manual?.putdown, start]);
  const solver = project.solver, row = project.result;
  const [request, setRequest] = useState(0);
  useEffect(() => {
    if (!request || !solver || !row) return;
    let active = true;
    setLoading(true);
    setStatus('');
    void (async () => {
      const records = await listRecons(solver.id);
      const attempt = row.attempt ?? index + 1;
      const hit = findReconForAttempt(buildReconAttemptMap(records), row.competition, project.event, row.round, attempt);
      if (!hit) throw new Error('Missing solve');
      const solve = await getRecon(hit.id);
      const solution = solve.solution || solve.recon;
      if (!solution || solve.recordType === 'timing' || solve.personId !== solver.id || solve.compWcaId !== row.competition
          || solve.solveNum !== attempt || solve.event && toWcaEventId(solve.event) !== project.event
          || solve.round && !matchRoundType(solve.round, row.round)) throw new Error('Mismatched solve');
      if (active) {
        setText(solution);
        setScramble(getReconScramble(solve));
        setOffset(solve.pickupTime ?? undefined);
        setPutdown(solve.putdownTime ?? undefined);
      }
    })().catch(() => {
      if (active) setStatus(t('未能读取这一把的复盘，可粘贴解法', 'Could not load this reconstruction. Paste your solution instead.'));
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [request, solver, row, index, project.event, t]);
  if (!ready || !score?.raw) return null;
  const cues = timedLines(text, start + (offset ?? 0), stop);
  return <details className="rf-subtitles">
    <MoreToggle as="summary">{'S' + (row?.attempt ?? index + 1)}　{manual ? t('已添加人工复盘', 'Manual replay added') : clip.captions?.length ? t('已添加复盘字幕', 'Reconstruction added') : t('复盘字幕与仿真复盘', 'Captions and simulated replay')}</MoreToggle>
    <div className="rf-row">
      {(project.event === '333' || project.event === '333oh') && <button className="rf-button rf-soft" onClick={() => analyze(scramble)}>{t('视频复盘', 'Analyze video')}</button>}
      {solver && row && <button className="rf-button" disabled={loading} onClick={() => setRequest(n => n + 1)}>{t('读取本站复盘', 'Load reconstruction')}</button>}
    </div>
    {!clip.replay?.captured && <small>{t('粘贴完整解法即可生成仿真复盘。打乱留空时，从解法反推起始状态。', 'Paste a full solution for a simulated replay. Leave the scramble blank to infer the starting state.')}</small>}
    <input className="rf-field" placeholder={t('打乱（可留空）', 'Scramble (optional)')} aria-label={t('打乱', 'Scramble')} value={scramble} disabled={loading} onChange={e => { setStatus(''); setScramble(e.target.value); }} />
    <textarea className="rf-text" rows={4} aria-label={t('解法', 'Solution')} value={text} placeholder={t('也可粘贴解法，每行一个阶段', 'Or paste your solution, one stage per line')}
      disabled={loading} onChange={e => { setStatus(''); setText(e.target.value); }} />
    {text && <small>{t('行末可写阶段用时，如 // F2L (0.62)。仿真时会自动对齐实拍。', 'End lines with stage times, e.g. // F2L (0.62). Replay aligns turns to the recording automatically.')}</small>}
    {status && <small role="status">{status}</small>}
    <div className="rf-row">
      {(clip.captions || manual) && <button className="rf-button rf-delete" onClick={() => apply()}>{manual ? t('移除复盘', 'Remove replay') : t('移除字幕', 'Remove captions')}</button>}
      {simulate && (!clip.replay?.captured || text !== captionText) && <button className="rf-button rf-soft"
        disabled={!cues.length || loading} onClick={async () => {
          setStatus('');
          try {
            await simulate({ event: project.event, solution: text, scramble, pickupTime: offset, putdownTime: putdown });
          } catch {
            setStatus(t('无法生成仿真，请核对项目、打乱和完整解法。', 'Check the event, scramble and full solution before generating a replay.'));
          }
        }}>{manual ? t('更新仿真复盘', 'Update replay') : t('生成仿真复盘', 'Generate simulated replay')}</button>}
      <button disabled={!cues.length || loading} className="rf-button rf-soft" onClick={() => {
        const previous = clip.captions;
        if (clip.replay?.captured && previous?.map(c => c.text).join('\n') === text) return;
        // Reloading the same notation may change pickup or segment times.
        // Leave measured turn marks intact for a genuinely unchanged cue.
        if (previous?.length === cues.length && cues.every(({ text, start, end }, i) =>
          text === previous[i].text && start === previous[i].start && end === previous[i].end)) return;
        apply(cues);
      }}>{t('应用字幕', 'Apply captions')}</button>
    </div>
  </details>;
}
