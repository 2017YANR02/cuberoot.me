'use client';

import { useState } from 'react';
import { Check, Download, ExternalLink, Play, TriangleAlert, X } from '@app-foundation/icons/lucide';
import type { ReconSolve } from '@cuberoot/shared/types';
import { toLocalIsoDateTime } from '@cuberoot/shared/iso-date';
import { hasVideoDifference, videoScramble, type VideoRun, type VideoRunIssue } from '@cuberoot/shared/recon-video-run';
import SettingsDialog from '@/components/SettingsDialog';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { timecode } from '@/lib/video-recon/engine/solve-range';
import { formatReconSingle } from '@/lib/recon-utils';
import { downloadBlob } from '@/lib/scramble-dist/download';

function sourceLink(solve: ReconSolve, seconds?: number) {
  const lines = (solve.videoUrl || '').split(/\s+/);
  const href = lines.find(v => /^https?:\/\/(?:www\.)?(?:youtube\.com|youtu\.be)\//i.test(v)) ??
    lines.find(v => /^https?:\/\//i.test(v));
  if (!href) return;
  try {
    const url = new URL(href);
    if (seconds !== undefined && /(^|\.)(youtube\.com|youtu\.be|bilibili\.com)$/.test(url.hostname))
      url.searchParams.set('t', String(Math.floor(seconds)));
    return url.href;
  } catch { return; }
}

function canTrackPreview(solve: ReconSolve, run: VideoRun) {
  return run.event === '4x4' && run.reconId === solve.id && run.mode === 'given';
}

function timeRange(start: number, end?: number) {
  if (end == null || end <= start) return start.toFixed(3);
  return (Math.floor(start * 100) / 100).toFixed(2) + '–' + (Math.ceil(end * 100) / 100).toFixed(2);
}

function RunProblem({ issue }: { issue: VideoRunIssue }) {
  const t = useT();
  const stages = {
    input: t('检查输入', 'Input validation'), decoding: t('读取视频', 'Reading video'), tracking: t('跟踪魔方', 'Tracking'),
    searching: t('识别动作', 'Move recognition'), verifying: t('校验还原状态', 'Final verification'),
    comparison: t('对照人工复盘', 'Reference comparison'),
  };
  const messages: Record<string, string> = {
    'inferred-moves': t('推定动作，待核对', 'Inferred move, needs review'),
    'step-difference': t('与人工复盘的首次差异', 'First difference from the reference'),
    'reference-unavailable': t('未能解析人工复盘，暂时无法逐步对照', 'Could not parse the reference for comparison'),
    'no-consistent-path': t('候选动作无法连成完整解法', 'Could not connect the candidate moves'),
    'forward-action-extraction': t('正向跟踪未能识别动作', 'No moves in the forward pass'),
    'reverse-action-extraction': t('反向跟踪未能识别动作', 'No moves in the reverse pass'),
    'ambiguous-initial-state': t('起手朝向不确定', 'Ambiguous initial orientation'),
    'local-stop': t('资源保护暂停了识别', 'Local processing paused by the resource monitor'),
    'timeout': t('已达到单把识别时限', 'Recognition time limit reached for this solve'),
    'local-limit': t('本机资源不足或视频过大', 'Local resource or video size limit'),
    'local-engine': t('本机识别程序中断', 'Local recognition stopped'),
    'limit': t('视频超过识别上限', 'Video processing limit exceeded'),
    'invalid-scramble': t('打乱格式无法解析', 'Invalid scramble notation'),
    'insufficient': t('能看清魔方的画面不足', 'Too few usable frames'),
    'no-motion': t('未检测到魔方转动', 'No turns detected'),
    'no-opening': t('未能定位起手状态', 'Could not locate the starting position'),
    'path-fusion': t('正向和反向识别的状态无法衔接', 'Forward and reverse states do not meet'),
    'segment': t('只识别到部分动作', 'Only part of the solve was recognized'),
    'ambiguous': t('无法确定连续动作', 'Ambiguous turn sequence'),
    'no-puzzle': t('未定位到魔方', 'Puzzle not found'),
    'no-finish': t('无法确认片尾还原', 'Could not verify the solved ending'),
    'inconsistent': t('识别的动作和打乱不匹配', 'Moves do not match the scramble'),
    'decode': t('无法读取视频帧', 'Could not decode video frames'),
    'initial-timestamp': t('起始时间戳有偏移，读取视频时中断', 'Decoding stopped at an offset first timestamp'),
    'engine': t('识别程序未能启动', 'Could not start the recognition engine'),
  };
  const { step, through, frame, lastFrame, time, expected, actual, stickerErrors, gap } = issue;
  return <>
    {gap && <div className="recon-check-issue">
      <strong><TriangleAlert size={16} />{t(`第 ${gap.step} 步首次未对齐`, `First unaligned move at ${gap.step}`)}</strong>
      <div className="recon-check-location">
        <b>{t('人工复盘', 'Reference')} <code>{gap.expected}</code></b>
        <span>{t('选区帧', 'Clip frames')} {gap.frame}–{gap.lastFrame}</span>
        <span>{timeRange(gap.time, gap.endTime)} {t('秒', 's')}</span>
      </div>
      {gap.alternatives.length > 0 && <div className="recon-check-diff">
        <span>{t('按人工复盘朝向换算的候选', 'Candidates in the reference orientation')}</span>
        {gap.alternatives.map(a => <span key={a.frame + a.token}>
          {t(`帧 ${a.frame}`, `Frame ${a.frame}`)} <code>{a.token}</code>
        </span>)}
      </div>}
      <small>{t('这是候选轨迹最早无法对应人工复盘的区间，实际动作仍需看原片确认。',
        'This is the first interval without a matching candidate state. Check the video to confirm the move.')}</small>
    </div>}
    <div className="recon-check-issue">
      <strong><TriangleAlert size={16} />{messages[issue.code] ?? stages[issue.stage]}</strong>
      <div className="recon-check-location">
        {issue.code === 'path-fusion' && frame != null && <b>{t('最接近的拼接位置', 'Closest splice')}</b>}
        {step != null && <b>{through && through > step ? t(`第 ${step}–${through} 步`, `Moves ${step}–${through}`) :
          t(`第 ${step} 步`, `Move ${step}`)}</b>}
        {frame != null && <span>{issue.clipFrame ? t('选区帧', 'Clip frame') : t('原片帧', 'Video frame')} {frame}{lastFrame != null && lastFrame !== frame && '–' + lastFrame}</span>}
        {time != null && <span>{timeRange(time, issue.endTime)} {t('秒', 's')}</span>}
        {stickerErrors != null && <span>{t(`${stickerErrors} 张贴纸不一致`, `${stickerErrors} sticker mismatches`)}</span>}
      </div>
      {(issue.forward || issue.reverse) && <div className="recon-check-diff">
        {issue.forward && <span>{t('正向候选', 'Forward candidate')} <code>{issue.forward}</code></span>}
        {issue.reverse && <span>{t('反向候选', 'Reverse candidate')} <code>{issue.reverse}</code></span>}
      </div>}
      {(expected || actual) && <div className="recon-check-diff">
        {actual && <span>{t('识别', 'Detected')} <code>{actual}</code></span>}
        {expected && <span>{t('人工', 'Reference')} <code>{expected}</code></span>}
      </div>}
      {!gap && !step && (issue.code === 'path-fusion' || issue.code === 'no-consistent-path') &&
        <small>{t('本次没有可逐步核对的区间，无法确定最早在哪一步出现差异。',
          'This run has no aligned interval to locate the first difference.')}</small>}
      <small>{stages[issue.stage]} <code>{issue.code}</code></small>
    </div>
  </>;
}

export function VideoCheckDialog({ solve, runs, failed, stale, reload, onClose }: {
  solve: ReconSolve; runs?: VideoRun[]; failed?: boolean; stale: boolean; reload: () => void; onClose: () => void;
}) {
  const t = useT();
  const [selected, setSelected] = useState<string>();
  const run = runs?.find(item => item.id === selected) ?? runs?.[0];
  const gap = run?.issue?.gap;
  const at = gap?.time ?? run?.issue?.time;
  const original = sourceLink(solve, at ?? run?.start);
  const title = [formatReconSingle(solve.event, solve.value, solve.rawTime), solve.event.replace('x','×'), solve.person].join(' ');
  const replay = run?.preview && process.env.NODE_ENV === 'development' && /^([4-7])x\1$/.test(run.event) &&
    /^[a-f0-9]{24}$/.test(run.preview.bundle) && Number.isSafeInteger(run.preview.attempt) && run.preview.attempt > 0
    ? `/frame-count?mode=detector&event=${run.event[0].repeat(3)}&localReview=${run.preview.bundle}&attempt=${run.preview.attempt}&input=given`
      + (canTrackPreview(solve, run) && !stale ? '&verifyRecon=' + solve.id : '')
      + (at != null ? '&checkAt=' + at : '') : undefined;
  const canTest = /^([24567])x\1$/.test(solve.event) && !!videoScramble(solve);
  const label = (r: VideoRun) => r.solved ? t('已还原', 'Solved')
    : r.outcome === 'partial' ? t('仅片段', 'Partial') : t('未通过', 'Failed');
  return <SettingsDialog label={t('视频识别日志', 'Video recognition log')} onClose={onClose}
    heading={<h2>{t('视频识别日志', 'Video recognition log')}</h2>} panelClassName="recon-check-dialog">
    <div className="recon-check-body">
      <div className="recon-check-title">{title}</div>
      {failed ? <button className="btn-secondary" onClick={reload}>{t('重试加载日志', 'Retry loading log')}</button>
        : !runs ? <p role="status">{t('正在读取日志…', 'Loading log…')}</p>
        : !run ? <p>{!original ? t('还没有关联视频', 'No linked video') : t('还没有视频识别记录', 'No video runs yet')}</p>
        : <>
          {stale && <p role="alert">{t('视频或打乱已变更，以下为历史结果，请重测。', 'The source changed. Retest before relying on these results.')}</p>}
          <div className="recon-check-outcome" data-status={run.solved ? 'solved' : 'failed'}>
            {run.solved ? <Check size={20} strokeWidth={3}/> : <X size={20}/>}
            <strong>{label(run)}</strong>
            {run.solved && <span>{t('打乱匹配，整把还原', 'Scramble matched and solved')}</span>}
            {!run.solved && runs.slice(runs.indexOf(run) + 1).some(r => r.solved) && <span>{t('此前通过', 'Previously passed')}</span>}
          </div>
          <dl className="recon-check-facts">
            {gap ? <>
              <div><dt>{t('前段状态对齐', 'Aligned from start')}</dt>
                <dd>{t(`前 ${gap.step - 1} 步`, `First ${gap.step - 1} moves`)}</dd></div>
              <div><dt>{t('末段状态对齐', 'Aligned from end')}</dt><dd>{gap.suffixStates
                ? t(`第 ${gap.total - gap.suffixStates + 1}–${gap.total} 步`, `Moves ${gap.total - gap.suffixStates + 1}–${gap.total}`)
                : t('未确认', 'Unconfirmed')}</dd></div>
            </> : <>
              <div><dt>{t('已识别', 'Detected')}</dt><dd>{run.steps} {t('步', 'moves')}</dd></div>
              <div><dt>{t('逐步吻合', 'Matching states')}</dt><dd>{run.comparison
                ? `${run.comparison.hits} / ${run.comparison.expected}` : t('未比对', 'Not compared')}</dd></div>
            </>}
            <div><dt>{t('分析帧数', 'Frames')}</dt><dd>{run.frames}</dd></div>
            <div><dt>{t('识别耗时', 'Runtime')}</dt><dd>{run.elapsedMs ? (run.elapsedMs / 1000).toFixed(2) + ' s' : '—'}</dd></div>
          </dl>
          {run.preview?.inferred?.length ? <>
            <p>{t('整把已还原，以下动作由前后状态推断，尚未逐步人工核对。',
              'The cube was solved. These moves were inferred from surrounding states and have not been manually checked.')}</p>
            {run.preview.inferred.map(issue => <RunProblem key={issue.step} issue={issue} />)}
          </> : run.issue && <RunProblem issue={run.issue} />}
          <div className="recon-check-meta">
            <span>{toLocalIsoDateTime(Date.parse(run.recordedAt))}</span>
            <span>{timecode(run.start)} – {timecode(run.end)}</span><code>{run.engine}</code>
          </div>
        </>}
      {runs && <div className="recon-check-links">
        {replay && <AppLink href={replay} prefetch={false} className="btn-primary" target="_blank" rel="noopener">
          <Play size={15}/>{at != null ? t('定位到这一步', 'Inspect move') : t('查看识别回放', 'Watch replay')}</AppLink>}
        {original && <a className="btn-secondary" href={original} target="_blank" rel="noopener noreferrer">
          <ExternalLink size={15}/>{t('原视频', 'Source video')}</a>}
        {run && <button type="button" className="btn-secondary"
          onClick={() => downloadBlob(`recon-${solve.id}-${run.id}.json`, new Blob([JSON.stringify(run, null, 2)], { type: 'application/json' }))}>
          <Download size={15}/>{t('下载日志', 'Download log')}</button>}
        {canTest && (!replay || stale) && <AppLink href={`/frame-count?mode=detector&event=${solve.event[0].repeat(3)}&verifyRecon=${solve.id}`}
          className={run ? 'btn-secondary' : 'btn-primary'} target="_blank" prefetch={false} rel="noopener">
          {run ? t('重新识别', 'Retest') : t('开始识别', 'Test video')}</AppLink>}
      </div>}
      {runs && runs.length > 1 && <div className="recon-check-history">
        <h3>{t('运行历史', 'Run history')}</h3>
        {runs.map(entry => <button className="recon-check-entry" key={entry.id} type="button" aria-pressed={entry.id === run?.id} onClick={() => setSelected(entry.id)}>
          <span>{toLocalIsoDateTime(Date.parse(entry.recordedAt))}</span>
          <strong data-status={entry.solved ? 'solved' : 'failed'}>{label(entry)}</strong>
          <span>{entry.issue?.gap ? t(`第 ${entry.issue.gap.step} 步`, `Move ${entry.issue.gap.step}`) :
            entry.issue?.step ? t(`第 ${entry.issue.step} 步`, `Move ${entry.issue.step}`) :
            entry.issue?.code ?? (hasVideoDifference(entry) ? t('有差异','Differences') : t(`${entry.steps} 步`, `${entry.steps} moves`))}</span>
        </button>)}
      </div>}
    </div>
  </SettingsDialog>;
}

