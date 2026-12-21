import { useId, useMemo, useState } from 'react';
import { ClearButton } from '@/components/ClearButton';
import { useT } from '@/hooks/useT';
import { MOVE_LIMIT, normalizeTurns } from './repair-engine';
import { inputTurns, LINE_LIMIT, type LineChoice } from './turn-input';
import styles from './repair.module.css';

export function useTurnInput(initial = '') {
  const [value, setValue] = useState(() => normalizeTurns(initial));
  const [choice, choose] = useState<LineChoice>('');
  const turns = useMemo(() => inputTurns(value, choice), [value, choice]);
  function replace(next: string) {
    choose('');
    setValue(normalizeTurns(next));
  }
  return { ...turns, value, choice, choose, replace };
}

export default function TurnInput({ field, label, demo = false, actual = false, onEdit }: {
  field: ReturnType<typeof useTurnInput>; label: string; demo?: boolean; actual?: boolean; onEdit?: () => void;
}) {
  const t = useT();
  const id = useId();
  const { parsed, value, lines, choice, choose, replace, joinable } = field;
  const message = parsed === 'batch'
    ? t(`内容太长。请粘贴一条打乱或至多 ${LINE_LIMIT} 行。`, `Too much text. Paste one scramble or up to ${LINE_LIMIT} lines.`)
    : parsed === 'long'
    ? t(`最多输入 ${MOVE_LIMIT} 步。`, `Enter up to ${MOVE_LIMIT} moves.`)
    : parsed === 'invalid'
      ? t("只支持三阶外层转动，例如 R U2 F'。", "Use outer face turns only, such as R U2 F'.")
      : null;
  function change(next: string) {
    replace(next);
    onEdit?.();
  }
  return <div className={styles.field}>
    <label htmlFor={id}>{label}</label>
    <div className={styles.inputRow}>
      <textarea className={styles.textareaControl}
        id={id} rows={2} value={value} placeholder="R U2 F' L B2 D..."
        spellCheck={false} autoCapitalize="characters" autoCorrect="off"
        aria-invalid={!!message} aria-describedby={message ? id + '-error' : undefined}
        onMouseDown={event => {
          // WebKit collapses the selection after click. On first focus,
          // keep the example selected so typing starts a new scramble.
          if (!demo || event.button !== 0 || document.activeElement === event.currentTarget) return;
          event.preventDefault();
          event.currentTarget.focus();
        }}
        onFocus={event => { if (demo) event.currentTarget.select(); }}
        onPaste={event => { if (demo) event.currentTarget.select(); }}
        onChange={event => change(event.target.value)}
      />
      {value && <ClearButton onClick={() => change('')} ariaLabel={t(`清除${label}`, `Clear ${label}`)} />}
    </div>
    {lines.length > 1 && <>
      <label className={styles.select}>
        {actual ? t('哪一行是实际转动？', 'Which line did you turn?')
          : t('哪一行是目标打乱？', 'Which line is the target?')}
        <select className={styles.selectControl} value={choice} onChange={e => choose(e.target.value === 'join' ? 'join' : Number(e.target.value))}>
          <option value="" disabled>{t(`共 ${lines.length} 行，请选择`, `Pick one of ${lines.length} lines`)}</option>
          {lines.map(({ source, numbered }, i) =>
            <option key={i} value={i}>{numbered ? source : `${i+1}. ${source}`}</option>)}
          {joinable && <option value="join">{t('同一条被换行，合并使用', 'Join wrapped lines into one sequence')}</option>}
        </select>
      </label>
      {Array.isArray(parsed) && <p className={styles.sequence} role="status">{parsed.join(' ')}</p>}
    </>}
    {message && <p id={id + '-error'} className={styles.error} role="alert">{message}</p>}
  </div>;
}
