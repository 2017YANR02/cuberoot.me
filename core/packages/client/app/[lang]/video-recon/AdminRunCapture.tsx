'use client';

import { useEffect, useRef, useState } from 'react';
import { parseAsInteger, useQueryState } from 'nuqs';
import type { ReconSolve } from '@cuberoot/shared/types';
import { videoScramble } from '@cuberoot/shared/recon-video-run';
import AppLink from '@/components/AppLink';
import { EventIcon } from '@/components/EventIcon';
import { useT } from '@/hooks/useT';
import { useIsAdmin } from '@/lib/auth-store';
import { getRecon } from '@/lib/recon-api';
import { useReconViewerRevision } from '@/lib/recon-cache';
import { formatReconSingle } from '@/lib/recon-utils';
import { saveVideoRun } from '@/lib/recon-video-run-api';
import { uuidV4 } from '@/lib/uuid';
import { recognitionReceipt } from '@/lib/video-recon/run-receipt';
import { trialEvent } from '@/lib/video-recon/review-target';
import type { MultiResult } from '@/lib/video-recon/multi/types';
import type { VideoWorkspace } from '@/lib/video-recon/workspace';

interface Props {
  workspace: VideoWorkspace;
  local?: { file: File; reference: number; start: number; end: number };
}

/** Only an explicit admin link can bind a fresh result to a site record. */
export default function AdminRunCapture({ workspace, local }: Props) {
  const admin = useIsAdmin();
  const revision = useReconViewerRevision();
  const [id, setId] = useQueryState('verifyRecon', parseAsInteger);
  const [trial] = useQueryState('reviewRecon', parseAsInteger);
  const [bundle] = useQueryState('localReview');
  if (!admin) return null;
  if (trial !== null) {
    if (id !== null || local || bundle || trial < 1 || trial > 999999999) return null;
    return <RunTarget key={revision + '-trial-' + trial} id={trial} workspace={workspace} mode="trial" />;
  }
  if (!id || id < 1 || id > 999999999 || !!local !== !!bundle) return null;
  const view = workspace.getSnapshot();
  if (local && (id !== local.reference || view.sourceFile !== local.file ||
    Math.abs(view.solveStart - local.start) > .01 || Math.abs(view.solveEnd - local.end) > .01)) return null;
  return <RunTarget key={revision + '-' + id} id={id} workspace={workspace}
    mode={local ? 'local' : 'verify'} dismiss={() => void setId(null)} />;
}

function RunTarget({ id, workspace, mode, dismiss }: {
  id: number; workspace: VideoWorkspace; mode: 'trial' | 'verify' | 'local'; dismiss?: () => void;
}) {
  const t = useT();
  const [solve, setSolve] = useState<ReconSolve>();
  const [loadError, setLoadError] = useState(false);
  const [refresh, retry] = useState(0);
  const view = workspace.getSnapshot();
  const { multiResult, videoEvent, solveStart, solveEnd, fileReviewId } = view;
  const initial = useRef(fileReviewId);
  const seeded = useRef(false);
  const trial = mode === 'trial';
  const eligible = solve && (trial ? trialEvent(solve) === videoEvent
    : /^([24567])x\1$/.test(solve.event) && solve.event[0].repeat(3) === videoEvent &&
      solve.recordType !== 'timing' && !!videoScramble(solve));
  useEffect(() => {
    let active = true;
    void getRecon(id).then(record => {
      if (active && record.id === id) setSolve(record);
      else if (active) setLoadError(true);
    }).catch(() => { if (active) setLoadError(true); });
    return () => { active = false; };
  }, [id, refresh]);
  useEffect(() => {
    if (!eligible || !solve || mode === 'local' || seeded.current || fileReviewId != null) return;
    seeded.current = true;
    if (trial && workspace.getSnapshot().initialScramble.trim()) return;
    workspace.setScramble(videoScramble(solve));
  }, [eligible, solve, mode, trial, fileReviewId, workspace]);

  const fresh = !trial && multiResult && !multiResult.savedReview && fileReviewId != null && initial.current !== fileReviewId;
  if (trial && solve && eligible) {
    return <div className="video-review-origin">
      <AppLink href={`/recon/${id}`} target="_blank" rel="noopener" prefetch={false}>
        <span>{formatReconSingle(solve.event, solve.value, solve.rawTime)}</span>
        <EventIcon event={videoEvent} />
        <strong dir="auto">{solve.person}</strong>
      </AppLink>
    </div>;
  }
  return <div className="video-four-set video-recon-admin-run">
    <AppLink href={`/recon/${id}${trial ? '' : '?videoLog=true'}`} target="_blank" rel="noopener" prefetch={false}>
      {solve ? [formatReconSingle(solve.event, solve.value, solve.rawTime), solve.event.replace('x', '×'), solve.person].join(' ')
        : trial ? t('查看原复盘', 'View reconstruction') : t('查看识别记录', 'View run log')}
    </AppLink>
    {loadError ? <button className="btn-secondary" type="button" onClick={() => { setLoadError(false); retry(i => i + 1); }}>
      {t('重试读取打乱', 'Retry loading scramble')}</button>
      : !solve ? <span role="status">{t('正在读取打乱…', 'Loading scramble…')}</span>
      : !eligible ? <span role="alert">{trial ? t('项目或打乱不匹配', 'Event or scramble mismatch')
        : t('项目或打乱不匹配，本次不会保存', 'Event or scramble mismatch. Logging disabled.')}</span>
      : fresh ? <SaveResult key={fileReviewId} solve={solve} result={multiResult} start={solveStart} end={solveEnd} />
      : <span className="video-recon-muted">{t('新识别结果自动写入管理员日志，视频留在本机', 'New results go to the admin log. Video stays on this device.')}</span>}
    {dismiss && <button className="btn-secondary" type="button" onClick={dismiss}>
      {t('退出管理', 'Exit review mode')}
    </button>}
  </div>;
}

function SaveResult({ solve, result, start, end }: {
  solve: ReconSolve; result: MultiResult; start: number; end: number;
}) {
  const t = useT();
  const [id] = useState(uuidV4);
  const [state, setState] = useState<'saving' | 'saved' | 'error' | 'ignored'>('saving');
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function submit() {
      const draft = recognitionReceipt(solve, result, { start, end }, id);
      if (!draft) { setState('ignored'); return; }
      if (draft.event === '4x4' && solve.solution &&
        (draft.outcome === 'matched' || (draft.outcome === 'failed' && result.failure?.tracks?.length))) {
        const { compareFourRun } = await import('@/lib/video-recon/compare-four-run');
        await compareFourRun(draft, result, solve.solution);
      }
      if (signal.aborted) return;
      await saveVideoRun(draft, signal);
      if (!signal.aborted) setState('saved');
    }
    void submit().catch(() => { if (!signal.aborted) setState('error'); });
    return () => controller.abort();
  }, [id, solve, result, start, end, attempt]);
  return state === 'error' ? <button type="button" className="btn-secondary" onClick={() => {
    setState('saving'); retry(i => i + 1);
  }}>{t('日志未保存，点击重试', 'Log not saved. Retry')}</button> :
    <span role="status">{state === 'saved' ? t('本次识别日志已保存', 'Run saved') :
      state === 'ignored' ? t('本次结果不符合记录条件，未保存', 'This result is not eligible for logging') :
      t('正在保存识别日志…', 'Saving run…')}</span>;
}

