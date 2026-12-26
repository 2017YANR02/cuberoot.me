'use client';

import { SITE_DIRECTORY_TEXTS } from '@cuberoot/shared/site-directory';
import { ClientLoadStatus } from '@/components/StartupStatus';
import { layerPracticeMoves, MIRROR_TARGETS, type MirrorMode } from './_lib/mirror';
import TrainingStatsPanel from '@/components/TrainingStatsPanel';
import { useTrainingStats } from '@/hooks/useTrainingStats';

/**
 * /predict —— 预判训练(Lookahead Challenge)。
 *
 * 复刻 Dan Boharon 的 Rubik's Cube Lookahead Challenge(见 /about 致谢):
 * 一个几乎全灰的拼图上只亮着目标块,给你一串公式,你在脑子里做完,直接点出那枚
 * 贴纸最终落在哪一格。点对了那格就把颜色贴上去(看着它"落位"),点错弹红叉。
 *
 * 本站版本的差异:
 *   - 配色走站内单一源(白上绿前红右),另给 24 个拿方朝向可切 —— 与 /timer 的
 *     「预打乱朝向」共用 lib/cube-orientation 那张表;
 *   - 视角可自由旋转到背面(原站锁死正面),否则落在背面的答案点不到;默认把内核设为
 *     透明、直接读背贴纸,关闭透明时才用 /sim 的「提示贴片」补背面;
 *   - 六面浮 U/D/L/R/F/B 字母作参照,而不是把字母印在中心贴纸上;
 *   - 公式除了随机 / 随机 F2L,还可以自己输入(原站只有前两档),练自己那条;
 *   - 不止三阶:二 ~ 七阶、五魔方、金字塔、斜转、枫叶都能练(原站只有三阶)。
 *
 * 出题与判定全在 _lib/ 的两个纯函数引擎:三阶走 `challenge.ts`(它多带十字 / 前两层 /
 * F2L 三档按解法阶段出题的模式),其余拼图走 `puzzle_challenge.ts`(通用的「追一枚
 * 贴纸」)。两边输出形状对齐,**展示元数据一律从 `_lib/puzzles` 取**,所以本文件不为
 * 三阶另开一条分支 —— 只在「出题」那一步分派。
 */

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { parseAsStringEnum, parseAsInteger, parseAsString, parseAsBoolean } from 'nuqs';
import { useTrainingQueryState as useQueryState, useTrainingSearchParams } from '@/lib/training-host';
import { Check, ExternalLink } from '@app-foundation/icons/lucide';
import AlgInput from '@/components/AlgInput';
import AppLink from '@/components/AppLink';
import { useOwnerKey } from '@/lib/auth-store';
import BackHome from '@/components/BackHome';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import PlaybackBar from '@/components/PlaybackBar';
import BoolToggle from '@/components/BoolToggle';
import PuzzlePicker, { type PuzzlePickerGroup } from '@/components/PuzzlePicker/PuzzlePicker';
import { tr } from '@/i18n/tr';
import { eventDisplayName } from '@/lib/wca-events';
import { CUBE_ORIENTATIONS, orientedFaceColors } from '@/lib/cube-orientation';
import { useSpaceShortcut } from '@/hooks/useSpaceShortcut';
import {
  createTrainingEvidenceEventId,
  parseTrainingAssignmentDestination,
  startTrainingEvidenceOutbox,
  submitTrainingEvidence,
} from '@/lib/training-evidence';
import CubeOrientationSelect from '@/components/CubeOrientationSelect';
import TrainingFeedbackOverlay from '@/components/TrainingFeedbackOverlay';
import TrainingNavButton from '@/components/TrainingNavButton';
import TrainingSettings, { useTrainingAutoAdvance } from '@/components/TrainingSettings';
import {
  PREDICT_FILL, PREDICT_ON_FILL, PREDICT_COLOR_NAMES, IDENTITY_COLORS,
  type PredictColor,
} from './_lib/colors';
import {
  generateChallenge, parseMoveInput, randomMoves,
  MOVE_COUNT_MIN, CROSS_EDGES_MIN, CROSS_EDGES_MAX, CUSTOM_MOVES_MAX,
  type PredictMode, type PieceKind, type ScrambleSource, type MoveInputError,
} from './_lib/challenge';
import {
  generatePuzzleChallenge, trackOptions,
  type PredictTrack,
} from './_lib/puzzle_challenge';
import {
  getPuzzle, stickerCount, PREDICT_PUZZLE_IDS,
  type PredictPuzzle, type PredictPuzzleId,
} from './_lib/puzzles';
import { useStageDimming, setStageDimming } from '@/lib/sim-stage-dimming';
import F2lSlotSelector from '@/components/F2lSlotSelector';
import { F2L_SLOTS, PSF2L_SLOT_PAIRS, type F2LSlot, type Psf2lSlotPair } from '@/lib/f2l-slots';
import PairOptions from './_components/PairOptions';
import { ADJACENT, DIAGONAL, freeSlots, generatePairQuiz, PAIR_COUNTS, type PairCount, type Prediction } from './_lib/pair-quiz';
import './predict.css';
import { LoadingIndicator } from '@/components/LoadingIndicator';

/** 还没出题时:遮罩为空 = 不压暗。 */
const EMPTY_FACELETS: readonly number[] = [];

const PredictBoard = dynamic(() => import('./_components/PredictBoard'), {
  ssr: false,
  loading: () => <div className="predict-board"><LoadingIndicator /></div>,
});

/** 站内那块公式键盘。只有「自己输入」这一档用得上,所以别让它进首包 —— 手机上
 *  AlgInput 会把系统键盘关掉(inputMode='none'),没有它就没法打字。 */
const CubeKeyboardSection = dynamic(() => import('@/components/CubeKeyboardSection'), { ssr: false });

type Mode = PredictMode | 'ff';
const MODES: Mode[] = ['normal', 'cross', 'twoLayers', 'f2l', 'ff'];
const MODE_LABELS: Record<Mode, { zh: string; en: string }> = {
  normal: { zh: '常规', en: 'Normal' },
  cross: { zh: '十字', en: 'Cross' },
  twoLayers: { zh: '前两层', en: 'Two layers' },
  f2l: { zh: 'F2L', en: 'F2L' },
  ff: { zh: 'F+F', en: 'F+F' },
};

