import { useMemo, useState } from 'react';
import type { RoundResult } from '@cuberoot/shared/timer';
import MoreToggle from '@/components/MoreToggle';
import { Flag } from '@/components/Flag';
import PersonLink from '@/components/PersonLink';
import Paginator from '@/components/wca-stats/Paginator';
import { useT } from '@/hooks/useT';
import { tr, useLang } from '@/i18n/tr';
import { formatWcaResult } from '@/lib/wca-format-result';
import { advancesFromRound, buildCompSimLeaderboard, comparisonPagination, type PracticeSession } from '@/lib/comp-sim';

export function HistoricalComparison({ session, result }: { session: PracticeSession; result: RoundResult }) {
  const t = useT();
  const isZh = useLang() === 'zh';
  const round = session.rounds[session.roundIndex];
  const leaderboard = useMemo(
    () =>
      session?.competition && round?.officialRows.length && result?.complete
        ? buildCompSimLeaderboard({
            officialRows: round.officialRows,
            result,
            sim: {
              wcaId: session.owner === 'guest' ? '' : session.owner,
              name: tr({ zh: '本次训练', en: 'This practice' }),
              countryIso2: '',
            },
            personalRecords: session.personalRecords,
          })
        : [],
    [session, round, result],
  );

  const ownIndex = leaderboard.findIndex((row) => row.kind === 'sim');
  const comparison = leaderboard[ownIndex];
  const condition = round?.detail.advancementCondition;
  const advances =
    comparison && condition && round
      ? comparison.best > 0 && advancesFromRound(comparison, condition, round.officialRows.length)
      : null;

  const [comparisonSize, setComparisonSize] = useState(50);
  const [requestedPage, setRequestedPage] = useState<number | null>(null);
  const { page, totalPages, offset } = comparisonPagination(leaderboard.length, comparisonSize, ownIndex, requestedPage);
  if (!comparison) return null;
  return (
    <>
      <strong>
        {t('模拟排名', 'Simulated rank')} #{comparison.rank} / {leaderboard.length}
        {advances !== null &&
          (advances ? t('，达到晋级条件', ', would advance') : t('，未达到晋级条件', ', would not advance'))}
      </strong>
      <details className="practice-comparison">
        <MoreToggle as="summary">
          {tr({ zh: '与历史比赛成绩对照', en: 'Compare with historical results' })}
        </MoreToggle>
        <p>
          {tr({
            zh: '这是训练成绩与已发布成绩的假设对照，不是实时比赛，也不会计入官方纪录。',
            en: 'This compares practice against published results. It is not a live competition or an official record.',
          })}
        </p>
        <p>
          {tr({ zh: '本次训练的对照排名', en: 'Your practice comparison rank' })}: #{comparison.rank}
        </p>
        <Paginator
          page={page}
          totalPages={totalPages}
          size={comparisonSize}
          pageSizeOptions={[25, 50, 100]}
          isZh={isZh}
          className="practice-pagination"
          onPageChange={setRequestedPage}
          onSizeChange={(size) => {
            setComparisonSize(size);
            setRequestedPage(null);
          }}
        />
        <div className="practice-table-scroll" data-table-scroll>
          <table className="sticky-thead">
            <thead>
              <tr>
                <th scope="col">{tr({ zh: '对照排名', en: 'Comparison rank' })}</th>
                <th scope="col" className="wca-person-column">{tr({ zh: '选手', en: 'Competitor' })}</th>
                <th scope="col">{tr({ zh: '成绩', en: 'Result' })}</th>
              </tr>
            </thead>
            <tbody>
              {leaderboard
                .slice(offset, offset + comparisonSize)
                .map((row) => (
                  <tr
                    key={`${row.kind}:${row.wcaId}`}
                    className={row.kind === 'sim' ? 'practice-own' : undefined}
                  >
                    <td>{row.rank}</td>
                    <td>
                      {row.kind === 'sim' ? (
                        tr({ zh: '本次训练', en: 'This practice' })
                      ) : (
                        <>
                          <PersonLink
                            flag={
                              <>
                                <Flag iso2={row.countryIso2} />{' '}
                              </>
                            }
                            wcaId={row.wcaId}
                            name={row.name}
                            isZh={isZh}
                          />
                        </>
                      )}
                    </td>
                    <td>
                      {formatWcaResult(
                        row.primary,
                        session.eventId,
                        round.config.format === 'ao5' || round.config.format === 'mo3' ? 'average' : 'single',
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}
