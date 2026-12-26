'use client';

import { useEffect, useState } from 'react';
import { Check } from '@app-foundation/icons/lucide';
import { SPEED_QUESTION_IDS, type SpeedTrack } from '@cuberoot/shared/teaching';
import { copy, type Copy, type Question } from '@cuberoot/shared/speed-training';
import { useT } from '@/hooks/useT';
import { tr } from '@/i18n/tr';
import { QuestionDiagram } from './QuestionDiagram';
import { LESSONS } from './lessons';
import './question-picker.css';

// A shortcut selects ordinary question IDs. Teachers can still change individual
// exercises before sharing, printing or creating a classroom assignment.
const ids = SPEED_QUESTION_IDS;
const groups: Record<SpeedTrack, [Copy, readonly string[]][]> = {
  cross: [
    [copy('找棱和对侧色', 'Find edges and match sides'), ids.cross.slice(0, 3)],
    [copy('连带与借位', 'Carry and make room'), ids.cross.slice(3, 6)],
    [copy('闭眼连做四步', 'Four moves from memory'), ids.cross.slice(6)],
  ],
  slot: [
    [copy('用钥匙孔补角或补棱', 'Keyhole for corners or edges'), ids.slot.slice(0, 3)],
    [copy('分清半槽和整槽', 'Half and complete slots'), ['zero', ...ids.slot.slice(3, 6)]],
    [copy('拼小方块和盲双', 'Blocks and two pairs blind'), ids.slot.slice(6)],
  ],
  recon: [
    [copy('十字保住一条棱', 'Save an edge'), ids.recon.slice(0, 3)],
    [copy('拆半圈，留角再归位', 'Split a turn to save the corner'), ids.recon.slice(3, 6)],
    [copy('预控下一对', 'Influence the next pair'), ids.recon.slice(6)],
  ],
  pairs: [
    [copy('右前三步基态', 'Three moves at front right'), ids.pairs.slice(0, 4)],
    [copy('换到左后', 'Move to back left'), ids.pairs.slice(4, 8)],
    [copy('先调顶，再入槽', 'Adjust, then insert'), ids.pairs.slice(8, 16)],
    ...['A+', 'A-', 'B+', 'B-'].map((name, i): [Copy, string[]] => [
      copy(name + ' 换方向', name + ' from every side'),
      ids.pairs.slice(0, 16).filter((_, index) => index % 4 === i),
    ]),
    [copy('邻槽、藏棱和左后', 'Adjacent slots, hiding an edge and the back-left slot'), ids.pairs.slice(16)],
  ],
  oll: [
    [copy('H 和 Pi', 'H and Pi'), ids.oll.slice(0, 2)],
    [copy('U、T 和 L', 'U, T and L'), ids.oll.slice(2, 5)],
    [copy('两种小鱼', 'Sune and Anti-Sune'), ids.oll.slice(5, 7)],
    [copy('七种黄十字', 'All OCLL cases'), ids.oll.slice(0, 7)],
    [copy('T1 和 T2', 'T1 and T2'), ids.oll.slice(7)],
  ],
};

export default function QuestionPicker({ track, questions = LESSONS[track], selected, onChange, retry }: {
  track: SpeedTrack;
  questions?: Question[];
  selected: readonly string[];
  onChange: (ids: string[]) => void;
  retry?: string[];
}) {
  const t = useT();
  // Native selects can change before React attaches the controlled value. Keep
  // the initial choice intact until the teacher can actually submit changes.
  const [ready, setReady] = useState(false);
  useEffect(() => { setReady(true); }, []);
  const all = selected.length === questions.length;
  const options = groups[track];
  const group = options.findIndex(([, ids]) => selected.length === ids.length && ids.every(id => selected.includes(id)));
  return <fieldset className="sc-select-questions" disabled={!ready}>
    <div className="sc-pick-tools">
      <strong aria-live="polite">{t(`已选 ${selected.length} / ${questions.length} 题`, `${selected.length} of ${questions.length} selected`)}</strong>
      {questions.length === LESSONS[track].length && <select data-sc-control value={group} aria-label={t('按知识点选题', 'Select by skill')}
        onChange={event => {
          const option = options[Number(event.currentTarget.value)];
          if (option) onChange([...option[1]]);
        }}>
        <option value={-1} disabled>{t('按知识点选题', 'Select by skill')}</option>
        {options.map(([label], index) => <option key={label.en} value={index}>{tr(label)}</option>)}
      </select>}
      <button data-sc-control type="button" onClick={() => onChange(all ? [] : questions.map(q => q.id))}>
        {all ? t('取消全选', 'Clear selection') : t('全选', 'Select all')}
      </button>
      {!!retry?.length && <button data-sc-control type="button" onClick={() => onChange(retry)}>
        {t('只选本机待复练题', 'Select local retries')}
      </button>}
    </div>
    <div className="sc-picks" role="group" aria-label={t('选择题目', 'Choose questions')}>
      {questions.map((q, i) => {
        const chosen = selected.includes(q.id);
        return <button data-sc-control type="button" key={q.id} aria-pressed={chosen}
          onClick={() => onChange(chosen ? selected.filter(id => id !== q.id) : [...selected, q.id])}>
          <QuestionDiagram q={q} size={57} />
          <span><small>{t(`第 ${i + 1} 题`, `Question ${i + 1}`)}</small>{tr(q.teacherTitle ?? q.title)}</span>
          {chosen && <Check size={16} />}
        </button>;
      })}
    </div>
  </fieldset>;
}
