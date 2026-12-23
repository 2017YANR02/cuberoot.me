'use client';
import { useEffect, useState } from 'react';
import { roundChronologicalOrder } from '@cuberoot/shared/wca-round';
import { reviewKey, type ReportLine, type TimingReview } from '@cuberoot/shared/timing-review';
import { useLang, tr } from '@/i18n/tr';
import { useT } from '@/hooks/useT';
import { copyClipboardText } from '@/lib/clipboard';
import { displayCuberName } from '@/lib/cuber-name-display';
import { formatWcaResult } from '@/lib/wca-format-result';
import MoreToggle from '@/components/MoreToggle';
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
    <small>{!personal ? t('暂无公开的数帧报告。', 'No published frame counts yet.') : t('选中判罚项目并保存后，疑点会自动汇总到这里。其他用户主动公开的举报也会列入报告。',
      'Save an attempt with a selected issue to include it here. Reports shared by other users also appear here.')}</small>
  </section>;
  const count = new Set(data.map(reviewKey)).size;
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
    setFeedback(ok ? t('已复制', 'Copied') : t('复制失败，请展开报告手动复制', 'Copy failed. Expand and copy manually.'));
  }
  return <section className="trv trv-report">
    <div className="trv-bar">
      <strong>{t('自动报告', 'Automatic report')}</strong>
      <small>{t('涉及把次', 'Attempts')} {count}　{t('记录', 'Reports')} {data.length}</small>
      <span role="status">{feedback}</span>
      <button type="button" className="btn-primary" onClick={copy}>{t('复制报告', 'Copy report')}</button>
    </div>
    <small>{!personal ? t('仅显示公开的数帧结果。建议判罚供参考，最终以官方处理为准。',
      'Published frame counts only. Official decisions take precedence over suggestions.')
      : t('汇总自己的数帧疑点和其他用户公开的举报。建议判罚供参考，最终以官方处理为准。',
      'Your flagged attempts and reports shared by others. Official decisions take precedence over suggestions.')}</small>
    <div className="trv-report-scroll">
      <table aria-label={t('自动报告', 'Automatic report')}>
        <thead><tr>
          <th>{t('轮次和把次', 'Attempt')}</th><th>{t('成绩', 'Result')}</th>
          <th>{t('条款和疑点', 'Rules and issues')}</th><th>{t('建议成绩', 'Suggested result')}</th>
          <th>{t('起表和拍表', 'Start and stop')}</th><th>{t('状态', 'Status')}</th>
        </tr></thead>
        {rows.map(({ row, group, attempt, result, adjusted, rules, names, frames, status }, i) =>
          <tbody key={i}>
            {group && <tr><th colSpan={6}><div className="trv-bar">
              <b>{competitionName(row)}</b><span>{eventName(row.eventId)}</span><time>{row.date}</time>
            </div></th></tr>}
            <tr>
              <td>{attempt}</td><td>{result}</td><td><b>{rules}</b> {names}</td>
              <td><strong>{adjusted}</strong></td><td>{frames || '—'}</td><td>{status}</td>
            </tr>
          </tbody>)}
      </table>
    </div>
    <details>
      <MoreToggle as="summary">{t('预览复制文本', 'Preview plain text')}</MoreToggle>
      <pre>{text}</pre>
    </details>
  </section>;
}