const PREDICT_PICKER_META: Record<PredictPuzzleId, { eventId: string; iconClass: string }> = {
  2: { eventId: '222', iconClass: 'event-222' },
  3: { eventId: '333', iconClass: 'event-333' },
  4: { eventId: '444', iconClass: 'event-444' },
  5: { eventId: '555', iconClass: 'event-555' },
  6: { eventId: '666', iconClass: 'event-666' },
  7: { eventId: '777', iconClass: 'event-777' },
  megaminx: { eventId: 'minx', iconClass: 'event-minx' },
  pyraminx: { eventId: 'pyram', iconClass: 'event-pyram' },
  skewb: { eventId: 'skewb', iconClass: 'event-skewb' },
  ivy: { eventId: 'ivy', iconClass: 'unofficial-ivy' },
};

/** 三阶那套追踪档(它的引擎只认这三档;中心在三阶上不动,追它没意义)。 */
const CUBE333_TRACKS: PredictTrack[] = ['edge', 'corner', 'pair'];
const ALL_TRACKS: PredictTrack[] = ['edge', 'corner', 'center', 'tip', 'pair'];

const TRACK_LABELS: Record<PredictTrack, { zh: string; en: string }> = {
  edge: { zh: '棱块', en: 'Edge' },
  corner: { zh: '角块', en: 'Corner' },
  center: { zh: '中心块', en: 'Center' },
  tip: { zh: '尖角', en: 'Tip' },
  pair: { zh: '一对', en: 'Pair' },
};

const SOURCES: ScrambleSource[] = ['random', 'f2lAlg', 'custom'];
/** F2L 公式是三阶专属,别的拼图只有随机 / 自己输入两档。 */
const PUZZLE_SOURCES: ScrambleSource[] = ['random', 'custom'];
const SOURCE_LABELS: Record<ScrambleSource, { zh: string; en: string }> = {
  random: { zh: '随机公式', en: 'Random moves' },
  f2lAlg: { zh: 'F2L 公式', en: 'F2L algs' },
  custom: { zh: '输入', en: 'Custom' },
};

/**
 * 自己输入的公式没通过检查时说人话 —— 光说「无效」等于让人自己猜哪个词写错了。
 * 收哪些记号各拼图不一样,所以由拼图自己报(`puzzle.notation`)。
 */
function algErrorText(e: Exclude<MoveInputError, { kind: 'empty' }>, puzzle: PredictPuzzle): { zh: string; en: string } {
  switch (e.kind) {
    case 'token':
      return {
        zh: `不认识「${e.token}」:${puzzle.notation.zh}`,
        en: `Cannot read “${e.token}”: ${puzzle.notation.en}`,
      };
    case 'parens':
      return {
        zh: '括号没配对。(输入框打「(」会自动补上「)」,再打一个就多了。)',
        en: 'Unbalanced parentheses. (Typing “(” already closes itself, so typing “)” adds a spare one.)',
      };
    case 'tooLong':
      return {
        zh: `${e.count} 步太长了,最多 ${CUSTOM_MOVES_MAX} 步。`,
        en: `${e.count} moves is too long — ${CUSTOM_MOVES_MAX} max.`,
      };
  }
}

/** 色块标签:中文「黄格」这样一个词说完(不写「黄色贴纸」),英文仍是颜色词,后面的句子接 sticker。 */
const colorChipLabel = (c: PredictColor): string =>
  tr({ zh: `${PREDICT_COLOR_NAMES[c].zh}格`, en: PREDICT_COLOR_NAMES[c].en });

/** 被复刻的原站(见 /about 致谢),页面底部给个链接。 */
const ORIGIN_URL = 'https://app--cube-lookahead-24bc12e4.base44.app/';

/** 复盘时两步之间的间隔;留一点余量,别在上一步的转动还没落地就催下一步。 */
const PLAY_STEP_MS = 340;

interface PredictSnapshot {
  challenge: Prediction;
  selected: number | null;
  found: boolean[];
  elapsed: number;
  trainingEventId: string | null;
  submittedTrainingEvent: string | null;
  statsRecorded: boolean;
  assisted: boolean;
}

const clock = (seconds: number): string => {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
};

function PracticeStage({ elapsed, feedback, children }: {
  elapsed: number;
  feedback: 'correct' | 'wrong' | null;
  children: React.ReactNode;
}) {
  return (
    <div className="predict-stage">
      {children}
      <div className="predict-clock" aria-live="off">{clock(elapsed)}</div>
      <TrainingFeedbackOverlay
        kind={feedback}
        correctLabel={tr({ zh: '点对了', en: 'Correct square' })}
        wrongLabel={tr({ zh: '点错了', en: 'Wrong square' })}
      />
    </div>
  );
}

const MIRROR_LABELS: readonly string[] = [];
const MIRROR_MODES: MirrorMode[] = ['cross', 'corners', 'middle'];
const MIRROR_NAMES = {
  cross: { zh: '十字', en: 'Cross' },
  corners: { zh: '第一层角块', en: 'First-layer corners' },
  middle: { zh: '第二层棱块', en: 'Middle edges' },
};
const MIRROR_PROMPTS = {
  cross: { zh: '拖动观察，点选最薄层的中心块和四个棱块。', en: 'Drag to look around. Tap the center and four edges of the thinnest layer.' },
  corners: { zh: '十字已拼好，点选属于最薄层的四个角块。', en: 'The cross is solved. Tap the four corners of the thinnest layer.' },
  middle: { zh: '最薄的一层已拼好，点选属于第二层的四个棱块。', en: 'The thinnest layer is solved. Tap the four edges that belong in the middle layer.' },
};

function MirrorPractice() {
  const [mode, setMode] = useQueryState('stage', parseAsStringEnum(MIRROR_MODES).withDefault('cross'));
  return <MirrorQuestion key={mode} mode={mode} onChange={value => void setMode(value)} />;
}

