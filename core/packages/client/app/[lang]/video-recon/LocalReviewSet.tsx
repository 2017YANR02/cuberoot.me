'use client';

import { useEffect, useRef, useState } from 'react';
import { parseAsFloat, parseAsInteger, parseAsStringEnum, useQueryState } from 'nuqs';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import AppLink from '@/components/AppLink';
import AdminRunCapture from './AdminRunCapture';
import { useT } from '@/hooks/useT';
import { tr } from '@/i18n/tr';
import { apiUrl } from '@/lib/api-base';
import { orientFourReplay } from '@/lib/video-recon/multi/four-grip';
import { reviewCubeEvent, type CubePreview, type MultiProgress, type MultiResult, type VideoEvent } from '@/lib/video-recon/multi/types';
import type { VideoWorkspace } from '@/lib/video-recon/workspace';
import { readVideoTimeline } from '@/lib/video-tools/video-timeline';
import { CubeProgressPreview, PuzzleProgress, ReviewTimingText } from './VideoReconProgress';

interface Solve {
  n: number;
  mode: 'given' | 'unknown';
  seconds: number;
  range: { start: number; end: number };
  result: MultiResult;
  reference?: number;
  check?: { pass: boolean; expected: number; differences: { step: number; time: number }[] };
}
interface ReviewSet {
  title: { zh: string; en: string };
  solves: Solve[];
  sha256: string;
}
interface Loaded extends ReviewSet {
  id: string;
  file: File;
}
interface LocalRun extends MultiProgress {
  event: VideoEvent;
  title: string;
  attempt: number;
  state: 'running' | 'failed' | 'timeout' | 'ready';
  updatedAt: number;
  elapsedMs: number;
  openingCells?: number;
  difference?: { step: number; expected: string; candidate?: string; referenceState?: string; preview: CubePreview[] };
  bundle?: string;
}
function Difference({ order, gap }: { order: number; gap: NonNullable<LocalRun['difference']> }) {
  const t = useT();
  const [index, setIndex] = useState(gap.preview.length - 1);
  return <div className="video-review-gap">
    <strong>{t(`第 ${gap.step} 步需要核对`, `Check move ${gap.step}`)}</strong>
    <div className="video-review-metrics">
      <span>{t('人工复盘', 'Reference')} <b>{gap.expected}</b></span>
      {gap.candidate && <span>{t('视频识别', 'Detected')} <b>{gap.candidate}</b></span>}
    </div>
    <div className="video-four-set">
      <LiquidGlassChips items={gap.preview.map((frame, i) => ({
        value: i, label: t(`第 ${frame.frame} 帧`, `Frame ${frame.frame}`),
      }))} value={index} onChange={setIndex} ariaLabel={t('对比原片帧', 'Compare source frames')} />
    </div>
    <CubeProgressPreview order={order} sample={gap.preview[index]} comparison
      referenceState={index === gap.preview.length - 1 ? gap.referenceState : undefined} />
    <small className="video-recon-muted">{t(
      '第一张是最后一次吻合的位置。动作时间为估计值。',
      'The first image shows the last matching state. Move times are estimates.',
    )}</small>
  </div>;
}
const bundleId = /^[a-f0-9]{24}$/;

async function read(id: string, name: string, signal: AbortSignal) {
  if (!bundleId.test(id)) throw new Error('Invalid preview');
  const url = new URL(apiUrl('/api/local/video-recon/' + id + '/' + name), location.href);
  if (url.origin !== location.origin) throw new Error('Local review only');
  const response = await fetch(url, { signal, cache: 'no-store', mode: 'same-origin' });
  if (!response.ok) throw new Error('Unavailable replay');
  return response;
}

