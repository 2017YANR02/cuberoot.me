'use client';

import { MOVE_NAMES } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { CUBE_COLOR_LETTER_FOR_FACE } from '@cuberoot/puzzle-render-core/support/cube-colors';
import CubeColorChip from '@/components/CubeColorChip/CubeColorChip';
import { useT } from '@/hooks/useT';
import { colorName, pieceColors, pieceName } from './explain';
import { TurnArc } from './Diagram';
import { faces, faceTile, type Position } from './geometry';
import { waitingSide, type SpacingPuzzle } from './spacing';

/** Name the waiting spot, not the piece that belongs there. A wrong
 * answer has its own correct waiting spot on this very same cube. */
export function SpacingQuestion({ pos, puzzle, pick, picked }: {
  pos: Position; puzzle: SpacingPuzzle; picked?: number; pick: (id: number) => void;
}) {
  const t = useT();
  const { id, bottom, waiting, options } = puzzle;
  const turn = MOVE_NAMES[bottom], n = waiting.length;
  const side = (edge: number) => colorName(pos, waitingSide(edge, bottom), t);
  const where = side(id);
  const target = colorName(pos, faces(id)[1], t);
  const label = t('哪条棱能跟上？', 'Which edge can join in?');
  return <>
    <h2>{picked === id ? t(`一次对齐 ${n + 1} 条`, `Line up ${n + 1} at once`) : label}</h2>
    <p>{picked === id
      ? t(`${turn} 会把${where}中心下方的棱送到${target}中心下面。先把${pieceName(pos, id, t)}放到${where}中心下方，${colorName(pos, 'D', t)}色朝下。`,
        `${turn} takes an edge from under ${where} to under ${target}. Put the ${pieceName(pos, id, t)} under ${where} first, with ${colorName(pos, 'D', t)} facing down.`)
      : t(`现在转 ${turn} 能送回 ${n} 条。先等一下。哪条棱放在${where}中心下面，也能跟着 ${turn} 回家？`,
        `${turn} can bring ${n} ${n === 1 ? 'edge' : 'edges'} home. Wait a moment. Which edge could you put below ${where} to go home on the same ${turn}?`)}</p>
    {picked !== id && <div className="xc-spacing">
      <div className="xc-bottom-compass" role="img" aria-label={t(`正对底面，从${where}中心下方转 ${turn}`,
        `Look at the bottom. Follow ${turn} from below the ${where} centre.`)}>
        {(['F', 'R', 'B', 'L'] as const).map(f => <CubeColorChip key={f}
          colors={CUBE_COLOR_LETTER_FOR_FACE[pos.colors[f]]} title={colorName(pos, f, t)} />)}
        <TurnArc cell={faceTile(puzzle.after, id, 'D')!} move={bottom} />
        <code>{turn}</code>
      </div>
      <div className="xc-corners" role="group" aria-label={label}>
        {options.map(e => <button key={e} type="button" className="xc-quiet" aria-pressed={picked === e}
          aria-label={pieceName(pos, e, t)} onClick={() => pick(e)}>
          <CubeColorChip colors={pieceColors(pos, e)} title="" />
        </button>)}
      </div>
    </div>}
    {picked !== undefined && picked !== id && <p className="xc-notice">
      {t(`${pieceName(pos, picked, t)}得在${side(picked)}中心下面等。想象一下，${where}中心下面的格子会去哪边？`,
        `The ${pieceName(pos, picked, t)} would wait under ${side(picked)}. Where will the spot under ${where} go?`)}
    </p>}
  </>;
}
