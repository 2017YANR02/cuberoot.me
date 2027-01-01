'use client';

/**
 * CuberReconPlayer — read-only NxN preview for the recon flow, driven by the
 * local cuber WebGL engine (the same one /sim uses for NxN). It's the NxN
 * counterpart to Sq1ReconPlayer, offered as an alternative to the cubing.js
 * TwistySection so recon previews can match /sim exactly. The back-view mini
 * window is on by default (the recon flow wants it); `backView={false}` drops it
 * for players too narrow to spare the corner, keeping the orientation letters.
 *
 * Thin adapter over ReconPlayerBase — see there for the shared player lifecycle.
 * Cursor sync: exposes `{ __kind: 'nxn-cuber', jumpToMoveCount(n) }` on playerRef
 * so the form's caret handler can scrub the cube as the user clicks the solution.
 */

import { useRef, type ReactNode, type RefObject } from 'react';
import type World from '@cuberoot/puzzle-render-core/engine/world';
import { applyPuzzleTransparency } from '@cuberoot/puzzle-render-core/engine/coreOpacity';
import { TwistAction } from '@cuberoot/puzzle-render-core/engine/nxn/twister';
import type NxnCube from '@cuberoot/puzzle-render-core/engine/nxn/cube';
import { mergeStickeringMaskFns, type StickeringMaskFn } from '@cuberoot/puzzle-render-core/engine/nxn/stickering';
import { resolveStageMaskFn } from '@cuberoot/puzzle-render-core/engine/nxn/vcStageMask';
import ReconPlayerBase, { type ReconPlayerAdapter, type PlaybackScene } from './recon/ReconPlayerBase';
import type { PlaybackBarLabels } from './PlaybackBar';
import { htm } from '@cuberoot/shared/alg-notation';
import { invertAlg } from '@cuberoot/shared/recon/cube3';
import { mirrorFaces } from '@cuberoot/puzzle-render-core/engine/mirror/mirrorGeometry';

/** Whitespace-tokenize an alg into individual moves (matches the form's caret
 *  move-count which splits on /\s+/). */
function tokenize(alg: string): string[] {
  return alg.trim().split(/\s+/).filter(Boolean);
}

