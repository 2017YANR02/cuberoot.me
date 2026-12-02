'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import { AllFaces, CubeData, Face, parseAlgorithm } from '@cuberoot/visualcube';
import { FM_FIXED_COLOR, FM_IGNORED } from '@cuberoot/puzzle-render-core/support/sticker-mask';
import { Color } from 'three';
import { orientedCubeFaceColors } from '@/lib/cube-orientation';
import type { CubeFace } from '@/lib/cube-colors';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer/AlgPlayer';
import { syncPlayerToMoveCount } from '@/lib/recon-alg-utils';
import { CUBE_FRAMING_EDGE } from '../components/InteractiveTutorial';
import WalkthroughPane, { type WalkthroughAlgGroup } from '../components/WalkthroughPane';
import useTwoByTwoWalkthroughView, {
  easeWalkthroughView, interpolateWalkthroughView, twoByTwoWalkthroughViews, type WalkthroughObservationFrame,
} from '../components/useTwoByTwoWalkthroughView';
import { cornerStickers, TWO_BY_TWO_WALKTHROUGH } from './lesson-data';
import { randomTwoByTwoWalkthrough, type WalkthroughCase } from './walkthrough-data';

const observationMs = 2000;
const recognitionMs = 3000;
const placementPromptMs = 1000;
const placementResultMs = 1800;
const scanMs = 4400;
const fadeMs = 300;
const colors = orientedCubeFaceColors('');
const gray = new Color(FM_FIXED_COLOR[FM_IGNORED]!);
// The player starts white up, green front. Home IDs follow pieces through every turn.
const whiteCorners = [2, 3, 7, 6].map(index =>
  cornerStickers[index].map(({ face, index }) => `${Face[face]}${index}`));
const whiteStickers = whiteCorners.flat();
const yellowStickers = ['D0', 'D1', 'D2', 'D3'];
const allStickers = AllFaces.flatMap(face => Array.from({ length: 4 }, (_, index) => `${Face[face]}${index}`));
const cornerResults = [
  { zh: '白橙蓝角已归位', en: 'White–orange–blue corner in place' },
  { zh: '白蓝红角已归位', en: 'White–blue–red corner in place' },
  { zh: '白红绿角已归位', en: 'White–red–green corner in place' },
  { zh: '底层已完成', en: 'First layer complete' },
];
const solvedResult = { zh: '六面已复原', en: 'All six faces solved' };
const observeHeadlights = { zh: '观察正面的一对眼', en: 'Observe the headlights at the front' };
const placeHeadlights = { zh: '把眼放到右面', en: 'Put the headlights on the right' };
const headlightsPlaced = { zh: '眼已在右面', en: 'Headlights on the right' };
const bottomView = { ...twoByTwoWalkthroughViews.R, x: -Math.PI / 8 };
const leftBottomView = { ...twoByTwoWalkthroughViews.L, x: bottomView.x };
const topView = { ...twoByTwoWalkthroughViews.R, x: Math.PI / 4 };
const sides = [Face.F, Face.R, Face.B, Face.L];
const sideYaw = [0, -Math.PI / 2, -Math.PI, Math.PI / 2];
const yellowCases = {
  4: { title: { zh: '四不碰', en: 'Four non-yellow stickers up' },
    note: { zh: '顶面有四个非黄格', en: 'Four non-yellow stickers face up' } },
  3: { title: { zh: '小鱼', en: 'Sune' },
    note: { zh: '顶面只有一个黄格', en: 'Only one yellow sticker faces up' } },
  2: { title: { zh: '二碰', en: 'Two non-yellow stickers up' },
    note: { zh: '顶面有两个非黄格', en: 'Two non-yellow stickers face up' } },
  0: { title: { zh: '顶面已全黄', en: 'The top is already yellow' },
    note: { zh: '四个黄格都朝上，可以直接检查角位置', en: 'All four yellow stickers face up. Go straight to corner placement.' } },
};

