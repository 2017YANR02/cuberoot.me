'use client';

import { useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, RotateCw } from '@app-foundation/icons/lucide';
import { applyMove, FACE_NAMES, MOVE_NAMES, solvedCubie } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { CUBE_COLOR_LETTER_FOR_FACE, type CubeFace } from '@cuberoot/puzzle-render-core/support/cube-colors';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer';
import CubeColorChip from '@/components/CubeColorChip/CubeColorChip';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { useT } from '@/hooks/useT';
import { Board, lookAt, pieceView, usePieceMask } from './Board';
import { Diagram } from './Diagram';
import { colorName, describeMove, pieceName, side } from './explain';
import { cross, slots, stickers, type Position } from './geometry';
import type { Lesson } from './planner';

const solved = solvedCubie();
const offset = applyMove(solved, 9); // D keeps the cross shape while misaligning all four edges.
const angle = { x: -0.83, y: -0.61, z: 0 };

export function Reference({ lesson, close }: { lesson: Lesson; close: () => void }) {
  const t = useT();
  const [section, setSection] = useState<'goal' | 'turns'>('goal');
  const tabs = <div className="xc-instruction-top">
    <LiquidGlassChips items={[{ value: 'goal', label: t('本题目标', 'Goal') }, { value: 'turns', label: t('转动记号', 'Notation') }]}
      value={section} onChange={setSection} ariaLabel={t('课堂帮助', 'Lesson help')} />
  </div>;
  const back = <div className="xc-actions">
    <button data-xc-control type="button" className="xc-primary" onClick={close}><ArrowLeft size={18} />{t('回到题目', 'Back to lesson')}</button>
  </div>;
  return section === 'goal' ? <Goal lesson={lesson} tabs={tabs} back={back} />
    : <Notation pos={lesson.pos} tabs={tabs} back={back} />;
}

type Parts = { tabs: ReactNode; back: ReactNode };

function Goal({ lesson, tabs, back }: Parts & { lesson: Lesson }) {
  const t = useT();
  const { pos, stage, guide } = lesson;
  const player = useRef<AlgPlayerHandle>(null);
  const [level, setLevel] = useState<number>(stage);
  const [focused, setFocused] = useState(true);
  const options = useMemo(() => {
    const progress = [-1, 0, 1, 2].slice(0, stage + 2);
    return progress.map(n => {
      const pairs = guide.targets.slice(0, Math.max(n, 0));
      const pair = pairs.at(-1);
      const state = n < 0 ? offset : solved;
      const pieces = [...cross, ...pairs.flatMap(p => [p.edge, p.corner])];
      return { state, pieces, pair, n };
    });
  }, [guide, stage]);
  const { pair, state, pieces } = options[level + 1];
  const mask = usePieceMask(pieces, focused);
  const [initial] = useState(() => pair ? pieceView(solved, pair.corner) : angle);
  const highlight = useMemo(() => pair ? [pair.edge, pair.corner].flatMap(stickers) : [], [pair]);
  const color = colorName(pos, 'D', t);
  const caption = (n: number) => [t('错一格', 'Offset'), t('十字', 'Cross'), t('第一对', 'Pair 1'), t('第二对', 'Pair 2')][n + 1];
  const heading = level < 0 ? t('底色对了，还差什么？', 'What is missing?')
    : !level ? t('底面和侧面都要对', 'Match both sides')
    : level === 1 ? t('十字时多拼一对', 'Make one pair too') : t('守住第一对，再拼一对', 'Protect the first pair');
  const message = level < 0
    ? t(`底面已经有了${color}色十字。看看四个侧面，棱和中心还差一格。点「十字」看对齐后的样子。`,
      `The ${color} cross is there, but every side sticker is one place off. Tap Cross to see the edges line up.`)
    : !pair
    ? t(`四条棱的${color}色都朝下，每条棱另一面的颜色还要对上中心。点「错一格」比较侧面的颜色。`,
      `All four ${color} stickers face down. The other sticker on each edge must match its centre. Tap Offset to compare.`)
    : t(`看${side(pair.name, t)}槽。${pieceName(pos, pair.corner, t)}在下，${pieceName(pos, pair.edge, t)}在上，两面颜色都连着中心。${level === 1 ? '十字完成时同时做好一槽，就是 XCross。' : '十字完成时两槽都做好，就是 XXCross。'}`,
      `Look at the ${side(pair.name, t)} slot. The ${pieceName(pos, pair.edge, t)} sits above the ${pieceName(pos, pair.corner, t)}. Both colours match their centres. Finish the cross with ${level === 1 ? 'one slot for XCross.' : 'two slots for XXCross.'}`);
  return <Board pos={pos} player={player} state={state} pieces={pieces} focused={focused} onFocus={() => setFocused(f => !f)}
    cube={<AlgPlayer ref={player} puzzle="3x3" engine="sim" set="" setup={level < 0 ? 'D' : ''} alg=""
      fillPane controlMode="none" hideResetView interactionMode="view" orientation={pos.orientation} sceneRot={initial}
      highlightedStickers={highlight} stickeringAtStep={mask} />}
    footer={<span><RotateCw size={15} />{t('拖动看四面，点左上角的配色看正面', 'Drag to look around. Tap the colours to face front.')}</span>}>
    {tabs}
    <div className="xc-body xc-bridge">
      <h2>{heading}</h2>
      <p aria-live="polite">{message}</p>
      <div className="xc-scout-options xc-levels">
        {options.map(o => <button data-xc-control key={o.n} type="button" className="xc-quiet" aria-pressed={o.n === level} onClick={() => {
          setLevel(o.n);
          if (o.pair) lookAt(player.current, solved, o.pair.corner);
          else player.current?.setSceneRotation?.(angle);
        }}>
          <Diagram pos={pos} state={o.state} pieces={o.pieces} focus={o.pair?.corner ?? slots[0].corner} view={o.pair ? undefined : 'DFR'} size={82} />
          {caption(o.n)}
        </button>)}
      </div>
    </div>
    {back}
  </Board>;
}

