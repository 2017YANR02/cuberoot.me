'use client';

import { useCallback, useEffect, type ReactNode } from 'react';
import { CircleCheck } from 'lucide-react';
import AppLink from '@/components/AppLink';
import { CompactSelect } from '@/components/CompactSelect';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { displayCuberName } from '@/lib/cuber-name-display';
import { competitionHref, competitionWatchHref } from '@/lib/competition-links';
import { eventDisplayName } from '@/lib/wca-events';
import { getCompetitionSoloWatch, getCompetitionWatchMatch, type CompetitionBracketMatch, type CompetitionDuelGame, type CompetitionSoloWatchSeat, type OnlineCompetition } from '@/lib/online-competition-api';
import { ArenaDuelLayout, ArenaStage, ArenaStageUpper, CompetitionArenaFrame } from './CompetitionArenaFrame';
import { ArenaCountdown, ArenaDuelScore, ArenaIdentity, ArenaOpponentStrip, ArenaReadout, ArenaStatus, ArenaTop, arenaPersonReadout } from './CompetitionArenaParts';
import { ArenaAttemptsDock, ArenaDuelGames } from './CompetitionArenaScores';
import { competitionDeviceName } from './CompetitionDraftForm';
import { competitionMatchCode } from './competition-results';
import { ao5ReportData, CompetitionReport } from './CompetitionReport';
import { useCompetitionSnapshot } from './useCompetitionSnapshot';
import './competition-watch.css';

export function CompetitionWatchArena({ competition, matches, bracketError, retryBracket, selection, onSelect }: {
  competition: OnlineCompetition; matches?: CompetitionBracketMatch[]; bracketError: string; retryBracket: () => void;
  selection: string; onSelect: (id: string) => void;
}) {
  const t = useT();
  const lang = useLang();
  const live = matches?.filter(match => match.playerA && match.playerB && match.status === 'in_progress') ?? [];
  const ready = matches?.filter(match => match.playerA && match.playerB && match.status === 'ready') ?? [];
  const tables = [...live, ...ready];
  const automatic = selection === 'live';
  const selected = automatic ? tables[0] : matches?.find(match => match.id === selection);
  const matchId = automatic ? selected?.id : selection;
  if (selected && !tables.some(match => match.id === selected.id)) tables.push(selected);
  const options = [
    { value: 'live', label: t('自动跟随', 'Follow live') },
    ...tables.map(match => ({ value: match.id, label: `${competitionMatchCode(match)} — ${displayCuberName(match.nameA ?? '', lang === 'zh')} / ${displayCuberName(match.nameB ?? '', lang === 'zh')}` })),
  ];
  if (!automatic && !selected) options.push({ value: selection, label: t('指定桌台', 'Selected table') });
  const actions = options.length > 1 ? <CompactSelect className="competition-arena-watch-tables"
    ariaLabel={t('观赛桌台', 'Table to watch')} showArrow label={options.find(option => option.value === selection)?.label}
    value={selection} items={options} onChange={onSelect} /> : undefined;
  if (matchId) return <WatchedMatch key={matchId} competition={competition} id={matchId} target={selected} actions={actions} />;
  return <CompetitionArenaFrame duel header={<ArenaTop competition={competition} spectating
    project={competition.projects[0]?.project ?? '333'} round="" status={null} actions={actions} />}>
    <div className="competition-arena-loading">
      {bracketError ? <WatchUnavailable retry={retryBracket} />
        : matches ? <p className="competition-muted" role="status">
          {competition.finishedAt || competition.status === 'completed' ? t('比赛已结束。', 'The competition has ended.')
            : t('暂无进行中的对局。桌台就绪后会自动显示。', 'No matches are live. A table will appear when it is ready.')}
        </p> : <LoadingIndicator>{t('正在读取桌台…', 'Loading tables…')}</LoadingIndicator>}
    </div>
  </CompetitionArenaFrame>;
}