type Text = { zh: string; en: string };
type Observation = {
  id: number;
  title: Text;
  note?: Text;
  keep: readonly string[];
  view?: typeof bottomView;
  scan?: boolean;
  endsSolve?: boolean;
  duration: number;
};

function placementInstruction(turn: string): Text {
  const notation = turn.replace("'", '′');
  return { zh: `转体 ${notation}`, en: `Rotate the cube ${notation}` };
}

function matchingSides(stickers: CubeData) {
  return sides.filter(face => {
    const [left, right] = stickers.faces[face] as string[];
    return left[0] === right[0];
  });
}

function eyeView(face: Face) {
  return { x: Math.PI / 9, y: sideYaw[sides.indexOf(face)], z: 0 };
}

function recognition(stickers: CubeData, phaseIndex: number, id: number): Observation | undefined {
  if (phaseIndex === 0) return;
  const topColors = [...whiteStickers, ...yellowStickers];
  if (phaseIndex === 1) {
    const nonYellowCount = (stickers.faces[Face.U] as string[]).filter(sticker => !sticker.startsWith('D')).length;
    const current = yellowCases[nonYellowCount as keyof typeof yellowCases];
    return current && { ...current, id, keep: topColors, view: topView, duration: recognitionMs };
  }
  const eyes = matchingSides(stickers);
  if (eyes.length === 0) return {
    id, title: { zh: '无眼', en: 'No headlights' },
    note: { zh: '绕一圈看，四个侧面的顶排都没有两个同色格', en: 'Look around the cube. None of the four side faces has a matching top row.' },
    keep: allStickers, scan: true, duration: scanMs,
  };
  if (eyes.length === 1) return {
    id, title: { zh: '有眼', en: 'One pair of headlights' },
    note: { zh: '这个侧面的顶排有两个同色格，这就是一对眼', en: 'The two matching stickers in this top row form a pair of headlights' },
    keep: [...topColors, ...(stickers.faces[eyes[0]] as string[]).slice(0, 2)],
    view: eyeView(eyes[0]), duration: recognitionMs,
  };
  return {
    id, title: { zh: '四面都有眼', en: 'Headlights on all four sides' },
    note: { zh: '每个侧面的顶排都已成对，只需检查顶层和底层是否对齐', en: 'Every side has a matching top row. Check whether the top and bottom layers line up.' },
    keep: allStickers, duration: recognitionMs,
  };
}

