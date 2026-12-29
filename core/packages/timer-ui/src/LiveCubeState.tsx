'use client';

/**
 * LiveCubeState — the on-screen mirror of the user's smart cube.
 *
 * Renders the state the cube ITSELF reports, one of four ways:
 *
 *   mode 'net' (default) — the unfolded WCA net. Exact for any state the cube
 *     can be in, and the one you can check face-by-face against your hands.
 *   mode '2d'            — the isometric still: three faces visible, three not.
 *   mode '3d' / 'twizzle' — a live 3D cube that turns as you turn (SimCubeView
 *     or the cubing.js renderer used by Twizzle),
 *     posed by the cube's gyroscope when there is one. 3x3 only, and only
 *     while the state is expressible as an alg (see `moves` below).
 *   mode 'q2look'        — compact U + F + R projection for last-layer looks.
 *
 * A gyro is NOT required for 3D, and used to be. The two are separate things:
 * the gyro says which way the cube is POINTING, the move log says what STATE it
 * is in, and only the second one is a claim about the cube. Without a pose the
 * view sits in the engine's own iso angle and does not pretend to follow the
 * hands — but it still plays each turn, which is the whole reason to be in 3D
 * while timing and something a flat net cannot do at all.
 *
 * Phones get 3D too. They used to fall back to the net on the theory that a
 * WebGL context alongside a running timer would cost the phone GPU too much;
 * the cube is a 200px box drawn only on frames where something actually moved,
 * and current phones are not troubled by that. The one fallback that stays is
 * contract, not taste: no 3D while the state is not reachable from solved,
 * because that would be a cube drawing a position nobody verified. `anchor.ts`
 * is what keeps that case rare — it derives the missing opening from the
 * cube's own facelets, so even a cube connected mid-scramble gets 3D.
 *
 * SIZE IS THE HOST'S. Every branch fills its container rather than carrying a
 * px number, because this now lives in the timing surface's centre slot — the
 * same box the scramble preview uses, sized by the `--cube-h` token. Two views
 * that swap in one box MUST agree on height or the content below them jumps
 * every time a cube connects. Giving the box one owner is how that is
 * guaranteed; see `.timer-live-cube` in timer.css for the rules this expects.
 *
 * HISTORY — what this component used to do, and why it was wrong: it rendered
 * `scramble + movesSinceTheScrambleChanged`. That is not the cube's state. With
 * a solved cube and no turns it drew the SCRAMBLED cube; once the user actually
 * applied the scramble it drew the scramble twice over. The badge above it read
 * the real tracked facelets, so the two disagreed on screen. Drive this from
 * facelets, never from an alg you reconstructed.
 *
 * The React lazy boundary lives HERE rather than in a host on purpose:
 * three.js + the /sim engine is a heavy chunk, and this is the single place
 * that knows whether it is actually going to be needed. Callers just pass props.
 */

import { lazy, Suspense, useEffect, useMemo, useRef, useState, type JSX } from 'react';

import { useCubeTurnSound } from './useCubeTurnSound';
import { Spinner } from './Spinner';
import './live-cube.css';
import { readDevQuatSource } from './dev-quat-source';
import { FaceletsCube } from './FaceletsCube';
import type { LiveSmartCubeDisplaySource } from '@cuberoot/shared/smart-cube/anchor';
import type { LiveCubeFinish } from '@cuberoot/shared/timer';
import { normalizeWcaScramble } from '@cuberoot/shared/normalize-wca-scramble';
import { invertAlg } from '@cuberoot/shared/alg-transform';
import { timerHalfTurns } from '@cuberoot/shared/alg-notation';
import type { Masking } from '@cuberoot/visualcube';
import { liveCubeFacelets } from './live-cube-mask';
export { liveCubeFacelets } from './live-cube-mask';
export { trainingCubeMask } from '@cuberoot/puzzle-render-core/alg-thumb-plan';
import { CUBE_FILL } from '@cuberoot/puzzle-render-core/support/cube-colors';
import { FM_IGNORED, FM_REGULAR } from '@cuberoot/puzzle-render-core/support/sticker-mask';
import { renderCubeNetSvg } from '@cuberoot/puzzle-render-core/support/cube-net-svg';
import {
  mirrorForBrand, sensorBasisForBrand,
  type Quat, type SensorBasisName,
} from '@cuberoot/shared/smart-cube/orientation';

