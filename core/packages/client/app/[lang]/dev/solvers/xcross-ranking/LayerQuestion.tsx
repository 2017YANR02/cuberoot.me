'use client';

import CubeColorChip from '@/components/CubeColorChip/CubeColorChip';
import { VisualCube } from '@/components/VisualCube';
import { useT } from '@/hooks/useT';
import { pieceColors, pieceName, place } from './explain';
import { diagramFacelets, planRotation, type Position } from './geometry';
import type { layerPuzzle } from './oneTurn';

type Question = NonNullable<ReturnType<typeof layerPuzzle>>;
export type LayerAnswer = Question['answer'];

/** A head-on view is enough to predict the result. The two pieces need
 * not be visible together from the learner's current viewing angle. */
export function LayerQuestion({ pos, puzzle, pick, picked }: {
  pos: Position; puzzle: Question; pick: (value: LayerAnswer) => void; picked?: LayerAnswer;
}) {
  const t = useT();
  const { first, second, face, edge, corner, start, across, answer } = puzzle;
  const label = t(`直接转 ${face}，会带走谁？`, `Who moves if you turn ${face} now?`);
  const name = (id: number) => pieceName(pos, id, t);
  const missing = picked === 'both' ? first : picked === 'corner' ? edge : corner;
  return <>
    <h2>{label}</h2>
    <p>{t(`想把${name(second)}送到${place(across, second, t)}。先看这两块。`,
      `We want the ${name(second)} at the ${place(across, second, t)}. Check these two pieces.`)}</p>
    <div className="xc-layer">
      <VisualCube local view="plan" size={86} faceletAlg={planRotation[face]}
        faceletColors={diagramFacelets(pos, start, [corner, edge])} alt={t(`正对 ${face} 面`, `Facing ${face}`)} />
      <div>{[corner, edge].map(id => <div key={id}>
        <CubeColorChip colors={pieceColors(pos, id)} title="" />{name(id)}
      </div>)}</div>
    </div>
    <div className="xc-choices" role="group" aria-label={label}>
      {(['corner', 'edge', 'both'] as const).map(option => <button type="button" key={option}
        className="xc-move" aria-pressed={picked === option} onClick={() => pick(option)}>
        {option === 'corner' ? t('只带角', 'Corner') : option === 'edge' ? t('只带棱', 'Edge') : t('两块一起', 'Both')}
      </button>)}
    </div>
    {picked && picked !== answer && <p className="xc-notice">{picked === 'both'
      ? t(`${name(first)}在${place(start, first, t)}，它没有一张贴纸朝 ${face}。再看看另一块。`,
        `The ${name(first)} at the ${place(start, first, t)} has no sticker on ${face}. Check its partner.`)
      : t(`${name(missing)}在${place(start, missing, t)}，它有一张贴纸朝 ${face}。再数数图里的角和棱。`,
        `The ${name(missing)} at the ${place(start, missing, t)} has a sticker on ${face}. Count the corners and edges in the diagram.`)}</p>}
  </>;
}
