'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, X } from '@app-foundation/icons/lucide';
import { FM_FIXED_COLOR, FM_IGNORED } from '@cuberoot/puzzle-render-core/engine/nxn/stickering';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer/AlgPlayer';
import TrainingFeedbackOverlay from '@/components/TrainingFeedbackOverlay';
import { useT } from '@/hooks/useT';
import { tr } from '@/i18n/tr';
import { CUBE_COLOR_NAMES, CUBE_FILL } from '@/lib/cube-colors';
import { CUBE_FRAMING_EDGE, LessonPane } from '../tutorial/components/InteractiveTutorial';
import { InteractiveQuestionHeading, InteractiveQuestionHelpButton } from '../tutorial/components/InteractiveQuestionCopy';
import { diagram, newRound, orientation, reference, rotated, stickers, type Edge, type Mode } from './orientation';

const startView = { x: .56, y: -.68, z: 0 };
const face = { r: 'R', g: 'F', b: 'B', o: 'L', y: 'D' } as const;
const name = (color: Edge['first']) => tr(CUBE_COLOR_NAMES[face[color]]);
const sid = (index: number) => 'URFDLB'[Math.floor(index / 9)] + String(index % 9);

function question(edge: Edge) {
  const after = rotated(edge);
  const state = orientation(after);
  const ref = reference(after);
  const mask = diagram(edge);
  const colors = Object.fromEntries(Array.from(mask, (color, index) => [
    sid(index), color === 'd' ? FM_FIXED_COLOR[FM_IGNORED]! : CUBE_FILL[face[color as Edge['first']]],
  ]));

  // The simulator follows physical stickers, including through a whole-cube rotation.
  const pair = stickers[edge.position].map(sid);
  const tile = pair[ref.color === edge.first ? 0 : 1];
  const centre = sid(Array.from(mask).findIndex((color, i) => i % 9 === 4 && color === ref.target));
  const focus = state.yellow ? [tile] : [tile, centre];
  const back = after.position.startsWith('B');
  const sign = after.position.includes('L') ? 1 : -1;
  const view = {
    x: after.position === 'UB' ? .9 : startView.x,
    y: sign * (back ? Math.PI - .68 : .68),
    z: 0,
  };
  return { after, state, ref, colors, pair, tile, focus, view };
}

function Explanation({ item }: { item: ReturnType<typeof question> }) {
  const t = useT();
  const { after, state, ref } = item;
  const read = ref.side === 'F' ? after.position[0] : ref.side;
  if (state.yellow) {
    const yellowFace = state.oriented ? read : after.position[1];
    return state.oriented
      ? t(`黄色朝向 ${read} 面，色向正确。`, `Yellow faces ${read}, so the edge is oriented.`)
      : t(`黄色朝向 ${yellowFace} 面，色向错误。黄格要朝向 ${read} 面。`,
        `Yellow faces ${yellowFace} instead of ${read}, so the edge is misoriented.`);
  }
  const relation = ref.color === ref.target ? t('同色', 'match')
    : state.oriented ? t('反色', 'are opposite colors') : t('邻色', 'are adjacent colors');
  return t(`${read} 格是${name(ref.color)}色，${ref.side} 心是${name(ref.target)}色。两者是${relation}，色向${state.oriented ? '正确' : '错误'}。`,
    `The ${read} sticker (${name(ref.color)}) and the ${ref.side} center (${name(ref.target)}) ${relation}. The edge is ${state.oriented ? 'oriented' : 'misoriented'}.`);
}

type Phase = 'ask' | 'feedback' | 'turn' | 'tile' | 'compare';

