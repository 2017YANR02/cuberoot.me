import { FACE_NAMES } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { Axis } from '@cuberoot/visualcube';
import type { CubeFace } from '@cuberoot/puzzle-render-core/support/cube-colors';
import { ArrowRight } from '@app-foundation/icons/lucide';
import { VisualCube } from '@/components/VisualCube';
import { useT } from '@/hooks/useT';
import { place } from './explain';
import { cross, diagramFacelets, faceTile, location, planRotation, tileAngle, type Position, type State } from './geometry';
import type { Plan } from './planner';

export function targets(plan: Plan) {
  return [...cross, ...plan.targets.flatMap(s => [s.edge, s.corner])];
}

/** Same physical state as the large player. Point a diagram at the useful
 * faces instead of hiding a solved cross on the far side of every picture. */
export function Diagram({ pos, state, pieces, focus, size = 74, alt = '', view, outline }: {
  pos: Position; state: State; pieces: number[]; focus: number;
  size?: number; alt?: string; view?: string; outline?: boolean;
}) {
  const here = view ?? location(state, focus);
  const yaw = (here.includes('L') ? -1 : 1) * (here.includes('B') ? 143 : 37);
  const pitch = here.includes('D') ? 36 : -29;
  const selected = outline ? FACE_NAMES.flatMap((face, i) => {
    const cell = faceTile(state, focus, face);
    return cell === undefined ? [] : [i * 9 + cell];
  }) : undefined;
  return <VisualCube local view="iso" outlinedFacelets={selected} faceletColors={diagramFacelets(pos, state, pieces)} size={size}
    viewportRotations={[[Axis.Y, yaw], [Axis.X, pitch]]} alt={alt} />;
}

/** The camera can follow a piece around the cube. These two diagrams
 * always look straight at the face that is about to turn. */
export function FacePath({ pos, face, before, goal, pieces, miss }: {
  pos: Position; face: CubeFace; before: State; goal: State; pieces: number[]; miss?: string;
}) {
  const t = useT();
  return <div className="xc-face-path">
    <span>
      <VisualCube local view="plan" size={80} faceletAlg={planRotation[face]} faceletColors={diagramFacelets(pos, before, pieces)}
        alt={place(before, pieces[0], t)} />
      {miss ?? t('起点', 'Start')}
    </span>
    <span>{t(`正对 ${face} 面`, `Face ${face}`)}<ArrowRight size={19} aria-hidden /></span>
    <span>
      <VisualCube local view="plan" size={80} faceletAlg={planRotation[face]} faceletColors={diagramFacelets(pos, goal, pieces)}
        alt={place(goal, pieces[0], t)} />
      {t('目标', 'Target')}
    </span>
  </div>;
}

/** Start at the selected sticker, not at an arbitrary 12 o'clock.
 * One quarter turn is a short arc, a half turn is a semicircle. */
export function TurnArc({ cell, move }: { cell: number; move: number }) {
  const rotation = tileAngle[cell];
  return <svg className="xc-turn-arc" viewBox="-18 -18 36 36" aria-hidden>
    <circle r="12" fill="none" stroke="currentColor" strokeWidth="1.5" opacity=".18" />
    <g transform={`rotate(${rotation}) scale(${move % 3 === 2 ? -1 : 1} 1)`}>
      <rect x="-3" y="-15" width="6" height="6" rx="1.4" fill="currentColor" />
      <path fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"
        d={move % 3 === 1 ? 'M0 -12 A12 12 0 0 1 0 12 M4 7 L0 12 L5 16' : 'M0 -12 A12 12 0 0 1 12 0 M7 -4 L12 0 L16 -5'} />
    </g>
  </svg>;
}

/** Keep the centres in the same place when comparing two routes. Maximise
 * the less visible view first, then the total number of useful stickers. */
export function sharedView(a: State, b: State, ids: number[]) {
  const views = ['UFR', 'UFL', 'UBR', 'UBL', 'DFR', 'DFL', 'DBR', 'DBL'];
  function score(view: string) {
    const count = (s: State, id: number) => location(s, id).filter(face => view.includes(face)).length;
    return ids.reduce((sum, id, i) => sum + (i ? 1 : 5) *
      (Math.min(count(a, id), count(b, id)) * 3 + count(a, id) + count(b, id)), 0);
  }
  return views.reduce((best, view) => score(view) > score(best) ? view : best);
}