function MirrorQuestion({ mode, onChange }: { mode: MirrorMode; onChange: (value: MirrorMode) => void }) {
  const targets: readonly number[] = MIRROR_TARGETS[mode];
  const statsGroup = `predict:mirror:${mode}`;
  const [moves, setMoves] = useState<string[]>([]);
  const [found, setFound] = useState<number[]>([]);
  const [revealed, setRevealed] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'correct' | 'wrong' } | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const startedAt = useRef(0);
  const assisted = useRef(false);
  const [round, setRound] = useState(0);
  const { record } = useTrainingStats(statsGroup);
  const solved = found.length === targets.length;
  const mirror = useMemo(() => ({
    pieces: revealed || solved ? targets : found,
    reveal: revealed || solved,
  }), [found, revealed, solved, targets]);

  const next = useCallback(() => {
    setMoves(mode === 'cross' ? randomMoves(24, Math.random) : layerPracticeMoves(mode));
    setFound([]);
    setRevealed(false);
    setFeedback(null);
    setElapsed(0);
    assisted.current = false;
    setRound(value => value + 1);
    startedAt.current = Date.now();
  }, [mode]);
  useEffect(() => { next(); }, [next]);
  useEffect(() => {
    if (solved) return;
    const id = setInterval(() => setElapsed(Math.floor((Date.now() - startedAt.current) / 1000)), 250);
    return () => clearInterval(id);
  }, [moves, solved]);
  useEffect(() => {
    if (!feedback) return;
    const id = setTimeout(() => setFeedback(null), 450);
    return () => clearTimeout(id);
  }, [feedback]);

  function pick(piece: number) {
    if (revealed || solved || found.includes(piece)) return;
    const correct = targets.includes(piece);
    setFeedback({ kind: correct ? 'correct' : 'wrong' });
    if (!correct) { assisted.current = true; return; }
    setFound([...found, piece]);
    if (found.length + 1 === targets.length) {
      setElapsed(Math.floor((Date.now() - startedAt.current) / 1000));
      record(!assisted.current, Date.now() - startedAt.current);
    }
  }

  return (
    <div className="predict-page">
      <div className="predict-topbar"><BackHome /></div>
      <header className="predict-header">
        <h1>{tr({ zh: '镜面魔方训练', en: 'Mirror Cube Practice' })}</h1>
      </header>
      <div className="predict-controls">
        <LiquidGlassChips<MirrorMode> items={MIRROR_MODES} value={mode} onChange={onChange}
          getLabel={item => tr(MIRROR_NAMES[item])} ariaLabel={tr({ zh: '训练阶段', en: 'Practice stage' })} />
      </div>
      <div className="predict-boardcol">
        <PracticeStage elapsed={elapsed} feedback={feedback?.kind ?? null}>
          <PredictBoard puzzle={getPuzzle('3')} mirror={mirror} labels={MIRROR_LABELS}
            moves={moves} step={moves.length} viewResetSeq={round}
            transparent={false} onSticker={pick} />
        </PracticeStage>
      </div>
      <div className="predict-prompt" aria-live="polite">
        <p>{tr(MIRROR_PROMPTS[mode])}</p>
        <p className={solved ? 'predict-done' : undefined}>{solved
          ? tr({ zh: '已全部找到！', en: 'All pieces found!' })
          : revealed ? tr({ zh: '答案已用青色标出。', en: 'The answers are highlighted in teal.' })
          : tr({ zh: `已找到 ${found.length}/${targets.length}`, en: `Found ${found.length}/${targets.length}` })}</p>
      </div>
      <div className="predict-actions">
        {!solved && <button type="button" className="predict-reveal" aria-pressed={revealed}
          onClick={() => { if (!revealed) assisted.current = true; setRevealed(!revealed); }}>
          {revealed ? tr({ zh: '隐藏答案', en: 'Hide answer' }) : tr({ zh: '揭晓答案', en: 'Reveal answer' })}
        </button>}
        <TrainingNavButton direction="next" onClick={next}>
          {tr({ zh: '下一题', en: 'Next challenge' })}
        </TrainingNavButton>
      </div>
      <TrainingStatsPanel group={statsGroup} />
    </div>
  );
}

function PracticeEntry() {
  const params = useTrainingSearchParams();
  const owner = useOwnerKey();
  const destination = parseTrainingAssignmentDestination(params?.toString() ?? '');
  const scope = destination ? `${owner}:${destination.organizationSlug}:${destination.assignmentId}` : '';
  return params?.get('puzzle') === 'mirror' ? <MirrorPractice /> : <PredictPageInner key={scope} scope={scope} />;
}