function makeTimeline({ scramble, phases }: WalkthroughCase) {
  let moveCount = 0;
  let id = 0;
  const stickers = new CubeData(2, Object.fromEntries(AllFaces.map(face => [face,
    Array.from({ length: 4 }, (_, index) => `${Face[face]}${index}`),
  ])));
  for (const turn of parseAlgorithm(scramble)) stickers.turn(turn);
  const observations = new Map<number, { duration: number; frames: (Observation & { start: number })[] }>();
  function addObservation(at: number, observation: Observation) {
    const pause = observations.get(at) ?? { duration: 0, frames: [] };
    pause.frames.push({ ...observation, start: pause.duration });
    pause.duration += observation.duration;
    observations.set(at, pause);
  }
  const timeline = phases.map((phase, phaseIndex) => ({
    ...phase,
    steps: phase.steps.map((step, index) => {
      const stepId = id++;
      const from = moveCount;
      const executionTurns = step.alg.split(/\s+/).filter(Boolean);
      const turns = [
        ...(step.placementTurn ? [step.placementTurn] : []),
        ...executionTurns,
        ...(step.observationTurn ? [step.observationTurn] : []),
      ];
      // Within a phase, each result also introduces the case for the next step.
      const preview = index === 0 && (phaseIndex !== 2 || turns.length > 0)
        ? recognition(stickers, phaseIndex, stepId) : undefined;
      if (preview) addObservation(from, preview);
      if (step.placementTurn) {
        addObservation(from, {
          id: stepId, title: placeHeadlights, note: placementInstruction(step.placementTurn),
          keep: allStickers, duration: placementPromptMs,
        });
        addObservation(from + 1, {
          id: stepId, title: headlightsPlaced, keep: allStickers, duration: placementResultMs,
        });
      }
      moveCount += turns.length;
      for (const turn of parseAlgorithm(turns.join(' '))) stickers.turn(turn);
      const lastInPhase = index === phase.steps.length - 1;
      const isSolved = phaseIndex === 2 && lastInPhase;
      const madeFish = phaseIndex === 1 && !lastInPhase;
      let result;
      let keep: string[];
      let view: typeof bottomView | undefined;
      let duration = madeFish ? recognitionMs : observationMs;
      if (phaseIndex === 0) {
        result = cornerResults[index];
        keep = whiteCorners.slice(0, index + 1).flat();
        view = index < 2 ? leftBottomView : bottomView;
      } else if (phaseIndex === 1) {
        result = lastInPhase
          ? { zh: '黄面已完成', en: 'Yellow face complete' }
          : { zh: '小鱼已形成', en: 'The fish has formed' };
        keep = [...whiteStickers, ...yellowStickers];
        if (madeFish) view = topView;
      } else if (isSolved) {
        result = solvedResult;
        keep = allStickers;
      } else {
        const eyes = matchingSides(stickers);
        result = eyes.length === 1
          ? { zh: '已造出一对眼', en: 'A pair of headlights has formed' }
          : { zh: '顶角已排好', en: 'Top corners in order' };
        const eyeStickers = eyes.flatMap(face => (stickers.faces[face] as string[]).slice(0, 2));
        keep = eyes.length === 1 ? [...whiteStickers, ...yellowStickers, ...eyeStickers] : allStickers;
        if (eyes.length === 1) {
          if (eyes[0] !== Face.F) view = eyeView(eyes[0]);
          duration = recognitionMs;
        }
      }
      // An already-yellow top has been explained by its recognition frame.
      if (turns.length || !preview) addObservation(moveCount, {
        id: stepId, title: result, keep, view, endsSolve: isSolved,
        note: isSolved && !turns.length ? step.note : undefined, duration,
      });
      return { ...step, id: stepId, from, turns, algGroups: groupAlg(executionTurns, step.formula) };
    }),
  }));
  const steps = timeline.flatMap(phase => phase.steps);
  const alg = steps.flatMap(step => step.turns).join(' ');
  const markers = timeline.slice(1).flatMap(phase => {
    const first = phase.steps.find(step => step.alg);
    return first && first.from > 0 ? [first.from] : [];
  });
  return { scramble, timeline, steps, alg, markers, observations, observationStops: [...observations.keys()] };
}

type TimelineStep = ReturnType<typeof makeTimeline>['steps'][number];

function groupAlg(turns: readonly string[], repeatedAlg?: string): WalkthroughAlgGroup[] {
  if (!repeatedAlg) return turns.length ? [{ turns }] : [];
  const round = repeatedAlg.split(' ');
  const matchesAt = (start: number) => round.every((turn, index) => turns[start + index] === turn);
  const first = turns.findIndex((_, index) => matchesAt(index));
  if (first < 0) return [{ turns }];
  const groups: WalkthroughAlgGroup[] = [];
  if (first > 0) groups.push({ turns: turns.slice(0, first) });
  let next = first;
  while (matchesAt(next)) {
    groups.push({ turns: round, bracketed: true });
    next += round.length;
  }
  if (next < turns.length) groups.push({ turns: turns.slice(next) });
  return groups;
}

