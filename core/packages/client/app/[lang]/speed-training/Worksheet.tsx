'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, Printer } from '@app-foundation/icons/lucide';
import type { SpeedTrack } from '@cuberoot/shared/teaching';
import { solution, turnGoal, type Question } from '@cuberoot/shared/speed-training';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { useT } from '@/hooks/useT';
import { tr } from '@/i18n/tr';
import { TRACKS } from '@/lib/speed-training/tracks';
import { answerOrder } from './lessons';
import Grip, { MoveLegend } from './Grip';
import { QuestionDiagram } from './QuestionDiagram';
import './worksheet.css';

const PER_PAGE = 3;
const roles = ['student', 'teacher'] as const;

function Item({ q, index, teacher, byHand }: {
  q: Question; index: number; teacher: boolean; byHand: boolean;
}) {
  const t = useT();
  const order = answerOrder(q.id);
  return <div className="sc-paper-item">
    <div className="sc-paper-art">
      <Grip setup={q.setup} />
      <div>
        {q.goal === 'oll' ? <QuestionDiagram q={q} size={136} /> : <>
          <figure><QuestionDiagram q={q} size={108} from="front" />
            <figcaption>{t('前、右、上', 'Front, right, top')}</figcaption></figure>
          <figure><QuestionDiagram q={q} size={108} from="BL" />
            <figcaption>{t('后、左、下', 'Back, left, bottom')}</figcaption></figure>
        </>}
      </div>
    </div>
    <div className="sc-paper-prompt">
      <h3><b>{String(index + 1).padStart(2, '0')}</b>{tr(teacher ? q.teacherTitle ?? q.title : q.title)}</h3>
      {teacher ? <>
        <p>{t('摆题', 'Set up')}　<code>{q.setup}</code></p>
        {!byHand && <p><strong>{t('选', 'Choose')} {'ABC'[order.indexOf(0)]}</strong>　{tr(q.answers[0].label)}</p>}
        <p>{t('示范', 'Example')}　<code>{solution(q)}</code></p>
        <p className="sc-paper-note">{tr(q.answers[0].why)}</p>
      </> : <>
        <p>{!byHand && q.goal === 'oll' ? t('看看顶面和侧面的黄格。你认出哪一种 OLL？', 'Check the yellow stickers on the top and sides. Which OLL is this?') : tr(byHand ? turnGoal(q) : q.ask)}</p>
        {byHand ? <>
          <p className="sc-paper-write">{t('我先动', 'First move')}<i />{t('共', 'Moves')}<i /></p>
          <p>{t('□ 自己做对　□ 提示后做对　□ 再练练', '□ On my own　□ With help　□ Try again')}</p>
        </> : <>
          <div className="sc-paper-options">{order.map((item, i) => <span key={item}>
            <b>{'ABC'[i]}</b>{tr(q.answers[item].label)}
          </span>)}</div>
          <p className="sc-paper-write">{t('我这样选的理由', 'Why I chose it')}<i /></p>
        </>}
      </>}
    </div>
  </div>;
}

export default function Worksheet({ track, questions, byHand, onBack }: {
  track: SpeedTrack; questions: Question[]; byHand: boolean; onBack: () => void;
}) {
  const t = useT();
  const [role, setRole] = useState<typeof roles[number]>('student');
  const teacher = role === 'teacher';
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (root.current && root.current.getBoundingClientRect().top < 0) {
      root.current.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }, []);
  const pages = Math.ceil(questions.length / PER_PAGE);
  // Distribute the last four exercises over two sheets instead of leaving one
  // on a nearly empty page. Keep the same numbering in both versions.
  const offset = (page: number) => page > 0 && page === pages - 1 && questions.length % PER_PAGE === 1
    ? page * PER_PAGE - 1 : page * PER_PAGE;
  const intro = teacher
    ? t('每题从还原状态开始，白顶绿前。依次做摆题动作，转体也要做。', 'Start solved each time, white up and green in front. Include every setup rotation.')
    : byHand
      ? t('先请老师摆题。指出要动的块，想好第一步再拧。灰色先不看。', 'Let the teacher set up the puzzle. Point out your pieces, plan a first move, then turn. Ignore grey.')
      : t('只看亮着的块。圈一个答案，说说你想到了哪一步。', 'Look at the coloured pieces. Circle an answer and explain your reasoning.');
  return <div ref={root} className="sc-paper">
    <div className="sc-book-head">
      <button type="button" className="sc-link" onClick={onBack}><ChevronLeft size={16} />{t('返回选题', 'Back to selection')}</button>
      <LiquidGlassChips items={roles} value={role} onChange={setRole}
        ariaLabel={t('打印内容', 'Print version')} getLabel={value => value === 'student'
          ? t('学生练习纸', 'Worksheet') : t('老师答案', 'Answer key')} />
      <button className="sc-primary" type="button" onClick={() => window.print()}><Printer size={17} />
        {teacher ? t('打印答案', 'Print key') : t('打印练习纸', 'Print worksheet')}
      </button>
    </div>
    <p className="sc-paper-tip">{t('每次只打印当前版本。选 A4 彩印，也可以在打印窗口存成 PDF。', 'Only this version prints. Choose A4 in colour or save a PDF in the print dialog.')}</p>
    <div className="sc-paper-pages">
      {Array.from({ length: pages }, (_, page) => <article className="sc-paper-page" key={page}>
        <header>
          <div><strong>{t('魔方提速课', 'Speedcubing Class')}</strong>
            <span>{byHand ? t('自己拧', 'Turn') : t('看图选', 'Choose')}</span>
            {teacher && <strong>{t('老师答案', 'Answer key')}</strong>}
            <span>{page + 1} / {pages}</span>
          </div>
          <div>
            <h2>{tr(TRACKS[track].title)}</h2>
            {!teacher && <span className="sc-paper-write">{t('名字', 'Name')}<i />{t('日期', 'Date')}<i /></span>}
          </div>
          <p>{intro} {!teacher && (track === 'oll'
            ? t('图的下边是正面。', 'The front is at the bottom of the diagram.')
            : t('每题两张图是同一颗魔方。', 'Both views show the same cube.'))}</p>
        </header>
        {questions.slice(offset(page), offset(page + 1)).map((q, i) =>
          <Item key={q.id} q={q} index={offset(page) + i} teacher={teacher} byHand={byHand} />)}
        <footer>
          {teacher ? tr(TRACKS[track].check)
            : <span className="sc-paper-write">{t('下一次我想练', 'Next time I want to practise')}<i /></span>}
          <MoveLegend />
        </footer>
      </article>)}
    </div>
  </div>;
}
