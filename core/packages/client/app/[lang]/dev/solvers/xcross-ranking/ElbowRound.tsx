'use client';

import { useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw, Star } from '@app-foundation/icons/lucide';
import { applyMove, FACE_NAMES, MOVE_NAMES } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { CUBE_COLOR_LETTER_FOR_FACE } from '@cuberoot/puzzle-render-core/support/cube-colors';
import AlgPlayer, { type AlgPlayerHandle } from '@/components/AlgPlayer';
import CubeColorChip from '@/components/CubeColorChip/CubeColorChip';
import { useT } from '@/hooks/useT';
import { Board, pieceView, usePieceMask, useRevealLanding } from './Board';
import { TurnArc } from './Diagram';
import type { Elbow } from './elbow';
import { colorName, pieceName, place } from './explain';
import { faceTile, location, stickers, type Position } from './geometry';

/** The learner first identifies the plane, then chooses a direction or
 * decides to release a piece. Every trial starts from the same position. */
export function ElbowRound({ pos, elbow, index, total, score, next, close }: {
  pos: Position; elbow: Elbow; index: number; total: number; score: number;
  next: (first: boolean) => void; close: () => void;
}) {
  const t = useT();
  const { face, colour, common, ids, edges, options, direct, start } = elbow;
  const [finding, find] = useState(true);
  const [trial, setTrial] = useState<number | 'release'>();
  const [clean, setClean] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [request, play] = useState(0);
  const [frame, setFrame] = useState(0);
  const [ready, setReady] = useState(false);
  const [focus, focusOn] = useState(true);
  const player = useRef<AlgPlayerHandle>(null);
  const mask = usePieceMask(ids, focus);
  const angle = useMemo(() => pieceView(start, ids[0]), [start, ids]);
  const highlight = useMemo(() => finding ? ids.flatMap(stickers) : common, [finding, ids, common]);
  const first = FACE_NAMES.indexOf(face) * 3;
  const move = trial === 'release' ? first : trial;
  const live = useMemo(() => !frame || move === undefined ? start : applyMove(start, move), [start, frame, move]);
  const landed = trial !== undefined && !playing;
  const right = landed && trial === (direct ?? 'release');
  const count = score + Number(right && clean);
  const extra = colorName(pos, colour, t);
  const centre = colorName(pos, face, t);
  const tested = move !== undefined ? MOVE_NAMES[move] : '';
  const left = finding && tested ? edges.find(id => !location(start, id).includes(FACE_NAMES[Math.floor(move! / 3)])) : undefined;
  useRevealLanding(player, live, landed ? left ?? ids[0] : undefined, true);

  function test(choice: number | 'release') {
    if (playing || !ready) return;
    if (choice !== (direct ?? 'release')) setClean(false);
    // Even on the "release" answer, turn the common face to show that
    // all three stickers still face the same centre after a quarter turn.
    setTrial(choice);
    setPlaying(true);
    play(n => n + 1);
  }
  function retry() {
    player.current?.seekStep?.(0);
    setTrial(undefined);
    setFrame(0);
  }
  const title = !landed ? finding ? t('哪一面能带走三块？', 'Which face carries all three?')
    : t('能一起回家吗？', 'Can they go home together?')
    : right ? direct !== undefined ? t('三块一起到家！', 'All three are home!') : t('看对了，得先拆开', 'Right, release an edge first')
    : left !== undefined ? t('一条棱没跟上', 'One edge stayed behind')
    : t('再看看中心', 'Check the centre again');
  const fixed = t(`三块共有的${extra}色朝着${centre}中心。转 ${tested} 后，还是朝着${centre}中心。`,
    `The three ${extra} stickers face the ${centre} centre. After ${tested} they still face ${centre}. `);
  const message = !landed
    ? finding ? t('只看这个直角。哪一面上，角和两条棱各有一张贴纸？',
      'Look at the L. Which face has a sticker from the corner and from each edge?')
      : t(`${face} 面能带着直角走。选一个转法送它们回家。要是转这一面怎么都不行，就选「得先拆开」。`,
        `The L travels on ${face}. Pick a turn to bring it home. If no turn on this face can do it, choose “Release an edge”.`)
    : left !== undefined
    ? t(`${tested} 带走了角，${pieceName(pos, left, t)}留在${place(start, left, t)}。找找三块共有的颜色。`,
      `${tested} moved the corner but left the ${pieceName(pos, left, t)} at the ${place(start, left, t)}. Find the colour they share.`)
    : direct === undefined ? fixed + (right
      ? t('转别的面，要么碰不到这三块，要么会拆开一条棱。', 'Other faces either miss the L or break off an edge.')
      : t('换个方向，能改变这一点吗？', 'Would the other direction change that?'))
    : right ? t(`三块的${extra}色已经朝着同色中心。${tested} 让另外两种颜色也对上了。`,
      `The ${extra} stickers already faced their own centre. ${tested} lined up both other colours.`)
    : trial === 'release' && move === direct ? t(`刚才只试了 ${tested}，三块就都对上中心了。回到起点，试着自己选这一步。`,
      `One ${tested} just lined up all three. Go back and try that move yourself.`)
    : t(`${extra}色已经对着同色中心。还可以换个角度转 ${face} 面，让另外两色也对上。`,
      `The ${extra} stickers already match their centre. Try a different turn of ${face} to line up the other colours.`);

  return <Board pos={pos} ready={ready} player={player} state={live} pieces={ids} focused={focus} onFocus={() => focusOn(v => !v)}
    cue={finding ? 'face' : 'turn'}
    cube={<AlgPlayer ref={player} puzzle="3x3" set="" engine="sim" setup={pos.setup} alg={tested}
      orientation={pos.orientation} fillPane controlMode="none" hideResetView interactionMode="view" sceneRot={angle}
      highlightedStickers={highlight} stickeringAtStep={mask} moveDurationMs={540} waitForTurnBeforeAdvance
      playRequest={request} onReady={() => setReady(true)} onStepChange={setFrame} onPlaybackEnd={() => setPlaying(false)} />}
    footer={<span>{tested || t('拖动魔方看另一面', 'Drag to look around')}</span>}>
    <div className="xc-instruction-top">
      <span>{t('直角', 'The L')} {index + 1} / {total}</span>
      {count > 0 && <span className="xc-star"><Star size={16} fill="currentColor" />{t(`一次成功 ${count}`, `First try ${count}`)}</span>}
      <button type="button" className="xc-quiet xc-trial" onClick={close}><ArrowLeft size={16} />{t('回到课堂', 'Lessons')}</button>
    </div>
    <div className="xc-body" aria-live="polite"><h2>{title}</h2><p>{message}</p></div>
    {!landed && <div className="xc-choices xc-colour-options" role="group" aria-label={title}>
      {finding ? FACE_NAMES.filter(f => options.includes(f)).map(f => <button type="button" className="xc-move"
        key={f} aria-label={f} disabled={!ready || playing} onClick={() => f === face ? find(false) : test(FACE_NAMES.indexOf(f) * 3)}>
        <CubeColorChip colors={CUBE_COLOR_LETTER_FOR_FACE[pos.colors[f]]} title="" /><code>{f}</code>
      </button>) : [first, first + 1, first + 2].map(m => <button type="button" className="xc-move"
        key={m} disabled={!ready || playing} onClick={() => test(m)}>
        <TurnArc cell={faceTile(start, ids[0], face)!} move={m} />{MOVE_NAMES[m]}
      </button>)}
    </div>}
    <div className="xc-actions">
      {!landed ? !finding && <button type="button" className="xc-quiet" disabled={playing} onClick={() => test('release')}>
        {t('得先拆开', 'Release an edge')}
      </button> : right ? <button type="button" className="xc-primary" onClick={() => next(clean)}>
        {t('下一关', 'Next')}<ArrowRight size={17} />
      </button> : <button type="button" className="xc-primary" onClick={retry}>
        <RotateCcw size={16} />{t('退回去再试', 'Undo and retry')}
      </button>}
    </div>
  </Board>;
}
