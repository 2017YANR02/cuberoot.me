'use client';

import { useMemo, useRef, useState } from 'react';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer/AlgPlayer';
import { tr } from '@/i18n/tr';
import CornerAnswerBubble from '../tutorial/components/CornerAnswerBubble';
import InteractiveQuestionCopy, { InteractiveQuestionHelpButton } from '../tutorial/components/InteractiveQuestionCopy';
import { CUBE_FRAMING_EDGE, LessonPane } from '../tutorial/components/InteractiveTutorial';
import type { Text } from '../tutorial/components/course-template/lesson';
import { cube, grip, t } from './lessons';

type Task = {
  progressLabel: Text;
  heading: Text;
  prompt: Text;
  hint: Text;
} & ({ sticker: string; answer?: never } | { sticker?: never; answer: boolean });

const center: Task = {
  progressLabel: t('找中心', 'Center'), sticker: 'R4',
  heading: t('再点一下 F 心', 'Now tap the front center'),
  prompt: t('F 是正面。每个面最中间的那一格，叫中心。', 'F means front. The sticker in the very middle of a face is its center.'),
  hint: t('找正面正中间的红格。', 'Look for red in the middle of the front face.'),
};

const judge = (answer: boolean, prompt: Text, hint: Text): Task => ({
  progressLabel: t('判断', 'Decide'), answer, heading: t('色向正确吗？', 'Is the edge oriented?'), prompt, hint,
});

type Challenge = { setup: string; edge: string; tasks: Task[]; result: Text };
const activities = {
  find: {
    setup: "F'", edge: 'rg',
    tasks: [
      {
        progressLabel: t('找棱', 'Edge'), sticker: 'R3',
        heading: t('点出棱上的红格', 'Tap red on the red-green edge'),
        prompt: t('直接点魔方。找顶层那块一面红、一面绿的棱。', 'Tap the cube itself. Find the edge with one red and one green sticker in the top layer.'),
        hint: t('看正面最上面一排，红格在中间。', 'Look for red in the middle of the top row on the front.'),
      },
      {
        progressLabel: t('找上面', 'Top'), sticker: 'F5',
        heading: t('再点朝上的一格', 'Tap the top of that same edge'),
        prompt: t('从刚才的红格往上看，越过棱边。', 'Look just over the edge above the red sticker.'),
        hint: t('找朝上的绿格。', 'Find the green sticker facing up.'),
      },
      center,
    ],
    result: t('绿格朝上，红心朝前。接下来就比这两格。', 'Next we will compare the green sticker on top with the red center in front.'),
  },
  opposite: {
    setup: "R' U", edge: 'og',
    tasks: [
      {
        progressLabel: t('找 U 格', 'Top sticker'), sticker: 'L5',
        heading: t('点一下橙绿棱的 U 格', 'Tap the top of the orange-green edge'),
        prompt: t('这条棱在顶层。先找朝上的一格。', 'This edge is in the top layer. Which sticker faces up?'),
        hint: t('绿色朝前，橙色才朝上。', 'Green faces front. Orange faces up.'),
      },
      center,
      judge(true, t('刚才点了橙格和红心。它们是邻色还是反色？', 'You picked orange and red. Are they neighbors or opposites?'),
        t('想想红色的背面是什么颜色。', 'Which color is on the back when red is in front?')),
    ],
    result: t('橙和红是反色，色向正确。', 'Yes! Orange and red are opposite, so the edge is oriented.'),
  },
  neighbor: {
    setup: "F' U' R'", edge: 'rg',
    tasks: [
      {
        progressLabel: t('找 F 格', 'Front sticker'), sticker: 'F5',
        heading: t('棱在右前槽，点哪一格？', 'Which sticker at front right?'),
        prompt: t('红绿棱在中层。点一下用来和 F 心比较的那一格。', 'The edge is in the middle layer. Tap the sticker to compare with the front center.'),
        hint: t('红格朝右。这次要看朝前的绿格。', 'Red faces right. Look for green facing front.'),
      },
      center,
      judge(false, t('朝前的是绿格，中心是红色。', 'The front sticker is green. The center is red.'),
        t('绿心就在红心旁边的面上。', 'The green and red centers are on neighboring faces.')),
    ],
    result: t('绿和红是邻色，色向错误。', 'Right! Green and red are neighbors, so the edge is misoriented.'),
  },
  yellow: {
    setup: "U' R'", edge: 'yr',
    tasks: [
      {
        progressLabel: t('找一格', 'Find the sticker'), sticker: 'D5',
        heading: t('黄棱在中层，点哪一格？', 'Which sticker on this yellow edge?'),
        prompt: t('不用点中心，直接点黄红棱朝前的一格。', 'Skip the center. Tap the front sticker on the yellow-red edge.'),
        hint: t('看红色中心右边那一格。', 'Look just to the right of the red center.'),
      },
      judge(true, t('刚才点到的是黄色。', 'You picked the yellow sticker.'),
        t('黄棱在右前槽，只要黄色朝前就对。', 'At front right, yellow facing front is enough.')),
    ],
    result: t('黄格朝前，色向正确。不用和红心比。', 'Yes! Yellow faces front. No need to compare it with red.'),
  },
} satisfies Record<string, Challenge>;