/** three + the /sim engine only load when a 3D view is actually mounted. */
const SimCubeView = lazy(() => import('./SimCubeView'));
const TwizzleCubeView = lazy(() => import('./TwizzleCubeView'));

/** Synthetic-sample cadence, ms. ~30 Hz sits in the middle of the 20-50 Hz a
 *  real BLE gyro delivers, so the dev path exercises the same "samples arrive
 *  slower than frames" behaviour the smoothing exists for. */
const DEV_SAMPLE_MS = 33;

/**
 * Dev-only synthetic orientation source.
 *
 * A host may explicitly enable this for development without a physical cube —
 * `window.__cuberootFakeQuat` (a Quat or a `(tMs) => Quat`) is polled at BLE
 * cadence and fed in exactly where a real sample would go. Disabled by default;
 * installed App hosts never enable it. See orientation.ts for the shape.
 */
function useSyntheticQuat(enabled: boolean): Quat | null {
  const [q, setQ] = useState<Quat | null>(null);
  useEffect(() => {
    if (!enabled) return;
    const id = setInterval(() => {
      const sample = readDevQuatSource(performance.now());
      if (sample) setQ(sample);
    }, DEV_SAMPLE_MS);
    return () => clearInterval(id);
  }, [enabled]);
  return q;
}

export interface LiveCubeStateProps {
  /** Viewer-only temporary orbit; release resumes the live view. */
  resetViewOnRelease?: boolean;
  /** Fixed training grip, applied to presentation only. */
  displayOrientation?: string;
  /** VisualCube mask from the active training case, independent of the renderer. */
  trainingMask?: Masking;
  language?: 'en' | 'zh';
  /** Host enables only in its development build. Never poll synthetic data by default. */
  enableDevSource?: boolean;
  /** Whether the live virtual cube should consume gyroscope orientation. */
  useGyro?: boolean;
  /**
   * The cube's tracked state as a 54-character facelet string, or null when
   * nothing is being tracked yet. This is the source of truth for the 2D view.
   */
  facelets: string | null;
  /**
   * Moves since the cube was last known to be SOLVED. The 3D view is alg-driven
   * (the /sim engine has no facelet setter), so it can only be shown when the
   * state is reachable from solved by replaying these — which is why the caller
   * anchors the log there rather than at connect time. Empty is fine (solved).
   */
  moves: readonly string[];
  /** Direct physical move stream; React still owns controls and flat previews. */
  liveSource?: LiveSmartCubeDisplaySource;
  turnSound?: boolean;
  /**
   * False when the state is NOT expressible as `moves` from solved — i.e. the
   * cube was already turned when we started tracking it. The 3D view is
   * waits for its first verified state, or retains its last verified state
   * while a new anchor is being computed.
   */
  algAnchored: boolean;
  /**
   * '3d'  gyro-driven cube;
   * 'net' the unfolded WCA net — six faces flat, which is what you compare
   *       face-by-face against the cube in your hands (csTimer only has this one);
   * '2d'  the isometric still, where three faces are visible and three are not.
   */
  deviceName?: string | null;
  finish?: LiveCubeFinish;
  mode?: '2d' | 'net' | '3d' | 'twizzle' | 'q2look';
  /** Latest orientation sample from the cube, or null when none has arrived. */
  quat?: Quat | null;
  /**
   * Preferred over `quat`: a mutable box the owner writes each BLE sample into.
   * Samples land at 20-50 Hz and only the 3D frame loop reads them, so routing
   * them through props would re-render the whole timer shell for nothing.
   */
  quatRef?: { current: Quat | null };
  /** Remote live feeds can use a shorter smoothing time to limit added lag. */
  orientationTauMs?: number;
  /** Bump to capture the current sample as the upright reference. */
  calibrateToken?: number;
  calibrationReference?: Quat | null;
  /** Per-brand sensor axis remap — see _lib/bluetooth/orientation.ts. */
  sensorBasis?: SensorBasisName;
  /** Reverse the sense of rotation (handedness fix; calibration cannot do it). */
  mirror?: boolean;
  /**
   * Which view was selected. A '3d' request keeps the renderer during re-anchoring.
   * A failed 3D initialization instead shows
   * the shared error/retry UI. The owner needs the selected view because it
   * draws the calibrate button, which is meaningless over a flat net — asking
   * for the request instead of the outcome is how that button ended up showing
   * where it does nothing.
   */
  onViewChange?: (view: '2d' | 'net' | '3d' | 'q2look') => void;
}