async function readRun(id: string, event: VideoEvent, signal: AbortSignal) {
  const response = await read(id, 'progress.json', signal);
  if (response.status === 204) return;
  const run: LocalRun = await response.json();
  if (run.event !== event || !Number.isInteger(run.attempt) || run.attempt < 1 ||
    !['running', 'failed', 'timeout', 'ready'].includes(run.state) ||
    !['decoding', 'tracking', 'searching', 'verifying'].includes(run.phase) ||
    !Number.isFinite(run.updatedAt) || !Number.isFinite(run.elapsedMs) || run.elapsedMs < 0 ||
    !Number.isInteger(run.frames) || run.frames < 0 || !(run.fraction >= 0 && run.fraction <= 1) ||
    typeof run.title !== 'string' || (run.state === 'ready' && !bundleId.test(run.bundle ?? '')))
    throw new Error('Invalid local progress');
  return run;
}
async function sha256(bytes: ArrayBuffer) {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(digest, b => b.toString(16).padStart(2, '0')).join('');
}
/** A local proxy can contain just the selected attempt. Move the entire clock
 * together, only when every presentation timestamp agrees after one offset. */
async function onMovieClock(file: File, row: Solve): Promise<Solve> {
  const { result, range } = row;
  const times = result.frameTimes;
  if (!times?.length || range.start <= 0) return row;
  const timeline = await readVideoTimeline(file);
  if (!timeline || range.end <= timeline.duration || times.length !== timeline.pts.length) return row;
  const offset = times[0] - timeline.pts[0];
  if (offset <= 0 || !times.every((t, i) => Math.abs(t - offset - timeline.pts[i]) <= .001)) return row;
  const shift = (t: number) => t - offset;
  const d = result.diagnostics;
  return {
    ...row, range: { start: shift(range.start), end: shift(range.end) },
    result: {
      ...result, frameTimes: times.map(shift),
      moves: result.moves.map(m => ({ ...m, start: shift(m.start), end: shift(m.end) })),
      diagnostics: d && {
        ...d, track: d.track.map(t => ({ ...t, time: shift(t.time) })),
        finishView: d.finishView && { ...d.finishView, time: shift(d.finishView.time) },
        intervals: d.intervals.map(i => ({ ...i, from: shift(i.from), to: shift(i.to), peak: shift(i.peak) })),
      },
    },
  };
}
async function loadSet(id: string, event: VideoEvent, signal: AbortSignal, run?: LocalRun): Promise<Loaded> {
  const target = run?.bundle ?? id;
  const manifest = await (await read(target, 'review.json', signal)).arrayBuffer();
  // Some older four-layer previews used the movie digest for the directory.
  if ((run || event !== '444') && !(await sha256(manifest)).startsWith(target)) throw new Error('Invalid local review digest');
  const data: ReviewSet = JSON.parse(new TextDecoder().decode(manifest));
  const puzzle = reviewCubeEvent(event);
  if (!puzzle || !data.solves?.length || data.solves.some(({ result }) => result.event !== event || result.puzzle !== event))
    throw new Error('Unexpected local review event');
  if (run && (data.solves.length !== 1 || data.solves[0].n !== run.attempt || data.solves[0].mode !== 'given' ||
    data.solves[0].result.frames !== run.frames || run.title !== data.title.zh)) throw new Error('Mismatched local run');
  const movie = await (await read(target, 'source.mp4', signal)).arrayBuffer();
  if (await sha256(movie) !== data.sha256)
    throw new Error('Movie does not match the analysis');
  // Migrate old camera-space previews without modifying the original file.
  // A joined half-turn changes step indices and invalidates a previous comparison.
  const solves = data.solves.map(row => {
    const result = event === '444' ? orientFourReplay(row.result) : row.result;
    const changed = result !== row.result && !!result.diagnostics?.playerView?.combined.length;
    // The dedicated reader emits raw moves. Restore the same provenance as
    // a live retry only after matching the verified job, manifest and movie.
    const local = run?.state === 'ready' && event === '444' && !result.localNxN
      ? { localFour: true as const } : {};
    const timed = run ? { ...result, ...local, elapsedMs: run.elapsedMs } : result;
    return { ...row, result: timed, check: changed ? undefined : row.check };
  });
  const file = new File([movie], puzzle + '.mp4', { type: 'video/mp4' });
  if (run?.state === 'ready' && solves.length === 1) {
    return { ...data, solves: [await onMovieClock(file, solves[0])], id, file };
  }
  return { ...data, solves, id, file };
}

