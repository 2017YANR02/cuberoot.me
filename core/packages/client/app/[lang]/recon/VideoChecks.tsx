'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { parseAsBoolean, parseAsStringEnum, useQueryState } from 'nuqs';
import { Check, CircleDashed, Clock3, Film, RefreshCw, VideoOff, X, TriangleAlert, ListFilter } from '@app-foundation/icons/lucide';
import type { ReconSolve } from '@cuberoot/shared/types';
import { hasVideoDifference, summarizeVideoRun, videoRunState, videoScramble,
  type VideoRunState, type VideoRunSummary } from '@cuberoot/shared/recon-video-run';
import { CompactSelect } from '@/components/CompactSelect';
import AppLink from '@/components/AppLink';
import { trialEvent } from '@/lib/video-recon/review-target';
import { Tooltip } from '@/components/Tooltip';
import { useIsAdmin } from '@/lib/auth-store';
import { useReconViewerRevision } from '@/lib/recon-cache';
import { useT } from '@/hooks/useT';
import { videoRunHistory, videoRunIndex } from '@/lib/recon-video-run-api';
import { VideoCheckDialog } from './VideoCheckDialog';
import './video-checks.css';

const filters = ['all', 'tested', 'solved', 'failed', 'pending', 'missing', 'review', 'regressed', 'stale'] as const;
type Filter = typeof filters[number];
const query = parseAsStringEnum<Filter>([...filters]).withDefault('all');
type Status = { state: VideoRunState; review: boolean; regressed: boolean };

function status(solve: ReconSolve, row?: VideoRunSummary): Status {
  const state = videoRunState(solve, row);
  return {
    state,
    review: state === 'solved' && !!row && (!!row.inferred || hasVideoDifference(row)),
    regressed: (state === 'failed' || state === 'partial') && !!row?.previouslySolved,
  };
}

function matches(filter: Filter, item: Status) {
  switch (filter) {
    case 'all': return true;
    case 'tested': return ['solved', 'failed', 'partial'].includes(item.state);
    case 'review': return item.review;
    case 'regressed': return item.regressed;
    case 'failed': return item.state === 'failed' || item.state === 'partial';
    default: return filter === item.state;
  }
}

// No cross-user cache. A stale fetch cannot resurrect a badge or an open log
// after sign-out, role preview, or a switch to a different reconstruction.
function usePrivateData<T>(enabled: boolean, load: (signal: AbortSignal) => Promise<T>) {
  const revision = useReconViewerRevision();
  const [result, setResult] = useState<{ revision: number; load: typeof load; data?: T; failed?: true }>();
  const [version, update] = useState(0);
  const reload = useCallback(() => update(v => v + 1), []);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const signal = controller.signal;
    void load(signal).then(data => {
      if (!signal.aborted) setResult({ revision, load, data });
    }).catch(() => {
      if (!signal.aborted) setResult({ revision, load, failed: true });
    });
    window.addEventListener('focus', reload);
    return () => { controller.abort(); window.removeEventListener('focus', reload); };
  }, [enabled, load, reload, revision, version]);
  const current = enabled && result?.revision === revision && result.load === load ? result : undefined;
  return { data: current?.data, failed: current?.failed, reload };
}

function useRunLabels() {
  const t = useT();
  return {
    all: t('全部状态', 'All statuses'), tested: t('已测试', 'Tested'), solved: t('已还原', 'Solved'),
    failed: t('未通过', 'Failed'), pending: t('有视频，未测试', 'Video available, untested'),
    partial: t('仅片段', 'Partial'), missing: t('未关联视频', 'No linked video'),
    review: t('已还原，待核对', 'Solved, needs review'), regressed: t('曾通过，本次失败', 'Regressions'),
    stale: t('需重测', 'Retest needed'),
  };
}

const icons = { solved: Check, pending: CircleDashed, failed: X, partial: Clock3, missing: VideoOff, stale: RefreshCw };
function RunBadge({ item, solve, open, placement }: {
  item: Status; solve: ReconSolve; open: () => void; placement: 'card' | 'row' | 'detail';
}) {
  const t = useT();
  const labels = useRunLabels();
  const Icon = icons[item.state];
  const word = item.review ? labels.review : item.regressed ? labels.regressed
    : item.state === 'pending' ? t('未测试', 'Untested') : labels[item.state];
  const description = t(`视频识别，${word}，查看详情`, `Video recognition, ${word}, view details`);
  return <Tooltip content={description}>{tip =>
    <button {...tip} type="button" className={`recon-check-badge recon-check-${placement} touch-target`}
      data-status={item.state} aria-label={`${description} #${solve.id}`}
      onClick={e => { e.stopPropagation(); open(); }}
      onMouseDown={e => e.stopPropagation()} onMouseUp={e => e.stopPropagation()}>
      <span className="recon-check-mark"><Icon size={16} strokeWidth={item.state === 'solved' ? 3.25 : 2.25} /></span>
      {placement !== 'card' && <span>{item.state === 'pending' ? t('未测试', 'Untested') : labels[item.state]}</span>}
      {(item.review || item.regressed) && <TriangleAlert size={14} className="recon-check-warning" aria-hidden />}
    </button>}
  </Tooltip>;
}

