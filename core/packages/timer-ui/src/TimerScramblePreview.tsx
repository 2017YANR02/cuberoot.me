'use client';

/**
 * Shared scramble preview component used by /timer.
 *
 * Renders a 2D scramble preview using cubing.js TwistyPlayer for most events.
 * Square-1, Megaminx, Pyraminx Duo and Magic use our shared SVG renderers.
 * Bypasses the scramble-display npm package so we don't add an extra dep.
 *
 * Accepts both timer-side EventIds (mega/pyra/333bld/...) and battle/WCA-style
 * ids (minx/pyram/333bf/...).
 */

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { renderIvyScrambleSvg } from '@cuberoot/puzzle-render-core/ivy-svg';
import { renderMegaScrambleSvg, DEFAULT_MEGA_COLORS } from '@cuberoot/puzzle-render-core/mega-svg';
import { renderSq1ScrambleSvg, DEFAULT_SQ1_COLORS } from '@cuberoot/puzzle-render-core/sq1-svg';
import { renderPyraminxDuoSvg, DUO_SVG_ASPECT } from '@cuberoot/puzzle-render-core/pyraminx-duo-svg';
import { renderMagicSvg, magicSvgAspect } from '@cuberoot/puzzle-render-core/magic-svg';
import { INTERACTIVE_PG_PUZZLES, isPgInteractionPuzzleId, type PgInteractionPuzzleId } from '@cuberoot/puzzle-solvers/native-puzzles';
import { renderUnfoldedSvgForEvent } from '@cuberoot/shared/cube-unfolded-svg';
import { isTimerCustomCube, type TimerCustomCube, rediScrambleForCubing, toCubingKilominx } from '@cuberoot/shared/timer';

