'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Play } from '@app-foundation/icons/lucide';
import { AllFaces, Axis, CubeData, Face, parseAlgorithm } from '@cuberoot/visualcube';
import { FACE } from '@cuberoot/puzzle-render-core/engine/define';
import { engineHomeSid } from '@cuberoot/puzzle-render-core/engine/nxn/netIndex';
import { FM_FIXED_COLOR, FM_IGNORED, FM_REGULAR } from '@cuberoot/puzzle-render-core/engine/nxn/stickering';
import { AlgFormulaReadRow } from '@/components/AlgFormulaRow';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer/AlgPlayer';
import { dimStickerColors } from '@/components/AlgPlayer/sticker-hint-fade';
import { VisualCube } from '@/components/VisualCube';
import { T, tr } from '@/i18n/tr';
import { orientedCubeFaceColors } from '@/lib/cube-orientation';
import { syncPlayerToMoveCount } from '@/lib/recon-alg-utils';
import { stageStickerColors } from '@/lib/sim-stage-thumbnail';
import type { CubeFace } from '@/lib/cube-colors';
import { CUBE_FRAMING_EDGE, TutorialAlgDemo } from '../components/InteractiveTutorial';
import WalkthroughPane from '../components/WalkthroughPane';
import useTwoByTwoWalkthroughView, {
  easeWalkthroughView, interpolateWalkthroughView, type WalkthroughObservationFrame,
} from '../components/useTwoByTwoWalkthroughView';
import { FL_LEFT_BACK, FL_LEFT_FRONT } from './left-pair';
import { buildFlWalkthrough, FL_WALKTHROUGH_SCRAMBLE, randomFlWalkthroughScramble } from './walkthrough-data';
import {
  FL_CASES, FL_CHAPTERS, FL_EXAMPLE, FL_GROUPS, FL_LAST_STICKERS, FL_RECOGNITION_EXAMPLES, FL_REFERENCE_STICKERS,
  FL_TWISTS, FL_VIEWS,
  flBottomColorDirection, flCaseGroups, flCaseLabel, flPalette, flSectionHeading, flSectionId,
  type FlCase, type FlChapter, type FlGroup, type FlPalette, type FlTwist, FL_WRG_HOME,
} from './lesson-data';

// Renderer home corners 0/4 are bottom left; 1/5 are bottom right.
const colorsFor = (orientation: string, visible: readonly number[]) =>
  stageStickerColors(2, piece => visible.includes(piece) ? FM_REGULAR : FM_IGNORED, orientedCubeFaceColors(orientation));
const maskColor = FM_FIXED_COLOR[FM_IGNORED];
const underside = [[Axis.Y, 30], [Axis.X, 29]] as [Axis, number][];

function CaseDiagram({ item, orientation, alt }: { item: FlCase; orientation: string; alt: string }) {
  const visible = item.group === 'top' ? [1, 5] : [0, 1, 4, 5];
  return <VisualCube local puzzleSize={2} size={94} setup={item.setup} alt={alt}
    view={item.group === 'top' ? 'plan' : 'iso'}
    viewportRotations={item.group === 'bottom' ? underside : undefined}
    stickerColors={colorsFor(orientation, visible)}
    stickerMaskColor={maskColor} loading="lazy" />;
}

export function FlTwistDiagram({ group, twist, orientation, size }: {
  group: FlGroup;
  twist: FlTwist;
  orientation: string;
  size: number;
}) {
  const section = flSectionId(group, twist);
  const example = FL_CASES[group].find(item => item.sectionId === section)!;
  const top = group === 'top';
  return <VisualCube local puzzleSize={2} size={size} setup={example.setup} alt=""
    view={top ? 'plan' : 'iso'} viewportRotations={top ? undefined : underside}
    stickerColors={colorsFor(orientation, [FL_WRG_HOME])} stickerMaskColor={maskColor} />;
}

type OverviewStage = {
  title: { zh: string; en: string };
  note: { zh: string; en: string };
  setup: string;
  stickerColors: string[];
  pitch?: number;
};