const turnView = (face: CubeFace) => ({
  x: face === 'U' ? 1.18 : face === 'D' ? -1.18 : 0.28,
  y: ({ F: -0.26, B: -2.88, L: 1.31, R: -1.31, U: -0.23, D: -0.23 })[face],
  z: 0,
});

function Notation({ pos, tabs, back }: Parts & { pos: Position }) {
  const t = useT();
  const player = useRef<AlgPlayerHandle>(null);
  const [move, setMove] = useState(6);
  const [step, setStep] = useState(0);
  const [request, setRequest] = useState(0);
  const [initial] = useState(() => turnView('F'));
  const m = MOVE_NAMES[move];
  const i = Math.floor(move / 3);
  const face = FACE_NAMES[i];
  const state = useMemo(() => step ? applyMove(solved, move) : solved, [step, move]);
  const name = [t('上', 'Top'), t('右', 'Right'), t('前', 'Front'), t('下', 'Bottom'), t('左', 'Left'), t('后', 'Back')];
  function show(index: number) {
    player.current?.setSceneRotation?.(turnView(FACE_NAMES[Math.floor(index / 3)]));
    setMove(index);
    setRequest(n => n + 1);
  }
  return <Board pos={pos} player={player} state={state}
    cube={<AlgPlayer ref={player} puzzle="3x3" engine="sim" set="" startSolved alg={m} orientation={pos.orientation}
      fillPane controlMode="none" hideResetView interactionMode="view" playRequest={request} moveDurationMs={860}
      sceneRot={initial} onStepChange={setStep} moveHint={!step ? m : undefined} />}
    footer={<span>{t('点记号看一次转动，原题不会变', 'Try a turn without changing your scramble')}</span>}>
    {tabs}
    <div className="xc-body xc-bridge">
      <h2>{face} {t(`是${name[i]}面，中心是${colorName(pos, face, t)}色`, `is the ${name[i].toLowerCase()} face, ${colorName(pos, face, t)} here`)}</h2>
      <div className="xc-keypad xc-notation" role="group" aria-label={t('选择转哪一面', 'Choose a face')}>
        {FACE_NAMES.map((f, j) => <button data-xc-control className="xc-move" type="button" key={f}
          aria-pressed={i === j} aria-label={f + ' ' + name[j]} onClick={() => show(j * 3 + move % 3)}>
          <CubeColorChip colors={CUBE_COLOR_LETTER_FOR_FACE[pos.colors[f]]} title="" />{f}
        </button>)}
      </div>
      <div className="xc-choices" role="group" aria-label={t('转动方向和角度', 'Direction and angle')}>
        {[0, 2, 1].map(n => <button data-xc-control key={n} type="button" className="xc-move" aria-pressed={move % 3 === n}
          onClick={() => show(i * 3 + n)}>{MOVE_NAMES[i * 3 + n]}</button>)}
      </div>
      <p aria-live="polite"><code>{m}</code> {describeMove(move, t)}{t('。', '.')}</p>
    </div>
    {back}
  </Board>;
}
