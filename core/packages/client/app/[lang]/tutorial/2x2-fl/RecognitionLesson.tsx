'use client';

import { useCallback, useEffect, useRef, useState, type ComponentProps, type KeyboardEvent } from 'react';
import { Check } from '@app-foundation/icons/lucide';
import { FM_FIXED_COLOR, FM_IGNORED } from '@cuberoot/puzzle-render-core/engine/nxn/stickering';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer/AlgPlayer';
import SettingsDialog from '@/components/SettingsDialog';
import type { BlockedLayerTurnHandler, CubeletTap } from '@/components/sim-embed/attachEmbeddedSimInteraction';
import { T, tr } from '@/i18n/tr';
import CornerAnswerBubble from '../components/CornerAnswerBubble';
import InteractiveQuestionCopy, { InteractiveQuestionHelpButton } from '../components/InteractiveQuestionCopy';
import { CUBE_FRAMING_EDGE, LessonPane, TutorialAlgDemo } from '../components/InteractiveTutorial';
import { FL_LAST_STICKERS, FL_REFERENCE_STICKERS, FL_VIEWS, FL_WGO_HOME, FL_WRG_HOME, flCornerLayer, flFirstLayerMask, flPalette, isFlPracticeTurn, randomFlLayerQuizSetup } from './lesson-data';
import { FL_LEFT_BACK, FL_LEFT_FRONT, FL_LEFT_PAIR_GOAL, flCornerPairState, randomFlCornerQuizSetup, randomFlLeftPairSetup, solveFlLeftPair } from './left-pair';
import RecognitionVideo, { CornerIdentificationVideo, layerGuideLabel } from './RecognitionVideo';

const mutedRightPair = Object.fromEntries([...FL_REFERENCE_STICKERS, ...FL_LAST_STICKERS]
  .map(sticker => [sticker, FM_FIXED_COLOR[FM_IGNORED]!]));
const pairHeading = { zh: '复原左侧角对', en: 'Solve the left pair' };
const videoLabels = {
  corners: { zh: '第三、第四角块', en: 'The third and fourth corners' },
  layer: layerGuideLabel,
};
type GuideVideo = { kind: 'corners' } | { kind: 'layer'; setup: string; positionIndex: number };
const questions = [
  { progressLabel: { zh: '左侧角对', en: 'Left pair' } },
  { progressLabel: { zh: '辨认角块', en: 'Find the corners' } },
  { progressLabel: { zh: '判断层位', en: 'Identify the layer' } },
];
const cornerTargets = [
  { homeIndex: FL_WRG_HOME, label: { zh: '第三角块', en: 'Third corner' } },
  { homeIndex: FL_WGO_HOME, label: { zh: '第四角块', en: 'Fourth corner' } },
];
const numberedCorners = [
  { homeIndex: FL_LEFT_BACK, label: { zh: '第一角块', en: 'First corner' } },
  { homeIndex: FL_LEFT_FRONT, label: { zh: '第二角块', en: 'Second corner' } },
  ...cornerTargets,
];
const feedbackDuration = 2400;
const layerFeedbackDuration = 1500;
const layerChoices = [
  { layer: 'U', label: { zh: '顶层', en: 'Top layer' } },
  { layer: 'D', label: { zh: '底层', en: 'Bottom layer' } },
] as const;
type Layer = ReturnType<typeof flCornerLayer>;
type LayerAnswer = ({ status: 'pending' | 'wrong' | 'retry' } | { status: 'correct'; layer: Layer }) & { feedbackHidden?: boolean };
const layerFeedback = {
  pending: null,
  correct: { zh: '判断正确', en: 'Correct' },
  wrong: { zh: '再看看这个角块当前在哪一层', en: 'Check which layer the corner is on now' },
  retry: { zh: '状态变化，请重新作答', en: 'The cube’s state has changed. Answer again.' },
};

