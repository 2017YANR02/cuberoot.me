'use client';

import LiquidGlassChips from '@/components/LiquidGlassChips';
import { useCallback, useEffect, useRef, useState } from 'react';
import { parseAsStringEnum, useQueryState } from 'nuqs';
import { Flag } from '@/components/Flag';
import { CompactSelect } from '@/components/CompactSelect';
import MoreToggle from '@/components/MoreToggle';
import PersonLink from '@/components/PersonLink';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import { useT } from '@/hooks/useT';
import { competitionErrorMessage } from './competition-error';
import { competitionTitle } from '@/lib/competition-links';
import { useLang } from '@/i18n/tr';
import { displayCuberName } from '@/lib/cuber-name-display';
import { competitionDateTime } from '@/lib/competition-date';
import { eventDisplayName } from '@/lib/wca-events';
import { formatWcaResult } from '@/lib/wca-format-result';
import {
  generateCompetitionBrackets, getCompetitionBrackets,
  type CompetitionBracketMatch, type CompetitionBracketStanding, type CompetitionRegistration, type OnlineCompetition,
} from '@/lib/online-competition-api';
import { CompetitionLoadError } from './CompetitionLoadError';
import { CompetitionBracketTree } from './CompetitionBracketTree';
import { CompetitionRank, CompetitionReport, type ReportData } from './CompetitionReport';
import { competitionBracketRound } from './competition-results';
import { competitionDeviceName } from './CompetitionDraftForm';

export const competitionBracketTabs = ['bracket', 'live', 'standings', 'blocked'] as const;
export const competitionMatchPlayable = (match: CompetitionBracketMatch) => ['ready', 'in_progress'].includes(match.status);

export function useCompetitionBrackets(id: string | null, finalized: boolean) {
  const t = useT();
  const [snapshot, setSnapshot] = useState<{ id: string; brackets: Awaited<ReturnType<typeof getCompetitionBrackets>> } | null>(null);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision(value => value + 1), []);
  useEffect(() => {
    const competitionId = id;
    setError('');
    if (!competitionId) return;
    let active = true;
    let pending = false;
    const load = async () => {
      if (pending) return;
      pending = true;
      try {
        const result = await getCompetitionBrackets(competitionId);
        if (active) { setSnapshot({ id: competitionId, brackets: result }); setError(''); }
      } catch (cause) { if (active) setError(competitionErrorMessage(cause, t('对阵加载失败。', 'Could not load the bracket.'))); }
      finally { pending = false; }
    };
    void load();
    const timer = finalized ? null : setInterval(() => { if (document.visibilityState === 'visible') void load(); }, 6000);
    return () => { active = false; if (timer !== null) clearInterval(timer); };
  }, [id, finalized, revision, t]);

  return {
    brackets: snapshot?.id === id ? snapshot?.brackets ?? null : null,
    error,
    refresh,
  };
}

