'use client';
import { Fragment, useEffect, useRef, useState } from 'react';
import { Copy, Check } from '@app-foundation/icons/lucide';
import { roundChronologicalOrder } from '@cuberoot/shared/wca-round';
import { type ReportLine, type TimingReview } from '@cuberoot/shared/timing-review';
import { useLang, tr } from '@/i18n/tr';
import { useT } from '@/hooks/useT';
import { copyClipboardText } from '@/lib/clipboard';
import { displayCuberName } from '@/lib/cuber-name-display';
import { formatWcaResult } from '@/lib/wca-format-result';
import SettingsDialog from '@/components/SettingsDialog';
import { PenaltyGuide } from './ReviewResult';
import { type CompetitionName, eventName, loadReport, states } from './review';
import { issueLabel, ruleCodes, ruleHref, summarizeIssues } from './judging';

function describe(row: ReportLine) {
  const { rules, recommendation } = summarizeIssues(row);
  const round = ['f', 'c'].includes(row.round) ? tr({ zh: '决赛', en: 'Final' }) : 'R' + row.round.toUpperCase();
  const result = formatWcaResult(row.value, row.eventId, 'single');
  const timed = row.value > 0 && !['333fm', '333mbf', '333mbo'].includes(row.eventId);
  const adjusted = timed && recommendation.startsWith('+')
    ? formatWcaResult(row.value + Number(recommendation) * 100, row.eventId, 'single') + ' (' + recommendation + ')'
    : recommendation || tr({ zh: '待定', en: 'TBD' });
  const status = row.state === 'published' ? tr({ zh: '用户举报', en: 'User report' }) : tr(states[row.state]);
  const attempt = round + ' A' + row.attempt;
  const names = row.issues.map(i => tr(issueLabel(row, i))).join(', ');
  const frames = row.start != null && row.end != null ? '#' + row.start + '–#' + row.end : '';
  const text = [attempt, result, '->', adjusted, rules && '(' + rules + ')'].filter(Boolean).join(' ');
  return { attempt, names, result, adjusted, rules, frames, status, text };
}

