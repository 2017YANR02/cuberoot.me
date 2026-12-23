'use client';
import { useEffect, useRef, useState } from 'react';
import { Copy, Check } from '@app-foundation/icons/lucide';
import { roundChronologicalOrder } from '@cuberoot/shared/wca-round';
import { type ReportLine, type TimingReview } from '@cuberoot/shared/timing-review';
import { useLang, tr } from '@/i18n/tr';
import { useT } from '@/hooks/useT';
import { copyClipboardText } from '@/lib/clipboard';
import { displayCuberName } from '@/lib/cuber-name-display';
import { formatWcaResult } from '@/lib/wca-format-result';
import SettingsDialog from '@/components/SettingsDialog';
import { type CompetitionName, eventName, loadReport, states } from './review';
import { issueLabel, summarizeIssues } from './judging';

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
  const text = [attempt, result, '->', adjusted, rules && '(' + rules + ')', names, frames, status].filter(Boolean).join(' ');
  return { attempt, names, result, adjusted, rules, frames, status, text };
}

export default function AutoReport({ person, name, records, competitionName }: {
  person: string; name: string; records?: TimingReview[]; competitionName: CompetitionName;
}) {
  const t = useT();
  const isZh = useLang() === 'zh';
  const personal = records !== undefined;
  const [data, setData] = useState<ReportLine[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<number | null>(null);
  useEffect(() => () => { if (copyTimer.current) window.clearTimeout(copyTimer.current); }, []);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setData(null);
    setFailed(false);
    setFeedback('');
    loadReport(person, signal, personal ? 'personal' : 'public').then(rows => {
      if (signal.aborted) return;
      setData(rows.sort((a,b) => a.date.localeCompare(b.date) || a.compId.localeCompare(b.compId)
        || a.eventId.localeCompare(b.eventId) || roundChronologicalOrder(a.round) - roundChronologicalOrder(b.round)
        || a.attempt - b.attempt));
    }).catch(() => { if (!signal.aborted) setFailed(true); });
    const sync = () => setRefresh(n => n + 1);
    window.addEventListener('focus', sync);
    return () => { controller.abort(); window.removeEventListener('focus', sync); };
  }, [person, personal, records, refresh]);
  if (failed) return <button type="button" className="btn-secondary" onClick={() => setRefresh(n => n + 1)}>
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
          <th>{t('判罚', 'Penalty')}</th><th>{t('条款', 'Rules')}</th>
        </tr></thead>
        {rows.map(({ row, group, attempt, result, adjusted, rules, names }, i) =>
          <tbody key={i}>
            {group && <tr><th colSpan={4}><div className="trv-bar">
              <b>{competitionName(row)}</b><span>{eventName(row.eventId)}</span><time>{row.date}</time>
            </div></th></tr>}
            <tr>
              <td>{attempt}</td><td>{result}</td><td><strong>{adjusted}</strong></td>
              <td><b>{rules}</b> {names}</td>
            </tr>
          </tbody>)}
      </table>
    </div>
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
