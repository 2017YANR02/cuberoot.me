'use client';

import { useEffect, useId, useLayoutEffect, useMemo, useRef, type ReactNode, type RefObject } from 'react';
import { Compass, Crosshair, Eye, RotateCcw } from '@app-foundation/icons/lucide';
import { ResizeDivider } from '@app-foundation/navigation-ui/resize-divider';
import '@app-foundation/navigation-ui/resize-divider.css';
import { engineHomeSid } from '@cuberoot/puzzle-render-core/engine/nxn/netIndex';
import { FM_REGULAR, FM_IGNORED } from '@cuberoot/puzzle-render-core/engine/nxn/stickering';
import { CUBE_COLOR_LETTER_FOR_FACE } from '@cuberoot/puzzle-render-core/support/cube-colors';
import type { AlgPlayerHandle } from '@/components/AlgPlayer';
import CubeColorChip from '@/components/CubeColorChip/CubeColorChip';
import { VisualCube } from '@/components/VisualCube';
import { Tooltip } from '@/components/Tooltip';
import { useT } from '@/hooks/useT';
import { colorName } from './explain';
import { targets } from './Diagram';
import { FaceLetters, LetterToggle } from './FaceLetters';
import { allPieces, diagramFacelets, location, stickers, type Position, type State } from './geometry';
import type { Plan } from './planner';

export function useMask(plan: Plan, focused: boolean) {
  const ids = useMemo(() => targets(plan), [plan]);
  return usePieceMask(ids, focused);
}

export function usePieceMask(ids: number[], focused: boolean) {
  return useMemo(() => {
    const tracked = new Set(ids.flatMap(stickers));
    const mask = (initial: number, face: number) => {
      const sid = engineHomeSid(initial, face, 3);
      return !focused || sid.endsWith('4') || tracked.has(sid) ? FM_REGULAR : FM_IGNORED;
    };
    return () => mask;
  }, [ids, focused]);
}

export function pieceView(state: State, piece: number) {
  const here = location(state, piece);
  const yaw = here.includes('L') ? 1 : -1;
  const pitch = here.includes('D') ? -1 : 1;
  return { x: pitch * 0.55, y: yaw * (here.includes('B') ? Math.PI - 0.7 : 0.7), z: 0 };
}

export function lookAt(player: AlgPlayerHandle | null, state: State, piece: number) {
  player?.setSceneRotation?.(pieceView(state, piece));
}

export function MovePad({ ready, turn }: { ready: boolean; turn: (move: string) => void }) {
  return <div className="xc-keypad">
    {['', "'", '2'].flatMap(suffix => ['U', 'R', 'F', 'D', 'L', 'B'].map(face => {
      const move = face + suffix;
      return <button type="button" key={move} className="xc-move" disabled={!ready} onClick={() => turn(move)}>{move}</button>;
    }))}
  </div>;
}

/** Stay put while the layer turns. If the piece has disappeared behind
 * the cube, orbit to its landing after the last turn has settled. */
export function useRevealLanding(player: RefObject<AlgPlayerHandle | null>, state: State, piece?: number, allSides = false) {
  useEffect(() => {
    if (piece === undefined) return;
    const target = pieceView(state, piece);
    const ids = stickers(piece);
    let raf = 0;
    const stop = () => cancelAnimationFrame(raf);
    const settled = () => {
      const handle = player.current;
      if (!handle) return;
      if (handle.isUserMovePending?.(false)) { raf = requestAnimationFrame(settled); return; }
      // One sticker is enough to follow a moving piece. To verify a new
      // pair, show the corner from a side that reveals both matching faces.
      if (allSides ? ids.every(id => handle.getStickerAnchor?.([id])) : handle.getStickerAnchor?.(ids)) return;
      const start = handle.getSceneRotation?.();
      if (!start || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        handle.setSceneRotation?.(target);
        return;
      }
      const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
      const begin = performance.now();
      const orbit = (now: number) => {
        const p = Math.max(0, Math.min(1, (now - begin) / 420));
        const ease = p * p * (3 - 2 * p);
        player.current?.setSceneRotation?.({
          x: start.x + wrap(target.x - start.x) * ease,
          y: start.y + wrap(target.y - start.y) * ease,
          z: start.z + wrap(-start.z) * ease,
        });
        if (p < 1) raf = requestAnimationFrame(orbit);
      };
      raf = requestAnimationFrame(orbit);
    };
    raf = requestAnimationFrame(settled);
    window.addEventListener('pointerdown', stop, { once: true, capture: true });
    return () => { stop(); window.removeEventListener('pointerdown', stop, true); };
  }, [player, state, piece, allSides]);
}

type Surface = {
  state: State;
  plan?: Plan;
  pieces?: number[];
  player: RefObject<AlgPlayerHandle | null>;
  cube: ReactNode;
  ready?: boolean;
  focused?: boolean;
  diagram?: boolean;
  onFocus?: () => void;
  footer?: ReactNode;
};

