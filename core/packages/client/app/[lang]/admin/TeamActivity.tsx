'use client';

import { useEffect, useState } from 'react';
import AppLink from '@/components/AppLink';
import MoreToggle from '@/components/MoreToggle';
import { useT } from '@/hooks/useT';
import { apiUrl } from '@/lib/api-base';
import { authHeaders, handleApi } from '@/lib/admin-api';
import { sessionFetch } from '@/lib/session-fetch';
import { contributions, dayBounds, workSummary, type Member, type ReportInterval } from '@/lib/team-activity';
import { DashboardChart } from './DashboardChart';

type Git = ReturnType<typeof contributions>;
type Hours = ReturnType<typeof workSummary>;
type Result<T> = {data:T} | {error:true} | null;
const hourLabels = Array.from({length:24}, (_,h) => String(h).padStart(2,'0')+':00');

async function load<T>(url: string, signal: AbortSignal): Promise<T> {
  return handleApi<T>(await sessionFetch(url,{headers:authHeaders(false),cache:'no-store',signal}));
}
export async function loadTeamWorkHours(days: number, signal: AbortSignal) {
  const {from,to} = dayBounds(days);
  const {members} = await load<{members:Member[]}>(apiUrl('/v1/workspace/members'),signal);
  const reports: ReportInterval[] = [];
  // The reports endpoint orders by work date descending and enforces visibility before pagination.
  for (let page=1; ; page++) {
    const batch = await load<{reports:ReportInterval[];hasMore:boolean}>(apiUrl('/v1/workspace/reports?page='+page),signal);
    reports.push(...batch.reports);
    if (!batch.hasMore || !batch.reports.length || batch.reports.at(-1)!.workDate < from) break;
  }
  return workSummary(members,reports,from,to);
}
export default function TeamActivity({ days, refresh }: { days:number; refresh:number }) {
  const t = useT();
  const [git,setGit] = useState<Result<Git>>(null), [work,setWork] = useState<Result<Hours>>(null);
  const [chart,setChart] = useState<'daily'|'hours'>('daily');
  const [selected,setSelected] = useState<string>(''), [worker,setWorker] = useState<number | null>(null);
  useEffect(() => {
    const controller = new AbortController(), {signal} = controller;
    setGit(null); setWork(null);
    void load<Git>('/api/admin/team-activity?days='+days,signal).then(data => {if (!signal.aborted) setGit({data});}).catch(() => {if (!signal.aborted) setGit({error:true});});
    void loadTeamWorkHours(days,signal).then(data => {if (!signal.aborted) setWork({data});}).catch(() => {if (!signal.aborted) setWork({error:true});});
    return () => controller.abort();
  },[days,refresh]);
  const history = git && 'data' in git ? git.data : null, members = work && 'data' in work ? work.data : null;
  const person = history?.people.find(p => p.id===selected) ?? history?.people[0];
  const dates = history ? Array.from({length:days}, (_,i) => new Date(Date.parse(history.from+'T00:00:00Z')+i*86400000).toISOString().slice(0,10)) : [];
  const logged = members?.find(p => p.id===worker) ?? members?.[0];
  const waiting = t('正在读取…','Loading…'), unavailable = t('读取失败，请刷新重试。','Could not load. Refresh to retry.');
  return <section className="team-activity" aria-label={t('团队开发','Team development')}>
    <h2>{t('团队开发','Team development')}</h2>
    <div className="admin-dashboard__grid">
      <section className="admin-dashboard__panel" data-site-surface="panel"><h3>{t('提交活跃度','Commit activity')}</h3>
        <p>{t('按非合并提交数排序，使用 Git 作者和提交中记录的作者当地时间。','Ranked by non-merge commits, using the Git author and the author’s recorded local time.')}</p>
        {!history ? <p role="status">{git ? unavailable : waiting}</p> : <>
          <div className="team-people">{history.people.map(p => <button key={p.id} type="button" className="team-person-option" aria-pressed={p.id===person?.id} onClick={() => setSelected(p.id)}>
            <span>{p.name}</span><progress max={history.people[0].count} value={p.count} aria-label={t('提交数','Commits')} /><b>{p.count.toLocaleString()}</b>
          </button>)}</div>
          {!person && <p>{t('该时段没有成员提交。','No contributor commits in this period.')}</p>}
          <small>{t('自动化账号提交','Automated commits')} {history.automated} · {history.revision.slice(0,8)} · {history.asOf.slice(0,10)} UTC</small>
          {history.shallow && <p role="status">{t('浅克隆，仅统计当前构建可见的历史。','Shallow checkout. Counts cover available history only.')}</p>}
          {person && <><h4>{person.name} · {person.activeDays} {t('个提交日','active days')}</h4>
            <label>{t('显示','Show')} <select className="admin-dashboard-select" value={chart} onChange={e=>setChart(e.target.value==='hours'?'hours':'daily')}>
              <option value="daily">{t('每日提交趋势','Daily commit trend')}</option><option value="hours">{t('24 小时提交分布','Commits by hour')}</option>
            </select></label>
            <DashboardChart label={chart==='daily'?t('每日提交趋势','Daily commit trend'):t('按作者当地小时统计提交','Commits by author-local hour')} labels={chart==='daily'?dates:hourLabels} series={[{name:t('提交','Commits'),type:'bar',data:chart==='daily'?dates.map(date=>person.daily[date] || 0):person.hours}]} />
            <details><MoreToggle as="summary">{t('最近提交','Latest commits')}</MoreToggle><ul>{person.latest.map(c => <li key={c.hash}><a href={'https://github.com/2017YANR02/cuberoot.me/commit/'+c.hash} target="_blank" rel="noreferrer">{c.title}</a> <small>{c.date.replace('T',' ')}</small></li>)}</ul></details>
          </>}
        </>}
      </section>
      <section className="admin-dashboard__panel" data-site-surface="panel"><h3>{t('成员已填报工时','Reported work hours')}</h3>
        <p>{t('按可见的已提交工作记录汇总；同日重叠时段合并。白天为填报时间 08:00–20:00，其余为夜间。','Visible submitted reports, with overlapping intervals counted once per day. Daytime is 08:00–20:00 on the report clock.')}</p>
        {!members ? <p role="status">{work ? unavailable : waiting}</p> : <>
          <div className="team-table"><table><thead><tr>{[t('成员','Member'),t('总工时','Hours'),t('白天','Day'),t('夜间','Night'),t('缺时段记录','Missing intervals')].map(h=><th key={h}>{h}</th>)}</tr></thead>
          <tbody>{members.map(p=><tr key={p.id}><th><button type="button" onClick={()=>setWorker(p.id)} aria-pressed={p.id===logged?.id}>{p.name}</button></th><td>{p.days?p.total:'—'}</td><td>{p.days?p.daytime:'—'}</td><td>{p.days?p.night:'—'}</td><td>{p.missing}</td></tr>)}</tbody></table></div>
          {logged?.days ? <><h4>{logged.name} · {logged.days} {t('个填报日','reported days')}</h4><DashboardChart label={t('填报工时分布','Reported hours by time of day')} labels={hourLabels} series={[{name:t('已填报小时','Reported hours'),type:'bar',data:logged.hours}]} /></> : <p>{t('所选成员在此时段没有可计时的记录。','No timed reports for this member in the selected period.')}</p>}
        </>}
        <AppLink href="/admin/team?section=communication" prefetch={false}>{t('查看团队工作记录','View team reports')}</AppLink>
      </section>
    </div>
  </section>;
}
