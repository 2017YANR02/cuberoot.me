'use client';

/**
 * ReconEnginePlayer — the shared engine-dispatch for recon 3D previews. Given an
 * event + scramble + solution, it renders the right player, all on the in-house
 * "cuber" WebGL engine (the /sim look) except where a puzzle has no cuber recon
 * player yet:
 *   - sq1       → Sq1ReconPlayer
 *   - NxN/mirror → CuberReconPlayer (mirror uses shape-shifting geometry)
 *   - gear      → TweenReconPlayer(gear)
 *   - skewb     → TweenReconPlayer(skewb)     — WCA R/U/L/B notation, engine-verified vs cubing.js
 *   - pyraminx  → TweenReconPlayer(pyraminx)  — WCA U/L/R/B + tips
 *   - fto       → FtoReconPlayer              — shared EIF notation bridge
 *   - else      → cubing.js TwistySection     — megaminx (needs a notation converter) + clock
 * NxN / skewb / pyra solutions run through cleanForPlayer; sq1 keeps its raw tokens.
 *
 * cubing.js (TwistySection) is now only the fallback for megaminx and clock; migrating
 * megaminx onto the cuber engine needs a WCA(R++/D--)→MegaMove converter (its scramble
 * and solution notation don't match the engine parser), tracked as a follow-up.
 *
 * Both recon dispatchers wrap this and differ ONLY in state ownership + framing:
 *   - ReconPlayerPane   (submit / alt-solution forms) — debounces scramble/solution,
 *     forces the back-view mini window.
 *   - ReconPlayerCanvas (detail page / AttemptPopover) — takes pre-resolved values,
 *     supports the in-frame play/pause overlay (hideControls).
 * The selection switch itself lives here so it isn't copy-pasted between them.
 */

import { type ReactNode, type RefObject } from 'react';
import { getPuzzleId } from '@/lib/recon-utils';
import { cleanForPlayer, reconPlaybackSegments } from '@/lib/recon-alg-utils';
import { cleanFtoReconAlgForPlayer, cleanReconAlgText, parseClockAlgorithm } from '@cuberoot/shared/recon-completion';
import { parseSkewbMoves } from '@/app/[lang]/sim/engine/skewb/skewbState';
import { parseGearMoves } from '@/app/[lang]/sim/engine/gear/gearState';
import { parsePyraMoves } from '@/app/[lang]/sim/engine/pyra/pyraState';
import TwistySection from '@/components/TwistySection';
import Sq1ReconPlayer from '@/components/Sq1ReconPlayer';
import CuberReconPlayer from '@/components/CuberReconPlayer';
import TweenReconPlayer from './TweenReconPlayer';
import FtoReconPlayer from './FtoReconPlayer';
import './recon-engine-player.css';

/** 2..7-order NxN cube ids (2x2x2 .. 7x7x7). */
const NXN_RE = /^[2-7]x[2-7]x[2-7]$/;