function PredictPageInner({ scope }: { scope: string }) {
  const trainingSearch = useTrainingSearchParams();
  const [puzzleId, setPuzzleId] = useQueryState('puzzle',
    parseAsStringEnum<PredictPuzzleId>([...PREDICT_PUZZLE_IDS]).withDefault('3').withOptions({ history: 'replace', scroll: false }));
  const [rawMode, setMode] = useQueryState('mode',
    parseAsStringEnum<Mode>(MODES).withDefault('normal').withOptions({ history: 'replace', scroll: false }));
  const mode = puzzleId === '3' ? rawMode : 'normal';
  const pairMode = mode === 'ff';
  const stageDimming = useStageDimming();
  const [rawPairs, setPairs] = useQueryState('pairs',
    parseAsInteger.withDefault(2).withOptions({ history: 'replace', scroll: false }));
  const pairCount = PAIR_COUNTS.find(n => n === rawPairs) ?? 2;
  const [filled, setFilled] = useQueryState('xx',
    parseAsStringEnum<Psf2lSlotPair>([...PSF2L_SLOT_PAIRS]).withDefault('BL+FL').withOptions({ history: 'replace', scroll: false }));
  const [leading, setLeading] = useQueryState('first',
    parseAsStringEnum<F2LSlot>([...F2L_SLOTS]).withOptions({ history: 'replace', scroll: false }));
  const diagonal = DIAGONAL.includes(filled);
  const open = freeSlots(filled, leading);
  const [rawTrack, setTrack] = useQueryState('piece',
    parseAsStringEnum<PredictTrack>(ALL_TRACKS).withDefault('pair').withOptions({ history: 'replace', scroll: false }));
  const [rawSource, setSource] = useQueryState('src',
    parseAsStringEnum<ScrambleSource>(SOURCES).withDefault('random').withOptions({ history: 'replace', scroll: false }));
  const [rawMoveCount, setMoveCount] = useQueryState('moves',
    parseAsInteger.withOptions({ history: 'replace', scroll: false }));
  const [crossEdges, setCrossEdges] = useQueryState('edges',
    parseAsInteger.withDefault(1).withOptions({ history: 'replace', scroll: false }));
  const [rawOrientation, setOrientation] = useQueryState('ori',
    parseAsStringEnum<string>(CUBE_ORIENTATIONS.map((o) => o.value)).withOptions({ history: 'replace', scroll: false }));
  const orientation = rawOrientation ?? (pairMode ? 'z2' : '');
  const [alg, setAlg] = useQueryState('alg',
    parseAsString.withDefault('').withOptions({ history: 'replace', scroll: false }));
  const [transparent, setTransparent] = useQueryState('transparent',
    parseAsBoolean.withDefault(true).withOptions({ history: 'replace', scroll: false }));

  const [challenge, setChallenge] = useState<Prediction | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [algError, setAlgError] = useState<MoveInputError | null>(null);
  const [keyboardToggleContainer, setKeyboardToggleContainer] = useState<HTMLDivElement | null>(null);
  const [found, setFound] = useState<boolean[]>([]);
  const [feedback, setFeedback] = useState<{ kind: 'correct' | 'wrong' } | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [viewResetSeq, setViewResetSeq] = useState(0);
  const [past, setPast] = useState<PredictSnapshot[]>([]);
  const [future, setFuture] = useState<PredictSnapshot[]>([]);
  const [reviewingHistory, setReviewingHistory] = useState(false);
  const autoAdvance = useTrainingAutoAdvance();
  const startedAt = useRef(0);
  const destination = useMemo(() => parseTrainingAssignmentDestination(trainingSearch?.toString() ?? ''), [trainingSearch]);
  const trainingEventIdRef = useRef<string | null>(null);
  const submittedTrainingEventRef = useRef<string | null>(null);
  const statsRecordedRef = useRef(false);
  const assistedRef = useRef(false);
  const algElRef = useRef<HTMLTextAreaElement | null>(null);
  /** 出题时读的是 ref 而不是 state:公式每敲一个字都在变,不能每个字换一题。 */
  const algRef = useRef(alg);
  useEffect(() => { algRef.current = alg; }, [alg]);
  const editAlg = useCallback((text: string) => {
    // 上次出题的校验结果已失效，输入后就显示操作提示。
    setAlgError(text.trim() ? null : { kind: 'empty' });
    void setAlg(text);
  }, [setAlg]);

  const puzzle = getPuzzle(puzzleId);
  /** 三阶走另一套引擎(多三档方法学模式),别的都走通用引擎。 */
  const is333 = puzzleId === '3';
  const total = stickerCount(puzzle);

  // URL 上可能留着别的拼图的档(换拼图不清参数),这里当场钳到本拼图有的那几档。
  const tracks = useMemo(() => (is333 ? CUBE333_TRACKS : trackOptions(puzzle)), [is333, puzzle]);
  const track = pairMode ? 'pair' : tracks.includes(rawTrack) ? rawTrack : tracks[0];
  const sources = is333 ? SOURCES : PUZZLE_SOURCES;
  const source = pairMode ? 'f2lAlg' : sources.includes(rawSource) ? rawSource : 'random';
  const moveCount = rawMoveCount ?? puzzle.defaultMoveCount;
  const statsBase = pairMode ? `predict:3:ff:${pairCount}` : `predict:${puzzleId}:${mode}:${track}:${source}:${moveCount}:${crossEdges}`;
  const statsGroup = scope ? `${statsBase}:${scope}` : statsBase;
  const { record } = useTrainingStats(statsGroup);
  const puzzlePickerGroups: readonly PuzzlePickerGroup[] = [{
    id: 'puzzles',
    label: tr({ zh: '项目', en: 'Puzzles' }),
    items: PREDICT_PUZZLE_IDS.map((id) => {
      const meta = PREDICT_PICKER_META[id];
      return {
        id,
        label: tr({ zh: eventDisplayName(meta.eventId, true), en: eventDisplayName(meta.eventId, false) }),
        iconClass: meta.iconClass,
      };
    }),
  }];

  /** 色号 → 屏幕上的颜色。立方体族吃 24 档拿方朝向,金字塔 / 五魔方那种没有对面的不吃。 */
  const shown = useMemo(
    (): Record<string, PredictColor> => (
      puzzle.cubeLike ? orientedFaceColors(orientation) : IDENTITY_COLORS
    ),
    [puzzle, orientation],
  );
  /** 本位面序号 → 屏幕上的颜色。 */
  const faceColorOf = useCallback(
    (face: number): PredictColor => shown[puzzle.faceColor[puzzle.faces[face]]],
    [shown, puzzle],
  );

  /**
   * 换拼图那一帧 `challenge` 还是上一个拼图的(贴纸数都不一样),直接喂给题板会越界。
   * 出题的 effect 随后就会补上,这里先当作「还没出题」。
   */
  const ch = challenge && challenge.startColors.length === total && !!challenge.quiz === pairMode ? challenge : null;
  const snapshotRef = useRef<PredictSnapshot | null>(null);
  snapshotRef.current = ch ? {
    challenge: ch,
    selected,
    found,
    elapsed,
    trainingEventId: trainingEventIdRef.current,
    submittedTrainingEvent: submittedTrainingEventRef.current,
    statsRecorded: statsRecordedRef.current,
    assisted: assistedRef.current,
  } : null;

  const quiz = ch?.quiz;
  const waitingForChoice = pairMode && (!quiz || selected === null);
  const solved = quiz ? selected !== null : ch != null && found.length > 0 && found.length === ch.targets.length && found.every(Boolean);
  const totalSteps = ch?.moves.length ?? 0;

  /**
   * 跳到第 n 步(= 已做 n 步后的盘面)。口径和 /recon 详情页点解法、/sim 播放条一致:
   * `step` 是已做步数,`step - 1` 是「当前这一步」。题板自己判断这是「往前一步」
   * (放动画)还是「跳过去」(瞬时重放),这里只管改数。
   *
   * 答题中也能跳:播放条本身就是查看落点的入口,跳过去不算答题,计时照走。
   */
  const seek = useCallback((n: number) => {
    setPlaying(false);
    if (n > 0) assistedRef.current = true;
    setStep(Math.max(0, Math.min(n, totalSteps)));
  }, [totalSteps]);

  /**
   * 出一题。`algText` 给「自己输入」那档用:回车时直接把输入框里的原文递进来,
   * 不经过 state 一轮,免得刚敲完的那个字还没落到 ref 上。
   */
  const restoreSnapshot = useCallback((snapshot: PredictSnapshot) => {
    autoAdvance.cancel();
    setChallenge(snapshot.challenge);
    setSelected(snapshot.selected);
    setFound(snapshot.found);
    setFeedback(null);
    setElapsed(snapshot.elapsed);
    setStep(0);
    setPlaying(false);
    setViewResetSeq((seq) => seq + 1);
    setReviewingHistory(snapshot.challenge.quiz ? snapshot.selected !== null : snapshot.found.every(Boolean));
    startedAt.current = Date.now() - snapshot.elapsed * 1000;
    statsRecordedRef.current = snapshot.statsRecorded;
    assistedRef.current = snapshot.assisted;
    trainingEventIdRef.current = snapshot.trainingEventId;
    submittedTrainingEventRef.current = snapshot.submittedTrainingEvent;
  }, [autoAdvance.cancel]);

  const deal = useCallback((algText?: string, rememberCurrent = true) => {
    let customMoves: readonly string[] = [];
    if (source === 'custom') {
      const text = algText ?? algRef.current;
      const parsed = is333 ? parseMoveInput(text) : puzzle.parse(text);
      setAlgError(parsed.error);
      // 公式不合法就不出题:硬出一道等于把「我看不懂你写的」变成一道答案随机的题。
      if (parsed.error) {
        trainingEventIdRef.current = null;
        submittedTrainingEventRef.current = null;
        setChallenge(null);
        return;
      }
      customMoves = parsed.moves;
    } else {
      setAlgError(null);
    }
    autoAdvance.cancel();
    const currentSnapshot = snapshotRef.current;
    if (rememberCurrent && currentSnapshot) {
      setPast((items) => [...items, currentSnapshot]);
      setFuture([]);
    }
    const next: Prediction = mode === 'ff' ? generatePairQuiz(pairCount, filled, leading) : is333
      ? generateChallenge({
        mode, kind: track as PieceKind, source, moveCount, crossEdges, orientation, customMoves,
      })
      : generatePuzzleChallenge({
        puzzle, track, source: source === 'custom' ? 'custom' : 'random', moveCount, customMoves,
      });
    setChallenge(next);
    setSelected(null);
    setFound(next.targets.map(() => false));
    setFeedback(null);
    setStep(0);
    setPlaying(false);
    setElapsed(0);
    setReviewingHistory(false);
    setViewResetSeq((seq) => seq + 1);
    startedAt.current = Date.now();
    statsRecordedRef.current = false;
    assistedRef.current = false;
    trainingEventIdRef.current = createTrainingEvidenceEventId('predict');
    submittedTrainingEventRef.current = null;
  }, [autoAdvance.cancel, puzzle, is333, mode, track, source, moveCount, crossEdges, orientation, pairCount, filled, leading]);

  const previousQuestion = useCallback(() => {
    const previous = past.at(-1);
    if (!previous) return;
    const currentSnapshot = snapshotRef.current;
    if (currentSnapshot) setFuture((items) => [currentSnapshot, ...items]);
    setPast((items) => items.slice(0, -1));
    restoreSnapshot(previous);
  }, [past, restoreSnapshot]);

  const nextQuestion = useCallback(() => {
    autoAdvance.cancel();
    const next = future[0];
    if (!next) {
      deal();
      return;
    }
    const currentSnapshot = snapshotRef.current;
    if (currentSnapshot) setPast((items) => [...items, currentSnapshot]);
    setFuture((items) => items.slice(1));
    restoreSnapshot(next);
  }, [autoAdvance.cancel, deal, future, restoreSnapshot]);

  // The first scored answer counts once, even if a learner corrects it later.
  const recordPrediction = useCallback((correct: boolean) => {
    if (statsRecordedRef.current) return;
    statsRecordedRef.current = true;
    const success = correct && !assistedRef.current;
    const durationMs = Date.now() - startedAt.current;
    record(success, durationMs);
    const sourceEventId = trainingEventIdRef.current;
    if (!sourceEventId || submittedTrainingEventRef.current === sourceEventId) return;
    submittedTrainingEventRef.current = sourceEventId;
    submitTrainingEvidence(destination, {
      schemaVersion: 1,
      source: 'predict',
      sourceEventId,
      occurredAt: new Date().toISOString(),
      activity: 'prediction',
      durationMs: Math.min(86_400_000, Math.max(0, durationMs)),
      metrics: { success },
      payloadVersion: 1,
      payload: {
        puzzle: PREDICT_PICKER_META[puzzleId].eventId,
        mode,
        track,
        source,
        moveCount: quiz ? totalSteps : moveCount,
      },
    });
  }, [puzzleId, mode, track, source, moveCount, quiz, totalSteps, record, destination]);

  useEffect(() => startTrainingEvidenceOutbox(destination), [destination]);
  useEffect(() => {
    setPast([]);
    setFuture([]);
    deal(undefined, false);
  }, [deal]);
  useSpaceShortcut(nextQuestion);

  // 计时到答完为止;只按秒刷新,免得每帧重渲染整页。
  useEffect(() => {
    if (!ch || solved) return;
    const id = setInterval(() => setElapsed(Math.floor((Date.now() - startedAt.current) / 1000)), 250);
    return () => clearInterval(id);
  }, [ch, solved]);

  useEffect(() => {
    if (!feedback) return;
    const id = setTimeout(() => setFeedback(null), 1200);
    return () => clearTimeout(id);
  }, [feedback]);

  // 这题一结束就自动复盘一遍 —— 看着目标块被转过去,比看一张静态答案图有用得多。
  // 从头播:答题中可能已经手点到某一步了,不回零就会从半截接着往下播。
  useEffect(() => { if (solved) { setStep(0); setPlaying(true); } }, [solved]);

  // 一步一格往前推;题板收到「比上一步多 1」就放一步动画,推到头就停。
  useEffect(() => {
    if (!playing) return;
    if (step >= totalSteps) { setPlaying(false); return; }
    const id = setTimeout(() => setStep((s) => s + 1), PLAY_STEP_MS);
    return () => clearTimeout(id);
  }, [playing, step, totalSteps]);

  // Let the replay finish before auto-advancing. Manual review stays on this question.
  useEffect(() => {
    if (!quiz || !solved || reviewingHistory || playing || step !== totalSteps) return;
    autoAdvance.schedule(nextQuestion);
    return autoAdvance.cancel;
  }, [quiz, solved, reviewingHistory, playing, step, totalSteps, autoAdvance, nextQuestion]);

  const choosePair = (index: number) => {
    if (!quiz || selected !== null) return;
    const correct = index === quiz.correct;
    setSelected(index);
    recordPrediction(correct);
  };

  // 题板通过 ref 拿最新的这个闭包,所以直接读 state 就行 —— 别把 setFeedback 塞进
  // setFound 的 updater 里,那是 reducer 里做副作用,StrictMode 双调用会把它吞掉。
  const onSticker = useCallback((facelet: number) => {
    if (!ch || found.length === 0 || found.every(Boolean)) return;
    if (ch.targets.some((target, i) => found[i] && target.answerFacelet === facelet)) return;
    const hit = ch.targets.findIndex((t, i) => !found[i] && t.answerFacelet === facelet);
    if (hit < 0) { recordPrediction(false); setFeedback({ kind: 'wrong' }); return; }
    // 每次都放一个新对象:连续点对多枚时也要从这一次点击重新计满 1.2 秒。
    setFeedback({ kind: 'correct' });
    const nextFound = found.map((v, i) => (i === hit ? true : v));
    setFound(nextFound);
    if (nextFound.every(Boolean)) {
      recordPrediction(true);
      if (!reviewingHistory) autoAdvance.schedule(nextQuestion);
    }
  }, [autoAdvance, ch, found, nextQuestion, reviewingHistory, recordPrediction]);

  /**
   * 每一格的引擎色标签 = **起点盘面的真实颜色**(按朝向翻译)。
   *
   * 只画起点:落点是题板自己把那串公式真转过去得到的(复盘动画),另算一套落点盘面
   * 就成了第二个真源。这份只跟题 + 朝向有关,答对与否不进来 —— labels 一变题板就得
   * 整盘重贴,播到一半改它会把那一步的动画吃掉。
   */
  const labels = useMemo(() => {
    if (!ch) return Array<string>(total).fill('');
    return ch.startColors.map((c) => shown[puzzle.faceColor[c]]);
  }, [ch, shown, puzzle, total]);

  /**
   * 满色的格:题面点名的那几枚贴纸 + 已经答对的落点(当记号,这题一结束就撤)。
   *
   * 走题板的阶段遮罩而不是改色,所以它怎么变都不会打断复盘动画。
   */
  const bright = useMemo(() => {
    if (!ch) return EMPTY_FACELETS;
    const out = ch.targets.map((t) => t.startFacelet);
    if (!solved) ch.targets.forEach((t, i) => { if (found[i]) out.push(t.answerFacelet); });
    return out;
  }, [ch, found, solved]);

  /**
   * 压暗的格 = 目标块剩下的贴纸 + 方位锚(奇数阶的六个中心)。
   *
   * 前者:问的是「白色那枚落在哪」,同块的绿橙两枚只用来认出这是同一个角块,不该跟它一样亮。
   * 后者:中心不动,是读方位的锚(哪面是绿面);压暗才不跟目标抢眼 —— 满色中心在灰底上
   * 比目标还显眼,这题就变成「找那个不是中心的彩格」了。没有固定块的拼图(斜转 / 枫叶 /
   * 金字塔 / 偶数阶)锚是空的,方位靠场景里的面字母读。
   */
  const dim = useMemo(() => {
    if (!ch) return EMPTY_FACELETS;
    const asked = new Set(ch.targets.map((t) => t.startFacelet));
    const out = puzzle.anchors.filter((f) => !asked.has(f));
    ch.startFacelets.forEach((c, i) => { if (c !== '.' && !asked.has(i)) out.push(i); });
    return out;
  }, [ch, puzzle]);

  // 十字模式恒为「找棱」,追踪选择器换成「找几条」。
  const crossMode = is333 && mode === 'cross';

  /** 十字模式那 N 条棱同类同色,合成一行 —— 否则就是 N 句一模一样的话在刷屏。 */
  const promptGroups = useMemo(() => {
    if (!ch || found.length !== ch.targets.length) return [];
    const first = ch.targets[0];
    if (!first) return [];
    const uniform = ch.targets.length > 1
      && ch.targets.every((t) => t.kind === first.kind && t.colorFace === first.colorFace);
    if (uniform) {
      return [{
        key: 'all', kind: first.kind as PredictTrack, colorFace: first.colorFace,
        total: ch.targets.length, done: found.filter(Boolean).length,
      }];
    }
    return ch.targets.map((t, i) => ({
      key: `${t.kind}-${t.startFacelet}`, kind: t.kind as PredictTrack, colorFace: t.colorFace,
      total: 1, done: found[i] ? 1 : 0,
    }));
  }, [ch, found]);

  return (
    <div className="predict-page">
      <div className="predict-topbar">
        <BackHome />
      </div>

      {/* 桌面端两栏(左题板右其余)靠 .predict-page 的 grid-template-areas 摆位:题板 + 复盘条
          裹成 .predict-boardcol 占满左列,右边每一块自己就是一个格子。窄屏这层包裹不参与
          布局(纯块级),孩子按 DOM 顺序照旧竖着排,和改成两栏之前一模一样。 */}
      <header className="predict-header">
        <h1>{tr(SITE_DIRECTORY_TEXTS.predict)}</h1>
      </header>

      {/* 选项自己就说明了自己(拼图名 / 常规-十字-前两层 / 棱块-角块 / 随机-F2L-输入),
          那几档不写小标题;只有值本身读不出含义的(一个数字、一个朝向记号)才留标题。
          没标题的控件不进 .predict-control(那个类会把自己顶到行首对齐标题),直接当
          .predict-controls 的孩子,由容器的 align-items:flex-end 与有标题那几个的
          下沿对齐 —— 否则整行会高低错开。 */}
      <div className="predict-controls">
        <PuzzlePicker
          selectedEvent={puzzleId}
          groups={puzzlePickerGroups}
          onSelect={(id) => void setPuzzleId(id as PredictPuzzleId)}
        />

        {is333 && (
          <LiquidGlassChips<Mode>
            items={MODES} value={mode} onChange={(v) => void setMode(v)}
            getLabel={(m) => tr(MODE_LABELS[m])}
            ariaLabel={tr({ zh: '模式', en: 'Mode' })}
          />
        )}

        {pairMode ? (
          <LiquidGlassChips<PairCount>
            items={PAIR_COUNTS} value={pairCount} onChange={n => void setPairs(n)}
            getLabel={n => n === 2 ? 'XXcross' : tr({ zh: `剩 ${n} 组`, en: `${n} pairs left` })}
            ariaLabel={tr({ zh: '剩余组数', en: 'Remaining pairs' })}
          />
        ) : crossMode ? (
          <div className="predict-control">
            <span>{tr({ zh: '找几条', en: 'Edges' })}</span>
            <LiquidGlassChips<number>
              items={[1, 2, 3, 4]}
              value={Math.min(Math.max(crossEdges, CROSS_EDGES_MIN), CROSS_EDGES_MAX)}
              onChange={(v) => void setCrossEdges(v)}
              getLabel={(n) => String(n)}
              ariaLabel={tr({ zh: '要找的十字棱条数', en: 'Cross edges to find' })}
            />
          </div>
        ) : tracks.length > 1 && (
          <LiquidGlassChips<PredictTrack>
            items={tracks} value={track} onChange={(v) => void setTrack(v)}
            getLabel={(k) => tr({
              zh: TRACK_LABELS[k].zh.replace(/块$/, ''),
              en: TRACK_LABELS[k].en,
            })}
            ariaLabel={tr({ zh: '追踪对象', en: 'Piece to track' })}
          />
        )}

        {!pairMode && <LiquidGlassChips<ScrambleSource>
          items={sources} value={source} onChange={(v) => void setSource(v)}
          getLabel={(s) => tr(SOURCE_LABELS[s])}
          ariaLabel={tr({ zh: '公式来源', en: 'Move source' })}
        />}

        {source === 'random' && (
          <label className="predict-control predict-control--inline">
            <span>{tr({ zh: '步数', en: 'Length' })}</span>
            <select
              className="predict-select"
              value={Math.min(Math.max(moveCount, MOVE_COUNT_MIN), puzzle.moveCountMax)}
              onChange={(e) => void setMoveCount(Number(e.target.value))}
            >
              {Array.from({ length: puzzle.moveCountMax }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </label>
        )}

        {puzzle.cubeLike && (
          <label className="predict-control predict-control--inline">
            <span>{tr({ zh: '朝向', en: 'Holding' })}</span>
            <CubeOrientationSelect
              className="predict-select"
              value={orientation}
              onChange={(v) => void setOrientation(v)}
            />
          </label>
        )}

        <TrainingSettings value={autoAdvance.enabled} onChange={autoAdvance.setEnabled}>
          <BoolToggle
            value={transparent}
            onChange={(v) => void setTransparent(v)}
            label={tr({ zh: '透明', en: 'Transparent' })}
          />
          {typeof puzzle.sim === 'number' && (
            <BoolToggle value={stageDimming} onChange={setStageDimming}
              label={tr({ zh: '压暗辅助色块', en: 'Dim reference stickers' })} />
          )}
          <p className="predict-origin">
            {tr({ zh: '复刻自 Dan Boharon 的 ', en: 'Ported from Dan Boharon’s ' })}
            <a href={ORIGIN_URL} target="_blank" rel="noreferrer">
              Cube Lookahead Challenge{' '}
              <ExternalLink size={12} aria-hidden="true" />
            </a>
          </p>
        </TrainingSettings>

        {pairMode && pairCount === 2 && (
          <div className="predict-xx">
            <div className="predict-xx-layout">
              <LiquidGlassChips
                items={['adjacent', 'diagonal']} value={diagonal ? 'diagonal' : 'adjacent'}
                onChange={v => void setFilled(v === 'diagonal' ? 'FL+BR' : 'BL+FL')}
                getLabel={v => v === 'diagonal' ? tr({ zh: '对角槽', en: 'Diagonal' }) : tr({ zh: '相邻槽', en: 'Adjacent' })}
                ariaLabel={tr({ zh: '已完成的槽位关系', en: 'Solved slot layout' })}
              />
              <label className="predict-control predict-control--inline">
                <span>{tr({ zh: '已完成', en: 'Solved' })}</span>
                <select className="predict-select" value={filled}
                  onChange={e => void setFilled(e.target.value as Psf2lSlotPair)}>
                  {(diagonal ? DIAGONAL : ADJACENT).map(pair =>
                    <option key={pair} value={pair}>{pair.replace('+', ' + ')}</option>)}
                </select>
              </label>
            </div>
            <div className="predict-control predict-control--inline">
              <span>{tr({ zh: '先做', en: 'Solve first' })}</span>
              <F2lSlotSelector selected={[open[0]]} disabledSlots={filled.split('+')}
                ariaLabel={tr({ zh: '选择先做的自由槽', en: 'First open slot to solve' })}
                onSelect={slot => void setLeading(slot)} />
            </div>
          </div>
        )}

        {source === 'custom' && (
          <div className="predict-control predict-control--alg">
            <span>{tr({ zh: '你的公式', en: 'Your algorithm' })}</span>
            <div className="predict-alg-input-row">
              <AlgInput
                elementRef={algElRef as React.RefObject<HTMLTextAreaElement | HTMLDivElement | null>}
                initialText={alg}
                className="predict-alg-input"
                rows={1}
                autoSpace
                autoResize
                placeholder={puzzle.placeholder}
                // 站内那块公式键盘只有立方体记号,金字塔 / 斜转 / 枫叶用不上;
                // 不放它就得把系统键盘放回来,否则手机上这个框根本打不了字。
                inputMode={puzzle.cubeLike ? undefined : 'text'}
                onChange={editAlg}
                onKeyDown={(e) => {
                  // 回车 = 出题(而不是在单行框里换行)。组字中的回车是输入法在选词,别抢。
                  if (e.key !== 'Enter' || (e.nativeEvent as KeyboardEvent).isComposing) return;
                  e.preventDefault();
                  deal((e.currentTarget as HTMLTextAreaElement).value);
                }}
              />
              {puzzle.cubeLike && <div ref={setKeyboardToggleContainer} className="predict-keyboard-toggle" />}
            </div>
            {puzzle.cubeLike && (
              <CubeKeyboardSection
                mobileCollapsible
                toggleContainer={keyboardToggleContainer}
                target={algElRef as React.RefObject<HTMLTextAreaElement | HTMLDivElement | null>}
                onInput={() => { if (algElRef.current) editAlg(algElRef.current.value); }}
              />
            )}
            {algError?.kind !== 'empty' && <p className={algError ? 'predict-alg-error' : 'predict-hint'}>
              {algError
                ? tr(algErrorText(algError, puzzle))
                : tr({ zh: '按回车出题。点「下一题」保留公式，换个起点。', en: 'Press Enter to start. Next challenge keeps the same moves and changes the starting position.' })}
            </p>}
          </div>
        )}
      </div>

      <div className={waitingForChoice ? 'predict-boardcol is-predicting' : 'predict-boardcol'}>
        <PracticeStage elapsed={elapsed} feedback={feedback?.kind ?? null}>
          <PredictBoard
            key={puzzleId}
            puzzle={puzzle}
            labels={labels}
            mask={quiz?.mask}
            bright={bright}
            dim={dim}
            onSticker={onSticker}
            moves={ch?.moves}
            step={step}
            transparent={transparent}
            viewResetSeq={viewResetSeq}
          />
        </PracticeStage>

        <div className="predict-replay">
          <PlaybackBar
            step={step}
            total={totalSteps}
            playing={playing}
            onScrub={seek}
            onSkipStart={() => { setPlaying(false); setStep(0); }}
            onStepBack={() => { setPlaying(false); setStep((s) => Math.max(0, s - 1)); }}
            onTogglePlay={() => {
              if (playing) { setPlaying(false); return; }
              if (step >= totalSteps) setStep(0); // 播完了再按 = 重播
              assistedRef.current = true;
              setPlaying(true);
            }}
            onStepForward={() => { assistedRef.current = true; setPlaying(false); setStep((s) => Math.min(totalSteps, s + 1)); }}
            onSkipEnd={() => { assistedRef.current = true; setPlaying(false); setStep(totalSteps); }}
            labels={{
              skipStart: tr({ zh: '回到起点', en: 'Skip to start' }),
              stepBack: tr({ zh: '退一步', en: 'Step back' }),
              play: tr({ zh: '播放复盘', en: 'Play' }),
              pause: tr({ zh: '暂停', en: 'Pause' }),
              stepForward: tr({ zh: '进一步', en: 'Step forward' }),
              skipEnd: tr({ zh: '跳到落点', en: 'Skip to end' }),
              scrub: tr({ zh: '拖动到第几步', en: 'Scrub' }),
            }}
          />
        </div>
      </div>

      <section className="predict-moves">
        <ol className="predict-move-list">
          {ch?.moves.map((m, i) => {
            // F+F 的公式统一用单色，方便把注意力放在要跟踪的角块和棱块上。
            const letter = pairMode ? null : puzzle.moveFace(m);
            const face = letter ? shown[puzzle.faceColor[letter]] : null;
            // 已经转过的压暗,刚做完的那一步描一圈(= step - 1,与 /recon、/sim 同一口径)。
            const state = step === 0 ? '' : i === step - 1 ? 'is-current' : i < step ? 'is-done' : '';
            return (
              <li key={`${i}-${m}`}>
                <button
                  type="button"
                  className={`predict-move${face ? '' : ' is-plain'}${state ? ` ${state}` : ''}`}
                  style={face ? { background: PREDICT_FILL[face], color: PREDICT_ON_FILL[face] } : undefined}
                  aria-current={i === step - 1 ? 'step' : undefined}
                  title={waitingForChoice ? undefined : tr({ zh: `同步到第 ${i + 1} 步`, en: `Jump to move ${i + 1}` })}
                  disabled={waitingForChoice}
                  onClick={() => seek(i + 1)}
                >
                  {m}
                </button>
              </li>
            );
          })}
        </ol>
        {/* 这里原来还有一排「U: 上(白)…」的面色图例。场景里六个面各浮着自己的字母、
            公式按钮本身就是面色,图例只是把同一件事再写一遍,撤掉。 */}
      </section>

      {quiz ? (
        <PairOptions quiz={quiz} selected={selected} orientation={orientation} onSelect={choosePair} />
      ) : (
        <div className="predict-prompt">
          {promptGroups.map((g) => {
            const color = faceColorOf(g.colorFace);
            const piece = TRACK_LABELS[g.kind];
            const done = g.done === g.total;
            return (
              <p key={g.key} className={done ? 'is-found' : undefined}>
                {done && <Check size={15} aria-hidden="true" />}
                {tr({
                  zh: g.total > 1 ? `点击${g.total}条高亮${piece.zh}上的` : `点击高亮${piece.zh}上的`,
                  en: 'Click where the ',
                })}
                <b className="predict-color" style={{ background: PREDICT_FILL[color], color: PREDICT_ON_FILL[color] }}>
                  {colorChipLabel(color)}
                </b>
                {tr({
                  zh: g.total > 1 ? '最终落到的格子(顺序不限)。' : '最终落到的那一格。',
                  en: g.total > 1
                    ? ` stickers on the ${g.total} highlighted ${piece.en.toLowerCase()}s end up (any order).`
                    : ` sticker of the highlighted ${piece.en.toLowerCase()} ends up.`,
                })}
              </p>
            );
          })}
          {solved && (
            <p className="predict-done">
              {tr({ zh: `已完成，用时 ${clock(elapsed)}`, en: `Completed in ${clock(elapsed)}` })}
            </p>
          )}
        </div>
      )}

      <div className="predict-actions">
        {past.length > 0 && (
          <TrainingNavButton direction="previous" onClick={previousQuestion}>
            {tr({ zh: '上一题', en: 'Previous question' })}
          </TrainingNavButton>
        )}
        <TrainingNavButton direction="next" onClick={nextQuestion}>
          {tr({ zh: '下一题', en: 'Next challenge' })}
        </TrainingNavButton>
        {destination?.assignmentId && <AppLink className="btn-secondary"
          href={`/training/${encodeURIComponent(destination.organizationSlug)}?assignment=${encodeURIComponent(destination.assignmentId)}`} prefetch={false}>
          {tr({ zh: '作业进度', en: 'Homework progress' })}
        </AppLink>}
      </div>

      <TrainingStatsPanel group={statsGroup} />
    </div>
  );
}

export default function PredictPage() {
  return (
    <Suspense fallback={<ClientLoadStatus />}>
      <PracticeEntry />
    </Suspense>
  );
}