function WatchedMatch({ competition, id, target, actions }: {
  competition: OnlineCompetition; id: string; target?: CompetitionBracketMatch; actions?: ReactNode;
}) {
  const t = useT();
  const lang = useLang();
  const eventId = competition.id;
  const load = useCallback((matchId: string) => getCompetitionWatchMatch(eventId, matchId), [eventId]);
  const { snapshot, error, refresh } = useCompetitionSnapshot(id, load, competition.finalizedAt ? 0 : 2500);
  const match = snapshot?.value;
  const offset = snapshot?.offset ?? 0;
  if (!match) return <CompetitionArenaFrame duel header={<ArenaTop competition={competition} spectating
    project={target?.project ?? competition.projects[0]?.project ?? '333'}
    round={target ? competitionMatchCode(target) : ''} status={null} actions={actions} />}>
    <div className="competition-arena-loading">
      {error ? <WatchUnavailable retry={refresh} /> : <LoadingIndicator>{t('正在读取赛况…', 'Loading match…')}</LoadingIndicator>}
    </div>
  </CompetitionArenaFrame>;

  const [a, b] = match.players;
  const done = match.status === 'completed';
  const countdown = match.startsAt && Date.parse(match.startsAt) > Date.parse(match.serverNow) ? Date.parse(match.startsAt) - offset : null;
  const start = countdown === null ? match.startsAt : null;
  const smart = match.device === 'smart';
  const games: CompetitionDuelGame[] = match.history.map(game => ({
    gameNumber: game.gameNumber, ownResult: game.resultA, opponentResult: game.resultB,
    winner: game.winner === 'a' ? 'own' : game.winner === 'b' ? 'opponent' : 'draw',
  }));
  const last = games.at(-1);
  const resting = !done && !start && !!last;
  const game = resting || done ? last?.gameNumber : match.gameNumber;
  const code = competitionMatchCode(target ?? match);
  const round = game ? `${code} ${t(`第 ${game} 局`, `Game ${game}`)}` : code;
  const winner = match.players.find(player => player.side === match.winner);
  const winnerName = displayCuberName(winner?.name ?? '', lang === 'zh');
  const readout = arenaPersonReadout(start, a.inspectAt, a.solveAt, offset, resting ? last.ownResult : a.result, null, smart);
  const opponent = arenaPersonReadout(start, b.inspectAt, b.solveAt, offset, b.result, null, smart);
  const score = <ArenaDuelScore a={a} b={b} bestOf={match.bestOf} scoreA={a.score} scoreB={b.score} />;
  const history = games.length > 0 && <ArenaDuelGames rows={games} project={match.project} a={a.name} b={b.name} />;
  const feedback = error && <WatchUnavailable retry={refresh} stale />;
  return <CompetitionArenaFrame duel stage={done ? 'report' : resting ? 'rest' : readout.stage}
    header={<ArenaTop competition={competition} spectating project={match.project} round={round} actions={actions}
      status={resting ? <span className="competition-arena-status">{t('局间休息', 'Intermission')}</span>
        : <ArenaStatus readout={readout} countdownAt={countdown} finished={Number(!!a.result) + Number(!!b.result)}
          total={2} automatic={smart} showSolveLimit={false} completed={done} matchOnly ready={a.ready && b.ready} correction={false} />} />}
    report={done} fitViewport={!done}>
    <ArenaDuelLayout smart={smart} report={done}>
      {done ? <div className="competition-arena-report-scroll"><div className="competition-duel-report" data-arena-content>
        <section className="competition-duel-result">
          <div><CircleCheck size={26} aria-hidden /><h2>{winnerName ? t(`${winnerName} 获胜`, `${winnerName} wins`) : t('本场结束', 'Match complete')}</h2></div>
          <p className="competition-muted"><span className="competition-code">{code} (BO{match.bestOf})</span></p>
          {score}
        </section>
        {history}
        {feedback}
      </div></div> : <>
        {score}
        <div className="competition-duel-support">
          <ArenaOpponentStrip label={displayCuberName(b.name, lang === 'zh')} project={match.project} readout={opponent}
            ready={b.ready} resting={resting} lastResult={last?.opponentResult} automatic={smart} />
        </div>
        <ArenaStage duel>
          <ArenaStageUpper>
            {countdown !== null && match.gameNumber && <ArenaCountdown key={match.gameNumber} at={countdown} number={match.gameNumber} duel />}
          </ArenaStageUpper>
          <div className="competition-stage-center competition-timing-face" data-timer role="group"
            aria-label={displayCuberName(a.name, lang === 'zh')}>
            {(start || resting) && <ArenaReadout value={readout} project={match.project} automatic={smart} spectator />}
          </div>
          <div className="competition-stage-reading">{history}{feedback}</div>
        </ArenaStage>
      </>}
    </ArenaDuelLayout>
  </CompetitionArenaFrame>;
}