const verdicts = [t('色向正确', 'Oriented'), t('色向错误', 'Misoriented')];

export default function Guided({ activity }: { activity: keyof typeof activities }) {
  const { setup, edge, tasks, result }: Challenge = activities[activity];
  const player = useRef<AlgPlayerHandle>(null);
  const [index, setIndex] = useState(0);
  const [hint, setHint] = useState(false);
  const [wrong, setWrong] = useState(false);
  const [view, setView] = useState(0);
  const [ready, setReady] = useState(false);
  const done = index === tasks.length;
  const task = tasks[done ? index - 1 : index];
  const state = grip + ' ' + setup;
  const mask = useMemo(() => cube.lessonStickering(state, { centers: 'all', wings: [edge] }), [state, edge]);
  const selected = tasks.slice(0, index).flatMap(item => item.sticker ?? []).slice(-2);
  const target = task.sticker;
  const marked = hint && target ? [...selected, target] : selected;
  function answer(correct: boolean) {
    if (done || !ready) return;
    setWrong(!correct);
    setHint(!correct);
    if (correct) setIndex(index + 1);
  }
  return <LessonPane layout="F" cube={
    <div className="course-cube" data-course-cube data-ready={ready} data-drag-enabled={ready}>
      <AlgPlayer key={view} ref={player} puzzle="3x3" engine="sim" set="" setup={state} alg="" orientation=""
        controlMode="none" interactionMode="view" fillPane hideResetView maxFramingEdge={CUBE_FRAMING_EDGE}
        stickeringAtStep={mask} highlightedStickers={marked} onReady={() => setReady(true)}
        onCubeletTap={target && !done ? ({ stickerId }) => answer(stickerId === target) : undefined} />
      {hint && target && <div className="course-answer-feedback" data-turn-feedback>
        <CornerAnswerBubble player={player} targetStickers={[target]} message={tr(task.progressLabel)} />
      </div>}
    </div>
  }>
    <InteractiveQuestionCopy sectionId={activity} questions={tasks} activeIndex={Math.min(index, tasks.length - 1)}
      answer={done ? 'correct' : wrong ? 'wrong' : 'pending'}
      heading={done ? tr(t('答对了！', 'You got it!')) : tr(task.heading)}
      headingAction={!done && <InteractiveQuestionHelpButton disabled={!ready} onClick={() => setHint(true)}>
        {tr(t('提示', 'Hint'))}
      </InteractiveQuestionHelpButton>}
      prompt={tr(done ? result : task.prompt)}
      status={hint ? tr(task.hint) : null} reserveStatus
      hint={done ? tr(t('点右箭头，继续下一节。', 'Use the right arrow to continue.')) : undefined}
      action={<div className="course-question-actions">
        {done ? <button type="button" className="btn-secondary course-question-action" onClick={() => {
          setIndex(0);
          setReady(false);
          setView(view + 1);
        }}>{tr(t('再试一次', 'Try again'))}</button>
          : task.answer !== undefined ? verdicts.map((label, i) =>
            <button type="button" key={label.en} className="btn-secondary course-question-action"
              disabled={!ready} onClick={() => answer(task.answer === (i === 0))}>{tr(label)}</button>)
            : hint && <button type="button" className="btn-secondary course-question-action"
              onClick={() => answer(true)}>{tr(t('选中提示的格子', 'Select the highlighted sticker'))}</button>}
      </div>} />
  </LessonPane>;
}