export default function CuberReconPlayer({
  scramble, alg, order, fillPane = false, playerRef, hideControls = false, fullscreenButton,
  backView = true, backViewAnchorRef, hintFacelets, anchorAtEnd = false, mirror = false, stickering = '', stickeringOrientation = '',
  stickeringMasks, transparent = false, ariaLabel, leadingControls, trailingControls, controlLabels, stickeringOverride, segmentEnds, showSegmentCounts = true, onPlaybackStart, renderScene, sceneStart = 0, durationMs,
}: {
  scramble: string;
  alg: string;
  renderScene?: PlaybackScene;
  sceneStart?: number;
  durationMs?: number;
  segmentEnds?: readonly number[];
  showSegmentCounts?: boolean;
  onPlaybackStart?: () => void;
  /** Start from alg inverse and finish at the setup state. */
  anchorAtEnd?: boolean;
  /** NxN order (2..7). */
  order: number;
  /** Use the existing shape-shifting mirror geometry for this order. */
  mirror?: boolean;
  /** 右上角背面小窗。默认开(复盘流程要它);嵌在窄栏里的小播放器可关掉 —— 小窗按主画布
   *  边长的三成走,300px 见方的画布上它会盖掉小半个魔方。方位字母不受影响,照常画。 */
  backView?: boolean;
  /** Animate the back view to and from its playback control when provided. */
  backViewAnchorRef?: RefObject<HTMLElement | null>;
  hintFacelets?: boolean;
  fillPane?: boolean;
  /** 隐藏底部完整控制条,改用画面内居中播放/暂停浮层(嵌成绩弹窗预览时用)。 */
  hideControls?: boolean;
  /** 与 /sim 同一套阶段遮罩；空值恢复完整配色。 */
  stickering?: string;
  stickeringOrientation?: string;
  /** Several stage masks displayed as a union, e.g. every selected cross colour. */
  stickeringMasks?: readonly { name: string; orientation?: string }[];
  /** 与 /predict 相同的透明核心视图。 */
  transparent?: boolean;
  ariaLabel?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  playerRef?: RefObject<any>;
  fullscreenButton?: ReactNode;
  leadingControls?: ReactNode;
  trailingControls?: ReactNode;
  controlLabels?: Partial<PlaybackBarLabels>;
  stickeringOverride?: StickeringMaskFn | null;
}) {
  const puzzleKind = mirror ? (order === 2 ? 'mirror2' : 'mirror') : order;
  const preview = useRef<ReturnType<NxnCube['twister']['previewTurn']>>(null);
  const adapter: ReconPlayerAdapter<string> = {
    kind: 'nxn-cuber',
    backView,
    faceHints: true,
    deps: [
      order, mirror, anchorAtEnd, stickering, stickeringOrientation,
      stickeringMasks?.map(({ name, orientation }) => `${name}:${orientation ?? ''}`).join('|') ?? '',
      transparent, hintFacelets, stickeringOverride, durationMs, sceneStart,
    ],
    parseMoves: tokenize,
    setupPuzzle: (world: World) => {
      if (world.puzzleKind !== puzzleKind) world.setPuzzle(puzzleKind);
      if (world.puzzleKind === 'sq1') return;
      const descriptors = stickeringMasks?.length
        ? stickeringMasks
        : [{ name: stickering, orientation: stickeringOrientation }];
      const mask = mergeStickeringMaskFns(descriptors.map(({ name, orientation }) => (
        resolveStageMaskFn(order, name, orientation)
      )));
      const cube = world.cube as NxnCube;
      cube.instancedRenderer.setStickering(stickeringOverride === undefined ? mask : stickeringOverride);
      cube.instancedRenderer.setFaceColorOverride(mirror ? mirrorFaces() : null);
      applyPuzzleTransparency(cube, transparent);
      if (hintFacelets !== undefined) cube.instancedRenderer.hint = !transparent && hintFacelets;
      world.dirty = true;
    },
    cleanupPuzzle: (world) => {
      preview.current?.release();
      preview.current = null;
      (world.cube as NxnCube).instancedRenderer?.setFaceColorOverride(null);
      applyPuzzleTransparency(world.cube, false);
    },
    applyPrefix: (world, sc, moves, n) => {
      if (world.puzzleKind === 'sq1') return;
      const cube = world.cube as NxnCube;
      preview.current?.release();
      preview.current = null;
      const target = Math.min(moves.length, Math.max(sceneStart, durationMs ? n : Math.ceil(n)));
      const prefix = moves.slice(0, target).join(' ');
      const base = anchorAtEnd
        ? `${sc} ${invertAlg(moves.join(' '))}`.trim()
        : sc;
      cube.twister.setup(`${base} ${prefix}`.trim());
      if (!Number.isInteger(target)) {
        const i = Math.floor(target);
        preview.current = cube.twister.previewTurn(new TwistAction(moves[i]));
        preview.current?.seek(target - i);
      }
      world.dirty = true;
      return target;
    },
    pushMove: (world, move) => {
      if (world.puzzleKind === 'sq1') return false;
      (world.cube as NxnCube).twister.push(move);
      return true;
    },
  };

  return (
    <ReconPlayerBase
      scramble={scramble}
      alg={alg}
      segmentEnds={segmentEnds}
      segmentCounts={showSegmentCounts ? segmentEnds?.map((end, index) =>
        htm(tokenize(alg).slice(segmentEnds[index - 1] ?? 0, end).join(' '))) : undefined}
      adapter={adapter}
      renderScene={renderScene}
      sceneStart={sceneStart}
      durationMs={durationMs}
      backViewAnchorRef={backViewAnchorRef}
      fillPane={fillPane}
      hideControls={hideControls}
      playerRef={playerRef}
      fullscreenButton={fullscreenButton}
      ariaLabel={ariaLabel}
      leadingControls={leadingControls}
      trailingControls={trailingControls}
      controlLabels={controlLabels}
      onPlaybackStart={onPlaybackStart}
    />
  );
}