/** A local link can follow a running job. Only the normal, verified movie
 * and review manifest can start playback, never a progress snapshot. */
export default function LocalReviewSet({ event, workspace, active, source, result, onWaiting }: {
  event: VideoEvent; workspace: VideoWorkspace; active: boolean; source?: File; result?: MultiResult;
  onWaiting: (waiting: boolean) => void;
}) {
  const t = useT();
  const [id, setId] = useQueryState('localReview');
  const [attempt, setAttempt] = useQueryState('attempt', parseAsInteger);
  const [input, setInput] = useQueryState('input', parseAsStringEnum(['given', 'unknown']));
  const [loaded, setLoaded] = useState<Loaded>();
  const [snapshot, setSnapshot] = useState<{ id: string; run: LocalRun }>();
  const [error, setError] = useState(false);
  const current = useRef<Solve | undefined>(undefined);
  const valid = id && bundleId.test(id) ? id : undefined;
  const run = snapshot?.id === valid ? snapshot?.run : undefined;
  const bundle = loaded?.id === valid ? loaded : undefined;
  const modes = [...new Set(bundle?.solves.map(s => s.mode))];
  const mode = modes.find(m => m === input) ?? modes[0];
  const choices = bundle?.solves.filter(s => s.mode === mode) ?? [];
  const row = choices.find(s => s.n === attempt) ?? choices[0];
  const [checkAt] = useQueryState('checkAt', parseAsFloat);

  useEffect(() => {
    if (!valid || !active || loaded?.id === valid) return;
    const controller = new AbortController();
    const { signal } = controller;
    let timer: number | undefined;
    setError(false);
    let missed = 0;
    // A separate process can publish the comparison only after recognition
    // has stopped. Refresh on return without reloading the movie or running
    // the solver again. Do not poll a finished job indefinitely.
    const checkDifference = async () => {
      try {
        const next = await readRun(valid, event, signal);
        if (signal.aborted || next?.state !== 'failed' || !next.difference) return;
        setSnapshot({ id: valid, run: next });
        window.removeEventListener('focus', checkDifference);
        window.clearTimeout(timer);
      } catch { /* Keep the terminal result while offline. */ }
    };
    const poll = async () => {
      try {
        const next = await readRun(valid, event, signal);
        if (signal.aborted) return;
        missed = 0;
        setError(false);
        setSnapshot(next && { id: valid, run: next });
        if (next && next.state !== 'ready') {
          if (next.state === 'running') timer = window.setTimeout(poll, next.preview ? 300 : 650);
          if (next.state === 'failed' && !next.difference) {
            window.addEventListener('focus', checkDifference);
            timer = window.setTimeout(checkDifference, 2500);
          }
          return;
        }
        const value = await loadSet(valid, event, signal, next);
        if (!signal.aborted) setLoaded(value);
      } catch {
        if (signal.aborted) return;
        // A dev-server restart should not strand an active local review.
        if (++missed <= 6) timer = window.setTimeout(poll, Math.min(4000, 500 * missed));
        else setError(true);
      }
    };
    void poll();
    return () => {
      controller.abort();
      window.clearTimeout(timer);
      window.removeEventListener('focus', checkDifference);
    };
  }, [valid, event, active, loaded?.id]);
  const waiting = !!valid && active && !bundle && !error;
  useEffect(() => {
    onWaiting(waiting);
    return () => onWaiting(false);
  }, [waiting, onWaiting]);
  useEffect(() => {
    if (!active || !row || !bundle || current.current === row) return;
    current.current = row;
    void workspace.openSavedCubeReview(bundle.file, row.range, { ...row.result, officialSeconds: row.seconds })
      .then(() => {
        if (current.current === row && checkAt != null && checkAt >= row.range.start && checkAt <= row.range.end)
          return workspace.requestReview(checkAt);
      })
      .catch(() => { if (current.current === row) setError(true); });
  }, [active, bundle, row, workspace, checkAt]);

  if (!valid || !active || (source && bundle && source !== bundle.file)) return null;
  if (error) return <p role="alert">{t('未能打开这组本机复盘。', 'This local review could not be loaded.')}
    <button className="btn-secondary" type="button" onClick={() => void setId(null)}>{t('选择视频', 'Choose video')}</button>
  </p>;
  if (!row || !bundle) {
    if (!run || run.state === 'ready') return <p role="status">{t('正在核对视频和复盘…', 'Checking video and reconstruction…')}</p>;
    const stalled = run.state === 'running' && Date.now() - run.updatedAt > 15000;
    return <div className="video-background-review">
      <div className="video-four-set">
        <strong>{run.title}</strong>
        <span>{t(`第 ${run.attempt} 把`, `Solve ${run.attempt}`)}</span>
      </div>
      {run.state === 'running' && !stalled
        ? <PuzzleProgress event={event} progress={run} elapsedMs={run.elapsedMs} />
        : <div className="video-review-metrics video-recon-muted">
          <strong className="video-four-check" role="status">{stalled
            ? t('进度暂未更新，正在等待后台', 'Waiting for a progress update')
            : run.state === 'timeout' ? t('已超时，识别停止', 'Time limit reached') : t('未能完成复盘', 'Reconstruction failed')}</strong>
          <ReviewTimingText event={event} elapsedMs={run.elapsedMs} />
          <button className="btn-secondary" type="button" onClick={() => void setId(null)}>{t('选择视频', 'Choose video')}</button>
        </div>}
      {run.state === 'failed' && run.difference &&
        <Difference key={valid} order={Number(event[0])} gap={run.difference} />}
    </div>;
  }
  // A retry keeps the movie and range but invalidates the saved score.
  const showingSaved = result?.savedReview && result.moves === row.result.moves;
  const opening = showingSaved && run?.state === 'ready' ? run.openingCells : undefined;
  const title = tr(bundle.title);
  const modeText = (m: Solve['mode']) => m === 'given' ? t('有打乱', 'With scramble') : t('无打乱', 'No scramble');
  return <>
    <div className="video-four-set">
    <strong>{title}</strong>
    {modes.length > 1 ? <LiquidGlassChips items={modes.map(value => ({value, label: modeText(value)}))}
      value={mode} ariaLabel={t('打乱输入', 'Scramble input')} onChange={value => void setInput(value)} /> :
      <span className="video-recon-muted">{modeText(row.mode)}</span>}
    <LiquidGlassChips items={choices.map(({n}) => ({value: n, label: t(`第 ${n} 把`, `Solve ${n}`)}))}
      value={row.n} ariaLabel={t('选择复盘', 'Select solve')} onChange={value => void setAttempt(value)} />
    {!title.startsWith(row.seconds.toFixed(2) + ' ') && <strong>{row.seconds.toFixed(2)} {t('秒', 's')}</strong>}
    {showingSaved && <span className="video-recon-muted">{t('已保存的复盘', 'Saved replay')}</span>}
    {opening === Number(event[0]) ** 2 && <button type="button" className="btn-secondary"
      onClick={() => void workspace.requestReview(row.range.start)}>
      {t(`起手 ${opening} 格全部吻合`, `All ${opening} opening stickers matched`)}
    </button>}
    {showingSaved && row.check && (row.check.pass
      ? <span className="video-four-verified">{t(`${row.check.expected} 步状态吻合`, `All ${row.check.expected} positions matched`)}</span>
      : <span className="video-four-check">{t('待核对', 'Check moves')}
        {row.check.differences.map(({step,time}, i) => <button className="btn-secondary" type="button" key={i}
          onClick={() => void workspace.requestReview(time)}>{t(`第 ${step} 步`, `Move ${step}`)}</button>)}
      </span>)}
    {row.reference && <AppLink href={`/recon/${row.reference}`} target="_blank" rel="noopener noreferrer">{t('站内复盘', 'Reference')}</AppLink>}
    </div>
    {row.mode === 'given' && row.reference && <AdminRunCapture workspace={workspace}
      local={{ reference: row.reference, file: bundle.file, ...row.range }} />}
  </>;
}
