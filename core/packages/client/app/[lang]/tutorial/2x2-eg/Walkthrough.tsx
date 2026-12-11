'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AllFaces, CubeData, Face, parseAlgorithm } from '@cuberoot/visualcube';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer/AlgPlayer';
import { dimStickerColors } from '@/components/AlgPlayer/sticker-hint-fade';
import { syncPlayerToMoveCount } from '@/lib/recon-alg-utils';
import { CUBE_FRAMING_EDGE } from '../components/InteractiveTutorial';
import WalkthroughPane, { type WalkthroughAlgGroup } from '../components/WalkthroughPane';
import useTwoByTwoWalkthroughView, {
  easeWalkthroughView, interpolateWalkthroughView, twoByTwoWalkthroughViews, type WalkthroughObservationFrame,
} from '../components/useTwoByTwoWalkthroughView';
import { twoByTwoState } from '../lib/2x2-state';
import { TopDiagram } from './diagrams';
import {
  getEgRecognition, recognitionExamples, recognitionFacelets, recognitionKey, upperSideFacelets,
} from './case-comparison';
import type { EgSolutions } from './eg-library';
import { EG_BOTTOM_ROW_LABELS, EG_SETS, egBottomRows, egCaseName, egMoves, type EgCase } from './lesson-data';
import { egPalette, useEgOrientation } from './orientation';
import {
  EG_SCRAMBLE_ORIENTATION, EG_WALKTHROUGH, inTeachingColors, loadEgWalkthrough, planEgWalkthrough,
  randomEgWalkthrough, type EgWalkthrough,
} from './walkthrough-data';

type Text = { zh: string; en: string };
type View = typeof twoByTwoWalkthroughViews.R;
type Observation = { duration: number; view: View; dimmed: string[]; scan?: boolean };
type Step = {
  id: number;
  from: number;
  turns: string[];
  title: Text;
  note?: Text;
  observation?: Observation;
  algGroups?: WalkthroughAlgGroup[];
};

const sideFaces = [Face.F, Face.R, Face.B, Face.L] as const;
const sideYaws = [0, -Math.PI / 2, Math.PI, Math.PI / 2];
const topView = { ...twoByTwoWalkthroughViews.R, x: Math.PI / 4 };
const bottomView = { ...twoByTwoWalkthroughViews.R, x: -Math.PI / 7 };
const bottomObservationMs = 4000;
const topObservationMs = 4000;
const fadeMs = 340;
const solved = { zh: '六面已复原', en: 'All six faces solved' };
const stickerIds = AllFaces.flatMap(face => Array.from({ length: 4 }, (_, index) => `${Face[face]}${index}`));
const topFacelets = [0, 1, 2, 3, ...upperSideFacelets];
const bottomFacelets = [0, 1, 2, 3].map(index => Face.D * 4 + index)
  .concat(sideFaces.flatMap(face => [face * 4 + 2, face * 4 + 3]));
const noStops: number[] = [];

function stickersAt(alg: string) {
  const cube = new CubeData(2, Object.fromEntries(AllFaces.map(face => [face, stickerIds.slice(face * 4, face * 4 + 4)])));
  for (const move of parseAlgorithm(alg)) cube.turn(move);
  return AllFaces.flatMap(face => cube.faces[face] as string[]);
}

function dimOthers(stickers: string[], visible: readonly number[]) {
  return stickers.filter((_, index) => !visible.includes(index));
}

function topCaseFocus(entry: EgCase) {
  const method = getEgRecognition(entry.shape);
  if (!method) return [];
  let candidates = recognitionExamples(method, entry.set);
  const readings = candidates.filter(example => example.entry.id === entry.id);
  const example = readings.find(reading => !reading.turn) ?? readings[0];
  if (!example) return [];

  // The recognition guide uses a common reference angle. Map its checks to the
  // current formula's starting position, without adding a U turn to the demo.
  const fromReference = stickersAt(example.turn).map(sticker => stickerIds.indexOf(sticker));
  const focus: number[] = [];
  for (const [index, check] of method.checks.entries()) {
    const answer = example.answers[index];
    focus.push(...recognitionFacelets(check, example).map(sticker => fromReference[sticker]));
    candidates = candidates.filter(candidate => recognitionKey(candidate.answers[index]) === recognitionKey(answer));
    if (candidates.every(candidate => candidate.entry.id === entry.id)) break;
  }
  return focus;
}

