'use client';

import { useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, Lightbulb, Play, RotateCcw } from '@app-foundation/icons/lucide';
import { applyMove, FACE_NAMES } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { CUBE_COLOR_LETTER_FOR_FACE, type CubeFace } from '@cuberoot/puzzle-render-core/support/cube-colors';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer';
import { CompactSelect } from '@/components/CompactSelect';
import CubeColorChip from '@/components/CubeColorChip/CubeColorChip';
import { useT } from '@/hooks/useT';
import { Board, lookAt, pieceView, usePieceMask } from './Board';
import { contact } from './contacts';
import { contactText } from './contactText';
import { colorName, direction, methodTitle, pieceColors, pieceName, place, side } from './explain';
import { faces, location, stickers } from './geometry';
import { orderPuzzle } from './order';
import { firstLink, type Bond, type Lesson } from './planner';

export function OpeningPicker({ lesson, change }: { lesson: Lesson; change?: (i: number) => void }) {
  const t = useT();
  const { pos, guide, openings } = lesson;
  if (!change || !openings) return null;
  const items = openings.map((p, value) => {
    const link = firstLink(p);
    const pieces = link ? [link.slot.corner, link.edge] : [];
    const name = pieces.map(id => pieceName(pos, id, t)).join(' + ');
    const moment = orderPuzzle(p);
    const label = p.detour?.kind === 'split' ? t('拆开半圈', 'Split a turn') : moment?.kind === 'borrow' ? t('钥匙孔', 'Keyhole') : moment ? t('暂缓对齐', 'Delay alignment')
      : !link ? methodTitle(p, t) : !link.from ? t('已经相连', 'Already joined')
      : link.edge === link.slot.edge ? t('拼一对', 'Make a pair') : t('搭柱块', 'Build a block');
    const count = t(`全程 ${p.moves.length} 步`, `${p.moves.length} ${p.moves.length === 1 ? 'move' : 'moves'} total`);
    return {
      value, ariaLabel: [label, name, count].join(' '),
      label: <span className="xc-opening-option">
        <span>{pieces.map(id => <CubeColorChip key={id} colors={pieceColors(pos, id)} title="" />)}</span>
        {label}<small>{count}</small>
      </span>,
    };
  });
  const title = t('换个开局', 'Other starts');
  const value = openings.indexOf(guide);
  const key = openings.findIndex(p => p.keyholes.length > 0);
  const button = <><span className="xc-picker-long">{title}</span><span className="xc-picker-short">{t('开局', 'Starts')}</span></>;
  return <><CompactSelect items={items} label={button} ariaLabel={title} valueText={items[value]?.ariaLabel}
    value={value} variant="plain" unstyledTrigger triggerClassName="xc-quiet" keyboardListNavigation showArrow
    onChange={i => { if (i !== value) change(i); }} />
    {key >= 0 && key !== value && <button type="button" className="xc-quiet xc-key-start"
      aria-label={t('练钥匙孔', 'Try a keyhole')} onClick={() => change(key)}>
      <span className="xc-picker-long">{t('练钥匙孔', 'Try a keyhole')}</span>
      <span className="xc-picker-short">{t('练钥匙孔', 'Keyhole')}</span>
    </button>}
  </>;
}

/** First identify a colour, then its actual face. Reversing a single
 * separation is a constructive proof of the one-turn joining rule. */