function OverviewSteps({ stages }: { stages: readonly OverviewStage[] }) {
  return <ol className="course-overview-steps" data-step-count={stages.length} role="list">
    {stages.map(stage => <li key={stage.title.en}>
      <div className="course-overview-diagram">
        <VisualCube local puzzleSize={2} size={150} view="iso" setup={stage.setup} alt=""
          viewportRotations={[[Axis.Y, -30], [Axis.X, stage.pitch ?? 26]]}
          stickerColors={stage.stickerColors} stickerMaskColor={maskColor} />
      </div>
      <div>
        <h2><T {...stage.title} /></h2>
        <p><T {...stage.note} /></p>
      </div>
    </li>)}
  </ol>;
}

export function Introduction({ orientation }: { orientation: string }) {
  const { color } = flPalette(orientation);
  const bottom = color('D');
  const left = color('L');
  const front = color('F');
  const introductionStages = [
    { title: { zh: '左侧角对', en: 'Left pair' },
      note: { zh: `归位两个相邻的${bottom.zh}角。${bottom.zh}朝下、${left.zh}在左、${front.zh}在前。`,
        en: `Solve two adjacent ${bottom.en} corners. Hold ${bottom.en} down, ${left.en} left and ${front.en} front.` },
      setup: FL_EXAMPLE.leftPairSetup, stickerColors: colorsFor(orientation, [0, 4]) },
    { title: { zh: '完整第一层', en: 'Solved first layer' },
      note: { zh: `底面全${bottom.zh}，四个侧面的底排各自同色`,
        en: `The bottom is ${bottom.en}, and the bottom row on each side matches` },
      setup: '', stickerColors: colorsFor(orientation, [0, 1, 4, 5]) },
  ];
  return <div className="course-overview fl-overview">
    <p className="fl-overview-lead"><T zh="先做好左侧角对，再根据剩余两角的位置和朝向，用一条短公式完成第一层"
      en="Solve the left pair, then use one short algorithm for the position and orientation of the last two corners" /></p>
    <OverviewSteps stages={introductionStages} />
  </div>;
}

export function ChapterOverview({ chapter, orientation }: { chapter: FlChapter; orientation: string }) {
  const groups = FL_CHAPTERS[chapter].groups;
  const alignedExample = FL_RECOGNITION_EXAMPLES.find(example => example.group === groups[0])!.end;
  const stickerColors = colorsFor(orientation, [0, 1, 4, 5]);
  const stages = [
    {
      title: { zh: '先摆到公式起手状态', en: 'Align the last two corners' },
      note: chapter === 'top'
        ? { zh: '用 U、R 把第三角块摆到顶层左前，并让第四角块也在顶层',
          en: 'Use U and R to put the third corner at top front-left and the fourth corner anywhere on top' }
        : { zh: '把第三角块摆到底层右前，再按第四角块所在层摆成 UD 或 DD（图为 UD）',
          en: 'Put the third corner at bottom front-right, then align for UD or DD depending on the fourth corner’s layer. The diagram shows UD.' },
      setup: alignedExample.setup,
      stickerColors,
      pitch: -26,
    },
    {
      title: { zh: '再用短公式复原底层', en: 'Solve the first layer with a short algorithm' },
      note: { zh: '从 0、+、− 中选对公式，一次归位两角。底面同色，四个侧面的底排也各自同色。',
        en: 'Choose the matching algorithm from 0, + or − to solve both corners together. The bottom face and the bottom row on each side should each match.' },
      setup: '',
      stickerColors,
    },
  ];
  return <div className="course-overview fl-overview">
    <OverviewSteps stages={stages} />
  </div>;
}

function CaseGrid({ cases, orientation, palette, onPlay }: {
  cases: readonly FlCase[];
  orientation: string;
  palette: FlPalette;
  onPlay: (item: FlCase, alg: string) => void;
}) {
  return <ul className="fl-case-grid" role="list">
      {cases.map(item => <li key={item.id} className="fl-diagram-card">
        <figure>
          <CaseDiagram item={item} orientation={orientation} alt={tr(flCaseLabel(item, palette))} />
        </figure>
        <div className="fl-algorithms">
          {item.algs.map((alg, index) => <AlgFormulaReadRow key={alg} selected={index === 0}
            actions={<button type="button" className="fl-alg-play" aria-haspopup="dialog"
              aria-label={`${tr({ zh: '演示', en: 'Play' })} ${alg}`} onClick={() => onPlay(item, alg)}>
              <Play aria-hidden="true" />
            </button>}>
            <code>{alg}</code>
          </AlgFormulaReadRow>)}
        </div>
      </li>)}
  </ul>;
}

