import { useEffect, useState } from 'react';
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

export function Subtitles({ project, index, apply, analyze }: {
  project: Project;
  index: number;
  apply: (cues?: CaptionCue[]) => void;
  analyze: (scramble: string) => void;
}) {
  const t = useT();
  const clip = project.clips[index];
  const { ready, start, stop, score } = bounds(clip, index === project.clips.length - 1);
  const [text, setText] = useState('');
  const [scramble, setScramble] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    setText(clip.captions?.map(c => c.text).join('\n') ?? '');
    setOffset(clip.captions?.length ? clip.captions[0].start - start : 0);
  }, [clip.captions, start]);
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
      const hit = findReconForAttempt(buildReconAttemptMap(records), row.competition, '333', row.round, attempt);
      if (!hit) throw new Error('Missing solve');
      const solve = await getRecon(hit.id);
      if (!solve.solution || solve.personId !== solver.id || solve.compWcaId !== row.competition || solve.solveNum !== attempt) throw new Error('Mismatched solve');
      if (active) {
        setText(solve.solution);
        setScramble(solve.wcaScramble?.trim() || solve.optimalScramble?.trim() || solve.scramble || '');
        setOffset(solve.pickupTime ?? 0);
      }
    })().catch(() => {
      if (active) setStatus(t('未能读取这一把的复盘，可直接识别或粘贴解法', 'Could not load this reconstruction. Analyze the clip or paste moves.'));
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [request, solver, row, index, t]);
  if (!ready || !score?.raw) return null;
  const cues = timedLines(text, start + offset, stop);
  return <details className="rf-subtitles">
    <MoreToggle as="summary">{'S' + (row?.attempt ?? index + 1)}　{clip.captions?.length ? t('已添加复盘字幕', 'Reconstruction added') : t('复盘字幕与仿真复盘', 'Captions and simulated replay')}</MoreToggle>
    <div className="rf-row">
      <button className="rf-button rf-soft" onClick={() => analyze(scramble)}>{t('视频复盘', 'Analyze video')}</button>
      {solver && row && <button className="rf-button" disabled={loading} onClick={() => setRequest(n => n + 1)}>{t('读取本站复盘', 'Load reconstruction')}</button>}
    </div>
    {!clip.replay?.captured && <small>{t('通过视频复盘识别转动后，可开启仿真复盘。', 'Analyze the video to enable simulated replay with measured turns.')}</small>}
    <input className="rf-field" placeholder={t('打乱（可留空）', 'Scramble (optional)')} aria-label={t('打乱', 'Scramble')} value={scramble} onChange={e => setScramble(e.target.value)} />
    <textarea className="rf-text" rows={4} aria-label={t('解法', 'Solution')} value={text} placeholder={t('也可粘贴解法，每行一个阶段', 'Or paste your solution, one stage per line')}
      onChange={e => setText(e.target.value)} />
    {text && <small>{t('行末可写阶段用时，如 // F2L (0.62)。缺少用时则均分。', 'End lines with stage times, e.g. // F2L (0.62). Otherwise lines share time equally.')}</small>}
    {status && <small role="status">{status}</small>}
    <div className="rf-row">
      {clip.captions && <button className="rf-button rf-delete" onClick={() => apply()}>{t('移除字幕', 'Remove captions')}</button>}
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