export interface TimerScramblePreviewProps {
  /** Either a timer EventId or a WCA-style id (e.g. 'minx', 'pyram'). */
  event: string;
  scramble: string;
  /** Base unit (px). Final width/height is `size * facelets`. */
  size?: number;
  /** When set, fixes the rendered HEIGHT and derives width from each puzzle's
   *  natural aspect (via CSS aspect-ratio) — so every event previews at the
   *  same height (a 7x7 just gets smaller facelets). A number is px; a string
   *  is any CSS length (e.g. 'min(28vw, 26dvh, 260px)') for fluid sizing.
   *  Overrides `size`. */
  height?: number | string;
  className?: string;
  /** TwistyPlayer visualization mode. Defaults to '2D'. Inline-SVG puzzles
   *  (native puzzles, sq1 / mega / pyraminx_duo / magic / mmagic / sphere) ignore this and always render SVG. */
  visualization?: '2D' | '3D';
  ariaLabel?: string;
  /** Fill a host-owned responsive box instead of setting puzzle pixel dimensions. */
  fill?: boolean;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type TwistyPlayerCtor = new (init: Record<string, unknown>) => any;

function applyScramble(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  player: any,
  host: HTMLDivElement,
  scramble: string,
  puzzle: string,
): void {
  host.style.visibility = 'hidden';
  try {
    player.experimentalSetupAlg = previewAlg(puzzle, scramble);
    host.style.visibility = '';
  } catch (err) {
    console.warn(`[TimerScramblePreview] scramble render failed for ${puzzle}`, err);
  }
}

function previewAlg(puzzle: string, scramble: string): string {
  return puzzle === 'redi_cube' ? rediScrambleForCubing(scramble)
    : puzzle === 'kilominx' ? toCubingKilominx(scramble) : scramble;
}

interface PuzzleSpec {
  /** cubing.js puzzle id (only used when we go through TwistyPlayer). */
  cubingPuzzle: string | null;
  /** Inline SVG renderer; overrides TwistyPlayer when present. */
  inlineSvg?: 'ivy' | 'sq1' | 'mega' | 'pyraminx_duo' | 'magic' | 'mmagic' | 'sphere' | TimerCustomCube | PgInteractionPuzzleId;
  /** Unit multipliers for width/height (units of `size`). */
  w: number;
  h: number;
}

/**
 * Maps any incoming event id to a render plan. Returns null for unknown ids
 * (component then renders nothing). For BLD/OH/FM variants we just fall
 * through to the underlying NxN cube — the scramble alg is identical.
 */
function planFor(event: string): PuzzleSpec | null {
  if (isTimerCustomCube(event)) return { cubingPuzzle: null, inlineSvg: event, w: 28, h: 21 };
  if (isPgInteractionPuzzleId(event)) {
    return { cubingPuzzle: null, inlineSvg: event, w: 9 * INTERACTIVE_PG_PUZZLES[event].aspect, h: 9 };
  }
  switch (event) {
    case '222':                                  return { cubingPuzzle: '2x2x2',     w: 8,  h: 6 };
    case '333': case '333oh': case '333fm':
    case '333bld': case '333bf': case '333mr':
    case '333ni': case '333mbld': case '333mbf': return { cubingPuzzle: '3x3x3',     w: 12, h: 9 };
    case '444': case '444bld': case '444bf':     return { cubingPuzzle: '4x4x4',     w: 16, h: 12 };
    case '555': case '555bld': case '555bf':     return { cubingPuzzle: '5x5x5',     w: 20, h: 15 };
    case '666':                                  return { cubingPuzzle: '6x6x6',     w: 24, h: 18 };
    case '777':                                  return { cubingPuzzle: '7x7x7',     w: 28, h: 21 };
    case 'clock':                                return { cubingPuzzle: 'clock',     w: 14, h: 7 };
    case 'pyra': case 'pyram':                   return { cubingPuzzle: 'pyraminx',  w: 12, h: 10 };
    case 'skewb':                                return { cubingPuzzle: 'skewb',     w: 12, h: 9 };
    case 'fto':                                  return { cubingPuzzle: 'fto',       w: 16, h: 12 };
    case 'redi': case 'redi_cube':               return { cubingPuzzle: 'redi_cube', w: 16, h: 12 };
    case 'kilominx':                             return { cubingPuzzle: 'kilominx',  w: 18, h: 14 };
    case 'ivy': return { cubingPuzzle: null, inlineSvg: 'ivy', w: 12, h: 9 };
    case 'sphere':                               return { cubingPuzzle: null, inlineSvg: 'sphere', w: 12, h: 9 };
    // sq1 / mega — use our inline renderers (cubing.js 2D for sq1 is broken;
    // mega unfolded view differs from tnoodle).
    case 'sq1':                                  return { cubingPuzzle: null, inlineSvg: 'sq1',  w: 7,  h: 14 };
    case 'mega': case 'minx':                    return { cubingPuzzle: null, inlineSvg: 'mega', w: 17, h: 8 };
    case 'pyraminx_duo':                         return { cubingPuzzle: null, inlineSvg: 'pyraminx_duo', w: 10 * DUO_SVG_ASPECT, h: 10 };
    case 'magic': case 'mmagic':                return { cubingPuzzle: null, inlineSvg: event, w: 10 * magicSvgAspect(event), h: 10 };
    // Relays / custom / unknown — hide.
    case 'r3': case 'r4': case 'r5': case 'custom':
    default:                                     return null;
  }
}

/** Natural preview aspect for host layout; invalid setups have no image. */
export function timerScramblePreviewAspect(event: string, scramble = ''): number | null {
  const plan = planFor(event);
  if (!plan) return null;
  if (plan.inlineSvg === 'magic' || plan.inlineSvg === 'mmagic') {
    try {
      return magicSvgAspect(plan.inlineSvg, scramble);
    } catch {
      return null;
    }
  }
  return plan.w / plan.h;
}

// Keep Three.js and puzzle geometry out of the initial timer. The plan alone
// supplies dimensions so loading a renderer never shifts the surrounding UI.
type SvgRenderer = (scramble: string) => string | null;
function deferredEvent(plan: PuzzleSpec | null) {
  const id = plan?.inlineSvg;
  return id === 'sphere' || isPgInteractionPuzzleId(id) ? id : null;
}

async function loadSvgRenderer(id: 'sphere' | PgInteractionPuzzleId): Promise<SvgRenderer> {
  if (id === 'sphere') return (await import('@cuberoot/puzzle-render-core/sphere-svg')).renderSphereScrambleSvg;
  const { renderNativePuzzleSvg } = await import('@cuberoot/puzzle-render-core/native-puzzle-svg');
  return scramble => renderNativePuzzleSvg(id, scramble);
}

function inlinePreviewSvg(plan: PuzzleSpec | null, scramble: string, renderer?: SvgRenderer): string | null {
    if (!plan?.inlineSvg) return null;
    try {
      if (isTimerCustomCube(plan.inlineSvg)) return renderUnfoldedSvgForEvent(plan.inlineSvg, scramble, { compact: true });
      if (plan.inlineSvg === 'ivy') return renderIvyScrambleSvg(scramble ?? '');
      if (plan.inlineSvg === 'sq1')  return renderSq1ScrambleSvg(scramble ?? '', DEFAULT_SQ1_COLORS);
      if (plan.inlineSvg === 'mega') return renderMegaScrambleSvg(scramble ?? '', DEFAULT_MEGA_COLORS);
      if (plan.inlineSvg === 'pyraminx_duo') return renderPyraminxDuoSvg(scramble ?? '');
      if (plan.inlineSvg === 'magic' || plan.inlineSvg === 'mmagic') return renderMagicSvg(plan.inlineSvg, scramble ?? '');
      if (renderer) return renderer(scramble ?? '');
    } catch (err) {
      console.warn(`[CubingPreview] ${plan.inlineSvg} render failed`, err);
    }
    return null;

}

/** Static export of the same puzzle plan/renderers for native companions. No player or WebGL. */
export async function renderTimerScrambleSvg(event: string, scramble: string): Promise<string | null> {
  const plan = planFor(event);
  if (!plan) return null;
  if (plan.inlineSvg) {
    const id = deferredEvent(plan);
    return inlinePreviewSvg(plan, scramble, id ? await loadSvgRenderer(id) : undefined);
  }
  if (!plan.cubingPuzzle) return null;
  const [{ puzzles }, { ExperimentalSVGAnimator }] = await Promise.all([import('cubing/puzzles'), import('cubing/twisty')]);
  const loader = puzzles[plan.cubingPuzzle];
  const [kpuzzle, svg] = await Promise.all([loader.kpuzzle(), loader.svg()]);
  const renderer = new ExperimentalSVGAnimator(kpuzzle, svg);
  renderer.drawPattern(kpuzzle.defaultPattern().applyAlg(previewAlg(plan.cubingPuzzle, scramble)));
  // Same hintFacelets:'none' setting as the iOS player; its host CSS is absent in a PNG export.
  renderer.svgElement.querySelectorAll('.hint-facelet').forEach(element => element.remove());
  return renderer.svgElement.outerHTML;
}

export function TimerScramblePreview({
  ariaLabel,
  event,
  scramble,
  size = 14,
  height,
  className,
  visualization = '2D',
  fill = false,
}: TimerScramblePreviewProps) {
  const plan = useMemo(() => planFor(event), [event]);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [Ctor, setCtor] = useState<TwistyPlayerCtor | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const playerRef = useRef<any>(null);

  const id = deferredEvent(plan);
  const [loaded, setLoaded] = useState<{ id: 'sphere' | PgInteractionPuzzleId; render: SvgRenderer } | null>(null);
  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    loadSvgRenderer(id).then(render => {
      if (!cancelled) setLoaded({ id, render });
    }).catch(err => console.warn(`[CubingPreview] ${id} load failed`, err));
    return () => { cancelled = true; };
  }, [id]);
  const renderer = loaded?.id === id ? loaded.render : undefined;
  const portedSvg = useMemo(() => inlinePreviewSvg(plan, scramble, renderer), [plan, scramble, renderer]);

  // Lazy-load cubing/twisty only when we actually need it.
  useEffect(() => {
    if (Ctor || !plan?.cubingPuzzle) return;
    let cancelled = false;
    import('cubing/twisty').then((mod) => {
      if (cancelled) return;
      const C = (mod as unknown as { TwistyPlayer?: TwistyPlayerCtor; default?: TwistyPlayerCtor }).TwistyPlayer
        ?? (mod as unknown as { default?: TwistyPlayerCtor }).default;
      if (C) setCtor(() => C);
    }).catch((err) => console.warn('cubing/twisty load failed', err));
    return () => { cancelled = true; };
  }, [Ctor, plan?.cubingPuzzle]);

  // Build the TwistyPlayer once per puzzle change.
  useEffect(() => {
    if (!plan?.cubingPuzzle || !Ctor || !hostRef.current) return;
    const host = hostRef.current;
    host.innerHTML = '';
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let player: any = null;
    try {
      player = new Ctor({
        puzzle: plan.cubingPuzzle,
        experimentalSetupAlg: '',
        visualization,
        background: 'none',
        controlPanel: 'none',
        hintFacelets: 'none',
      });
      playerRef.current = player;
      // NOTE: 不要设 display:block — cubing :host 用 display:grid 让 .wrapper
      // 作为 grid item 撑满 host;block 会让 .wrapper (contain:size + 无显式 h)
      // 塌成 0 高,SVG 渲染了但不可见。
      player.style.width = '100%';
      player.style.height = '100%';
      host.appendChild(player);
      applyScramble(player, host, scramble || '', plan.cubingPuzzle);
    } catch (err) {
      console.warn(`[CubingPreview] TwistyPlayer init failed for ${plan.cubingPuzzle}`, err);
    }
    return () => {
      playerRef.current = null;
      if (player && player.parentNode) player.parentNode.removeChild(player);
    };
    // We intentionally don't depend on `scramble` here — that's handled below
    // by mutating experimentalSetupAlg without rebuilding the WebGL ctx.
    // visualization is in deps because '2D'⇄'3D' requires a fresh TwistyPlayer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Ctor, plan?.cubingPuzzle, visualization]);

  // Live-update the scramble without rebuilding the player.
  useLayoutEffect(() => {
    const player = playerRef.current;
    const host = hostRef.current;
    if (!player || !host) return;
    applyScramble(player, host, scramble || '', plan?.cubingPuzzle ?? event);
  }, [Ctor, event, plan?.cubingPuzzle, scramble]);

  if (!plan) {
    return <div className={className} style={{ display: 'none' }} aria-hidden />;
  }

  if (plan.inlineSvg && !portedSvg && (!id || renderer)) {
    return <div className={className} style={{ display: 'none' }} aria-hidden />;
  }

  // Magic's reverse practice starts in the target shape, which has a different
  // aspect from its rectangular start. Only parse after a valid SVG exists.
  const previewWidth = plan.h * (timerScramblePreviewAspect(event, scramble ?? '') ?? plan.w / plan.h);

  // Fixed-height mode keeps every puzzle the same height; width follows the
  // puzzle's natural w:h ratio via CSS aspect-ratio (so a string height like
  // 'min(28vw,26dvh,260px)' stays fluid). Otherwise size drives both dims.
  const boxStyle: CSSProperties = fill
    ? { width: '100%', height: '100%', display: 'block' }
    : height != null
    ? { height: typeof height === 'number' ? `${height}px` : height, aspectRatio: `${previewWidth} / ${plan.h}`, display: 'block' }
    : { width: previewWidth * size, height: plan.h * size, display: 'block' };

  if (id && !renderer) return <div className={className} style={boxStyle} aria-hidden />;

  if (portedSvg) {
    // A preceding invalid Twisty alg may have hidden this reused host.
    return (
      <div
        className={className}
        style={{ ...boxStyle, visibility: 'visible' }}
        role="img"
        aria-label={ariaLabel ?? `${event} scramble preview`}
        dangerouslySetInnerHTML={{ __html: portedSvg }}
      />
    );
  }

  return (
    <div
      ref={hostRef}
      className={className}
      style={boxStyle}
      role="img"
      aria-label={ariaLabel ?? `${event} scramble preview`}
    />
  );
}