export default function Walkthrough() {
  const player = useRef<AlgPlayerHandle>(null);
  const [move, setMove] = useState(0);
  const [walkthrough, setWalkthrough] = useState(() => makeTimeline(TWO_BY_TWO_WALKTHROUGH));
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [selectedStep, setSelectedStep] = useState<TimelineStep | null>(null);
  const { scramble, timeline, steps, alg, markers, observations, observationStops } = walkthrough;
  const [resultFrame, setResultFrame] = useState<{ observation: Observation; tint: number } | null>(null);
  const [finished, setFinished] = useState(false);
  const observation = resultFrame?.observation;
  const tint = resultFrame?.tint ?? 0;
  const overrides = useMemo(() => observation && tint > 0 ? Object.fromEntries(allStickers.filter(sticker => !observation.keep.includes(sticker)).map(sticker => [
    sticker, '#' + new Color(colors[sticker[0] as CubeFace]).lerp(gray, tint).getHexString(),
  ])) : undefined, [observation, tint]);
  const observationDuration = useCallback((step: number) => observations.get(step)?.duration ?? 0, [observations]);
  const lastStep = steps.at(-1);

  function renderObservationFrame({ step, elapsed, reducedMotion, baseView }: WalkthroughObservationFrame) {
    const sequence = observations.get(step);
    const frame = sequence?.frames.findLast(item => item.start <= elapsed);
    if (!frame) return;
    const localTime = elapsed - frame.start;
    const amount = Math.max(0, Math.min(1, localTime / fadeMs, (frame.duration - localTime) / fadeMs));
    const tint = reducedMotion ? 1 : Math.round(amount * 16) / 16;
    setResultFrame(previous => previous?.observation === frame && previous.tint === tint
      ? previous : { observation: frame, tint });
    if (frame.endsSolve) setFinished(true);
    if (frame.scan) {
      const lap = Math.min(1, localTime / frame.duration);
      const turn = reducedMotion ? Math.floor(lap * 4) / 4 : easeWalkthroughView(lap);
      return { ...baseView, y: baseView.y + turn * 2 * Math.PI };
    }
    if (frame.view) return interpolateWalkthroughView(baseView, frame.view, reducedMotion ? 1 : easeWalkthroughView(amount));
  }

  const viewProps = useTwoByTwoWalkthroughView({
    player, alg, step: move, sequenceKey: scramble, openingSide: 'L',
    pauses: observationStops, pauseMs: observationDuration,
    observationFrame: renderObservationFrame, onObservationEnd: () => setResultFrame(null),
  });
  // AlgSimPlayer reports the destination step as soon as it starts animating a turn.
  const activeTurn = move - 1;
  const current = (observation && steps[observation.id]) ?? (finished ? lastStep : undefined) ?? selectedStep ?? steps.findLast(step => step.turns.length > 0 && step.from <= activeTurn) ?? steps[0];
  const isObservationTurn = current.observationTurn && activeTurn === current.from + current.turns.length - 1;
  const placementTurn = move <= current.from + 1 ? current.placementTurn : undefined;
  const stageTitle = observation?.title ?? (finished ? solvedResult
    : isObservationTurn ? observeHeadlights : placementTurn ? placeHeadlights : undefined);

  function updateMove(nextMove: number) {
    setMove(nextMove);
    setFinished(false);
    setSelectedStep(step => step?.from === nextMove ? step : null);
  }

  function seek(id: number) {
    const step = steps[id];
    setSelectedStep(step);
    setFinished(false);
    syncPlayerToMoveCount(player.current?.getPlayer(), step.from);
  }

  async function shuffle() {
    setLoading(true);
    setFailed(false);
    try {
      setWalkthrough(makeTimeline(await randomTwoByTwoWalkthrough(scramble)));
      setMove(0);
      setResultFrame(null);
      setFinished(false);
      setSelectedStep(null);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }

  return <WalkthroughPane scramble={scramble} onRandomCase={shuffle} loading={loading} failed={failed}
    stages={timeline} currentStep={current.id} title={current.title} note={current.note} algGroups={current.algGroups}
    position={move} activeTurn={activeTurn - current.from - Number(!!current.placementTurn)} onSeek={seek}
    completion={stageTitle}
    completionNote={observation ? observation.note : placementTurn ? placementInstruction(placementTurn) : undefined}
    cube={<AlgPlayer key={scramble} ref={player} puzzle="2x2" set="" orientation="" engine="sim" fillPane
      maxFramingEdge={CUBE_FRAMING_EDGE} setup={scramble} alg={alg}
      {...viewProps} stickerColorOverrides={overrides} stepMarkers={markers} onStepChange={updateMove} />}
  />;
}