export function CaseIndex({ chapter, twist, orientation }: { chapter: FlChapter; twist: FlTwist; orientation: string }) {
  const [demo, setDemo] = useState<{ item: FlCase; alg: string } | null>(null);
  const palette = flPalette(orientation);
  const demoTitle = demo && flCaseLabel(demo.item, palette);
  return <div className="fl-reading fl-cases">
    <h2><T {...flSectionHeading(chapter, twist, palette, true)} /></h2>
    {flCaseGroups(chapter, twist).map(({ group, cases }) => <div className="fl-case-subgroup" key={group}>
      {group !== 'top' && <h3>{FL_GROUPS[group].code} · <T {...FL_GROUPS[group].title} /></h3>}
      <CaseGrid cases={cases} orientation={orientation} palette={palette} onPlay={(item, alg) => setDemo({ item, alg })} />
    </div>)}
    {demo && demoTitle && <TutorialAlgDemo puzzle="2x2" orientation={orientation} view={FL_VIEWS[demo.item.group]}
      handToggle onClose={() => setDemo(null)} insertion={{
        progressLabel: demoTitle,
        demoTitle,
        demoSetup: demo.item.setup,
        steps: demo.alg.split(/\s+/).map(notation => ({ notation })),
        hideDemoDetail: true,
      }} />}
  </div>;
}

const allStickers = ['U', 'R', 'F', 'D', 'L', 'B'].flatMap(face => Array.from({ length: 4 }, (_, index) => face + index));
const leftPairStickers = [
  ...[FACE.D, FACE.B, FACE.L].map(face => engineHomeSid(FL_LEFT_BACK, face, 2)),
  ...[FACE.D, FACE.F, FACE.L].map(face => engineHomeSid(FL_LEFT_FRONT, face, 2)),
];
const firstLayerStickers = [...leftPairStickers, ...FL_REFERENCE_STICKERS, ...FL_LAST_STICKERS];
const otherThanLeftPair = allStickers.filter(sticker => !leftPairStickers.includes(sticker));
const otherThanFirstLayer = allStickers.filter(sticker => !firstLayerStickers.includes(sticker));
const fadeMs = 360;
const pairObservationMs = 2200;
const recognitionObservationMs = 4000;
const finishObservationMs = 2200;
const stickerDirections = {
  U: { zh: '朝上', en: 'up' },
  R: { zh: '朝右', en: 'right' },
  F: { zh: '朝前', en: 'forward' },
  D: { zh: '朝下', en: 'down' },
  L: { zh: '朝左', en: 'left' },
  B: { zh: '朝后', en: 'backward' },
};

function walkthroughStickers(orientation: string) {
  const stickers = new CubeData(2, Object.fromEntries(AllFaces.map(face => [
    face, Array.from({ length: 4 }, (_, index) => Face[face] + index),
  ])));
  for (const move of parseAlgorithm(orientation)) stickers.turn(move);
  const inScrambleFrame = (ids: string[]) => ids.map(id => stickers.faces[Face[id[0] as CubeFace]][Number(id[1])] as string);
  return { otherThanPair: inScrambleFrame(otherThanLeftPair), otherThanLayer: inScrambleFrame(otherThanFirstLayer) };
}

type FlWalkthrough = ReturnType<typeof buildFlWalkthrough>;

function walkthroughStages({ color }: FlPalette, example: FlWalkthrough) {
  const { leftPairTurns, thirdOnTop, alignmentTurns, formulaTurns } = example;
  const bottom = color('D');
  const leftPairEnd = leftPairTurns.length;
  const alignmentEnd = leftPairEnd + alignmentTurns.length;
  const firstLayerEnd = alignmentEnd + formulaTurns.length;
  const target = thirdOnTop ? { zh: '顶层左前', en: 'top front-left' } : { zh: '底层右前', en: 'bottom front-right' };
  return [
    { id: 0, from: 0, turns: leftPairTurns, title: { zh: '拼左侧角对', en: 'Build the left pair' },
      note: { zh: '拼好前两个角块', en: 'Solve the first two corners' } },
    { id: 1, from: leftPairEnd, turns: alignmentTurns, title: { zh: '摆第三、第四角块', en: 'Position corners 3 and 4' },
      note: alignmentTurns.length ? { zh: `把第三角块摆到${target.zh}，第四角块也摆到公式起手状态`,
        en: `Place corner 3 at ${target.en} and bring corner 4 into position for the algorithm` }
        : { zh: '第三、第四角块已经在公式起手状态', en: 'Corners 3 and 4 are already positioned for the algorithm' } },
    { id: 2, from: alignmentEnd, turns: [], title: { zh: '识别公式组', en: 'Recognize the group' } },
    { id: 3, from: alignmentEnd, turns: formulaTurns, title: { zh: '一起归位剩下两角', en: 'Insert the last two corners' },
      note: { zh: '用刚选出的公式，一次归位第三、第四角块',
        en: 'Apply the selected algorithm to solve the third and fourth corners together' } },
    { id: 4, from: firstLayerEnd, turns: [], title: { zh: '第一层已完成', en: 'First layer complete' },
      note: { zh: `底面四格全${bottom.zh}，四个侧面的底排各自同色`,
        en: `All four bottom stickers are ${bottom.en}, and the bottom row on each side matches` } },
  ];
}
export const walkthroughHeading = { zh: '从打乱到第一层', en: 'From scramble to first layer' };