export default function LiveCubeState(props: LiveCubeStateProps): JSX.Element {
  const {
    resetViewOnRelease = false,
    language = 'en',
    enableDevSource = false,
    useGyro = true,
    displayOrientation = '',
    trainingMask,
    facelets,
    moves,
    liveSource,
    algAnchored,
    mode = 'net',
    quat = null,
    quatRef,
    orientationTauMs,
    calibrateToken = 0,
    calibrationReference,
    // 漏传不等于 identity —— 见 SimCubeView 里同名 prop 的注释。
    sensorBasis = sensorBasisForBrand(null),
    mirror = mirrorForBrand(null),
    onViewChange,
  } = props;

  const tr = (copy: { en: string; zh: string }) => copy[language];
  const playTurn = useCubeTurnSound(props.turnSound === true && mode !== '3d' && mode !== 'twizzle');
  useEffect(() => liveSource?.subscribe(event => playTurn(event.move)), [liveSource, playTurn]);
  const previous = useRef(moves);
  useEffect(() => {
    const before = previous.current;
    previous.current = moves;
    if (!liveSource && algAnchored && moves.length === before.length + 1 && before.every((m, i) => moves[i] === m)) {
      playTurn(moves.at(-1));
    }
  }, [liveSource, moves, algAnchored, playTurn]);
  const wants3d = mode === '3d' || mode === 'twizzle';
  const CubeView = mode === 'twizzle' ? TwizzleCubeView : SimCubeView;
  const devQuat = useSyntheticQuat(wants3d && useGyro && enableDevSource);
  const liveQuat = useGyro ? (quat ?? devQuat) : null;
  // A state resync temporarily invalidates the move log. Preserve the last
  // verified 3D instance until the new opening is ready, rather than switching
  // renderers (and disposing a cube while it may still be turning).
  const lastVerifiedMoves = useRef<readonly string[] | null>(null);
  useEffect(() => {
    if (algAnchored) lastVerifiedMoves.current = moves;
  }, [algAnchored, moves]);
  const renderedMoves = algAnchored ? moves : lastVerifiedMoves.current;
  // cubing.js inverts z2 to z2'. The grip parser accepts canonical half turns.
  const inverseGrip = useMemo(() => timerHalfTurns(invertAlg(displayOrientation)), [displayOrientation]);
  const displayMoves = useMemo(() => {
    if (liveSource && wants3d) return renderedMoves;
    if (!renderedMoves || !displayOrientation) return renderedMoves;
    const local = normalizeWcaScramble(`${inverseGrip} ${renderedMoves.join(' ')}`);
    return local === null ? renderedMoves : `${displayOrientation} ${local}`.trim().split(/\s+/);
  }, [renderedMoves, displayOrientation, inverseGrip, liveSource, wants3d]);
  const displayFacelets = useMemo(() => facelets && !wants3d
    ? liveCubeFacelets(facelets, displayOrientation, trainingMask) : null, [facelets, displayOrientation, trainingMask, wants3d]);

  // The single decision, taken once and reported, so the owner draws the
  // calibrate button against what is on screen rather than what was asked for.
  const view: '2d' | 'net' | '3d' | 'q2look' =
    wants3d ? '3d'
      : mode === 'q2look' ? 'q2look'
        : mode === '2d' ? '2d' : 'net';
  useEffect(() => {
    onViewChange?.(view);
  }, [view, onViewChange]);

  // Wait for the first verified opening; never fabricate a solved state.
  if (view === '3d') {
    if (!renderedMoves) return <span aria-busy="true" className="timer-live-cube-3d" style={{ display: 'block' }} />;
    return (
      <div aria-busy={!algAnchored} style={{ height: '100%', position: 'relative', lineHeight: 1.5 }}>
      <Suspense fallback={<Spinner size={16} label={tr({ zh: '加载中', en: 'Loading' })} />}>
      <CubeView
        deviceName={mode === '3d' ? props.deviceName : undefined}
        finish={mode === '3d' ? props.finish : undefined}
        key={`${useGyro ? 'gyro' : 'no-gyro'}:${displayOrientation}`}
        language={language}
        allowViewDrag
        resetViewOnRelease={resetViewOnRelease}
        ariaLabel={tr({ zh: '智能魔方实时三维状态', en: 'Live 3D smart-cube state' })}
        moves={displayMoves!}
        turnSound={props.turnSound}
        liveSource={liveSource}
        gyroOrientation={displayOrientation}
        stickering={trainingMask}
        // The move log starts with the display grip. Map the case mask back
        // into the physical frame before applying that rotation.
        stickeringOrientation={trainingMask ? inverseGrip : undefined}
        quat={liveQuat}
        quatRef={useGyro ? quatRef : undefined}
        orientationTauMs={orientationTauMs}
        calibrateToken={calibrateToken}
        calibrationReference={calibrationReference}
        sensorBasis={sensorBasis}
        mirror={mirror}
        // Match DCTimer-BLE: elevated front with live gyro, three faces without.
        view="smart"
        // 拧的时候屏幕上要看得见「转了哪一层」,而不是每一手瞬间变成另一个局面。
        // 只在「新日志是老日志 + 几手」时才播,别的情况(重新锚定 / 回填)照旧瞬切。
        animate
        realtime
      />
      </Suspense>
      </div>
    );
  }

  // Nothing tracked yet: hold the box open rather than collapsing it, so the
  // first facelet snapshot doesn't shove the rest of the column down.
  if (!displayFacelets) return <span style={{ display: 'block', height: '100%' }} />;
  const alt = tr({ zh: '智能魔方当前状态', en: 'Current smart-cube state' });
  if (view === 'q2look' || view === '2d') return (
    <FaceletsCube fd={displayFacelets.toLowerCase()} alt={alt} fill
      view={view === 'q2look' ? view : 'iso'} deviceColors={!!trainingMask} />
  );
  return <CubeNet facelets={displayFacelets} alt={alt} />;
}

/**
 * The unfolded net, drawn from the same renderer /sim exports and the scramble
 * previews use (`lib/cube-net-svg`), so a face here is byte-for-byte the face
 * the rest of the site draws.
 *
 * Height comes from the host box and the width follows from the viewBox — the
 * net is a wide cross, so matching HEIGHT with the views it swaps against is
 * what keeps the column steady (`.timer-live-cube` in timer.css).
 */
function CubeNet({ facelets, alt }: { facelets: string; alt: string }) {
  const svg = useMemo(
    () => renderCubeNetSvg({ serialized: facelets.toUpperCase(), order: 3, faceColors: CUBE_FILL,
      stickering: facelets.includes('o') ? Array.from(facelets, c => c === 'o' ? FM_IGNORED : FM_REGULAR) : undefined }),
    [facelets],
  );
  return (
    <span
      role="img"
      aria-label={alt}
      className="timer-live-net puzzle-art"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