export function CompetitionBracket({ competition, registrations, manage, allowGeneration, bracket, offstage = false, finished = false }: {
  competition: OnlineCompetition; registrations: CompetitionRegistration[]; manage: boolean; allowGeneration: boolean;
  bracket: ReturnType<typeof useCompetitionBrackets>; offstage?: boolean; finished?: boolean;
}) {
  const t = useT();
  const lang = useLang();
  const [treeOpen, setTreeOpen] = useState(false);
  const [division, setDivision] = useState('');
  const [requestedTab, setTab] = useQueryState('bracketTab', parseAsStringEnum([...competitionBracketTabs]).withDefault('bracket'));
  const closed = finished || !!competition.finishedAt || !!competition.finalizedAt || competition.status === 'completed';
  const tab = closed && (requestedTab === 'live' || requestedTab === 'blocked') ? 'standings'
    : !manage && requestedTab === 'blocked' ? 'bracket' : requestedTab;
  const [busy, setBusy] = useState(false);
  const [generationError, setGenerationError] = useState('');
  const { brackets, error, refresh } = bracket;
  const region = useRef<HTMLElement>(null);
  useEffect(() => {
    if (tab !== 'blocked') return;
    region.current?.scrollIntoView?.({ block: 'start' });
    region.current?.focus({ preventScroll: true });
  }, [tab]);
  useEffect(() => {
    if (window.location.hash !== '#competition-bracket') return;
    if (offstage) setTreeOpen(true);
    document.getElementById('competition-bracket')?.scrollIntoView?.();
  }, [offstage]);

  const entryIds = new Set(registrations.filter(entry => ['confirmed', 'attended'].includes(entry.status)).map(entry => entry.id));
  const own = (match: CompetitionBracketMatch) => (!!match.playerA && entryIds.has(match.playerA)) || (!!match.playerB && entryIds.has(match.playerB));
  const ownMatches = brackets?.matches.filter(match => own(match) && (match.status === 'pending' || competitionMatchPlayable(match))) ?? [];
  const ownDivision = brackets?.standings.find(row => entryIds.has(row.id))?.ticketId;
  const primaryDivision = division || ownMatches[0]?.ticketId || ownDivision || competition.projects[0]?.id;
  const matches = brackets?.matches.filter(match => tab === 'blocked' || match.ticketId === primaryDivision) ?? [];
  const standings = brackets?.standings.filter(row => row.ticketId === primaryDivision) ?? [];
  const project = competition.projects.find(p => p.id === primaryDivision);
  const divisions = competition.projects.map(p => ({ value: p.id, label: `${eventDisplayName(p.project, lang === 'zh')} (${competitionDeviceName(p.device, t)})` }));
  function done(row: CompetitionBracketStanding) {
    return closed || row.placement != null || row.eliminationRound != null;
  }

  function reportData(row: CompetitionBracketStanding): ReportData {
    const division = competition.projects.find(item => item.id === row.ticketId);
    const event = division?.project ?? '333';
    return {
      competition: competitionTitle(competition, t),
      organizer: competition.organizationName,
      division: `${eventDisplayName(event, lang === 'zh')} (${competitionDeviceName(division?.device ?? 'ordinary', t)})`,
      name: displayCuberName(row.name, lang === 'zh'), rank: row.rank, final: !!competition.finalizedAt,
      date: competitionDateTime(row.recordedAt ?? competition.endsAt).slice(0, 10),
      metrics: [{ label: t('胜局', 'Games won'), value: String(row.wins) },
        { label: t('最佳单次', 'Best single'), value: row.best == null ? '—' : formatWcaResult(row.best, event, 'single') }],
    };
  }
  const ownReports = standings.filter(row => entryIds.has(row.id) && done(row));
  const labels = {
    winners: t('胜者组（BO3）', 'Winners (BO3)'), losers: t('败者组（BO3）', 'Losers (BO3)'),
    grand_final: t('总决赛（BO5）', 'Grand final (BO5)'),
  };

  async function generate() {
    setBusy(true); setGenerationError('');
    try { await generateCompetitionBrackets(competition.id); refresh(); }
    catch (cause) { setGenerationError(competitionErrorMessage(cause, t('对阵生成失败，请重试。', 'Could not generate the bracket. Try again.'))); }
    finally { setBusy(false); }
  }

  const tabs = [
    { value: 'bracket', label: t('对阵签表', 'Bracket') },
    ...(!closed ? [{ value: 'live', label: t('进行中桌台', 'Live tables') }] as const : []),
    ...(manage && !closed ? [{ value: 'blocked', label: t('阻塞桌台', 'Blocked tables') }] as const : []),
    { value: 'standings', label: t('名次', 'Standings') },
  ] as const;
  return <section id="competition-bracket" className="competition-bracket" ref={region} tabIndex={tab === 'blocked' ? -1 : undefined}>
    <LiquidGlassChips ariaLabel={t('赛事分区', 'Competition sections')} items={tabs} value={tab} onChange={setTab} />
    {tab !== 'blocked' && divisions.length > 1 && <CompactSelect className="competition-bracket-division" ariaLabel={t('对阵组别', 'Bracket division')}
      label={divisions.find(item => item.value === primaryDivision)?.label} value={primaryDivision ?? ''} items={divisions} onChange={setDivision} showArrow />}
    {generationError && <p role="alert" className="competition-error">{generationError}</p>}
    {error && <CompetitionLoadError message={error} retry={refresh} />}
    {!brackets && !error && <LoadingIndicator>{t('读取对阵…', 'Loading bracket…')}</LoadingIndicator>}
    {brackets && !brackets.generated && <p className="competition-muted">{t('报名截止后生成对阵。', 'The bracket is generated after registration closes.')}</p>}
    {manage && allowGeneration && !brackets?.generated && <button className="competition-primary" type="button" disabled={busy} onClick={() => void generate()}>{t('生成对阵', 'Generate bracket')}</button>}
    {brackets?.generated && matches.length === 0 && tab !== 'standings' && <p className="competition-muted">{t('该组别有效报名不足两位。', 'This division has fewer than two confirmed entries.')}</p>}
    {matches.length > 0 && tab !== 'standings' && (offstage && tab === 'bracket' ? <details className="competition-offstage-tree"
      open={treeOpen} onToggle={event => setTreeOpen(event.currentTarget.open)}>
      <MoreToggle as="summary">{t('展开对阵树', 'Show bracket tree')}</MoreToggle>
      <CompetitionBracketTree key={primaryDivision} matches={matches} labels={labels}
        watchCompetition={competition.slug || competition.id}
        ownMatch={ownMatches.find(match => match.ticketId === primaryDivision)} registrationIds={entryIds} />
    </details> : <CompetitionBracketTree key={primaryDivision} matches={matches} labels={labels}
      watchCompetition={manage ? undefined : competition.slug || competition.id}
      ownMatch={ownMatches.find(match => match.ticketId === primaryDivision)} registrationIds={entryIds} tableView={tab === 'live' || tab === 'blocked' ? tab : undefined} />)}
    {tab === 'standings' && <div className="competition-bracket-standings">
      <h3>{competition.finalizedAt ? t('最终名次', 'Final standings') : t('暂列名次', 'Provisional standings')}</h3>
      {!standings.length ? <p className="competition-muted">{t('暂无名次。', 'No standings yet.')}</p> : <>
        {standings[0].placement !== 'walkover' && <p className="competition-muted">{standings.every(row => row.placement === 'unranked')
          ? t('本组无人胜出，不排名。', 'No winner in this division. No ranks awarded.')
          : t('决赛结束后排名。淘汰轮次相同，依次比较胜局和最佳单次。', 'Ranks are awarded after the final. Games won and best single break ties in the same elimination round.')}</p>}
        <div className="competition-standings-scroll"><table className="sticky-thead"><thead><tr><th scope="col">{t('名次', 'Rank')}</th><th className="wca-person-column" scope="col">{t('选手', 'Competitor')}</th>
          <th scope="col">{t('最终阶段', 'Final stage')}</th><th scope="col">{t('大场战绩', 'Match W–L')}</th><th scope="col">{t('胜局', 'Games won')}</th><th scope="col">{t('最佳单次', 'Best')}</th></tr></thead>
          <tbody>{standings.map(row => {
            const stage = row.placement === 'champion' ? t('总决赛冠军', 'Champion')
              : row.placement === 'runner_up' ? t('总决赛亚军', 'Runner-up')
              : row.placement === 'walkover' ? t('单人轮空', 'Single-entry walkover')
              : row.placement === 'unranked' ? t('无名次', 'Unranked')
              : row.eliminationSide && row.eliminationRound ? competitionBracketRound(row.eliminationSide, row.eliminationRound, t) : '—';
            return <tr key={row.id} data-own={entryIds.has(row.id) || undefined}><td><CompetitionRank rank={row.rank} final={!!competition.finalizedAt} /></td>
              <th scope="row"><PersonLink wcaId={row.wcaId ?? ''} name={row.name} isZh={lang === 'zh'}
                flag={row.countryCode ? <Flag iso2={row.countryCode} spanClassName="country-flag" imgClassName="country-flag-ct" /> : <span className="competition-empty-flag" aria-hidden />} />
              </th>
              <td data-metric={offstage ? t('最终阶段', 'Stage') : undefined}>{stage}</td><td data-metric={offstage ? t('大场战绩', 'Match W–L') : undefined}>{row.matchWins != null && row.matchLosses != null ? `${row.matchWins}–${row.matchLosses}` : '—'}</td>
              <td data-metric={offstage ? t('胜局', 'Games won') : undefined}>{row.wins}</td><td data-metric={offstage ? t('最佳', 'Best') : undefined}>{row.best == null ? '—' : formatWcaResult(row.best, project?.project ?? '333', 'single')}</td>
            </tr>;
          })}</tbody>
        </table></div>
      </>}
      {ownReports.map(row => <CompetitionReport key={row.id} data={reportData(row)} share offstage={offstage} />)}
    </div>}
  </section>;
}