export function FirstLayerDemo({ orientation }: { orientation: string }) {
  const player = useRef<AlgPlayerHandle>(null);
  const [example, setExample] = useState(() => ({
    scramble: FL_WALKTHROUGH_SCRAMBLE, ...buildFlWalkthrough(FL_WALKTHROUGH_SCRAMBLE, orientation),
  }));
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [step, setStep] = useState(0);
  const [ready, setReady] = useState(false);
  const [selectedStep, setSelectedStep] = useState<number | null>(null);
  const [settledEnd, setSettledEnd] = useState(false);
  const [observation, setObservation] = useState<{ phase: 'pair' | 'recognition' | 'finish'; tint: number } | null>(null);
  const palette = flPalette(orientation);
  const stages = walkthroughStages(palette, example);
  const [, alignmentStage, recognitionStage, , finishStage] = stages;
  const leftPairEnd = alignmentStage.from;
  const alignmentEnd = recognitionStage.from;
  const firstLayerEnd = finishStage.from;
  const alg = [...example.leftPairTurns, ...example.alignmentTurns, ...example.formulaTurns].join(' ');
  const markers = useMemo(() => [...new Set([leftPairEnd, alignmentEnd])].filter(at => at > 0 && at < firstLayerEnd),
    [leftPairEnd, alignmentEnd, firstLayerEnd]);
  const observationStops = useMemo(() => [...markers, firstLayerEnd], [markers, firstLayerEnd]);
  const observationDuration = useCallback((at: number) =>
    (at === leftPairEnd ? pairObservationMs : 0)
    + (at === alignmentEnd && example.item ? recognitionObservationMs : 0)
    + (at === firstLayerEnd ? finishObservationMs : 0),
  [leftPairEnd, alignmentEnd, firstLayerEnd, example.item]);
  const { otherThanPair, otherThanLayer } = useMemo(() => walkthroughStickers(orientation), [orientation]);
  const current = selectedStep !== null ? stages[selectedStep]
    : stages.findLast(stage => stage.turns.length && stage.from < step) ?? stages.find(stage => stage.turns.length) ?? finishStage;
  const completed = step === firstLayerEnd && (observation ? observation.phase === 'finish' : settledEnd);
  const reviewingRecognition = selectedStep === recognitionStage.id && step === alignmentEnd;
  const recognizing = reviewingRecognition || observation?.phase === 'recognition';
  const recognitionView = example.thirdOnTop ? FL_VIEWS.top : FL_VIEWS.bottom;
  const leftPairComplete = observation?.phase === 'pair';
  const displayed = completed ? finishStage : recognizing ? recognitionStage : current;
  const item = example.item;
  const twist = item && FL_TWISTS.find(entry => flSectionId(item.group, entry) === item.sectionId);
  const completion = leftPairComplete ? { zh: '左侧角对已完成', en: 'Left pair complete' }
    : recognizing && item && twist ? { zh: `${recognitionStage.title.zh} · ${FL_GROUPS[item.group].code} ${twist.symbol}`,
      en: `${recognitionStage.title.en} · ${FL_GROUPS[item.group].code} ${twist.symbol}` } : undefined;
  const direction = item && twist && flBottomColorDirection(item.group, twist);
  const bottom = palette.color('D');
  const fourthDirection = stickerDirections[example.fourthStickerFace];
  const completionNote = leftPairComplete ? alignmentStage.note : recognizing && direction && item ? {
    zh: `第三角块的${bottom.zh}格${direction.zh}。第四角块在${item.position.zh}，${bottom.zh}格${fourthDirection.zh}。`,
    en: `The ${bottom.en} sticker on corner 3 faces ${direction.en}. Corner 4 is at ${item.position.en.toLowerCase()} with its ${bottom.en} sticker facing ${fourthDirection.en}.`,
  } : undefined;
  const tint = reviewingRecognition ? 1 : observation?.tint ?? 0;
  const dimmed = leftPairComplete ? otherThanPair : otherThanLayer;
  const overrides = useMemo(() => tint > 0 ? dimStickerColors(dimmed, '', tint) : undefined, [dimmed, tint]);

  function renderObservation({ step: boundary, elapsed, reducedMotion, baseView }: WalkthroughObservationFrame) {
    // If the next stage needs no turns, show the pair before the other result at the same stop.
    const pairDuration = boundary === leftPairEnd ? pairObservationMs : 0;
    const phase = elapsed < pairDuration ? 'pair' : boundary === firstLayerEnd ? 'finish' : 'recognition';
    const localElapsed = phase === 'pair' ? elapsed : elapsed - pairDuration;
    const duration = phase === 'pair' ? pairObservationMs : phase === 'finish' ? finishObservationMs : recognitionObservationMs;
    const amount = Math.max(0, Math.min(1, localElapsed / fadeMs, (duration - localElapsed) / fadeMs));
    const tint = reducedMotion ? 1 : Math.round(amount * 16) / 16;
    setObservation(previous => previous?.phase === phase && previous.tint === tint ? previous : { phase, tint });
    const view = phase === 'pair' ? { ...FL_VIEWS.top, x: -Math.PI / 7 }
      : phase === 'finish' ? { ...baseView, x: -Math.PI / 7 }
      : recognitionView;
    return interpolateWalkthroughView(baseView, view, reducedMotion ? 1 : easeWalkthroughView(amount));
  }

  const viewProps = useTwoByTwoWalkthroughView({
    player, alg, step, sequenceKey: example.scramble, openingSide: 'L',
    pauses: observationStops, pauseMs: observationDuration, observationFrame: renderObservation,
    heldView: reviewingRecognition ? recognitionView : undefined,
  });

  useEffect(() => {
    const handle = player.current;
    if (!ready || step !== firstLayerEnd || !handle) return;
    const confirmEnd = () => {
      if (player.current?.isUserMovePending?.(false) === false) setSettledEnd(true);
    };
    confirmEnd();
    return handle.subscribeRenderedView?.(confirmEnd);
  }, [ready, step]);

  function updateMove(next: number) {
    setStep(next);
    setSettledEnd(false);
    setObservation(null);
    setSelectedStep(id => id !== null && stages[id].from === next ? id : null);
  }

  function seek(id: number) {
    setObservation(null);
    setSelectedStep(id);
    syncPlayerToMoveCount(player.current?.getPlayer(), stages[id].from);
  }

  async function shuffle() {
    if (loading) return;
    setLoading(true);
    setFailed(false);
    try {
      const scramble = await randomFlWalkthroughScramble(example.scramble);
      const next = buildFlWalkthrough(scramble, orientation);
      setExample({ scramble, ...next });
      setReady(false);
      updateMove(0);
      setSelectedStep(null);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }

  return <WalkthroughPane captionClassName="fl-walkthrough-caption" scramble={example.scramble} position={step}
    onRandomCase={shuffle} loading={loading} failed={failed}
    stages={[{ title: { zh: '第一层', en: 'First layer' }, steps: stages.filter(stage =>
      stage === finishStage || (stage === recognitionStage && item) || stage.turns.length || stage === displayed) }]}
    currentStep={displayed.id} title={displayed.title} note={displayed.note} onSeek={seek}
    completion={completion} completionNote={completionNote}
    algGroups={displayed.turns.length ? [{ turns: displayed.turns }] : undefined}
    activeTurn={step - displayed.from - 1}
    cube={<AlgPlayer key={example.scramble} ref={player} puzzle="2x2" set="" orientation="" engine="sim" fillPane
      maxFramingEdge={CUBE_FRAMING_EDGE} setup={example.scramble} alg={alg}
      {...viewProps} stickerColorOverrides={overrides} stepMarkers={markers} onReady={() => setReady(true)} onStepChange={updateMove} />} />;
}