function caseView(facelets: readonly number[]) {
  const faces = facelets.map(index => Math.floor(index / 4));
  const views = sideFaces.map((face, index) => {
    const next = sideFaces[(index + 1) % sideFaces.length];
    return { y: sideYaws[index] - Math.PI / 4, visible: faces.filter(side => side === face || side === next).length };
  });
  const best = views.reduce((a, b) => b.visible > a.visible ? b : a);
  return best.visible ? { ...topView, y: best.y } : topView;
}

function makeTimeline(example: EgWalkthrough, orientation: string) {
  const { start, face, hold, regrip, align, entry, solution, finish } = example;
  const palette = egPalette(orientation);
  const bottom = palette.name('D');
  const set = EG_SETS.find(item => item.id === entry.set)!;
  const caseName = egCaseName(entry.id);
  const bottomState = egMoves(start, face, hold);
  const topState = egMoves(bottomState, regrip, align);
  const bottomRows = egBottomRows(inTeachingColors(bottomState, orientation));
  const bar = bottomRows.findIndex(row => row[0] === row[1]);
  const isSingleBar = entry.set === 'eg1';
  const topSetup = inTeachingColors(topState, orientation);
  const topColors = twoByTwoState(topSetup);
  const topColorFacelets = topFacelets.filter(index => topColors[Math.floor(index / 4) as Face][index % 4] === 'Y');
  const focus = topCaseFocus(entry);

  let moveCount = 0;
  let id = 0;
  function add(title: Text, alg: string, note?: Text, observation?: Observation): Step {
    const turns = alg.split(' ').filter(Boolean);
    const step = { id: id++, from: moveCount, turns, title, note, observation };
    moveCount += turns.length;
    return step;
  }
  const faceSteps = [
    ...(face ? [add({ zh: `拼${bottom.zh}面`, en: `Build the ${bottom.en} face` }, face)] : []),
    ...(hold ? [add({ zh: `把${bottom.zh}面转到底面`, en: `Bring the ${bottom.en} face to the bottom` }, hold)] : []),
  ];
  const recognizeBottom = add({ zh: '识别底层类别', en: 'Recognize the bottom set' }, '', {
    zh: `${EG_BOTTOM_ROW_LABELS[entry.set].zh}，选 ${set.name}`,
    en: `${EG_BOTTOM_ROW_LABELS[entry.set].en}, so use ${set.name}`,
  }, {
    duration: bottomObservationMs,
    view: isSingleBar ? { ...bottomView, y: sideYaws[bar] } : bottomView,
    dimmed: dimOthers(stickersAt(bottomState), bottomFacelets),
    scan: !isSingleBar,
  });
  const prepareSteps = [
    ...(regrip ? [add({ zh: '把同色底排放到后面', en: 'Put the matching bottom row at the back' }, regrip)] : []),
    ...(align ? [add({ zh: '摆到公式起手状态', en: 'Set up the algorithm' }, align,
      { zh: '转顶层，对齐起手状态', en: 'Turn the top layer into the starting position' })] : []),
  ];
  const recognizeTop = add({ zh: `识别顶层 · ${caseName.zh}`, en: `Recognize the top · ${caseName.en}` }, '',
    undefined, {
      duration: topObservationMs,
      view: caseView(focus),
      dimmed: dimOthers(stickersAt(topState), focus.length ? [...topColorFacelets, ...focus] : topFacelets),
    });
  const execution: Step[] = [];
  if (solution?.prepare) {
    execution.push(add({ zh: '按公式调整起手', en: 'Set up for the selected algorithm' }, solution.prepare));
  }
  if (solution) {
    const step = add({ zh: `做 ${set.name} 的 ${caseName.zh} 公式`, en: `Apply the ${set.name} algorithm for ${caseName.en}` }, solution.alg);
    step.algGroups = solution.groups;
    execution.push(step);
  }
  const alignment = finish ? [finish.startsWith('U')
    ? add({ zh: '对齐顶层', en: 'Align the top layer' }, finish, {
      zh: '让四个侧面的顶排和底排颜色接上', en: 'Match the colors of the top and bottom rows on each side',
    })
    : add({ zh: '最后对齐', en: 'Final alignment' }, finish)] : [];
  const end = add(solved, '');
  const stages = [
    ...(faceSteps.length ? [{ title: { zh: '拼面', en: 'Build one face' }, steps: faceSteps }] : []),
    { title: { zh: '识别', en: 'Recognition' }, steps: [recognizeBottom, ...prepareSteps, recognizeTop] },
    { title: { zh: '复原', en: 'Solve' }, steps: [...execution, ...alignment, end] },
  ];
  const steps = stages.flatMap(stage => stage.steps);
  const markers = [...new Set([recognizeBottom.from, recognizeTop.from])].filter(at => at > 0 && at < end.from);
  const stops = [...new Set([recognizeBottom.from, recognizeTop.from])];
  return { stages, steps, markers, stops, end, topSetup, alg: steps.flatMap(step => step.turns).join(' '), recognizeBottom, recognizeTop };
}