function WatchUnavailable({ retry, stale = false }: { retry: () => void; stale?: boolean }) {
  const t = useT();
  return <div role="alert">
    <p>{stale ? t('赛况更新失败，显示最近一次收到的赛况。', 'Could not refresh. Showing the last update.')
      : t('暂时无法读取赛况。', 'Live updates are currently unavailable.')}</p>
    <button type="button" className="competition-secondary" onClick={retry}>{t('重试', 'Retry')}</button>
  </div>;
}

function soloSeatStatus(seat: CompetitionSoloWatchSeat, t: ReturnType<typeof useT>) {
  if (seat.status === 'finished') return t('已完赛', 'Finished');
  if (seat.status === 'closed') return t('场次已结束', 'Session ended');
  if (seat.status === 'active') return t(`第 ${seat.attemptNumber} 把`, `Attempt ${seat.attemptNumber}`);
  return t('等待开始', 'Waiting to start');
}

export function CompetitionSoloTables({ competition }: { competition: OnlineCompetition }) {
  const t = useT();
  const lang = useLang();
  const { snapshot, error, refresh } = useCompetitionSnapshot(competition.id, getCompetitionSoloWatch, competition.finalizedAt ? 0 : 6000);
  const seats = snapshot?.value.seats;
  useEffect(() => {
    if (window.location.hash === '#competition-solo-tables') document.getElementById('competition-solo-tables')?.scrollIntoView();
  }, []);
  return <section id="competition-solo-tables" className="competition-results">
    <h2>{t('参赛席', 'Competitor seats')}</h2>
    {seats?.length ? <div className="competition-result-scroll"><table className="competition-result-table competition-solo-tables">
      <thead><tr>
        <th scope="col" className="wca-person-column">{t('选手', 'Competitor')}</th><th scope="col">{t('组别', 'Division')}</th>
        <th scope="col">{t('状态', 'Status')}</th><th scope="col">{t('观赛', 'Watch')}</th>
      </tr></thead>
      <tbody>{seats.map(seat => <tr key={seat.id}>
        <th scope="row"><ArenaIdentity person={seat} /></th>
        <td>{eventDisplayName(seat.project, lang === 'zh')} ({competitionDeviceName(seat.device, t)})</td>
        <td>{soloSeatStatus(seat, t)}</td>
        <td><AppLink href={competitionWatchHref(competition.slug || competition.id, seat.id)} prefetch={false}
          aria-label={t(`观赛 ${displayCuberName(seat.name, lang === 'zh')}`, `Watch ${displayCuberName(seat.name, lang === 'zh')}`)}>
          {t('观赛', 'Watch')}
        </AppLink></td>
      </tr>)}</tbody>
    </table></div> : seats ? <p className="competition-muted" role="status">{t('选手检录后会出现在这里。', 'Seats appear after competitors check in.')}</p>
      : !error && <LoadingIndicator>{t('正在读取参赛席…', 'Loading competitor seats…')}</LoadingIndicator>}
    {error && <WatchUnavailable retry={refresh} stale={!!seats} />}
  </section>;
}

