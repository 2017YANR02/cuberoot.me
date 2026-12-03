import type { ReactNode } from 'react';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { displayCuberName } from '@/lib/cuber-name-display';
import { formatWcaResult } from '@/lib/wca-format-result';
import type { CompetitionArenaAttempt, CompetitionDuelGame } from '@/lib/online-competition-api';
import { attemptText, attemptValue, competitionAo5, validResult } from './competition-results';

type DockAttempt = Pick<CompetitionArenaAttempt, 'attemptNumber' | 'centiseconds' | 'penalty'>;

export function ArenaAttemptsDock({ project, number, attempts, spectator = false, renderAttempt }: {
  project: string; number: number; attempts: DockAttempt[]; spectator?: boolean;
  renderAttempt?: (label: string, number: number) => ReactNode;
}) {
  const t = useT();
  const scores = attempts.flatMap(attempt => validResult(attempt) ?? []);
  const summary = competitionAo5(scores, project);
  const projectingFinalAttempt = number === 5 && scores.length === 4;
  return <div className="competition-arena-dock">
    <ol aria-label={spectator ? t('五把成绩', 'Five attempts') : t('个人五把成绩', 'Your five attempts')}>
      {Array.from({ length: 5 }, (_, index) => {
        const n = index + 1;
        const attempt = attempts.find(a => a.attemptNumber === n);
        const label = attempt?.penalty === '+2' ? formatWcaResult(attemptValue(attempt), project, 'single') : attemptText(attempt ?? null, project);
        return <li key={n} data-current={number === n || undefined} data-recorded={!!attempt?.penalty || undefined}
          aria-current={number === n ? 'step' : undefined}>
          <span>#{n}</span><strong data-dnf={attempt?.penalty === 'DNF' || undefined}>
            {renderAttempt ? renderAttempt(label, n) : label}
          </strong>
          {attempt?.penalty === '+2' && <small>+2</small>}
        </li>;
      })}
    </ol>
    <div className="competition-arena-summary">
      {scores.length > 0 && <span>{t('最佳', 'Best')} <strong>{formatWcaResult(summary.best, project, 'single')}</strong></span>}
      {scores.length >= 3 && (scores.length === 5 ? <span>Ao5 <strong>{formatWcaResult(summary.average, project, 'average')}</strong></span>
        : <span className="competition-arena-projection" data-final-attempt={projectingFinalAttempt || undefined}>
          {projectingFinalAttempt && <span>{t('第五把平均范围', 'Ao5 range before attempt 5')}</span>}
          <span>BPA <strong>{formatWcaResult(summary.bpa, project, 'average')}</strong></span>
          <span>WPA <strong>{formatWcaResult(summary.wpa, project, 'average')}</strong></span>
        </span>)}
    </div>
  </div>;
}

export function gameMargin(game: CompetitionDuelGame, project: string) {
  const own = game.ownResult ? attemptValue(game.ownResult) : -1;
  const opponent = game.opponentResult ? attemptValue(game.opponentResult) : -1;
  if (game.winner === 'draw' || own <= 0 || opponent <= 0 || own === opponent) return null;
  return `${game.winner === 'own' ? '−' : '+'}${formatWcaResult(Math.abs(own - opponent), project, 'single')}`;
}

export function ArenaDuelGames({ rows, project, a, b, renderReplay }: {
  rows: CompetitionDuelGame[]; project: string; a: string; b: string; renderReplay?: (game: CompetitionDuelGame) => ReactNode;
}) {
  const t = useT();
  const isZh = useLang() === 'zh';
  return <table className="competition-duel-games">
    <thead><tr><th scope="col">{t('局次', 'Game')}</th><th scope="col">{displayCuberName(a, isZh)}</th>
      <th scope="col">{t('胜负差', 'Margin')}</th><th scope="col">{displayCuberName(b, isZh)}</th></tr></thead>
    <tbody>{rows.map(game => <tr key={game.gameNumber} data-winner={game.winner}>
      <th scope="row" className="competition-code">G{game.gameNumber} {renderReplay?.(game)}</th>
      <td data-winner={game.winner === 'own' || undefined}>{attemptText(game.ownResult, project)}</td>
      <td>{game.winner === 'draw' ? t('平局加赛', 'Tiebreak game')
        : gameMargin(game, project) ?? (game.winner === 'own' ? t('胜', 'Won') : t('负', 'Lost'))}</td>
      <td data-winner={game.winner === 'opponent' || undefined}>{attemptText(game.opponentResult, project)}</td>
    </tr>)}</tbody>
  </table>;
}