function RecognitionSteps({ setup, orientation, cornerGuideOpen, onRandomize, onWatchVideo }: {
  setup: string;
  orientation: string;
  cornerGuideOpen: boolean;
  onRandomize: () => void;
  onWatchVideo: (video: GuideVideo) => void;
}) {
  const board = useRef<HTMLDivElement>(null);
  const player = useRef<AlgPlayerHandle>(null);
  const userMoves = useRef<string[]>([]);
  const layerMoves = useRef<string[]>([]);
  const [ready, setReady] = useState(false);
  const [turning, setTurning] = useState(false);
  const [hintDemo, setHintDemo] = useState<ComponentProps<typeof TutorialAlgDemo>['insertion'] | null>(null);
  const [pairState, setPairState] = useState<number | null>(null);
  const [recognitionSetup, setRecognitionSetup] = useState<string | null>(null);
  const [identifiedCorners, setIdentifiedCorners] = useState<readonly number[]>([]);
  const [cornerTap, setCornerTap] = useState<(CubeletTap & { corner: (typeof numberedCorners)[number] }) | null>(null);
  const [layerQuiz, setLayerQuiz] = useState(false);
  const [layerAnswer, setLayerAnswer] = useState<LayerAnswer>({ status: 'pending' });
  const [blockedTurn, setBlockedTurn] = useState<{ clientX: number; clientY: number } | null>(null);
  const recognizing = recognitionSetup !== null;
  const identifying = recognizing && !layerQuiz;
  const cornersIdentified = identifiedCorners.length === cornerTargets.length;
  const wrongCorner = cornerTap && !cornerTargets.includes(cornerTap.corner);
  const pairComplete = pairState === FL_LEFT_PAIR_GOAL;
  const { color, backLeft, frontLeft, reference } = flPalette(orientation);
  const bottom = color('D');

  useEffect(() => {
    const handle = player.current;
    if (!ready || !handle) return;
    const readPositions = (queuedMoves: number) => {
      setTurning(queuedMoves > 0);
      if (recognizing) return;
      const back = handle.getStickerPlacement?.(FL_LEFT_BACK, 'D');
      const front = handle.getStickerPlacement?.(FL_LEFT_FRONT, 'D');
      if (back && front) setPairState(flCornerPairState(back, front));
    };
    readPositions(handle.isUserMovePending?.(false) ? 1 : 0);
    return handle.subscribeSettledCube?.(readPositions);
  }, [ready, recognizing]);

  useEffect(() => {
    if (!blockedTurn) return;
    const timer = setTimeout(() => setBlockedTurn(null), feedbackDuration);
    return () => clearTimeout(timer);
  }, [blockedTurn]);

  useEffect(() => {
    if (!cornerTap) return;
    const timer = setTimeout(() => setCornerTap(null), feedbackDuration);
    return () => clearTimeout(timer);
  }, [cornerTap]);

  useEffect(() => {
    if (layerAnswer.status === 'pending' || layerAnswer.feedbackHidden) return;
    const timer = setTimeout(() => {
      setLayerAnswer(previous => previous === layerAnswer ? { ...previous, feedbackHidden: true } : previous);
    }, layerFeedbackDuration);
    return () => clearTimeout(timer);
  }, [layerAnswer]);

  const openHint = () => {
    if (pairState === null || pairComplete || player.current?.isUserMovePending?.(false)) return;
    setHintDemo({
      demoTitle: pairHeading,
      progressLabel: questions[0].progressLabel,
      demoSetup: [setup, ...userMoves.current].join(' '),
      hideDemoDetail: true,
      steps: solveFlLeftPair(pairState).map(notation => ({ notation })),
    });
  };

  const turnWithKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || !/^[rludfbxyz]$/i.test(event.key)) return;
    const handle = player.current;
    if (!handle || handle.isUserMovePending?.(false)) return;
    const key = event.key.toLowerCase();
    const move = 'xyz'.includes(key) ? key : key.toUpperCase();
    const turn = event.shiftKey ? `${move}'` : move;
    if (handle.applyUserMove?.(turn)) event.preventDefault();
  };

  const showBlockedTurn: BlockedLayerTurnHandler = (_move, point) => {
    const bounds = board.current?.getBoundingClientRect();
    if (!bounds) return;
    setBlockedTurn({
      clientX: point?.clientX ?? bounds.left + bounds.width / 2,
      clientY: point?.clientY ?? bounds.top + bounds.height / 2,
    });
  };

  const continueToRecognition = () => {
    if (!pairComplete || player.current?.isUserMovePending?.(false)) return;
    setReady(false);
    setRecognitionSetup(randomFlLayerQuizSetup());
  };

  const findAgain = () => {
    const handle = player.current;
    const third = handle?.getStickerPlacement?.(FL_WRG_HOME, 'D');
    const fourth = handle?.getStickerPlacement?.(FL_WGO_HOME, 'D');
    if (!third || !fourth) return;
    const nextSetup = randomFlCornerQuizSetup(flCornerPairState(third, fourth));
    setReady(false);
    setRecognitionSetup(nextSetup);
    setIdentifiedCorners([]);
    setCornerTap(null);
  };

  const identifyCorner = (tap: CubeletTap) => {
    if (!ready || !identifying) return;
    const { homeIndex } = tap;
    const corner = numberedCorners.find(item => item.homeIndex === homeIndex);
    setCornerTap(corner ? { ...tap, corner } : null);
    if (!corner || !cornerTargets.includes(corner) || identifiedCorners.includes(homeIndex)) return;
    setIdentifiedCorners(previous => previous.includes(homeIndex) ? previous : [...previous, homeIndex]);
  };

  const chooseLayer = (layer: Layer) => {
    const handle = player.current;
    if (!handle || handle.isUserMovePending?.(false)) return;
    const placement = handle.getStickerPlacement?.(FL_WRG_HOME, 'D');
    if (!placement) return;
    setBlockedTurn(null);
    setLayerAnswer(flCornerLayer(placement.positionIndex) === layer ? { status: 'correct', layer } : { status: 'wrong' });
  };
  const watchLayerGuide = () => {
    const handle = player.current;
    if (!ready || recognitionSetup === null || !handle || handle.isUserMovePending?.(false)) return;
    const corner = handle.getStickerPlacement?.(FL_WRG_HOME, 'D');
    if (corner) onWatchVideo({ kind: 'layer', setup: [recognitionSetup, ...layerMoves.current].join(' '), positionIndex: corner.positionIndex });
  };
  const layerResult = layerAnswer.feedbackHidden ? null : layerFeedback[layerAnswer.status];
  const pairFeedback = !recognizing && pairComplete ? tr({ zh: '两个角都已归位', en: 'Both corners are solved' }) : null;
  const answer = layerQuiz ? layerAnswer.status === 'retry' ? 'pending' : layerAnswer.status
    : identifying ? cornersIdentified ? 'correct' : wrongCorner ? 'wrong' : 'pending'
    : pairComplete ? 'correct' : 'pending';
  const correctLayer = layerAnswer.status === 'correct' ? layerAnswer.layer : null;
  const heading = layerQuiz ? { zh: '第三角块在哪一层？', en: 'Which layer is the third corner on?' }
    : identifying ? { zh: '找出第三、第四角块', en: 'Find the third and fourth corners' }
    : pairHeading;
  const prompt = layerQuiz ? {
    zh: `第三角块是${reference.zh}，它在哪一层决定了后续选取哪一组公式`,
    en: `The third corner is the ${reference.en}. The layer it’s on determines which group of algorithms to use next.`,
  } : identifying ? {
    zh: '点选要归位到底层右前、右后的两个角块',
    en: 'Select the two corners that belong at bottom front-right and bottom back-right',
  } : {
    zh: `把${backLeft.zh}放到底层左后，${frontLeft.zh}放到底层左前，两个${bottom.zh}格都朝下`,
    en: `Place the ${backLeft.en} at bottom back-left and the ${frontLeft.en} at bottom front-left, with both ${bottom.en} stickers facing down`,
  };
  const cubeLabel = layerQuiz
    ? { zh: '左侧角对已归位的魔方。可转 U、R 面，拖空白可微调视角。', en: 'Cube with the left pair solved. Turn U or R, or drag empty space to adjust the view slightly.' }
    : identifying
      ? { zh: '点选角块。拖动可微调视角。', en: 'Select a corner. Drag to adjust the view slightly.' }
      : { zh: '识别魔方。拖动魔方上的格子来转层，拖空白转视角。', en: 'Recognition cube. Drag stickers to turn layers and drag empty space to orbit.' };

  return <LessonPane layout="F" cube={
    <div ref={board} className="course-cube" tabIndex={identifying ? undefined : 0} role="group"
      aria-label={tr(cubeLabel)} data-course-cube data-ready={ready} data-drag-enabled={ready}
      data-corner-guide-open={cornerGuideOpen || undefined}
      onKeyDown={identifying ? undefined : turnWithKey}>
      <AlgPlayer key={recognitionSetup ?? 'left-pair'} ref={player} puzzle="2x2" engine="sim" set=""
        setup={recognitionSetup ?? setup} alg=""
        orientation={orientation} sceneRot={FL_VIEWS.mixed}
        controlMode="none" interactionMode={identifying ? 'view' : 'turn'} fillPane maxFramingEdge={CUBE_FRAMING_EDGE}
        hideResetView
        stickeringAtStep={flFirstLayerMask} wholeCubeDrag={recognizing ? undefined : 'rotate'}
        orbitSnapDegrees={30} orbitSnapLocked={recognizing}
        stickerColorOverrides={recognizing ? undefined : mutedRightPair}
        allowUserLayerTurn={layerQuiz ? isFlPracticeTurn : undefined}
        onBlockedUserLayerTurn={layerQuiz ? showBlockedTurn : undefined}
        onCubeletTap={identifying ? identifyCorner : undefined}
        onUserMove={move => {
          if (layerQuiz) {
            layerMoves.current.push(move);
            setBlockedTurn(null);
            setLayerAnswer(previous => previous.status === 'correct' || previous.status === 'wrong'
              ? { status: 'retry' } : previous);
          } else if (!recognizing) userMoves.current.push(move);
          setTurning(player.current?.isUserMovePending?.(false) === true);
        }}
        onReady={() => setReady(true)} />
      {recognizing && <div className="course-answer-feedback" data-turn-feedback role="status" aria-atomic="true">
        {identifying && cornerTap && <CornerAnswerBubble clientX={cornerTap.clientX} clientY={cornerTap.clientY}
          message={tr({ zh: `这是${cornerTap.corner.label.zh}`, en: `This is the ${cornerTap.corner.label.en.toLowerCase()}` })} />}
        {layerQuiz && blockedTurn && <CornerAnswerBubble {...blockedTurn}
          message={tr({ zh: '为了保护左下方角块，只转 U、R 面', en: 'Turn only U and R to keep the bottom-left corners solved' })} />}
        {layerQuiz && !blockedTurn && layerResult && <CornerAnswerBubble player={player} targetStickers={FL_REFERENCE_STICKERS}
          message={tr(layerResult)} />}
      </div>}
    </div>
  }>
    <InteractiveQuestionCopy sectionId="recognition" questions={questions} activeIndex={layerQuiz ? 2 : identifying ? 1 : 0}
      answer={answer} heading={tr(heading)}
      headingAction={identifying ? <InteractiveQuestionHelpButton video onClick={() => onWatchVideo({ kind: 'corners' })}>
        <T zh="观看讲解" en="Watch guide" />
      </InteractiveQuestionHelpButton> : layerQuiz ? <InteractiveQuestionHelpButton video disabled={!ready || turning} onClick={watchLayerGuide}>
        <T zh="观看讲解" en="Watch guide" />
      </InteractiveQuestionHelpButton> : <InteractiveQuestionHelpButton video disabled={pairState === null || turning || pairComplete} onClick={openHint}>
        <T zh="提示" en="Hint" />
      </InteractiveQuestionHelpButton>}
      prompt={prompt && tr(prompt)}
      hint={layerQuiz ? tr({ zh: '可转 U、R 面观察，转动后请重新作答', en: 'You can turn U or R to inspect the cube. Answer again after turning.' }) : undefined}
      reserveStatus={!recognizing} status={pairFeedback}
      action={<>
        {identifying && <ul className="course-task-checklist" role="list" aria-live="polite"
          aria-label={tr({ zh: '要找的角块', en: 'Corners to find' })}>
          {cornerTargets.map(({ homeIndex, label }) => {
            const found = identifiedCorners.includes(homeIndex);
            return <li key={homeIndex} data-found={found}>
              <Check size={15} role="img" aria-hidden={!found} aria-label={tr({ zh: '已找到', en: 'Found' })} />{tr(label)}
            </li>;
          })}
        </ul>}
        <div className="course-question-actions">
          {layerQuiz ? <>
            {layerChoices.map(({ layer, label }) => (
              <button type="button" key={layer} className="btn-secondary course-question-action fl-layer-choice"
                disabled={!ready || turning} onClick={() => chooseLayer(layer)}>
                <T {...label} />
                {correctLayer === layer && <Check size={15} aria-hidden="true" />}
              </button>
            ))}
          </> : identifying ? <>
            <button type="button" className="btn-primary course-question-action course-question-continue"
              disabled={!cornersIdentified} onClick={() => {
                setCornerTap(null);
                setLayerQuiz(true);
              }}>
              <T zh="继续" en="Continue" />
            </button>
            {cornersIdentified && <button type="button" className="btn-secondary course-question-action" disabled={!ready} onClick={findAgain}>
              <T zh="再找一次" en="Find again" />
            </button>}
          </> : <>
            <button type="button" className="btn-primary course-question-action course-question-continue"
              disabled={!pairComplete || turning} onClick={continueToRecognition}>
              <T zh="继续" en="Continue" />
            </button>
            <button type="button" className="btn-secondary course-question-action" onClick={onRandomize}>
              <T zh="重新随机" en="Randomize again" />
            </button>
          </>}
        </div>
        {hintDemo && <TutorialAlgDemo insertion={hintDemo} puzzle="2x2" orientation={orientation} view={FL_VIEWS.mixed}
          stickeringAtStep={flFirstLayerMask} stickerColorOverrides={mutedRightPair} onClose={() => setHintDemo(null)} />}
      </>} />
  </LessonPane>;
}

export default function RecognitionLesson({ orientation }: { orientation: string }) {
  const [round, setRound] = useState<{ setup: string; revision: number } | null>(null);
  const [video, setVideo] = useState<GuideVideo | null>(null);
  const initialized = useRef(false);
  const randomize = useCallback(() => {
    const setup = randomFlLeftPairSetup();
    setRound(previous => ({ setup, revision: (previous?.revision ?? 0) + 1 }));
  }, []);
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    randomize();
  }, [randomize]);

  if (!round) return <LessonPane layout="F" cube={null}>{null}</LessonPane>;
  return <>
    <RecognitionSteps key={round.revision} setup={round.setup} orientation={orientation} cornerGuideOpen={video?.kind === 'corners'}
      onRandomize={randomize} onWatchVideo={setVideo} />
    {video && <SettingsDialog label={tr(videoLabels[video.kind])} heading panelClassName="fl-walkthrough-dialog"
      onClose={() => setVideo(null)}>
      {video.kind === 'corners' ? <CornerIdentificationVideo orientation={orientation} />
        : <RecognitionVideo orientation={orientation} setup={video.setup} positionIndex={video.positionIndex} />}
    </SettingsDialog>}
  </>;
}
