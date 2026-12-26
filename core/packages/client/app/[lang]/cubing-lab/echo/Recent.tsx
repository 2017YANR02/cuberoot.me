'use client';

import MoreToggle, { MoreTogglePanel } from '@/components/MoreToggle';
import { useRef, useState } from 'react';
import { History, Shuffle } from '@app-foundation/icons/lucide';
import { useT } from '@/hooks/useT';
import ClearPractice from '../ClearPractice';
import ExercisePicture from './ExercisePicture';
import { EVEN, rehearsal, type Sheet } from './phrase';
import c from '../controls.module.css';
import s from './Echo.module.css';

export function ChunkSummary({ sheet }: { sheet: Pick<Sheet, 'moves' | 'cuts'> & { hidden?: number[] } }) {
  const t = useT();
  const { moves, cuts, hidden } = sheet;
  const chunks = `${cuts.length} ${cuts.length === 1 ? 'chunk' : 'chunks'}`;
  return hidden
    ? t(`${moves.length} 步，已藏 ${hidden.length} / ${cuts.length} 段`, `${moves.length} moves, ${hidden.length} of ${chunks} hidden`)
    : t(`${moves.length} 步，${cuts.length} 段`, `${moves.length} moves, ${chunks}`);
}

function Item({ sheet, resume }: { sheet: Sheet; resume: () => void }) {
  const t = useT();
  const { moves, gaps, cuts, hidden } = sheet;
  const preview = moves.map((move, i) =>
    hidden.includes(cuts.findLastIndex(start => start <= i)) ? '?' : move
  ).join(' ');
  return <button className={s.recentItem} onClick={resume}>
    <ExercisePicture start={rehearsal(sheet, 0)} preview />
    <span>
      <strong>{preview}</strong>
      <span className={c.hint}>
        <ChunkSummary sheet={sheet} />
        {gaps.some(gap => gap !== EVEN) && t('，我的节奏', ', my rhythm')}
      </span>
    </span>
  </button>;
}

export default function Recent({ sheets, resume, clear, review }: {
  sheets: Sheet[]; resume: (sheet: Sheet) => boolean; clear: () => void; review: () => void;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  function close() {
    setOpen(false);
    toggle.current?.focus();
  }
  return <div className={s.recent}>
    <div className={c.actions}>
      <MoreToggle className={c.plain} ref={toggle} expanded={open}
        onClick={() => open ? close() : setOpen(true)}>
        <History size={16} />{t('最近练习', 'Recent practice')}
      </MoreToggle>
      <button className={c.plain} onClick={review}>
        <Shuffle size={16} />{t(`看图抽练 ${sheets.length+1} 条`, `Review ${sheets.length+1} in random order`)}
      </button>
    </div>
    <MoreTogglePanel expanded={open}><div className={c.section}>
      {sheets.map(sheet => <Item key={sheet.moves.join(' ')} sheet={sheet}
        resume={() => { if (resume(sheet)) close(); }} />)}
      <div><ClearPractice records={sheets} label={t('清空其他练习', 'Clear other exercises')}
        message={t('只保留当前公式和它的练习进度。', 'Only the current algorithm and its progress will remain.')}
        clear={clear} /></div>
    </div></MoreTogglePanel>
  </div>;
}
