'use client';

import PageHeading from '@/components/PageHeading';
import MoreToggle from '@/components/MoreToggle';
import { useIsMobile } from '@/hooks/useIsMobile';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { parseAsInteger, parseAsString, parseAsStringEnum, useQueryState } from 'nuqs';
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, ExternalLink, RefreshCw, Save, ShieldCheck } from '@app-foundation/icons/lucide';
import Link from '@/components/AppLink';
import BoolToggle from '@/components/BoolToggle';
import { SearchInput } from '@/components/SearchInput';
import WcaAuth from '@/components/WcaAuth';
import { useAuthUser, useIsAdmin } from '@/lib/auth-store';
import {
  getGroundTruthDetail,
  listGroundTruthCandidates,
  saveGroundTruthDecision,
  resolveGroundTruthReplay,
  type CandidatePage,
  type GroundTruthCandidate,
  type GroundTruthDetail,
  type GroundTruthStatus,
  type SavedGroundTruthStatus,
} from '@/lib/recon-ground-truth-api';
import { tr, useLang } from '@/i18n/tr';
import { reconLocation } from '@/lib/recon-labels';
import './ground-truth.css';
import RegressionResults from './RegressionResults';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import { InfoTooltip } from '@/components/InfoTooltip/InfoTooltip';

const FILTERS = ['all', 'pending', 'discussion', 'confirmed', 'rejected'] as const;
type Filter = (typeof FILTERS)[number];

const STATUS_TEXT: Record<GroundTruthStatus, { zh: string; en: string }> = {
  pending: { zh: '未决定', en: 'Pending' },
  discussion: { zh: '待讨论', en: 'Discuss' },
  confirmed: { zh: '已纳入', en: 'Included' },
  rejected: { zh: '不采用', en: 'Rejected' },
};

const ISSUE_TEXT: Record<string, { zh: string; en: string }> = {
  missing_scramble: { zh: '缺少打乱', en: 'Missing scramble' },
  missing_solution: { zh: '缺少文字解法', en: 'Missing reconstruction text' },
  dnf_or_dns: { zh: '成绩是 DNF 或 DNS', en: 'Result is DNF or DNS' },
  fail_marker: { zh: '文字解法含 Fail', en: 'Reconstruction contains Fail' },
  source_not_solved: { zh: '打乱加文字解法不能完整复原', en: 'Scramble plus reconstruction does not solve' },
  short_scramble: { zh: '打乱异常短', en: 'Unusually short scramble' },
  missing_result: { zh: '成绩为空', en: 'Missing result' },
  missing_comp_or_date: { zh: '比赛或日期为空', en: 'Missing competition or date' },
  replay_required: { zh: '请填写这条复盘对应的计时器回放链接，再确认纳入。只有文字解法无法验证原始动作的重建。', en: 'Add the timer replay for this reconstruction before including it. Text alone cannot verify reconstruction from recorded moves.' },
  'valid replay URL or token required': { zh: '请填写有效的计时器回放链接。', en: 'Enter a valid timer replay URL.' },
  replay_malformed: { zh: 'Replay 内容无法解析', en: 'Replay cannot be decoded' },
  replay_event_not_333: { zh: 'Replay 不是标准三阶', en: 'Replay is not standard 3×3' },
  replay_scramble_missing: { zh: 'Replay 缺少打乱', en: 'Replay has no scramble' },
  replay_scramble_mismatch: { zh: 'Replay 打乱与复盘来源不一致', en: 'Replay scramble differs from the source' },
  replay_moves_invalid: { zh: 'Replay 转动或时间序列无效', en: 'Replay moves or timestamps are invalid' },
  replay_time_invalid: { zh: 'Replay 总时间无效', en: 'Replay total time is invalid' },
  replay_not_solved: { zh: 'Replay 没有完整复原魔方', en: 'Replay does not solve the cube completely' },
};

function statusText(status: GroundTruthStatus): string {
  const text = STATUS_TEXT[status];
  return tr({ zh: text.zh, en: text.en });
}

function issueText(code: string): string {
  const text = ISSUE_TEXT[code];
  return text ? tr({ zh: text.zh, en: text.en }) : tr({zh:'需要进一步核对', en:'Further review required'});
}

function CandidateRow({ item, selected, onSelect }: {
  item: GroundTruthCandidate;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      className={`gt-candidate${selected ? ' is-selected' : ''}`}
      onClick={onSelect}
      aria-pressed={selected}
    >
      <span className="gt-candidate-main">
        <span className="gt-candidate-id">#{item.id}</span>
        <span className="gt-candidate-person">{item.person || tr({ zh: '未填写选手', en: 'No solver' })}</span>
      </span>
      <span className="gt-candidate-sub">
        <span>{item.value || tr({ zh: '无成绩', en: 'No result' })}</span>
        <span>{item.official}</span>
        <span className={`gt-status gt-status-${item.status}`}>{statusText(item.status)}</span>
        {item.sourceChanged ? <span className="gt-source-changed">{tr({ zh: '来源已变', en: 'Source changed' })}</span> : null}
      </span>
    </button>
  );
}

