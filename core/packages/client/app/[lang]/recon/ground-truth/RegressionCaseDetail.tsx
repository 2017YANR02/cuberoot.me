'use client';
import { toLocalIsoDateTime } from '@cuberoot/shared/iso-date';

import { useCopy } from '@/hooks/useCopy';
import { Tooltip } from '@/components/Tooltip';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import { InfoTooltip } from '@/components/InfoTooltip/InfoTooltip';
import { readTimerReplay } from '@cuberoot/shared/timer/replay-client';
import type { Solve } from '@cuberoot/shared/timer';
import { apiUrl } from '@/lib/api-base';
import { sessionFetch } from '@/lib/session-fetch';

import MoreToggle from '@/components/MoreToggle';
import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import dynamic from 'next/dynamic';
import { recordingSolve, type ReconIntakeCase, type ReconSnapshot } from '@cuberoot/shared/recon-ground-truth';
import { useWebReconstructHost } from '@/lib/use-web-reconstruct-host';
import { intakeRequest } from '@/lib/recon-intake-api';
import { tr, useLang } from '@/i18n/tr';
import SourceInfo from './SourceInfo';
import TestComparison, { snapshotText, type RegressionComparison } from './TestComparison';
import '@/components/recon/recon-intake.css';

const ReconstructReport = dynamic(() => import('@cuberoot/timer-ui/reconstruct-report'), { ssr: false, loading: () => <ContentSkeleton variant="article" media aspectRatio="3 / 1" rows={2} label={tr({ zh: '正在加载复盘分析…', en: 'Loading reconstruction analysis…' })} /> });
const ReconIntakeEditor = dynamic(() => import('@/components/recon/ReconIntakeAction').then(module => module.ReconIntakeEditor), { ssr: false });

const statuses = {
  'pending-test': { zh: '待测试', en: 'Pending test' }, 'needs-fix': { zh: '待修正', en: 'Needs correction' },
  'needs-review': { zh: '待验收', en: 'Needs review' }, active: { zh: '已启用', en: 'Active' },
};
const runStatuses = {
  passed: { zh: '通过', en: 'Passed' }, failed: { zh: '失败', en: 'Failed' },
  interrupted: { zh: '已中断', en: 'Interrupted' },
};
const text = (snapshot: ReconSnapshot | null | undefined) => snapshot ? snapshotText(snapshot) : '—';
type Detail = {
  item: ReconIntakeCase;
  runs: Array<{ payload: ReconIntakeCase['latestRun']; revision: number; created_at: string }>;
  revisions: Array<{ revision: number; input: ReconIntakeCase['input']; expected: ReconSnapshot | null; actor: string; created_at: string }>;
};