export function useVideoChecks(solves: ReconSolve[], active: boolean) {
  const t = useT();
  const labels = useRunLabels();
  const admin = useIsAdmin() && active;
  const { data, failed, reload } = usePrivateData(admin, videoRunIndex);
  const [selection, setSelection] = useQueryState('recognition', query);
  const [chosen, setChosen] = useState<ReconSolve>();
  const filter = admin ? selection : 'all';
  const visible = useMemo(() => filter === 'all' ? solves : !data ? [] :
    solves.filter(s => s.recordType !== 'timing' && matches(filter, status(s, data.get(s.id)))), [solves, filter, data]);
  const stats = useMemo(() => {
    let passed = 0, blocked = 0, pending = 0, missing = 0, stale = 0;
    if (data) for (const solve of solves) {
      if (solve.recordType === 'timing') continue;
      switch (videoRunState(solve, data.get(solve.id))) {
        case 'solved': passed++; break;
        case 'pending': pending++; break;
        case 'missing': missing++; break;
        case 'stale': stale++; break;
        default: blocked++;
      }
    }
    return { passed, blocked, pending, missing, stale };
  }, [data, solves]);
  const control = admin && <section className="recon-checks" aria-label={t('视频识别管理', 'Video recognition manager')}>
    <CompactSelect
      label={<><ListFilter size={16}/>{filter === 'all' ? t('视频识别', 'Video recognition') : labels[filter]}</>}
      ariaLabel={t('筛选视频识别状态', 'Filter video recognition status')}
      showArrow value={filter} valueText={labels[filter]} onChange={v => void setSelection(v)}
      triggerClassName={'recon-check-trigger' + (filter === 'all' ? '' : ' is-active')}
      items={filters.map(value => ({ value, label: labels[value] }))} />
    {failed ? <span role="alert">{t('识别记录加载失败', 'Recognition history unavailable')}</span>
      : !data ? <span role="status">{t('正在读取识别记录…', 'Loading results…')}</span>
      : <div className="recon-check-counts" aria-live="polite">
        <span data-status="solved"><Check size={15} strokeWidth={3}/>{labels.solved} <b>{stats.passed}</b></span>
        <span data-status="failed"><X size={15} strokeWidth={2.5}/>{labels.failed} <b>{stats.blocked}</b></span>
        <span><CircleDashed size={14}/>{t('未测试', 'Untested')} <b>{stats.pending}</b></span>
        <span><VideoOff size={14}/>{t('缺视频', 'No video')} <b>{stats.missing}</b></span>
        {!!stats.stale && <span>{labels.stale} <b>{stats.stale}</b></span>}
      </div>}
    <button type="button" className="recon-check-refresh touch-target" aria-label={t('刷新识别记录', 'Refresh results')} onClick={reload}>
      <RefreshCw size={15} />
    </button>
    {chosen && data && <History solve={chosen} onClose={() => setChosen(undefined)} />}
  </section>;
  return {
    visible, control, filtering: filter !== 'all', ready: !!data, waiting: filter !== 'all' && !data,
    badge: (solve: ReconSolve, placement: 'card' | 'row') => data && solve.recordType !== 'timing' ?
      <RunBadge item={status(solve, data.get(solve.id))} solve={solve} placement={placement} open={() => setChosen(solve)} /> : null,
  };
}

function History({ solve, onClose }: { solve: ReconSolve; onClose?: () => void }) {
  const t = useT();
  const [open, setOpen] = useQueryState('videoLog', parseAsBoolean.withDefault(false));
  const load = useCallback((signal: AbortSignal) => videoRunHistory(solve.id, signal), [solve.id]);
  const { data, failed, reload } = usePrivateData(true, load);
  const last = data?.[0];
  const item = status(solve, last && summarizeVideoRun(last, !!data?.some(r => r.solved)));
  if (last && !onClose && videoScramble(solve) !== last.scramble) item.state = 'stale';
  return <>
    {!onClose && data && <RunBadge item={item} solve={solve} placement="detail" open={() => void setOpen(true)} />}
    {!onClose && failed && <button type="button" className="btn-secondary" onClick={reload}>
      {t('重试加载识别记录', 'Retry loading results')}</button>}
    {(onClose || open) && <VideoCheckDialog solve={solve} runs={data} failed={failed} reload={reload}
      stale={item.state === 'stale'} onClose={onClose ?? (() => void setOpen(false))} />}
  </>;
}

export function DetailVideoCheck({ solve }: { solve: ReconSolve }) {
  const t = useT();
  const admin = useIsAdmin();
  const revision = useReconViewerRevision();
  if (!admin || solve.recordType === 'timing') return null;
  const event = trialEvent(solve);
  return <span className="recon-check-actions">
    <History key={revision + '-' + solve.id} solve={solve} />
    {event && <AppLink className="btn-secondary" target="_blank" rel="noopener" prefetch={false}
      href={`/frame-count?mode=detector&event=${event}&reviewRecon=${solve.id}`}>
      <Film size={16} aria-hidden />{t('视频复盘', 'Video reconstruction')}
    </AppLink>}
  </span>;
}

