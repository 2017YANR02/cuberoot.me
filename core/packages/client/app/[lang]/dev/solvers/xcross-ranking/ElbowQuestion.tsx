'use client';

import { useState } from 'react';
import { ArrowRight, Check } from '@app-foundation/icons/lucide';
import { FACE_NAMES, formatMoves, MOVE_NAMES } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { CUBE_COLOR_LETTER_FOR_FACE, type CubeFace } from '@cuberoot/puzzle-render-core/support/cube-colors';
import CubeColorChip from '@/components/CubeColorChip/CubeColorChip';
import { useT } from '@/hooks/useT';
import { Diagram, sharedView } from './Diagram';
import { colorName, pieceColors, pieceName, place } from './explain';
import { faces, location, type Position } from './geometry';
import type { ElbowLesson } from './elbow';

export function ElbowQuestion({ pos, study, locate, reveal, close }: {
  pos: Position; study: ElbowLesson; locate: (id: number) => void; reveal: () => void; close: () => void;
}) {
  const t = useT();
  const [phase, setPhase] = useState<'colour' | 'face' | 'reason'>('colour');
  const [miss, setMiss] = useState<CubeFace>();
  const [expanded, expand] = useState(false);
  const { elbow, comparison } = study;
  const { ids, colour, face, options, start, direct, solved } = elbow;
  const first = phase === 'colour', done = phase === 'reason';
  const name = colorName(pos, colour, t);
  const answer = first ? colour : face;
  const colors = faces(ids[0]);
  const choices = FACE_NAMES.filter(f => (first ? colors : options).includes(f));
  const left = miss && ids.find(id => !(first ? faces(id) : location(start, id)).includes(miss));
  const question = first ? t('三块都有哪种颜色？', 'Which colour is on all three?')
    : done ? t(`只有 ${face} 面能带走三块`, `Only ${face} carries all three`)
    : t(`三张${name}色贴纸朝哪面？`, `Which face has all three ${name} stickers?`);
  const why = solved ? t('三块都到家了。接下来尽量避开角所在的三个面。', 'All three are home. Try to avoid all three faces of this corner.')
    : direct === undefined ? t(`可是${name}色没有朝着同色中心。只转 ${face} 改不了朝向，想回家就得先让一条棱松开。`,
      `The ${name} stickers face the wrong centre. Turning ${face} cannot change that. Release one edge to get home.`)
    : t(`${name}色对着同色中心。只转 ${face} 面，就能把三块一起送回家。`,
      `The ${name} stickers face their centre. One turn of ${face} can take all three home.`);
  function choose(f: CubeFace) {
    if (f !== answer) { setMiss(f); return; }
    setMiss(undefined);
    if (first) reveal();
    setPhase(first ? 'face' : 'reason');
  }
  return <div className="xc-body xc-discover xc-elbow" aria-live="polite">
    <div className="xc-link-pieces">{ids.map(id => <button key={id} type="button" className="xc-quiet"
      aria-label={pieceName(pos, id, t)} onClick={() => locate(id)}>
      <CubeColorChip colors={pieceColors(pos, id)} title="" />{pieceName(pos, id, t)}
    </button>)}</div>
    <h2>{done && <Check size={24} />}{question}</h2>
    <p>{done ? why : first
      ? t('角接住了两条棱，三块连成一个直角。找找看，哪种颜色出现了三次？',
        'One corner and two edges make an L. Find the colour that appears three times.')
      : t(`想带着直角一起走，先找出三块都在的那一层。看描边的${name}色贴纸。`,
        `To move the whole L, look for the layer holding all three. Follow the outlined ${name} stickers.`)}</p>
    {!done && <div className="xc-choices xc-colour-options" role="group" aria-label={question}>
      {choices.map(f => <button type="button" key={f} className="xc-move" onClick={() => choose(f)}
        aria-label={first ? colorName(pos, f, t) : f} aria-pressed={miss === f}>
        {first && <CubeColorChip colors={CUBE_COLOR_LETTER_FOR_FACE[pos.colors[f]]} title="" />}
        {first ? colorName(pos, f, t) : <code>{f}</code>}
      </button>)}
    </div>}
    {miss && left !== undefined && <p className="xc-notice">{first
      ? t(`${pieceName(pos, left, t)}上没有${colorName(pos, miss, t)}色。再比较两条棱。`,
        `The ${pieceName(pos, left, t)} has no ${colorName(pos, miss, t)}. Compare the two edges again.`)
      : t(`转 ${miss}，${pieceName(pos, left, t)}会留在原地。找三块都能动的那一面。`,
        `Turning ${miss} leaves the ${pieceName(pos, left, t)} behind. Find a face that moves all three.`)}</p>}
    {done && !expanded && <p className="xc-small">{t('转角上的另外两面，各会留下一条棱。剩下三个面碰不到这个直角。',
      'Each of the other two corner faces breaks off one edge. The remaining three faces miss the L entirely.')}</p>}
    {done && comparison && expanded && <Compare pos={pos} study={study} proof={comparison} />}
    <div className="xc-actions">
      {done && comparison && !expanded && <button type="button" className="xc-primary" onClick={() => expand(true)}>
        {t(`直接转 ${MOVE_NAMES[direct!]} 会错过什么？`, `What would ${MOVE_NAMES[direct!]} miss?`)}
      </button>}
      <button type="button" className={done && (!comparison || expanded) ? 'xc-primary' : 'xc-quiet'} onClick={close}>
        {done ? t('接着练', 'Continue') : t('跳过', 'Skip')}<ArrowRight size={16} />
      </button>
    </div>
  </div>;
}

function Compare({ pos, study, proof }: {
  pos: Position; study: ElbowLesson; proof: NonNullable<ElbowLesson['comparison']>;
}) {
  const t = useT();
  const { extra, right, plain, after, miss } = proof;
  const ids = [...study.elbow.ids, extra], view = sharedView(miss, after, [extra, ...study.elbow.ids]);
  const name = pieceName(pos, extra, t);
  const split = right.length === 3 && right[0] === right[2] && plain.length === 2;
  return <>
    <div className="xc-contrast" role="group" aria-label={name}>
      {[miss, after].map((s, i) => <div key={i}>
        <Diagram pos={pos} state={s} pieces={ids} view={view} focus={extra} size={86} outline alt={name + ' ' + place(s, extra, t)} />
        <span><code>{formatMoves(i ? right : plain)}</code>{place(s, extra, t)}</span>
      </div>)}
    </div>
    <p className="xc-small">{split
      ? t(`两边直角都到家了。把 ${MOVE_NAMES[plain[0]]} 拆开，中间插一个 ${MOVE_NAMES[right[1]]}，${name}也能回家。`,
        `Both solve the L. Split ${MOVE_NAMES[plain[0]]} and insert ${MOVE_NAMES[right[1]]} to bring the ${name} home too.`)
      : t(`两边都能送回直角。晚一点再对齐，${name}也能回家。`,
        `Both bring the L home. Wait to line it up and the ${name} can go home too.`)}</p>
  </>;
}