export default function Walkthrough({ solutions }: { solutions: EgSolutions }) {
  const orientation = useEgOrientation();
  const [scramble, setScramble] = useState(EG_WALKTHROUGH);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const route = useMemo(() => planEgWalkthrough(scramble, orientation, solutions), [scramble, orientation, solutions]);
  const needsInitialHints = !route && scramble === EG_WALKTHROUGH;

  useEffect(() => {
    if (!needsInitialHints) return;
    let cancelled = false;
    void loadEgWalkthrough(scramble.start).then(prepared => {
      if (!cancelled) setScramble(current => current === scramble ? prepared : current);
    }, () => {
      if (!cancelled) setFailed(true);
    });
    return () => { cancelled = true; };
  }, [needsInitialHints, scramble]);

  async function shuffle() {
    if (loading) return;
    setLoading(true);
    setFailed(false);
    try {
      setScramble(await randomEgWalkthrough(scramble.start));
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }

  return <WalkthroughPlayback key={`${scramble.start}:${orientation}`} scramble={scramble.start} orientation={orientation}
    route={route} loading={loading} failed={failed || (!route && !needsInitialHints && !loading)} onRandomCase={shuffle} />;
}

function WalkthroughPlayback({ scramble, orientation, route, loading, failed, onRandomCase }: {
  scramble: string; orientation: string; route: EgWalkthrough | null; loading: boolean; failed: boolean; onRandomCase: () => void;
}) {
  const player = useRef<AlgPlayerHandle>(null);
  const [step, setStep] = useState(0);
  const [ready, setReady] = useState(false);
  const [settledEnd, setSettledEnd] = useState(false);
  const [selected, setSelected] = useState<Step | null>(null);
  const [observation, setObservation] = useState<{ step: Step; tint: number } | null>(null);
  const timeline = useMemo(() => route && makeTimeline(route, orientation), [route, orientation]);
  const end = timeline?.end.from;
  const selectedStep = selected?.from === step ? selected : null;
  const movingStep = timeline?.steps.findLast(item => item.turns.length > 0 && item.from < step) ?? timeline?.steps[0];
  const displayed = observation?.step ?? selectedStep ?? (settledEnd && step === end ? timeline?.end : movingStep);
  const tint = selectedStep?.observation ? 1 : observation?.tint ?? 0;
  const dimmed = displayed?.observation?.dimmed;
  const overrides = useMemo(() => dimmed && tint ? dimStickerColors(dimmed, EG_SCRAMBLE_ORIENTATION, tint) : undefined, [dimmed, tint]);

  const pauseMs = useCallback((at: number) => timeline ?
    [timeline.recognizeBottom, timeline.recognizeTop].reduce((sum, item) => sum + (item.from === at ? item.observation!.duration : 0), 0)
    : 0, [timeline]);

  function renderObservation({ step: boundary, elapsed, reducedMotion, baseView }: WalkthroughObservationFrame) {
    if (!timeline) return;
    const { recognizeBottom, recognizeTop } = timeline;
    const bottomDuration = recognizeBottom.from === boundary ? bottomObservationMs : 0;
    const item = elapsed < bottomDuration ? recognizeBottom : recognizeTop;
    const localTime = item === recognizeBottom ? elapsed : elapsed - bottomDuration;
    const { duration, view, scan } = item.observation!;
    const fade = Math.max(0, Math.min(1, localTime / fadeMs, (duration - localTime) / fadeMs));
    const tint = reducedMotion ? 1 : Math.round(fade * 16) / 16;
    setObservation(previous => previous?.step === item && previous.tint === tint ? previous : { step: item, tint });
    const angled = interpolateWalkthroughView(baseView, view, reducedMotion ? 1 : easeWalkthroughView(fade));
    if (!scan) return angled;
    const lap = Math.max(0, Math.min(1, (localTime - fadeMs) / (duration - 2 * fadeMs)));
    const rotation = reducedMotion ? Math.floor(lap * 4) / 4 : easeWalkthroughView(lap);
    return { ...angled, y: angled.y + rotation * Math.PI * 2 };
  }

  const viewProps = useTwoByTwoWalkthroughView({
    player, alg: timeline?.alg ?? '', step, sequenceKey: `${scramble}:${orientation}`,
    pauses: timeline?.stops ?? noStops, pauseMs, observationFrame: renderObservation,
    onObservationEnd: () => setObservation(null), heldView: selectedStep?.observation?.view,
  });

  useEffect(() => {
    const handle = player.current;
    if (!ready || end === undefined || step !== end || !handle) return;
    const confirmEnd = () => {
      if (handle.isUserMovePending?.(false) === false) setSettledEnd(true);
    };
    confirmEnd();
    return handle.subscribeRenderedView?.(confirmEnd);
  }, [ready, end, step]);

  function updateMove(next: number) {
    setStep(next);
    if (next !== step) setSettledEnd(false);
    setObservation(null);
    setSelected(previous => previous?.from === next ? previous : null);
  }

  function seek(id: number) {
    const item = timeline?.steps[id];
    const handle = player.current?.getPlayer();
    if (!item || !handle) return;
    setObservation(null);
    setSelected(item);
    syncPlayerToMoveCount(handle, item.from);
  }

  return <WalkthroughPane scramble={scramble} position={step} onRandomCase={onRandomCase} loading={loading || (!route && !failed)}
    failed={failed && !!route} stages={timeline?.stages ?? []} currentStep={displayed?.id ?? -1} seekDisabled={!timeline || !ready}
    title={displayed?.title ?? (failed ? { zh: '示范加载失败', en: 'Couldn’t load the walkthrough' } : { zh: '完整示范', en: 'Full walkthrough' })}
    note={displayed?.note ?? (!route && failed ? { zh: '请随机换例', en: 'Try another case' } : undefined)} onSeek={seek}
    stepVisual={timeline && displayed === timeline.recognizeTop && <div className="eg-walkthrough-case-diagram">
      <TopDiagram setup={timeline.topSetup} />
    </div>}
    algGroups={displayed?.algGroups ?? (displayed?.turns.length ? [{ turns: displayed.turns }] : undefined)} activeTurn={step - (displayed?.from ?? 0) - 1}
    cube={<AlgPlayer ref={player} puzzle="2x2" set="" engine="sim" fillPane maxFramingEdge={CUBE_FRAMING_EDGE}
      orientation={EG_SCRAMBLE_ORIENTATION} setup={scramble} alg={timeline?.alg ?? ''} {...viewProps}
      pauseAtStart={timeline?.stops[0] === 0 && !selectedStep}
      stickerColorOverrides={overrides} stepMarkers={timeline?.markers} onReady={() => setReady(true)} onStepChange={updateMove} />} />;
}
