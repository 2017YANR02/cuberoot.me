'use client';

import { useRef, useState } from 'react';
import { History } from '@app-foundation/icons/lucide';
import { VisualCube } from '@/components/VisualCube';
import { useT } from '@/hooks/useT';
import { visualCubeSchemeForOrientation } from '@/lib/cube-orientation';
import { EVEN, rehearsal, type Sheet } from './phrase';
import c from '../controls.module.css';
import s from './Echo.module.css';

function Item({ sheet, resume }: { sheet: Sheet; resume: () => void }) {
  const t = useT();
  const { moves, gaps, cuts, hidden } = sheet;
  const { setup, grip } = rehearsal(sheet, 0);
  const preview = moves.map((move, i) =>
    hidden.includes(cuts.findLastIndex(start => start <= i)) ? '?' : move
  ).join(' ');
  return <button className={s.recentItem} onClick={resume}>
    <VisualCube local view="iso" setup={setup} size={60} scheme={visualCubeSchemeForOrientation(grip)} alt="" />
    <span>
      <strong>{preview}</strong>
      <span className={c.hint}>
        {t(`${moves.length} 步，已藏 ${hidden.length} / ${cuts.length} 段`, `${moves.length} moves, ${hidden.length} of ${cuts.length} chunks hidden`)}
        {gaps.some(gap => gap !== EVEN) && t('，我的节奏', ', my rhythm')}
      </span>
    </span>
  </button>;
}

export default function Recent({ sheets, resume, clear }: {
  sheets: Sheet[]; resume: (sheet: Sheet) => boolean; clear: () => void;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  function close() {
    setConfirm(false);
    setOpen(false);
    toggle.current?.focus();
  }
  return <div className={s.recent}>
    <button className={c.plain} ref={toggle} aria-expanded={open}
      onClick={() => open ? close() : setOpen(true)}>
      <History size={16} />{t('最近练习', 'Recent practice')}
    </button>
    {open && <div className={c.section}>
      {sheets.map(sheet => <Item key={sheet.moves.join(' ')} sheet={sheet}
        resume={() => { if (resume(sheet)) close(); }} />)}
      <div className={c.actions}>
        {confirm ? <>
          <span className={c.hint}>{t('只保留当前公式和它的练习进度。', 'Only the current algorithm and its progress will remain.')}</span>
          <button className={c.danger} onClick={clear}>{t('确认清空', 'Clear history')}</button>
          <button className={c.quiet} onClick={() => setConfirm(false)}>{t('取消', 'Cancel')}</button>
        </> : <button className={c.danger} onClick={() => setConfirm(true)}>
          {t('清空其他练习', 'Clear other exercises')}
        </button>}
      </div>
    </div>}
  </div>;
}
