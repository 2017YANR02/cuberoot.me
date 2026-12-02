'use client';

import { useEffect, useState } from 'react';
import { Check } from '@app-foundation/icons/lucide';
import AlgPlayer from '@/components/AlgPlayer/AlgPlayer';
import { T, tr } from '@/i18n/tr';
import { CUBE_FRAMING_EDGE, LessonPane } from '../components/InteractiveTutorial';
import InteractiveQuestionCopy from '../components/InteractiveQuestionCopy';
import { BottomRecognitionDiagram, TopDiagram } from './diagrams';
import GroupSelectionVideoHelp from './GroupSelectionVideoHelp';
import { EG_BOTTOM_ROW_LABELS, EG_CASES, EG_SETS, EG_SHAPES, egCase, type EgCase, type EgSet, type EgShape } from './lesson-data';
import { egPalette, useEgOrientation } from './orientation';

const introView = { x: Math.PI / 6, y: Math.PI / 5, z: 0 };
const steps = [
  { progressLabel: { zh: '看底层选类别', en: 'Choose CLL, EG-1, or EG-2' } },
  { progressLabel: { zh: '看顶层选公式组', en: 'Choose the top group' } },
] as const;

type Selection = { step: 'bottom'; choice: EgSet | null } | { step: 'top'; choice: EgShape | null };
const firstSelection: Selection = { step: 'bottom', choice: null };

function drawProblem() {
  const group = EG_SHAPES[Math.floor(Math.random() * EG_SHAPES.length)];
  const cases = EG_CASES.filter(entry => entry.shape === group.id);
  return cases[Math.floor(Math.random() * cases.length)];
}

export default function GroupSelectionPractice() {
  const orientation = useEgOrientation();
  const top = egPalette(orientation).name('U');
  const [target, setTarget] = useState<EgCase | null>(null);
  const [selection, setSelection] = useState<Selection>(firstSelection);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setTarget(drawProblem());
  }, []);

  if (!target) return null;

  const atBottom = selection.step === 'bottom';
  const correct = atBottom ? selection.choice === target.set : selection.choice === target.shape;
  const set = EG_SETS.find(item => item.id === target.set)!;
  const matchingRows = EG_BOTTOM_ROW_LABELS[set.id];

  function nextProblem() {
    setTarget(drawProblem());
    setSelection(firstSelection);
    setAttempt(previous => previous + 1);
  }

  const prompt = atBottom
    ? tr({ zh: '底面已经拼好。观察四个侧面的底排，数一数有几排的两格同色。', en: 'The bottom face is solved. Look at the bottom row on each side and count the rows with two matching stickers.' })
    : tr({ zh: `只看顶层的${top.zh}色格，比较它们在顶面和侧面的位置`, en: `Look at the ${top.en} stickers in the top layer. Match their pattern on the top and sides.` });
  const status = correct
    ? atBottom
      ? tr({ zh: `${matchingRows.zh}，选 ${set.name}`, en: `${matchingRows.en} means ${set.name}` })
      : null
    : selection.choice && (atBottom
      ? tr({ zh: '再数一下四个侧面的同色底排', en: 'Count the matching bottom rows again' })
      : tr({ zh: `再对照顶层${top.zh}色格的位置`, en: `Compare the positions of the ${top.en} stickers again` }));

  return <LessonPane layout="F" captionProps={{ className: 'eg-quiz-caption' }} cube={
    <div className="course-cube eg-quiz-cube" data-course-cube>
      <AlgPlayer key={attempt} puzzle="2x2" engine="sim" set="" setup={target.setup} alg=""
        orientation={orientation} sceneRot={introView} maxFramingEdge={CUBE_FRAMING_EDGE}
        interactionMode="view" controlMode="none" hintFacelets fillPane />
    </div>
  }>
    <InteractiveQuestionCopy sectionId="side-colors" questions={steps} activeIndex={atBottom ? 0 : 1}
      answer={correct ? 'correct' : selection.choice ? 'wrong' : 'pending'} prompt={prompt} status={status} reserveStatus
      heading={atBottom ? <T zh="底层属于哪一类？" en="Which set fits the bottom?" /> : <T zh="顶层是哪一组？" en="Which group fits the top?" />}
      headingAction={<GroupSelectionVideoHelp key={selection.step} bottom={atBottom} target={target} />}
      action={<>
        {atBottom ? <div className="eg-actions eg-quiz-choices" role="group" aria-label={tr({ zh: '按底层选类别', en: 'Choose the bottom set' })}>
          {EG_SETS.map(({ id, name }) => <button key={id} type="button" className="btn-secondary eg-control eg-quiz-choice"
            aria-pressed={selection.choice === id} onClick={() => setSelection({ step: 'bottom', choice: id })}>
            <BottomRecognitionDiagram setup={egCase(id, 'S+R').setup} size={56} />
            <strong>{name}</strong>
          </button>)}
        </div> : <div className="eg-actions eg-quiz-choices eg-quiz-groups" role="group" aria-label={tr({ zh: '选择顶层公式组', en: 'Choose the top group' })}>
          {EG_SHAPES.map(group => <button key={group.id} type="button" className="btn-secondary eg-control eg-quiz-choice"
            aria-pressed={selection.choice === group.id} onClick={() => setSelection({ step: 'top', choice: group.id })}>
            {correct && selection.choice === group.id &&
              <Check className="eg-quiz-correct-mark" size={16} aria-hidden="true" />}
            <TopDiagram setup={egCase(target.set, group.example).setup} size={56} topOnly decorative />
            <strong><T {...group.name} /></strong>
          </button>)}
        </div>}
        <div className="course-question-actions">
          {atBottom ? <button type="button" className="btn-primary course-question-action course-question-continue"
            disabled={!correct} onClick={() => setSelection({ step: 'top', choice: null })}>
            <T zh="继续" en="Continue" />
          </button> : <button type="button" className="btn-secondary course-question-action" onClick={nextProblem}>
            <T zh="换一题" en="Try another" />
          </button>}
        </div>
      </>} />
  </LessonPane>;
}