export function Board({ pos, children, cue, other, ...first }: Surface & {
  pos: Position;
  children?: ReactNode;
  other?: Surface;
  /** A deliberate change of task, never a playback frame. */
  cue?: string | number;
}) {
  const t = useT();
  const workspace = useRef<HTMLDivElement>(null);
  const surfaceId = useId();
  const surface = useRef<HTMLDivElement>(null);
  const previous = useRef(cue);
  useLayoutEffect(() => {
    // A small screen can be scrolled to the controls below the player.
    // Bring the puzzle back into view when opening a new exercise there.
    const changed = previous.current !== cue;
    previous.current = cue;
    const board = workspace.current;
    if (!board) return;
    const rect = board.getBoundingClientRect();
    if (rect.top < -48) {
      board.scrollIntoView({ block: 'start', behavior: 'instant' });
    } else if (changed && rect.top > 0 && rect.bottom > window.innerHeight) {
      // A hint may add a diagram below the fold. Keep the cube visible
      // and scroll just far enough to leave the answer buttons in reach.
      board.scrollIntoView({ block: rect.height > window.innerHeight ? 'start' : 'nearest', behavior: 'instant' });
    }
  }, [cue]);
  return <div className="xc-workspace" ref={workspace}>
    <CubeSurface {...first} pos={pos} surfaceId={surfaceId} surface={surface} />
    <ResizeDivider className="xc-resize" label={other ? t('调整两个魔方的宽度', 'Resize the two cubes') : t('调整魔方和讲解的宽度', 'Resize cube and instructions')} aria-controls={surfaceId}
      getSize={() => surface.current?.getBoundingClientRect().width ?? 0}
      onResize={(_, requested) => {
        if (!workspace.current || !surface.current) return;
        const { style } = workspace.current;
        style.setProperty('--xc-width', `${Math.round(requested)}px`);
        const applied = Math.round(surface.current.getBoundingClientRect().width);
        style.setProperty('--xc-width', `${applied}px`);
        return applied;
      }} />
    {other ? <CubeSurface {...other} pos={pos} /> : <section className="xc-instruction" aria-label={t('本题讲解', 'Lesson instructions')}>
      {children}
    </section>}
  </div>;
}

function CubeSurface({ pos, player, cube, ready = true, focused, onFocus, diagram, footer, state, plan, pieces, surfaceId, surface }: Surface & {
  pos: Position; surfaceId?: string; surface?: RefObject<HTMLDivElement | null>;
}) {
  const t = useT();
  const bottom = colorName(pos, 'D', t);
  const front = colorName(pos, 'F', t);
  const faceFront = t(`看正面，${bottom}底${front}前`, `View the front, ${bottom} down and ${front} in front`);
  const underside = diagramFacelets(pos, state, pieces ?? (plan ? targets(plan) : allPieces));
  function turnOver() {
    const angle = player.current?.getSceneRotation?.();
    if (angle && angle.x < -0.78) void player.current?.resetView?.(210);
    else player.current?.setSceneRotation?.({ x: -1.02, y: -0.38, z: 0 });
  }
  return <div className="xc-visual" id={surfaceId} ref={surface}>
      <div className="xc-viewtools">
        <Tooltip content={faceFront}>{tip =>
          <button type="button" className="xc-orientation" {...tip} aria-label={faceFront}
            onClick={() => player.current?.setSceneRotation?.({ x: 0.45, y: -0.42, z: 0 })}>
            <CubeColorChip colors={pos.bottom} title="" />
            <span>{t(`${bottom}底`, `${bottom} down`)}</span><span className="xc-compact-face">{t(`${bottom}底`, `D ${bottom}`)}</span>
            <CubeColorChip colors={CUBE_COLOR_LETTER_FOR_FACE[pos.colors.F]} title="" />
            <span>{t(`${front}前`, `${front} front`)}</span><span className="xc-compact-face">{t(`${front}前`, `F ${front}`)}</span>
            <Compass size={15} aria-hidden />
          </button>}
        </Tooltip>
        {diagram ? <span className="xc-small">{t('图解', 'Diagram')}</span> : <LetterToggle />}
        {onFocus && <Tooltip content={focused ? t('显示所有块', 'Show all pieces') : t('只看目标块', 'Focus on the target pieces')}>{tip =>
          <button type="button" className="xc-icon" {...tip} aria-pressed={focused} aria-label={t('只看目标块', 'Focus on the target pieces')} onClick={onFocus}>
            {focused ? <Crosshair size={19} /> : <Eye size={20} />}
          </button>}</Tooltip>}
        <Tooltip content={t('恢复视角', 'Reset view')}>{tip =>
          <button type="button" className="xc-icon" {...tip} aria-label={t('恢复视角', 'Reset view')} onClick={() => void player.current?.resetView?.(220)}>
            <RotateCcw size={18} />
          </button>}</Tooltip>
      </div>
      <div className="xc-cube" aria-busy={!ready} aria-label={t('三阶魔方，拖动可改变视角', '3×3 cube. Drag to change the view.')} role="group">
        {cube}
        {!ready && <div className="xc-preview"><VisualCube local view="iso" size={248} faceletColors={underside} alt="" /></div>}
        {ready && !diagram && <FaceLetters player={player} pos={pos} />}
      </div>
      <Tooltip content={t('切换底面视角', 'Toggle bottom view')}>{tip =>
        <button type="button" {...tip} className="xc-bottom" onClick={turnOver} aria-label={t('查看底面', 'View bottom')}>
          <VisualCube local view="plan" size={62} faceletColors={underside} faceletAlg="x2" alt="" />
          {t('底面', 'Bottom')}
        </button>}
      </Tooltip>
      <div className="xc-foot">{footer}</div>
  </div>;
}
