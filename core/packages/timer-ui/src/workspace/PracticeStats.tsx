'use client';

import { Input, Select } from '@app-foundation/ui-controls/glisse';
import { ChartNoAxesColumnIncreasing, Target } from 'lucide-react';
import { memo, useContext, useMemo, useRef, useState } from 'react';
import type { EventId, RollingStatKey, Solve } from '@cuberoot/shared/timer';
import {
  timerPracticeLabels, parseStreakSeconds, timerNextRecord, timerRecordDisplay, timerRecordWindows,
  timerStreakDisplay, timerStreakThreshold,
} from '@cuberoot/shared/timer/practice-stats';
import { TimerWorkspaceLanguage, useWorkspaceText } from './localization';
import type { useTimerPracticeChoices } from '../training-statistics';
import './practice-stats.css';

interface PracticeProps {
  event: EventId;
  solves: Solve[];
  columns: readonly RollingStatKey[];
  targetMs?: number | null;
  choices: ReturnType<typeof useTimerPracticeChoices>;
}

function NextRecord({ event, solves, columns, choices }: PracticeProps) {
  const tr = useWorkspaceText();
  const copy = timerPracticeLabels(tr);
  const choice = choices.window;
  const windows = timerRecordWindows(event, solves.length, columns);
  const selected = choice && windows.includes(choice) ? choice : windows[0];
  const record = useMemo(() => selected && timerNextRecord(solves, selected), [solves, selected]);
  if (!record) return null;
  const { value, caption, best, average, state } = timerRecordDisplay(record, event, tr);
  return (
    <section className="practice-record">
      <header className="practice-heading">
        <h3><Target size={17} aria-hidden />{copy.next}</h3>
        {windows.length > 1 ? (
          <Select size="sm" aria-label={copy.window}
            value={selected} items={windows.map(key => ({ label: key, value: key }))}
            onValueChange={value => choices.update({ window: windows.find(key => key === value) })} />
        ) : <span>{selected}</span>}
      </header>
      <div key={selected} className="practice-reveal" aria-live="polite">
        <div className="practice-answer" data-state={state}>
          <strong>{value}</strong>{caption && <span>{caption}</span>}
        </div>
        <div className="practice-range">
          {best && <span>{copy.best} <b>{best}</b></span>}
          {state !== 'dnf' && <span>{copy.range} <b>{average}</b></span>}
        </div>
      </div>
    </section>
  );
}

/** Editing a what-if threshold here never changes the training alarm. */
function StreakInput({ threshold, onCommit }: { threshold: number; onCommit(ms: number | null): void }) {
  const copy = timerPracticeLabels(useWorkspaceText());
  const [draft, setDraft] = useState<string | null>(null);
  const cancelled = useRef(false);
  const invalid = draft !== null && !!draft.trim() && !parseStreakSeconds(draft);
  return (
    <label className="practice-goal">
      {copy.under}
      <Input size="sm" inputMode="decimal" enterKeyHint="done" autoComplete="off"
        aria-label={copy.target}
        aria-invalid={invalid} value={draft ?? String(threshold / 1000)}
        trailing={copy.seconds}
        onValueChange={setDraft}
        onFocus={event => { cancelled.current = false; event.currentTarget.select(); }}
        onKeyDown={event => {
          event.stopPropagation();
          if (event.nativeEvent.isComposing) return;
          if (event.key === 'Escape' || event.key === 'Enter') {
            event.preventDefault();
            cancelled.current = event.key === 'Escape';
            event.currentTarget.blur();
          }
        }}
        onBlur={() => {
          if (!cancelled.current && !invalid && draft !== null) onCommit(parseStreakSeconds(draft));
          setDraft(null);
        }} />
    </label>
  );
}

function Streak({ solves, targetMs, choices }: Pick<PracticeProps, 'solves' | 'targetMs' | 'choices'>) {
  const tr = useWorkspaceText();
  const copy = timerPracticeLabels(tr);
  const language = useContext(TimerWorkspaceLanguage);
  const threshold = choices.streakMs ?? timerStreakThreshold(solves, targetMs);
  const streak = useMemo(() => threshold && timerStreakDisplay(solves, threshold, copy => copy[language]),
    [solves, threshold, language]);
  if (!threshold || !streak) return null;
  return (
    <section className="practice-streak">
      <header className="practice-heading">
        <h3><ChartNoAxesColumnIncreasing size={18} strokeWidth={2.5} aria-hidden />{copy.streak}</h3>
        <StreakInput threshold={threshold} onCommit={streakMs => choices.update({ streakMs })} />
      </header>
      <dl className="practice-counts practice-reveal" key={threshold} aria-live="polite">
        <div><dt>{copy.current}</dt><dd>{streak.current}</dd></div>
        <div><dt>{copy.longest}</dt><dd>{streak.best}</dd></div>
        <div><dt>{copy.hits}</dt><dd>{streak.hits}<span>/{streak.total}</span></dd></div>
      </dl>
      <div className="practice-recent" role="img" aria-label={streak.label} title={streak.label}>
        <small>{streak.recentLabel}</small>
        {streak.recent.map((hit, i) => <span key={i} data-hit={hit || undefined} />)}
      </div>
    </section>
  );
}

export default memo(function PracticeStats(props: PracticeProps) {
  if (!props.solves.length || props.event === '333mbld') return null;
  return (
    <div className="practice-stats">
      <NextRecord {...props} />
      {props.event !== '333fm' && <Streak solves={props.solves} targetMs={props.targetMs} choices={props.choices} />}
    </div>
  );
});
