'use client';

import { useState, type ReactNode } from 'react';
import { useSettings } from '../timer/_lib/settings';
import { TimerPenaltyActions, TimerScrambleStrip } from '@cuberoot/timer-ui';
import { formatMs, fromWcaSpelling, type RoundResult, type Solve } from '@cuberoot/shared/timer';
import { LogOut, Timer } from '@app-foundation/icons/lucide';
import { roundTypeName } from '@/lib/comp-schedule';
import { useLang } from '@/i18n/tr';
import { useT } from '@/hooks/useT';
import { TimerPracticeUrlProvider } from '@/lib/timer-practice-url-adapter';
import type { PracticeSession } from '@/lib/comp-sim';
import SoloView from '../timer/_shell/SoloView';
import ManualEntryModal from '../timer/_components/ManualEntryModal';
import '../timer/_shell/timer-stage-assessment.css';
import '../timer/_shell/timer-toolbar-spacing.css';
import '@cuberoot/timer-ui/timer-penalty-actions.css';
import { displayMs } from './RoundReview';
import { AttemptNotes } from './AttemptNotes';

export default function PracticeClock({
  session,
  result,
  onLeave,
  onRecord,
  onEdit,
  messages,
}: {
  session: PracticeSession;
  result: RoundResult;
  onLeave(): void;
  onRecord(solve: Solve): void;
  onEdit(index: number, patch: Partial<Solve>, issue?: PracticeSession['issue']): void;
  messages: ReactNode;
}) {
  const t = useT();
  const settings = useSettings();
  const language = useLang();
  const [active, setActive] = useState(false);
  const [manual, setManual] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const round = session.rounds[session.roundIndex];
  const event = fromWcaSpelling(session.eventId);
  const scramble = round.group.scrambles[result.done].scramble;
  const last = session.solves.at(-1);
  const config = round.config;
  const disabled = manual || editing !== null;
  const record = (solve: Solve) => {
    setManual(false);
    onRecord({ ...solve, scramble, event });
  };
  const penalty = (id: string, value: Solve['penalty']) => {
    if (last && last.timeMs > 0 && id === last.id && value !== 'DNS' && !active)
      onEdit(result.done - 1, { penalty: value });
  };
  return (
    <TimerPracticeUrlProvider>
      <SoloView
        assessment={{
          competition: {
            event,
            attempt: result.done,
            onCommentLast: () => {
              if (last) setEditing(result.done - 1);
            },
            // The same grid cell reserves the tallest natural strip at the current font and width.
            // Its inert copies never take focus, accept gestures or enter the accessibility tree.
            scrambleSizing: (
              <div className="practice-scramble-sizing" inert aria-hidden="true">
                {round.group.scrambles.map((item) => (
                  <TimerScrambleStrip
                    key={item.scramble_num}
                    scramble={item.scramble}
                    compact={settings.compactScramble}
                    font={settings.scrambleFont}
                    fontScale={settings.scrambleFontScale}
                    copiedLabel=""
                    verificationLabels={{ copiedCorrection: '' }}
                  />
                ))}
              </div>
            ),
            sourceLabel: round.officialRows.length ? t('历届真题', 'Past rounds') : t('随机', 'Random'),
            scramble,
            voice: session.voice,
            onActiveChange: setActive,
          },
          solves: session.solves,
          blocked: disabled,
          onSolve: record,
          onPenalty: penalty,
          onExit: onLeave,
          progress: (
            <section className="course-timer-heading stage-test-progress practice-round" data-no-timer>
              <div className="course-timer-line">
                <strong>
                  <Timer size={17} />
                  {t('赛前训练', 'Competition practice')} <small>{config.format.toUpperCase()}</small>
                </strong>
                <span role="status">
                  {t(
                    `第 ${result.done + 1} / ${result.attempts} 把`,
                    `Attempt ${result.done + 1} of ${result.attempts}`,
                  )}
                </span>
              </div>
              <div className="practice-rules">
                {session.competition && (
                  <span>
                    {session.competition.name} / {roundTypeName(round.roundTypeId, language === 'zh')}
                  </span>
                )}
                {session.targetMs !== null && (
                  <span>
                    {t('目标', 'Target')} {formatMs(session.targetMs)}
                  </span>
                )}
                {result.cutoffActive && config.cutoffMs !== null && (
                  <span>
                    {result.cutoffMade
                      ? t(`已过线（${formatMs(config.cutoffMs)}）`, `Cutoff met (${formatMs(config.cutoffMs)})`)
                      : t(
                        `前 ${result.cutoffPhase} 把中至少一把快于 ${formatMs(config.cutoffMs)}`,
                        result.cutoffPhase === 1
                          ? `Get under ${formatMs(config.cutoffMs)} on your first solve.`
                          : result.cutoffPhase === 2
                            ? `Get under ${formatMs(config.cutoffMs)} on either of your first two solves.`
                            : `Get under ${formatMs(config.cutoffMs)} on at least one of your first ${result.cutoffPhase} solves.`,
                      )}
                  </span>
                )}
                {config.limitMs !== null && (
                  <span>
                    {config.cumulative ? t('累计时限', 'Cumulative limit') : t('时限', 'Time limit')}{' '}
                    {formatMs(config.limitMs)}
                  </span>
                )}
              </div>
              <ol
                className="stage-test-scores"
                style={{ gridTemplateColumns: `repeat(${result.attempts},minmax(0,1fr))` }}
              >
                {result.list.map(({ solve, ms }, index) => (
                  <li
                    key={index}
                    data-filled={!!solve || undefined}
                    aria-current={index === result.done ? 'step' : undefined}
                  >
                    {solve ? (
                      <button type="button" className="practice-score" disabled={active} onClick={() => setEditing(index)}>
                        {solve.penalty === 'DNS' ? 'DNS' : displayMs(ms, session.eventId)}
                        {solve.penalty === '+2' ? ' +' : ''}
                      </button>
                    ) : (
                      <span>{index + 1}</span>
                    )}
                  </li>
                ))}
              </ol>
              {messages}
            </section>
          ),
          statistics: (
            <div className="stage-test-controls" data-no-timer>
              {last && last.penalty !== 'DNS' && (
                <div className="course-penalty">
                  <span>{t('上一把', 'Last solve')}</span>
                  <TimerPenaltyActions
                    language={language}
                    disabled={active || last.timeMs <= 0}
                    value={last.penalty === 'DNF' ? 'dnf' : last.penalty}
                    onChange={(v) => penalty(last.id, v === 'dnf' ? 'DNF' : v)}
                  />
                </div>
              )}
              <button className="course-quiet-action" disabled={active} onClick={() => setManual(true)}>
                {t('手动录入', 'Enter manually')}
              </button>
            </div>
          ),
          devices: (
            <button className="course-quiet-action" disabled={active} onClick={onLeave}>
              <LogOut size={16} />
              {t('暂停训练', 'Pause')}
            </button>
          ),
        }}
      />
      {manual && (
        <ManualEntryModal
          competition
          slot={{ scramble, wca: null, scrambleSource: null, caseId: null }}
          currentScramble={scramble}
          event={event}
          onClose={() => setManual(false)}
          onSubmit={record}
        />
      )}
      {editing !== null && (
        <AttemptNotes session={session} index={editing} onEdit={onEdit} onClose={() => setEditing(null)} />
      )}
    </TimerPracticeUrlProvider>
  );
}