export function Opening({ lesson, link, change, start, think, practice, explore, improve }: {
  lesson: Lesson;
  link: Bond;
  change?: (i: number) => void;
  start: () => void;
  think: () => void;
  practice: () => void;
  explore: () => void;
  improve?: () => void;
}) {
  const t = useT();
  const { pos } = lesson;
  const { edge, slot: { corner } } = link;
  const { start: state } = pos;
  const info = useMemo(() => contact(state, link), [state, link]);
  const player = useRef<AlgPlayerHandle>(null);
  const [phase, setPhase] = useState<'colour' | 'face' | 'reason'>('colour');
  const [mistake, setMistake] = useState('');
  const [focused, focus] = useState(true);
  const [hint, setHint] = useState(false);
  const [request, setRequest] = useState(0);
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [ready, setReady] = useState(false);
  const initial = phase === 'colour', solved = phase === 'reason';
  const ids = useMemo(() => [corner, edge], [corner, edge]);
  const mask = usePieceMask(ids, focused);
  const angle = useMemo(() => pieceView(state, corner), [state, corner]);
  const highlight = useMemo(() => initial && !hint ? [] : [info.sticker], [info.sticker, initial, hint]);
  const live = useMemo(() => frame ? applyMove(state, FACE_NAMES.indexOf(info.face) * 3) : state, [frame, state, info.face]);
  const extra = colorName(pos, info.extra, t);
  const a = pieceName(pos, corner, t), b = pieceName(pos, edge, t);
  const actual = location(state, corner);
  const options = FACE_NAMES.filter(f => (initial ? faces(corner) : actual).includes(f));
  const goal = edge === link.slot.edge
    ? lesson.stage === 2
      ? t(`XXCross 要做好两个槽。先盯住这一对，它的家在${side(link.slot.name, t)}槽。`,
        `An XXCross fills two slots. Track this pair first. It belongs in the ${side(link.slot.name, t)} slot.`)
      : t(`十字完成时，这一对也进了${side(link.slot.name, t)}槽，就做成了 XCross。`,
        `If this pair is in the ${side(link.slot.name, t)} slot when you finish the cross, you have an XCross.`)
    : t('这条棱本来就要放进十字。把角一起带下去，槽里就先有了角。', 'This edge belongs in the cross. Carry its corner down with it to fill half a slot.');
  const question = initial ? t('角上多了哪种颜色？', 'Which colour is only on the corner?')
    : !solved ? t(`${extra}色贴纸朝哪一面？`, `Where does the ${extra} sticker face?`)
    : frame ? t('角走了，棱没动', 'Only the corner moved')
    : info.reason === 'joined' ? t(`想保住它们，先避开 ${info.face}`, `Keep them together. Avoid ${info.face}.`)
    : info.reason === 'one' ? t(`只要试 ${info.face} 这一面`, `Try just the ${info.face} face`)
    : t('还差一个准备动作', 'Set up the join first');
  const explanation = initial
    ? t(`对照${a}和${b}，先找出它们相同的两种颜色。还剩哪一种？`,
      `Compare the ${a} and the ${b}. Cross out the two colours they share. Which one is left?`)
    : !solved ? t(`找到和角上${extra}色贴纸同一面的中心。点它，或按中心的颜色选字母。`,
      `Find the centre on the same face as the ${extra} sticker. Tap it or match its colour to a letter.`)
    : frame ? t(`再转 ${info.face}'，角就会回来。两块接好后，跟着角上的${extra}色看。它朝哪面，就避开哪面。`,
      `Turn ${info.face}' to reconnect them. Keep watching the ${extra} sticker. The face to avoid moves with it.`)
    : contactText(pos, info, t);

  function answer(f?: CubeFace) {
    if (solved) return;
    if (!f || !options.includes(f)) {
      setMistake(initial ? t(`在${place(state, corner, t)}的${a}上点一种颜色。`, `Tap a sticker on the ${a} at the ${place(state, corner, t)}.`)
        : t('点贴纸所在面的中心，也可以选下面的字母。', 'Tap the centre of that face or choose a letter below.'));
      return;
    }
    if (f !== (initial ? info.extra : info.face)) {
      const shared = colorName(pos, initial ? f : faces(corner)[actual.indexOf(f)], t);
      setMistake(initial
        ? t(`棱上也有${shared}色。再找一种棱上没有的颜色。`, `The edge also has ${shared}. Find a colour it lacks.`)
        : t(`角在 ${f} 面露出的是${shared}色。看看${extra}色那一面。`, `The corner shows ${shared} on ${f}. Look for the ${extra} sticker.`));
      return;
    }
    setPhase(initial ? 'face' : 'reason');
    lookAt(player.current, state, corner);
    setMistake('');
    setHint(false);
  }
  function tap(sid?: string) {
    const i = stickers(corner).indexOf(sid ?? '');
    if (i !== -1 && initial) answer(faces(corner)[i]);
    else answer(!initial && sid?.endsWith('4') ? FACE_NAMES.find(f => f === sid[0]) : undefined);
  }
  function separate() {
    if (frame) {
      player.current?.seekStep?.(0);
      setFrame(0);
    } else {
      setPlaying(true);
      setRequest(n => n + 1);
    }
  }
  return <Board pos={pos} ready={ready} player={player} state={live} pieces={ids} focused={focused} cue={phase}
    onFocus={() => focus(v => !v)}
    cube={<AlgPlayer ref={player} engine="sim" puzzle="3x3" set="" fillPane controlMode="none" hideResetView
      interactionMode="view" setup={pos.setup} orientation={pos.orientation} alg={info.reason === 'joined' ? info.face : ''}
      highlightedStickers={highlight} stickeringAtStep={mask} sceneRot={angle} onCubeletTap={s => tap(s.stickerId)}
      moveDurationMs={720} waitForTurnBeforeAdvance playRequest={request} onStepChange={setFrame}
      onReady={() => setReady(true)} onPlaybackEnd={() => setPlaying(false)} />}
    footer={<span>{initial ? t('点角上的贴纸，或选一种颜色', 'Tap a corner sticker or choose a colour')
      : solved ? t('拖动魔方看另一面', 'Drag the cube to look around') : t('点中心，或选一个字母', 'Tap a centre or choose a letter')}</span>}>
    <div className="xc-instruction-top">
      <OpeningPicker lesson={lesson} change={change} />
      <button type="button" className="xc-quiet xc-think" aria-label={t('怎么想到的？', 'How to plan')} onClick={think}>
        <Lightbulb size={16} /><span className="xc-picker-long">{t('怎么想到的？', 'How to plan')}</span>
        <span className="xc-picker-short">{t('思路', 'Plan')}</span>
      </button>
      <button type="button" className="xc-quiet xc-trial" onClick={practice}>{t('自己拧', 'Free solve')}<ArrowRight size={15} /></button>
    </div>
    <div className="xc-body xc-discover" aria-live="polite">
      <div className="xc-link-pieces">
        {ids.map(id => <button type="button" key={id} className="xc-quiet" aria-label={pieceName(pos, id, t)} onClick={() => lookAt(player.current, live, id)}>
          <CubeColorChip colors={pieceColors(pos, id)} title="" />{pieceName(pos, id, t)}
        </button>)}
        <button className="xc-quiet xc-find-partner" type="button" onClick={explore}>{t('找搭档', 'Find partners')}<ArrowRight size={14} /></button>
      </div>
      <h2>{solved && <Check size={24} />}{question}</h2>
      <p>{explanation}</p>
      {solved && frame === 0 && <p className="xc-small">{goal}</p>}
      {mistake && <p className="xc-notice">{mistake}</p>}
      {!solved && hint && <p className="xc-tip">{initial
        ? t(`看描边的那张贴纸。${b}上找不到这个颜色。`, `Check the outlined sticker. The ${b} lacks that colour.`)
        : t(`这张贴纸朝${direction(info.face, t)}，和 ${info.face} 面的中心在一起。`, `This sticker is on the ${direction(info.face, t)}, beside the ${info.face} centre.`)}</p>}
    </div>
    {!solved && <div className="xc-choices xc-colour-options" key={phase} role="group" aria-label={question}>
      {options.map(f => <button type="button" key={f} className="xc-move" aria-label={initial ? colorName(pos, f, t) : f} onClick={() => answer(f)}>
        <CubeColorChip colors={CUBE_COLOR_LETTER_FOR_FACE[pos.colors[f]]} title="" />
        {initial ? colorName(pos, f, t) : <code>{f}</code>}
      </button>)}
    </div>}
    <div className="xc-actions">
      {solved ? <>
        <button type="button" className="xc-primary" disabled={playing} onClick={start}>
          {info.turn !== undefined ? t('试试这一转', 'Try the turn') : frame ? t('复原再跟练', 'Restore and try') : t('开始跟练', 'Try the moves')}<ArrowRight size={17} />
        </button>
        {info.reason === 'joined' && <button type="button" className="xc-quiet" disabled={!ready || playing} onClick={separate}>
          {frame ? <><RotateCcw size={16} />{t('接回来', 'Rejoin')}</> : <><Play size={16} />{t(`试着转 ${info.face}`, `Test ${info.face}`)}</>}
        </button>}
      </> : <>
        {!hint && <button type="button" className="xc-quiet" onClick={() => {
          setMistake('');
          setHint(true);
          lookAt(player.current, state, corner);
        }}><Lightbulb size={16} />{t('给个提示', 'Hint')}</button>}
        <button type="button" className="xc-quiet" onClick={start}>{t('直接跟练', 'Skip to moves')}<ArrowRight size={15} /></button>
      </>}
      {improve && <button type="button" className="xc-quiet" onClick={improve}>{lesson.stage === 2 ? t('从 XCross 改起', 'Build on XCross') : t('从十字改起', 'Build on this cross')}</button>}
    </div>
  </Board>;
}