export default function AutoReport({ person, name, records, competitionName }: {
  person: string; name: string; records?: TimingReview[]; competitionName: CompetitionName;
}) {
  const t = useT();
  const lang = useLang();
  const isZh = lang === 'zh';
  const personal = records !== undefined;
  const [data, setData] = useState<ReportLine[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<number | null>(null);
  const loadedSource = useRef<string | null>(null);
  const hasData = useRef(false);
  useEffect(() => () => { if (copyTimer.current) window.clearTimeout(copyTimer.current); }, []);
  useEffect(() => {
    const source = `${person}:${personal ? 'personal' : 'public'}`;
    const sourceChanged = loadedSource.current !== source;
    loadedSource.current = source;
    if (sourceChanged) {
      hasData.current = false;
      setData(null);
      setFailed(false);
      setFeedback('');
      setPreviewOpen(false);
    } else if (!hasData.current) {
      setFailed(false);
    }
    let request: AbortController | undefined;
    function fetchReport(initial: boolean) {
      request?.abort();
      const { signal } = request = new AbortController();
      loadReport(person, signal, personal ? 'personal' : 'public').then(rows => {
        if (signal.aborted) return;
        hasData.current = true;
        setFailed(false);
        setData(rows.sort((a,b) => a.date.localeCompare(b.date) || a.compId.localeCompare(b.compId)
          || a.eventId.localeCompare(b.eventId) || roundChronologicalOrder(a.round) - roundChronologicalOrder(b.round)
          || a.attempt - b.attempt));
      }).catch(() => {
        if (!signal.aborted && initial) setFailed(true);
      });
    }
    fetchReport(!hasData.current);
    const sync = () => fetchReport(false);
    window.addEventListener('focus', sync);
    return () => { request?.abort(); window.removeEventListener('focus', sync); };
  }, [person, personal, records, retry]);
  if (failed) return <button type="button" className="btn-secondary" onClick={() => setRetry(n => n + 1)}>
    {t('重新读取数帧报告', 'Reload frame count report')}</button>;
  if (!data) return <p>{t('正在生成数帧报告…', 'Preparing frame count report…')}</p>;
  if (!data.length) return <section className="trv trv-report">
    <strong>{t('自动报告', 'Automatic report')}</strong>
    <small>{t('暂无可显示的判罚建议', 'No suggested penalties to show.')}</small>
  </section>;
  const lines = [[displayCuberName(name, isZh), person, t('数帧报告', 'Frame count report')].join('  '),
    t('以下为数帧疑点和建议判罚，最终以官方处理为准。', 'These are reported concerns and suggested penalties. Official decisions take precedence.')];
  const rows = data.map((row, i) => {
    const prev = data[i-1];
    const nextComp = !prev || prev.compId !== row.compId;
    if (nextComp) lines.push('', [competitionName(row), row.date].filter(Boolean).join('  '));
    if (nextComp || prev.eventId !== row.eventId) lines.push(eventName(row.eventId));
    const info = describe(row);
    lines.push(info.text);
    return { ...info, row, group: nextComp || prev.eventId !== row.eventId };
  });
  const text = lines.join('\n');
  async function copy() {
    const ok = await copyClipboardText(text).catch(() => false);
    if (copyTimer.current) window.clearTimeout(copyTimer.current);
    setCopied(ok);
    setFeedback(ok ? '' : t('复制失败，请手动全选复制', 'Copy failed. Select and copy manually.'));
    if (ok) copyTimer.current = window.setTimeout(() => setCopied(false), 2000);
  }
  return <section className="trv trv-report">
    <div className="trv-report-actions">
      <button type="button" className="btn-primary" onClick={() => setPreviewOpen(true)}>{t('预览报告', 'Preview report')}</button>
    </div>
    <div className="trv-report-scroll">
      <table aria-label={t('自动报告', 'Automatic report')}>
        <thead><tr>
          <th>{t('轮次和把次', 'Attempt')}</th><th>{t('成绩', 'Result')}</th>
          <th>{t('判罚', 'Penalty')}</th><th>{t('规则', 'Rules')}</th>
        </tr></thead>
        {rows.map(({ row, group, attempt, result, adjusted }, i) =>
          <tbody key={i}>
            {group && <tr><th colSpan={4}><div className="trv-bar">
              <b>{competitionName(row)}</b><span>{eventName(row.eventId)}</span><time>{row.date}</time>
            </div></th></tr>}
            <tr>
              <td>{attempt}</td><td>{result}</td><td><strong>{adjusted}</strong></td>
              <td>{(() => {
                const codes = ruleCodes(row);
                if (!codes.length) return '—';
                return codes.map((code, idx) => {
                  const href = ruleHref(code, lang);
                  return (
                    <Fragment key={code}>
                      {idx > 0 && ', '}
                      {href ? (
                        <a
                          className="trv-rule-link"
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={t(`查看 WCA 规则 ${code}`, `Open WCA Regulation ${code}`)}
                        >
                          {code}
                        </a>
                      ) : <b>{code}</b>}
                    </Fragment>
                  );
                });
              })()}</td>
            </tr>
          </tbody>)}
      </table>
    </div>
    <PenaltyGuide date={data.at(-1)?.date} />
    {previewOpen && (
      <SettingsDialog
        heading={
          <div className="trv-preview-heading">
            <h2>{t('预览报告', 'Preview report')}</h2>
            <button
              type="button"
              className="btn-primary trv-copy-icon-btn"
              onClick={copy}
              aria-label={copied ? t('已复制', 'Copied') : t('复制报告', 'Copy report')}
              title={copied ? t('已复制', 'Copied') : t('复制', 'Copy')}
            >
              {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
            </button>
          </div>
        }
        label={t('预览报告', 'Preview report')}
        panelClassName="trv-editor trv-preview-dialog"
        onClose={() => setPreviewOpen(false)}
      >
        <div className="trv">
          {feedback && <span role="alert">{feedback}</span>}
          <pre className="trv-preview-text">{text}</pre>
        </div>
      </SettingsDialog>
    )}
  </section>;
}