export default function ReconGroundTruthPage() {
  const [view, setView] = useQueryState('view', parseAsStringEnum(['smart', 'manual']).withDefault('smart'));
  const title = <select className="gt-filter-select gt-title-select" aria-label={tr({ zh: '查看内容', en: 'View' })} value={view}
    onChange={event => { void setView(event.target.value as 'smart' | 'manual'); }}>
    <option value="smart">{tr({ zh: '智能魔方回归测试', en: 'Smart cube regression tests' })}</option>
    <option value="manual">{tr({ zh: '人工复盘样例', en: 'Manual reconstruction cases' })}</option>
  </select>;
  return view === 'manual' ? <ManualGroundTruthPage title={title} /> : <RegressionResults title={title} />;
}

function ManualGroundTruthPage({ title }: { title: ReactNode }) {
  const pageSize = useIsMobile(700) ? 3 : 12;
  const user = useAuthUser();
  const isAdmin = useIsAdmin();
  const isZh = useLang() === 'zh';
  const [q, setQ] = useQueryState('q', parseAsString.withDefault('').withOptions({ history: 'replace' }));
  const [filter, setFilter] = useQueryState(
    'status',
    parseAsStringEnum<Filter>([...FILTERS]).withDefault('all').withOptions({ history: 'replace' }),
  );
  const [page, setPage] = useQueryState(
    'page', parseAsInteger.withDefault(1).withOptions({ history: 'replace' }),
  );

  const [data, setData] = useState<CandidatePage | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<GroundTruthDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [decisionStatus, setDecisionStatus] = useState<SavedGroundTruthStatus>('discussion');
  const [replay, setReplay] = useState('');
  const [note, setNote] = useState('');
  const [currentWrong, setCurrentWrong] = useState('');
  const [acknowledgeWarnings, setAcknowledgeWarnings] = useState(false);

  const loadCandidates = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setError(null);
    try {
      const next = await listGroundTruthCandidates({ q, status: filter, page, limit: pageSize });
      setData(next);
      setSelectedId((current) => {
        if (current && next.items.some((item) => item.id === current)) return current;
        return next.items[0]?.id ?? null;
      });
    } catch {
      setError(tr({zh:'候选列表加载失败，请重试。', en:'Could not load candidates. Please retry.'}));
    } finally {
      setLoading(false);
    }
  }, [filter, isAdmin, page, pageSize, q]);

  useEffect(() => {
    const timer = setTimeout(() => { void loadCandidates(); }, 180);
    return () => clearTimeout(timer);
  }, [loadCandidates]);

  useEffect(() => {
    if (!isAdmin || selectedId == null) {
      setDetail(null);
      return;
    }
    let active = true;
    setDetailLoading(true);
    setSaveError(null);
    getGroundTruthDetail(selectedId).then((next) => {
      if (!active) return;
      setDetail(next);
      setDecisionStatus(next.decision?.status ?? 'discussion');
      setReplay(next.decision?.replay ?? '');
      setNote(next.decision?.note ?? '');
      setCurrentWrong(next.decision?.currentWrong ?? '');
      setAcknowledgeWarnings(false);
    }).catch(() => {
      if (active) setSaveError(tr({zh:'复盘详情加载失败，请重试。', en:'Could not load reconstruction details. Please retry.'}));
    }).finally(() => {
      if (active) setDetailLoading(false);
    });
    return () => { active = false; };
  }, [isAdmin, selectedId]);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;
  const selected = useMemo(
    () => data?.items.find((item) => item.id === selectedId) ?? null,
    [data, selectedId],
  );

  const save = async () => {
    if (!detail) return;
    setSaving(true);
    setSaveError(null);
    try {
      const saved = await saveGroundTruthDecision(detail.source.id, {
        status: decisionStatus,
        replay: decisionStatus === 'confirmed' ? await resolveGroundTruthReplay(replay) : replay,
        note,
        currentWrong,
        acknowledgeWarnings,
      });
      setDetail((prev) => prev ? { ...prev, ...saved } : prev);
      await loadCandidates();
    } catch (e) {
      setSaveError(issueText(e instanceof Error ? e.message : String(e)));
    } finally {
      setSaving(false);
    }
  };

  if (!user || !isAdmin) {
    return (
      <main className="gt-page">
        <header className="gt-header">

          <PageHeading backHref="/recon">{title}</PageHeading>
        </header>
        <div className="gt-access">
          <ShieldCheck size={20} />
          <span>{tr({ zh: '此页面只对管理员开放。', en: 'This page is restricted to administrators.' })}</span>
          <WcaAuth />
        </div>
      </main>
    );
  }

  return (
    <main className="gt-page">
      <header className="gt-header">

        <div className="gt-title-row">
          <PageHeading backHref="/recon">{title}</PageHeading>
          <InfoTooltip iconSize={17} ariaLabel={tr({ zh: '样例说明', en: 'About these cases' })} content={tr({
            zh: '颜瑞民发布的标准三阶复盘，需逐条确认后纳入测试。',
            en: 'Standard 3×3 reconstructions published by Ruimin Yan. Each case requires manual approval before inclusion.',
          })} />
          <button type="button" className="gt-refresh" onClick={() => void loadCandidates()} disabled={loading}>
            <RefreshCw size={15} /> {tr({ zh: '刷新', en: 'Refresh' })}
          </button>
        </div>
      </header>

      <div className="gt-filters">
        <SearchInput
          value={q}
          onChange={(value) => { void setQ(value); void setPage(1); }}
          placeholder={tr({ zh: '按 ID、选手或比赛搜索', en: 'Search ID, solver or competition' })}
          className="gt-search"
          inputClassName="gt-search-input"
        />
        <label className="gt-filter-label">
          <span>{tr({ zh: '决定', en: 'Decision' })}</span>
          <select className="gt-filter-select" value={filter} onChange={(e) => { void setFilter(e.target.value as Filter); void setPage(1); }}>
            {FILTERS.map((value) => (
              <option value={value} key={value}>
                {value === 'all' ? tr({ zh: '全部', en: 'All' }) : statusText(value)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error ? <div className="gt-error"><AlertTriangle size={16} /> {error}</div> : null}

      <div className="gt-workbench">
        <section className="gt-candidates" aria-label={tr({ zh: '候选列表', en: 'Candidate list' })}>
          <div className="gt-section-head">
            <span>{tr({ zh: '候选', en: 'Candidates' })}</span>
            {data && <span>{data.total}</span>}
          </div>
          <div className="gt-candidate-list">
            {!data && !error && <ContentSkeleton variant="table" rows={pageSize} columns={2} label={tr({ zh: '正在加载候选…', en: 'Loading candidates…' })} />}
            {data?.items.map((item) => (
              <CandidateRow
                key={item.id}
                item={item}
                selected={item.id === selectedId}
                onSelect={() => setSelectedId(item.id)}
              />
            ))}
            {!loading && data?.items.length === 0 ? (
              <div className="gt-empty">{tr({ zh: '没有匹配的候选', en: 'No matching candidates' })}</div>
            ) : null}
          </div>
          <div className="gt-pages">
            <button className="gt-page-button" type="button" disabled={page <= 1} onClick={() => void setPage(page - 1)} aria-label={tr({ zh: '上一页', en: 'Previous page' })}>
              <ChevronLeft size={16} />
            </button>
            <span>{page} / {totalPages}</span>
            <button className="gt-page-button" type="button" disabled={page >= totalPages} onClick={() => void setPage(page + 1)} aria-label={tr({ zh: '下一页', en: 'Next page' })}>
              <ChevronRight size={16} />
            </button>
          </div>
        </section>

        <section className="gt-detail" aria-label={tr({ zh: '候选详情', en: 'Candidate details' })}>
          {(detailLoading || (!data && !error)) && <ContentSkeleton variant="article" media aspectRatio="3 / 1" rows={2} label={tr({ zh: '正在加载样例…', en: 'Loading case…' })} />}
          {!detailLoading && data && !detail ? <div className="gt-empty">{tr({ zh: '选择一条候选', en: 'Select a candidate' })}</div> : null}
          {!detailLoading && detail ? (
            <>
              <div className="gt-detail-head">
                <div>
                  <span className="gt-detail-id">#{detail.source.id}</span>
                  <h2>{detail.source.person || tr({ zh: '未填写选手', en: 'No solver' })}</h2>
                  <p>{[detail.source.value, reconLocation(detail.source, isZh), detail.source.date].filter(Boolean).join(' / ')}</p>
                </div>
                <Link href={`/recon/${detail.source.id}`} className="gt-source-link" prefetch={false}>
                  {tr({ zh: '打开复盘', en: 'Open recon' })} <ExternalLink size={14} />
                </Link>
              </div>

              {detail.sourceChanged ? (
                <div className="gt-warning"><AlertTriangle size={16} /> {tr({
                  zh: '公开复盘在上次决定后发生了变化，请重新核对并保存。',
                  en: 'The public reconstruction changed after the last decision. Review and save it again.',
                })}</div>
              ) : null}

              <div className={`gt-eligibility${detail.assessment.eligible ? ' is-ok' : ' is-blocked'}`}>
                {detail.assessment.eligible ? <CheckCircle2 size={17} /> : <AlertTriangle size={17} />}
                <div>
                  <strong>{detail.assessment.eligible
                    ? tr({ zh: '解法可复原', en: 'Solution solves' })
                    : tr({ zh: '不能确认纳入', en: 'Cannot be included' })}</strong>
                  {detail.assessment.blockers.length > 0 ? (
                    <span>{detail.assessment.blockers.map(issueText).join('；')}</span>
                  ) : null}
                </div>
              </div>

              {detail.assessment.warnings.length > 0 ? (
                <div className="gt-issues">
                  <span>{tr({ zh: '需要人工留意：', en: 'Manual review: ' })}</span>
                  {detail.assessment.warnings.map((code) => <span key={code}>{issueText(code)}</span>)}
                </div>
              ) : null}

              <div className="gt-manual-text">
                <h3>{tr({ zh: '测试文本', en: 'Test text' })}{detail.assessment.crossNormalized && <> <InfoTooltip content={tr({ zh: '已统一十字朝向。', en: 'Cross orientation normalized.' })} /></>}</h3>
                <pre>{detail.assessment.truth}</pre>
                {detail.assessment.truth !== [detail.source.scramble, detail.source.solution].join('\n') && <details>
                  <MoreToggle as="summary">{tr({ zh: '原文', en: 'Original' })}</MoreToggle>
                  <pre>{detail.source.scramble}{'\n'}{detail.source.solution}</pre>
                </details>}
              </div>

              <div className="gt-editor">
                <label>
                  <span>{tr({ zh: '决定', en: 'Decision' })}</span>
                  <select className="gt-decision-select" value={decisionStatus} onChange={(e) => setDecisionStatus(e.target.value as SavedGroundTruthStatus)}>
                    <option value="discussion">{statusText('discussion')}</option>
                    <option value="confirmed" disabled={!detail.assessment.eligible}>{statusText('confirmed')}</option>
                    <option value="rejected">{statusText('rejected')}</option>
                  </select>
                </label>
                <label htmlFor="gt-replay-url">
                  <span>{tr({ zh: '回放链接', en: 'Replay URL' })} <InfoTooltip content={tr({ zh: '纳入测试需提供同一次还原的计时器 share 或 replay 链接。没有原始记录时请选择待讨论。', en: 'Inclusion requires a timer share or replay URL for this solve. Choose Discuss if the original recording is unavailable.' })} /></span>
                  <textarea
                    autoComplete="off"
                    id="gt-replay-url"
                    className="gt-editor-textarea"
                    value={replay}
                    onChange={(e) => { setReplay(e.target.value); setSaveError(null); }}
                    rows={1}
                    spellCheck={false}
                    placeholder="https://cuberoot.me/zh/timer?share=…"
                  />
                </label>
                <label>
                  <span>{decisionStatus === 'confirmed'
                    ? tr({ zh: '备注（可选）', en: 'Note (optional)' })
                    : tr({ zh: '原因', en: 'Reason' })}</span>
                  <textarea autoComplete="off" className="gt-editor-textarea" value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
                </label>
                <details>
                  <MoreToggle as="summary">{tr({ zh: '错误输出（可选）', en: 'Incorrect output (optional)' })}</MoreToggle>
                  <textarea autoComplete="off" className="gt-editor-textarea" value={currentWrong} onChange={(e) => setCurrentWrong(e.target.value)} rows={6} spellCheck={false} />
                </details>
                {decisionStatus === 'confirmed' && detail.assessment.warnings.length > 0 ? (
                  <BoolToggle
                    value={acknowledgeWarnings}
                    onChange={setAcknowledgeWarnings}
                    label={tr({ zh: '已核对警告，确认纳入', en: 'Warnings reviewed; confirm inclusion' })}
                  />
                ) : null}
                {saveError ? <div className="gt-error"><AlertTriangle size={16} /> {saveError}</div> : null}
                <button
                  type="button"
                  className="gt-save"
                  onClick={() => void save()}
                  disabled={saving || (decisionStatus === 'confirmed' ? !replay.trim() : !note.trim())}
                >
                  <Save size={16} /> {saving ? tr({ zh: '保存中…', en: 'Saving…' }) : tr({ zh: '保存决定', en: 'Save decision' })}
                </button>
              </div>
            </>
          ) : null}
        </section>
      </div>
      {selected ? <span className="gt-selected-announcer" aria-live="polite">#{selected.id} {statusText(selected.status)}</span> : null}
    </main>
  );
}
