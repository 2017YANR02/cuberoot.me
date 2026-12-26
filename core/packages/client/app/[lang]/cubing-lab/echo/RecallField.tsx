'use client';

import { type FormEvent } from 'react';
import { Check } from '@app-foundation/icons/lucide';
import { useT } from '@/hooks/useT';
import { MAX_MOVES, recallMoves } from '@/lib/echo-phrase';
import { checkRecall, type Sheet } from './phrase';
import c from '../controls.module.css';
import s from './Echo.module.css';

export type Recall = { answer: string; verdict?: ReturnType<typeof checkRecall> | 'invalid' };

function RecallVerdict({ result, sheet, from }: { result: ReturnType<typeof checkRecall>; sheet: Sheet; from: number }) {
  const t = useT();
  const { at, kind } = result;
  if (kind === 'exact') return <span className={s.verdict} role="status"><Check size={18} />{t('每一步都对了', 'Every move matches')}</span>;
  const group = sheet.cuts.findLastIndex(cut => cut <= at) + 1;
  const difference = at >= sheet.moves.length ? t('末尾多了步骤。', 'Extra moves at the end.') :
    t(`第 ${at+1} 步开始不同，位于第 ${group} 段。`, `First difference at move ${at+1} in chunk ${group}.`);
  const outcome = kind === 'solved' ? t('这样也能复原，结束朝向相同。', 'This also solves the cube in the same final orientation.')
    : kind === 'rotated' ? t('这样也能复原，结束朝向不同。', 'This also solves the cube, but the final orientation differs.')
    : kind === 'oll' ? t('前两层完好，顶层同色，完成了 OLL。', 'This also completes OLL and keeps the first two layers intact.')
    : kind === 'f2l' ? t('这一对也能插入，前两层完整。', 'This also inserts the pair and completes the first two layers.')
    : kind === 'auf' ? from
      ? t(`拿回第 ${from+1} 段开头的朝向，再转 ${result.turn} 就能复原。`, `Return to the starting orientation of chunk ${from+1} and turn ${result.turn} to solve the cube.`)
      : t(`拿回起手朝向，再转 ${result.turn} 就能复原。`, `Return to the starting orientation and turn ${result.turn} to solve the cube.`)
    : t('从这题的起始状态出发，还没完成目标。', 'These moves leave this case unfinished.');
  return <span className={s.verdict} role="status">{difference} {outcome}</span>;
}

export default function RecallField({ sheet, value, update, optional = false, from = 0 }: {
  sheet: Sheet; value: Recall; update: (next: Recall) => void; optional?: boolean; from?: number;
}) {
  const t = useT();
  const { answer, verdict } = value;
  function check(e: FormEvent) {
    e.preventDefault();
    const attempt = recallMoves(answer);
    update({ answer, verdict: attempt ? checkRecall(sheet, attempt, from) : 'invalid' });
  }
  return <form className={c.section} onSubmit={check}>
    <label className={c.field}>{from ? t(`从第 ${from+1} 段起，写出余下步骤（可选）`, `Write the moves from chunk ${from+1} onward (optional)`)
      : optional ? t('写出你的解法（可选）', 'Write your solution (optional)')
      : t('凭记忆写出整条公式', 'Recall the whole algorithm')}
      <input className={c.input} autoCapitalize="off" autoComplete="off" spellCheck={false}
        aria-invalid={verdict === 'invalid'} value={answer} onChange={e => update({ answer: e.target.value })} />
    </label>
    <div className={c.actions}>
      <button className={optional ? c.quiet : c.primary} disabled={!answer.trim()}>{t('核对记号', 'Check moves')}</button>
      {verdict === 'invalid' ? <span className={c.error} role="alert">
        {t(`请输入 1 至 ${MAX_MOVES} 步三阶转动。`, `Enter 1–${MAX_MOVES} moves for a 3x3.`)}
      </span> : verdict && <RecallVerdict result={verdict} sheet={sheet} from={from} />}
    </div>
  </form>;
}