export default function RegressionCaseDetail({ intakeId, replaySource, onChange, renderHeader, regression }: {
  intakeId?: string; replaySource: string; onChange: () => void;
  renderHeader: (collectionInfo: ReactNode) => ReactNode;
  regression: RegressionComparison;
}) {
  const isZh = useLang() === 'zh', host = useWebReconstructHost();
  const [reportOpen, setReportOpen] = useState(true);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [solve, setSolve] = useState<Solve | null>(null);
  const [loading, setLoading] = useState(true), [busy, setBusy] = useState(false);
  const [error, setError] = useState(''), [editing, setEditing] = useState(false);
  const [reload, setReload] = useState(0);
  const { copied, copy } = useCopy({ persist: 'all' });
  const refresh = () => { setReload(v => v + 1); onChange(); };
  useEffect(() => {
    let current = true;
    setLoading(true); setError(''); setDetail(null); setSolve(null);
    const request = intakeId
      ? intakeRequest<Detail>('/' + intakeId).then(value => { if (current) setDetail(value); })
      : readTimerReplay(replaySource, [], { apiUrl, fetcher: sessionFetch }).then(value => { if (current) setSolve(value); });
    void request.catch(() => { if (current) setError(tr({zh:'复盘详情加载失败，请重试。',en:'Could not load the reconstruction. Please retry.'})); }).finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [intakeId, replaySource, reload]);
  const item = detail?.item;
  const approve = async () => {
    if (!item) return;
    setBusy(true); setError('');
    try {
      await intakeRequest(`/${item.id}/review`, { revision: item.revision, action: 'approve' });
      refresh();
    } catch { setError(tr({zh:'确认未保存，请刷新后重试。',en:'Could not save the review. Refresh and try again.'})); } finally { setBusy(false); }
  };
  const copyTask = async () => {
    const text = tr({
        zh: `处理智能魔方复盘待办队列${item ? `，先处理 ${item.id}` : ''}。阅读 docs/product/recon/recon-intake-workflow.md，使用 core/ 的 pnpm recon:intake 命令领取和续期任务，从原始记录复现问题，保留人工预期，修正规则并验证已有回归，回写结果。仅本地修改，不提交、不推送。`,
        en: `Process the smart cube reconstruction queue${item ? `, starting with ${item.id}` : ''}. Read docs/product/recon/recon-intake-workflow.md. Use pnpm recon:intake in core/ to claim and renew tasks, reproduce from raw recordings, preserve human expectations, fix general rules, run existing regressions and report results. Local changes only; do not commit or push.`,
    });
    if (!await copy(text)) setError(tr({zh:'复制失败，请重试。',en:'Could not copy the instructions. Please retry.'}));
  };

  return <div className="ri-case-detail">
    {renderHeader(item ? <InfoTooltip iconSize={16} ariaLabel={tr({ zh: '收录详情', en: 'Collection details' })} content={[
      tr(statuses[item.status]) + ' v' + item.revision,
      tr({ zh: '实录用时', en: 'Recorded time' }) + ' ' + (item.input.recording.timeMs / 1000).toFixed(3) + 's',
      toLocalIsoDateTime(Date.parse(item.createdAt)),
      item.claimedBy && tr({ zh: 'AI 已领取', en: 'Claimed by AI' }),
    ].filter(Boolean).join('\n')} /> : null)}
    {error && <p role="alert">{error}</p>}
    {loading && <ContentSkeleton variant="article" media aspectRatio="3 / 1" rows={2} label={tr({ zh: '正在加载复盘详情…', en: 'Loading reconstruction…' })} />}
    {item ? <>
      <details open={!!item.sourceSnapshot}><MoreToggle as="summary">{tr({ zh: '来源与收录信息', en: 'Source and collection' })}</MoreToggle>
        <SourceInfo source={item.sourceSnapshot} />
      </details>
      <details open={reportOpen} onToggle={event => setReportOpen(event.currentTarget.open)}><MoreToggle as="summary">{tr({ zh: '复盘播放与分析', en: 'Playback and analysis' })}</MoreToggle>
        <ReconstructReport solve={recordingSolve(item.input.recording, item.id)} host={{ ...host, renderIntakeAction: undefined }} isZh={isZh} hideActions hideDate />
      </details>
      {!!item.input.annotations.length && <details><MoreToggle as="summary">{tr({ zh: '问题批注', en: 'Annotations' })}&ensp;{item.input.annotations.length}</MoreToggle>
      {item.input.annotations.map(note => <div className="ri-note" key={note.id}>
        <strong>{note.range ? `${note.range.fromIdx + 1}–${note.range.toIdx + 1}` : tr({ zh: '整条复盘', en: 'Whole replay' })}&ensp;{note.problem}</strong>
        <pre>{note.observed}</pre><p>{note.expectedAlgorithm}</p><p>{note.expectedEffect}</p>
      </div>)}
      </details>}
      <TestComparison regression={regression} item={item} />
      <div className="ri-queue-controls">
        <Tooltip content={tr({ zh: '复制当前样例的 AI 排查指令', en: 'Copy AI troubleshooting instructions for this case' })}>{tip => <button {...tip} className="ri-button" type="button" onClick={() => void copyTask()}>{copied ? tr({ zh: '已复制', en: 'Copied' }) : tr({ zh: 'AI 处理指令', en: 'AI instructions' })}</button>}</Tooltip>
        <button className="ri-button" type="button" disabled={busy} onClick={() => setEditing(true)}>{tr({ zh: '修改批注', en: 'Edit annotations' })}</button>
        {item.status === 'needs-review' && item.latestRun?.status === 'passed' && item.latestRun.revision === item.revision &&
          <button className="ri-button" type="button" disabled={busy} onClick={() => void approve()}>{tr({ zh: '确认预期并重测', en: 'Approve and retest' })}</button>}
      </div>
      <details><MoreToggle as="summary">{tr({ zh: '测试与修改历史', en: 'Test and revision history' })}</MoreToggle>
      <h3>{tr({ zh: '测试历史', en: 'Test history' })}</h3>
        {detail!.runs.map((run, i) => <details key={run.payload?.id ?? i}><MoreToggle as="summary">v{run.revision}&ensp;{run.payload && tr(runStatuses[run.payload.status])}&ensp;{toLocalIsoDateTime(Date.parse(run.created_at))}</MoreToggle>
          <pre>{text(run.payload?.actual)}</pre>{!!run.payload?.errors.length && <p>{tr({zh:`检查发现 ${run.payload.errors.length} 项错误`, en:`Errors found: ${run.payload.errors.length}`})}</p>}</details>)}
      <h3>{tr({ zh: '批注与预期版本', en: 'Annotation and expectation history' })}</h3>
        {detail!.revisions.map(revision => <details key={revision.revision}>
          <MoreToggle as="summary">v{revision.revision}&ensp;{toLocalIsoDateTime(Date.parse(revision.created_at))}</MoreToggle>
          {revision.input.annotations.map(note => <div key={note.id}><p>{note.problem}</p><pre>{note.expectedAlgorithm}</pre><p>{note.expectedEffect}</p></div>)}
          <pre>{text(revision.expected ?? revision.input.observed)}</pre>
        </details>)}</details>
      {editing && createPortal(<ReconIntakeEditor solve={recordingSolve(item.input.recording, item.id)} host={host}
        mode="needs-fix" source={item.input.source} existing={item} onClose={() => setEditing(false)}
        onSaved={() => { setEditing(false); refresh(); }} />, document.body)}

    </> : !loading && !intakeId && <>
      {solve ? <details open={reportOpen} onToggle={event => setReportOpen(event.currentTarget.open)}><MoreToggle as="summary">{tr({ zh: '复盘播放与分析', en: 'Playback and analysis' })}</MoreToggle>
        <ReconstructReport solve={solve} host={{ ...host, renderIntakeAction: undefined }} isZh={isZh} hideActions hideDate /></details>
        : <p>{tr({ zh: '此样例的原始动作记录暂不可用。', en: 'The original recording is currently unavailable.' })}</p>}
    </>}
    {!item && <TestComparison regression={regression} />}
  </div>;
}