function Round({ mode }: { mode: Mode }) {
  const t = useT();
  const player = useRef<AlgPlayerHandle>(null);
  const [ready, setReady] = useState(false);
  const [round, setRound] = useState<Edge[]>([]);
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [phase, setPhase] = useState<Phase>('ask');
  const answered = phase !== 'ask';
  const index = answers.length - Number(answered);
  const edge = round[index];
  const item = useMemo(() => edge && question(edge), [edge]);
  useEffect(() => { setRound(newRound(mode)); }, [mode]);

  useEffect(() => {
    if (!item || phase === 'ask' || phase === 'compare') return;
    if (phase === 'feedback' || phase === 'tile') {
      const timer = window.setTimeout(() => setPhase(phase === 'feedback' ? 'turn' : 'compare'), 420);
      return () => window.clearTimeout(timer);
    }

    const cube = player.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration = reduced || !edge.turn ? 0 : edge.turn === 'y2' ? 1150 : 820;
    const { view } = item;
    const orbit = !reduced && (view.x !== startView.x || view.y !== startView.y) ? 480 : 0;
    const start = performance.now() + (edge.turn || reduced ? 0 : 260);
    let committed = false;
    let frame: number;
    function animate(now: number) {
      const elapsed = now - start;
      if (elapsed < 0) {
        frame = requestAnimationFrame(animate);
        return;
      }
      if (elapsed < duration) {
        cube?.seekTurn?.(0, elapsed / duration);
      } else {
        if (!committed && edge.turn) cube?.seekStep?.(1);
        committed = true;
        const fraction = orbit ? Math.min(1, (elapsed - duration) / orbit) : 1;
        const progress = (1 - Math.cos(Math.PI * fraction)) / 2;
        cube?.setSceneRotation?.({
          x: startView.x + (view.x - startView.x) * progress,
          y: startView.y + (view.y - startView.y) * progress, z: 0,
        });
        if (fraction === 1) {
          setPhase('tile');
          return;
        }
      }
      frame = requestAnimationFrame(animate);
    }
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [edge, item, phase]);

  if (!item) return <LessonPane layout="F" cube={null}>{null}</LessonPane>;
  const answer = item.state.oriented;
  const correct = answers[index];
  const score = answers.filter(Boolean).length;
  const finished = answered && answers.length === round.length;
  const verdict = (value: boolean) => value ? t('色向正确', 'Oriented') : t('色向错误', 'Misoriented');
  const prompt = edge.turn
    ? t(`${edge.turn} 转体后，色向正确吗？`, `Will this edge be oriented after ${edge.turn}?`)
    : t('这条棱的色向正确吗？', 'Is this edge oriented?');
  const result = (ok: boolean) => ok ? t('答对了', 'Correct') : t('答错了', 'Incorrect');
  const instructions = {
    y: t('想象把右面转到前面。', 'Imagine bringing the right face to the front.'),
    "y'": t('想象把左面转到前面。', 'Imagine bringing the left face to the front.'),
    y2: t('想象把整个魔方转半圈，让背面朝前。', 'Imagine turning the whole cube halfway until the back faces you.'),
  };
  const showResult = phase === 'compare' || phase === 'tile';
  const visible = showResult ? item.after : edge;
  const highlight = phase === 'compare' ? item.focus : phase === 'tile' ? [item.tile] : item.pair;

  function reset(next: Phase, questions?: Edge[]) {
    player.current?.seekStep?.(0);
    player.current?.setSceneRotation?.(startView);
    if (questions) {
      setRound(questions);
      setAnswers([]);
    }
    setPhase(next);
  }

  return <LessonPane layout="F" cube={
    <div className="course-cube" data-course-cube data-ready={ready} data-drag-enabled={ready}
      role="group" aria-label={t(`${visible.position} 棱，${visible.position[0]} 格是${name(visible.first)}色，${visible.position[1]} 格是${name(visible.second)}色，F 中心是${name(visible.front)}色。`,
        `${visible.position} edge with ${name(visible.first)} on ${visible.position[0]} and ${name(visible.second)} on ${visible.position[1]}. The F center is ${name(visible.front)}.`)}>
      <AlgPlayer ref={player} engine="sim" puzzle="3x3" set="" alg={edge.turn ?? ''} startSolved
        sceneRot={startView} interactionMode="view" controlMode="none" fillPane maxFramingEdge={CUBE_FRAMING_EDGE}
        hideResetView onReady={() => setReady(true)} stickerColorOverrides={item.colors} highlightedStickers={highlight} />
      <TrainingFeedbackOverlay kind={phase === 'feedback' ? (correct ? 'correct' : 'wrong') : null}
        correctLabel={result(true)} wrongLabel={result(false)} />
    </div>
  }>
    <div className="course-copy course-question-copy" data-course-section={mode} data-course-question={index + 1}
      data-course-answer={!answered ? 'pending' : correct ? 'correct' : 'wrong'}>
      <ol className="course-question-progress" aria-label={t('本轮进度', 'Round progress')} role="list">
        {round.map((_, i) => <li key={i} data-done={i < answers.length} aria-current={index === i ? 'step' : undefined}>
          <span>{i >= answers.length ? i + 1 : answers[i]
            ? <Check size={14} aria-label={result(true)} />
            : <X size={14} aria-label={result(false)} style={{ color: 'var(--destructive)' }} />}</span>
        </li>)}
      </ol>
      <div aria-live="polite" aria-atomic="true">
        <InteractiveQuestionHeading action={answered && <InteractiveQuestionHelpButton
          disabled={phase !== 'compare'} onClick={() => reset('turn')}>
          {edge.turn ? t(`重播 ${edge.turn}`, `Replay ${edge.turn}`) : t('重播', 'Replay')}
        </InteractiveQuestionHelpButton>}>
          {answered ? result(correct) : prompt}
        </InteractiveQuestionHeading>
        <p>{answered ? <Explanation item={item} /> : edge.turn
          ? instructions[edge.turn]
          : t('看彩色的棱块。拖动魔方可以换个角度看。', 'Look at the colored edge. Drag the cube to change the view.')}</p>
      </div>
      <div className="course-question-actions">
        {!answered ? [true, false].map(value =>
          <button key={String(value)} type="button" className="btn-secondary course-question-action" disabled={!ready}
            onClick={() => { setAnswers([...answers, value === answer]); reset('feedback'); }}>
            {verdict(value)}
          </button>) : finished ? <>
          {score < round.length && <button type="button" className="btn-secondary course-question-action"
            onClick={() => reset('ask', round.filter((_, i) => !answers[i]))}>{t('重练错题', 'Retry missed')}</button>}
          <button type="button" className="btn-primary course-question-action" onClick={() => reset('ask', newRound(mode))}>
            {t('再来一轮', 'New round')}
          </button>
        </> : <button type="button" className="btn-primary course-question-action" onClick={() => reset('ask')}>
          {t('下一题', 'Next')}
        </button>}
      </div>
      <div className="course-question-status" role="status">
        {finished ? t(`本轮答对 ${score} / ${round.length} 题`, `Round score ${score} / ${round.length}`)
          : t(`第 ${index + 1} / ${round.length} 题，答对 ${score} 题`, `Question ${index + 1} of ${round.length}, ${score} correct`)}
      </div>
    </div>
  </LessonPane>;
}

export default function Practice({ mode }: { mode: Mode }) {
  return <Round key={mode} mode={mode} />;
}
