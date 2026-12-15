import { useState } from 'react';
import type { Solve } from '@cuberoot/shared/timer';
import { useT } from '@/hooks/useT';
import { tr } from '@/i18n/tr';
import SettingsDialog from '@/components/SettingsDialog';
import { PRACTICE_ISSUES, type PracticeSession, type PracticeIssue } from '@/lib/comp-sim';

export function AttemptNotes({
  session,
  index,
  onEdit,
  onClose,
}: {
  session: PracticeSession;
  index: number;
  onEdit(index: number, patch: Partial<Solve>, issue?: PracticeIssue): void;
  onClose(): void;
}) {
  const t = useT();
  const [note, setNote] = useState(session.solves[index].comment ?? '');
  const [issue, setIssue] = useState(session.issues[index]);
  return (
    <SettingsDialog heading label={t(`第 ${index + 1} 把`, `Attempt ${index + 1}`)} onClose={onClose}>
      <div className="practice-entry">
        <p>{session.solves[index].scramble}</p>
        <select
          aria-label={t('失误', 'Issue')}
          className="practice-select"
          value={issue}
          onChange={(e) => setIssue(e.target.value as PracticeIssue)}
        >
          {Object.entries(PRACTICE_ISSUES).map(([value, label]) => (
            <option key={value} value={value}>
              {tr(label)}
            </option>
          ))}
        </select>
        <textarea
          className="practice-textarea"
          aria-label={t('备注', 'Notes')}
          placeholder={t('给下次的提醒', 'Notes for next time')}
          rows={3}
          maxLength={500}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <button
          className="stage-test-button"
          data-primary
          onClick={() => {
            onEdit(index, { comment: note.trim() }, issue);
            onClose();
          }}
        >
          {t('保存', 'Save')}
        </button>
      </div>
    </SettingsDialog>
  );
}