export default function ReconEnginePlayer({
  solveSeconds, event, scramble, solution, anchorAtEnd = false, playerRef, fillPane = false, backView, hideControls = false, fullscreenButton, showScrambleNet = true, showSegmentCounts,
}: {
  solveSeconds?: number | null;
  event: string;
  showScrambleNet?: boolean;
  showSegmentCounts?: boolean;
  scramble: string;
  /** Solution to play. sq1 gets it raw; NxN / skewb / pyra go through cleanForPlayer. */
  solution: string;
  /** Treat setup as the solved endpoint, so playback starts from solution inverse. */
  anchorAtEnd?: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  playerRef?: RefObject<any>;
  fillPane?: boolean;
  /** Force the back-view mini window on the sq1 / cubing.js players.
   *  undefined = leave each player's own default (CuberReconPlayer starts collapsed;
   *  skewb / pyra omit it — ReconPlayerBase's face-hint letters are NxN-shaped). */
  backView?: boolean;
  hideControls?: boolean;
  /** 全屏/退出全屏按钮(调用方持有 fullscreen 状态)。cuber 引擎拼图渲在 <PlaybackBar>
   *  按钮排最左;cubing.js 回退(megaminx/clock,原生控制条无法挂自定义按钮)浮层
   *  叠在画布左上角。 */
  fullscreenButton?: ReactNode;
}) {
  const puzzleId = getPuzzleId(event);

  if (puzzleId === 'square1') {
    return (
      <Sq1ReconPlayer
        scramble={scramble}
        alg={solution}
        anchorAtEnd={anchorAtEnd}
        playerRef={playerRef}
        fillPane={fillPane}
        backView={backView}
        hideControls={hideControls}
        fullscreenButton={fullscreenButton}
      />
    );
  }
  if (puzzleId === 'fto') {
    return (
      <FtoReconPlayer
        scramble={scramble}
        alg={cleanFtoReconAlgForPlayer(solution)}
        anchorAtEnd={anchorAtEnd}
        playerRef={playerRef}
        fillPane={fillPane}
        hideControls={hideControls}
        fullscreenButton={fullscreenButton}
      />
    );
  }
  if (NXN_RE.test(puzzleId) || puzzleId === 'mirror' || puzzleId === 'mirror2') {
    return (
      <CuberReconPlayer showPlaybackOptions solveSeconds={solveSeconds}
        backView={backView}
        showScrambleNet={showScrambleNet}
        reconText={solution}
        segmentEnds={reconPlaybackSegments(solution)}
        showSegmentCounts={showSegmentCounts}
        scramble={scramble}
        alg={cleanForPlayer(solution)}
        anchorAtEnd={anchorAtEnd}
        order={puzzleId === 'mirror' ? 3 : puzzleId === 'mirror2' ? 2 : parseInt(puzzleId, 10)}
        mirror={puzzleId === 'mirror' || puzzleId === 'mirror2'}
        playerRef={playerRef}
        fillPane={fillPane}
        hideControls={hideControls}
        fullscreenButton={fullscreenButton}
      />
    );
  }
  if (puzzleId === 'gear') {
    return (
      <TweenReconPlayer
        key="gear"
        puzzleKind="gear"
        kind="gear"
        parseMoves={parseGearMoves}
        scramble={scramble}
        alg={cleanForPlayer(solution)}
        anchorAtEnd={anchorAtEnd}
        playerRef={playerRef}
        fillPane={fillPane}
        hideControls={hideControls}
        fullscreenButton={fullscreenButton}
      />
    );
  }
  if (puzzleId === 'skewb') {
    return (
      <TweenReconPlayer
        key="skewb"
        puzzleKind="skewb"
        kind="skewb"
        parseMoves={parseSkewbMoves}
        scramble={cleanFtoReconAlgForPlayer(scramble)}
        alg={cleanFtoReconAlgForPlayer(solution)}
        anchorAtEnd={anchorAtEnd}
        playerRef={playerRef}
        fillPane={fillPane}
        hideControls={hideControls}
        fullscreenButton={fullscreenButton}
      />
    );
  }
  if (puzzleId === 'pyraminx') {
    return (
      <TweenReconPlayer
        key="pyraminx"
        puzzleKind="pyraminx"
        kind="pyra"
        parseMoves={parsePyraMoves}
        scramble={cleanFtoReconAlgForPlayer(scramble)}
        alg={cleanFtoReconAlgForPlayer(solution)}
        anchorAtEnd={anchorAtEnd}
        playerRef={playerRef}
        fillPane={fillPane}
        hideControls={hideControls}
        fullscreenButton={fullscreenButton}
      />
    );
  }
  return (
    <div className="recon-engine-fallback">
      <TwistySection
        puzzle={puzzleId}
        scramble={puzzleId === 'clock' ? parseClockAlgorithm(scramble).alg : scramble}
        alg={puzzleId === 'clock' ? parseClockAlgorithm(solution).alg : puzzleId === 'megaminx'
          ? cleanReconAlgText(solution)
          : cleanForPlayer(solution)}
        playerRef={playerRef}
        onPlayerChange={puzzleId === 'clock' ? player => {
          if (player) Object.assign(player, { __kind: 'clock' });
        } : undefined}
        fillPane={fillPane}
        backView={backView}
        hideControls={hideControls}
        playbackMode={anchorAtEnd ? 'algorithm' : 'moves'}
      />
      {/* cubing.js's native bottom-row control panel has no slot for extra buttons
          (unlike the shared <PlaybackBar> the other puzzles use), so the fullscreen
          toggle floats over the canvas here instead. */}
      {!hideControls && fullscreenButton && (
        <div className="recon-engine-fallback-fs">{fullscreenButton}</div>
      )}
    </div>
  );
}