export function CompetitionSoloWatchArena({ competition, id }: { competition: OnlineCompetition; id: string }) {
  const t = useT();
  const lang = useLang();
  const eventId = competition.id;
  const load = useCallback((entry: string) => getCompetitionSoloWatch(eventId, entry), [eventId]);
  const { snapshot, error, refresh } = useCompetitionSnapshot(id, load, competition.finalizedAt ? 0 : 2500);
  const seat = snapshot?.value.seats[0];
  const offset = snapshot?.offset ?? 0;
  const countdown = seat?.status === 'waiting' && seat.startsAt && snapshot
    && Date.parse(seat.startsAt) > Date.parse(snapshot.value.serverNow) ? Date.parse(seat.startsAt) - offset : null;
  const results = seat?.results ?? [];
  const latest = results.at(-1);
  const smart = seat?.device === 'smart';
  const inAttempt = seat?.status === 'active';
  const number = (countdown !== null && latest ? latest.attemptNumber : seat?.attemptNumber) ?? 1;
  const readout = arenaPersonReadout(inAttempt ? seat.startsAt : null, seat?.inspectAt, seat?.solveAt, offset,
    inAttempt ? null : latest, null, smart);
  const done = seat?.status === 'finished' || seat?.status === 'closed';
  const report = seat?.status === 'finished' && results.length === 5 && ao5ReportData(competition, {
    ...seat, attempts: results, displayName: seat.name, finalizedAt: competition.finalizedAt ?? null,
  }, t, lang);
  const project = seat?.project ?? competition.projects[0]?.project ?? '333';
  const actions = <AppLink className="competition-secondary" href={`${competitionHref(competition.slug || eventId)}#competition-solo-tables`} prefetch={false}>
    {t('参赛席', 'Competitor seats')}
  </AppLink>;
  const feedback = error && <WatchUnavailable retry={refresh} stale={!!seat} />;
  return <CompetitionArenaFrame report={!!report} fitViewport={!!seat && !done} running={readout.stage === 'running'}
    header={<ArenaTop competition={competition} spectating project={project}
      round={seat && !done ? t(`第 ${number} 把（共 5 把）`, `Attempt ${number} of 5`) : 'Ao5'} actions={actions}
      status={seat && (done ? <span className="competition-arena-status">{soloSeatStatus(seat, t)}</span>
        : <ArenaStatus readout={readout} countdownAt={countdown} finished={0} total={0} automatic={smart} completed={false} ready correction={false} />)} />}>
    {report ? <div className="competition-arena-report-scroll"><div className="competition-duel-report" data-arena-content>
      <ArenaIdentity person={seat} />
      <CompetitionReport data={report} share={false} />
      {feedback}
    </div></div>
      : seat ? <div className="competition-arena-grid" data-focus data-arena-content>
        <ArenaStage stage={readout.stage}>
          <ArenaStageUpper>
            <ArenaIdentity person={seat} />
            {countdown !== null && seat.attemptNumber && <ArenaCountdown key={seat.attemptNumber} at={countdown} number={seat.attemptNumber} />}
          </ArenaStageUpper>
          <div className="competition-stage-center competition-timing-face" data-timer>
            {readout.stage !== 'idle' && <ArenaReadout value={readout} project={seat.project} automatic={smart} spectator />}
          </div>
          <div className="competition-stage-reading">
            {inAttempt && !seat.synchronized && readout.stage === 'scrambling' && <p role="status">{t('等待本把成绩', 'Waiting for the attempt result')}</p>}
            {feedback}
          </div>
          <div className="competition-stage-dock">
            <ArenaAttemptsDock attempts={results} number={number} project={seat.project} spectator />
          </div>
        </ArenaStage>
      </div> : <div className="competition-arena-loading">
        {feedback || <LoadingIndicator>{t('正在读取赛况…', 'Loading match…')}</LoadingIndicator>}
      </div>}
  </CompetitionArenaFrame>;
}
