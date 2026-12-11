'use client';

import { useEffect, useId, useRef, useState } from 'react';
import './home-liquid-horizon.css';

interface ClickRipple {
  id: number;
  x: number;
  y: number;
}

const FACET_COORDS: readonly { x: number; y: number; r: number; rot: number; kind: 'warm' | 'cool' | 'hi' }[] = [
  { x: 184, y: 244, r: 9, rot: 12, kind: 'hi' },
  { x: 342, y: 184, r: 11.5, rot: -18, kind: 'warm' },
  { x: 540, y: 298, r: 8, rot: 22, kind: 'cool' },
  { x: 742, y: 196, r: 10.5, rot: -10, kind: 'hi' },
  { x: 1068, y: 238, r: 11, rot: 14, kind: 'warm' },
  { x: 1378, y: 284, r: 12, rot: -16, kind: 'cool' },
  { x: 1584, y: 204, r: 9.5, rot: 10, kind: 'hi' },
  { x: 1732, y: 318, r: 11, rot: -14, kind: 'warm' },
  { x: 256, y: 468, r: 10, rot: -16, kind: 'cool' },
  { x: 1516, y: 486, r: 9, rot: 18, kind: 'warm' },
];

function diamondPath(x: number, y: number, r: number): string {
  const c = +(r * 0.22).toFixed(2);
  const s = +(r * 1.6).toFixed(2);
  return `M${x} ${y - s} Q${x + c} ${y - c} ${x + s} ${y} Q${x + c} ${y + c} ${x} ${y + s} Q${x - c} ${y + c} ${x - s} ${y} Q${x - c} ${y - c} ${x} ${y - s}Z`;
}

/**
 * Infinite-resolution pure-vector Liquid Glass Horizon for the homepage.
 * Uses flat GPU-composited layers only (zero nested FBOs):
 * - Scroll choreography runs off-main-thread via CSS `animation-timeline: scroll(root block)`
 *   on `transform` + `opacity` (with a zero-layout JS fallback).
 * - Pointer parallax uses the separate CSS `translate` / `rotate` properties and sleeps at 0% CPU.
 */
export default function HomeLiquidHorizon({ active }: { active: boolean }) {
  const uid = useId().replace(/:/g, '');
  const backRef = useRef<HTMLDivElement>(null);
  const frontRef = useRef<HTMLDivElement>(null);
  const lensRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);
  const [ripples, setRipples] = useState<ClickRipple[]>([]);

  useEffect(() => {
    if (!active) return;
    const back = backRef.current;
    const front = frontRef.current;
    const lens = lensRef.current;
    const sheen = sheenRef.current;
    if (!back || !front || !lens || !sheen) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reducedMotion.matches) return;

    const nativeScrollTimeline = typeof CSS !== 'undefined' && CSS.supports('animation-timeline: scroll()');
    let width = window.innerWidth;
    let height = window.innerHeight;
    let targetMx = 0.5;
    let targetMy = 0.32;
    let curMx = 0.5;
    let curMy = 0.32;
    let lensVisible = 0;
    let targetLensVisible = 0;
    let pointerRaf: number | null = null;
    let scrollRaf: number | null = null;
    let cardRaf: number | null = null;
    let pendingCard: { el: HTMLElement; x: number; y: number } | null = null;
    let disposed = false;
    let rippleSeq = 0;
    const rippleTimers = new Set<number>();

    const applyPointer = () => {
      const dx = curMx - 0.5;
      const dy = curMy - 0.32;
      const s = Math.max(0, Math.min(1, window.scrollY / 640));
      // Separate CSS `translate` & `rotate` properties compose cleanly with scroll `transform`.
      back.style.translate = `${(dx * 30).toFixed(1)}px ${(dy * 18).toFixed(1)}px 0`;
      back.style.rotate = `${(dx * 1.8).toFixed(2)}deg`;
      front.style.translate = `${(dx * -44).toFixed(1)}px ${(dy * -26).toFixed(1)}px 0`;
      front.style.rotate = `${(dx * -2.2).toFixed(2)}deg`;
      lens.style.transform = `translate3d(${(curMx * width).toFixed(1)}px, ${(curMy * height).toFixed(1)}px, 0) rotate(${(dx * 28).toFixed(1)}deg)`;
      lens.style.opacity = (lensVisible * Math.max(0, 1 - s)).toFixed(3);
    };

    const tickPointer = () => {
      pointerRaf = null;
      if (disposed || document.hidden) return;
      const customScenery = document.body.dataset.siteScenery;
      if (customScenery && customScenery !== 'transparent') return;

      curMx += (targetMx - curMx) * 0.14;
      curMy += (targetMy - curMy) * 0.14;
      lensVisible += (targetLensVisible - lensVisible) * 0.12;
      applyPointer();

      const settled =
        Math.abs(targetMx - curMx) < 0.0008
        && Math.abs(targetMy - curMy) < 0.0008
        && Math.abs(targetLensVisible - lensVisible) < 0.005;

      if (!settled) {
        pointerRaf = window.requestAnimationFrame(tickPointer);
      }
    };

    const kickPointer = () => {
      if (disposed || document.hidden || pointerRaf !== null) return;
      pointerRaf = window.requestAnimationFrame(tickPointer);
    };

    // Fallback scroll driver only for engines without CSS animation-timeline: scroll().
    const applyScrollFallback = () => {
      scrollRaf = null;
      if (disposed) return;
      const s = Math.max(0, Math.min(1, window.scrollY / 720));
      back.style.transform = `translate3d(${(s * 46).toFixed(1)}px, ${(-s * 98).toFixed(1)}px, 0)`;
      back.style.opacity = Math.max(0, 1 - s).toFixed(3);
      front.style.transform = `translate3d(${(-s * 54).toFixed(1)}px, ${(-s * 168).toFixed(1)}px, 0)`;
      front.style.opacity = Math.max(0, 1 - s * 1.06).toFixed(3);
      sheen.style.opacity = Math.min(0.62, Math.max(0, (s - 0.25) * 0.85)).toFixed(3);
      if (lensVisible > 0.005) lens.style.opacity = (lensVisible * Math.max(0, 1 - s * 1.1)).toFixed(3);
    };

    const onScrollFallback = () => {
      if (scrollRaf === null) scrollRaf = window.requestAnimationFrame(applyScrollFallback);
    };

    if (!nativeScrollTimeline) {
      applyScrollFallback();
      window.addEventListener('scroll', onScrollFallback, { passive: true });
    }

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      targetMx = Math.max(0, Math.min(1, event.clientX / Math.max(1, width)));
      targetMy = Math.max(0, Math.min(1, event.clientY / Math.max(1, height)));
      targetLensVisible = 0.88;

      if (event.target instanceof Element) {
        const card = event.target.closest<HTMLElement>(
          '.landing-card.af-glass-surface, .recon-card.af-glass-surface, .landing-world-record.af-glass-surface, .rs-scard',
        );
        if (card) {
          pendingCard = { el: card, x: event.clientX, y: event.clientY };
          if (cardRaf === null) {
            cardRaf = window.requestAnimationFrame(() => {
              cardRaf = null;
              const item = pendingCard;
              pendingCard = null;
              if (!item) return;
              const rect = item.el.getBoundingClientRect();
              if (rect.width > 0 && rect.height > 0) {
                item.el.style.setProperty('--hlh-card-x', `${(((item.x - rect.left) / rect.width) * 100).toFixed(1)}%`);
                item.el.style.setProperty('--hlh-card-y', `${(((item.y - rect.top) / rect.height) * 100).toFixed(1)}%`);
              }
            });
          }
        }
      }
      kickPointer();
    };

    const onPointerLeave = () => {
      targetMx = 0.5;
      targetMy = 0.32;
      targetLensVisible = 0;
      kickPointer();
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || window.scrollY > 560) return;
      const customScenery = document.body.dataset.siteScenery;
      if (customScenery && customScenery !== 'transparent') return;
      const id = ++rippleSeq;
      const x = event.clientX;
      const y = event.clientY;
      setRipples(prev => [...prev.slice(-2), { id, x, y }]);
      const timer = window.setTimeout(() => {
        rippleTimers.delete(timer);
        setRipples(prev => prev.filter(item => item.id !== id));
      }, 1000);
      rippleTimers.add(timer);
    };

    const onResize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      if (!nativeScrollTimeline) onScrollFallback();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      disposed = true;
      if (pointerRaf !== null) window.cancelAnimationFrame(pointerRaf);
      if (scrollRaf !== null) window.cancelAnimationFrame(scrollRaf);
      if (cardRaf !== null) window.cancelAnimationFrame(cardRaf);
      rippleTimers.forEach(timer => window.clearTimeout(timer));
      rippleTimers.clear();
      if (!nativeScrollTimeline) window.removeEventListener('scroll', onScrollFallback);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('resize', onResize);
    };
  }, [active]);

  if (!active) return null;

  const gBackCool = `${uid}-bc`;
  const gBackWarm = `${uid}-bw`;
  const gBackRim = `${uid}-br`;
  const gWarmRim = `${uid}-wr`;
  const gGlowW = `${uid}-gw`;
  const gGlowC = `${uid}-gc`;
  const gHeroFront = `${uid}-hf`;
  const gHeroBack = `${uid}-hb`;
  const gHeroRim = `${uid}-hr`;
  const gPrism = `${uid}-pr`;
  const gPrismW = `${uid}-pw`;
  const gPrismC = `${uid}-pc`;
  const gLensGlow = `${uid}-lg`;
  const gLensRing = `${uid}-lr`;

  return (
    <div className="home-liquid-horizon" aria-hidden="true">
      {/* GPU Layer 1: Far optical veil + warm counter-fold + baked ambient caustics */}
      <div ref={backRef} className="hlh-plane hlh-plane--back">
        <svg className="hlh-svg" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
          <defs>
            <radialGradient id={gGlowW} cx="38%" cy="38%" r="40%">
              <stop offset="0%" stopColor="var(--hlh-caustic-warm)" stopOpacity="1" />
              <stop offset="55%" stopColor="var(--hlh-caustic-warm)" stopOpacity="0.32" />
              <stop offset="100%" stopColor="var(--hlh-caustic-warm)" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={gGlowC} cx="68%" cy="32%" r="42%">
              <stop offset="0%" stopColor="var(--hlh-caustic-cool)" stopOpacity="1" />
              <stop offset="55%" stopColor="var(--hlh-caustic-cool)" stopOpacity="0.28" />
              <stop offset="100%" stopColor="var(--hlh-caustic-cool)" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={gBackCool} x1="0%" y1="15%" x2="100%" y2="85%">
              <stop offset="0%" stopColor="var(--hlh-glass-cool)" stopOpacity="0" />
              <stop offset="22%" stopColor="var(--hlh-glass-cool)" stopOpacity="0.68" />
              <stop offset="56%" stopColor="var(--hlh-glass-hi)" stopOpacity="0.52" />
              <stop offset="84%" stopColor="var(--hlh-glass-cool)" stopOpacity="0.58" />
              <stop offset="100%" stopColor="var(--hlh-glass-cool)" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={gBackWarm} x1="8%" y1="80%" x2="92%" y2="12%">
              <stop offset="0%" stopColor="var(--hlh-glass-warm)" stopOpacity="0" />
              <stop offset="28%" stopColor="var(--hlh-glass-warm)" stopOpacity="0.86" />
              <stop offset="52%" stopColor="var(--hlh-glass-hi)" stopOpacity="0.48" />
              <stop offset="76%" stopColor="var(--hlh-glass-warm)" stopOpacity="0.62" />
              <stop offset="100%" stopColor="var(--hlh-glass-warm)" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={gBackRim} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--hlh-glass-rim-cool)" stopOpacity="0" />
              <stop offset="35%" stopColor="var(--hlh-glass-rim-cool)" stopOpacity="0.74" />
              <stop offset="72%" stopColor="var(--hlh-glass-rim)" stopOpacity="0.55" />
              <stop offset="100%" stopColor="var(--hlh-glass-rim-cool)" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={gWarmRim} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--hlh-glass-rim-warm)" stopOpacity="0" />
              <stop offset="32%" stopColor="var(--hlh-glass-rim-warm)" stopOpacity="0.88" />
              <stop offset="68%" stopColor="var(--hlh-glass-rim)" stopOpacity="0.65" />
              <stop offset="100%" stopColor="var(--hlh-glass-rim-warm)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect width="1920" height="1080" fill={`url(#${gGlowW})`} />
          <rect width="1920" height="1080" fill={`url(#${gGlowC})`} />
          <path
            d="M-180 610 C 260 280, 680 120, 1140 310 C 1490 455, 1780 390, 2120 140 L 2120 350 C 1760 610, 1440 650, 1080 480 C 660 285, 290 450, -180 790 Z"
            fill={`url(#${gBackCool})`}
          />
          <path
            d="M-180 610 C 260 280, 680 120, 1140 310 C 1490 455, 1780 390, 2120 140"
            fill="none"
            stroke={`url(#${gBackRim})`}
            strokeWidth="1.4"
          />
          <path
            d="M-160 320 C 210 560, 560 660, 980 410 C 1340 195, 1650 185, 2100 440 L 2100 615 C 1650 370, 1340 385, 960 610 C 520 865, 160 725, -160 475 Z"
            fill={`url(#${gBackWarm})`}
          />
          <path
            d="M-160 320 C 210 560, 560 660, 980 410 C 1340 195, 1650 185, 2100 440"
            fill="none"
            stroke={`url(#${gWarmRim})`}
            strokeWidth="1.6"
          />
          <path
            d="M-160 475 C 160 725, 520 865, 960 610 C 1340 385, 1650 370, 2100 615"
            fill="none"
            stroke={`url(#${gWarmRim})`}
            strokeWidth="1"
            opacity="0.58"
          />
        </svg>
      </div>

      {/* GPU Layer 2: Foreground sculpted 2-face folded crystal ribbon + chromatic prism edge + micro facets */}
      <div ref={frontRef} className="hlh-plane hlh-plane--front">
        <svg className="hlh-svg" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id={gHeroFront} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--hlh-glass-hi)" stopOpacity="0.06" />
              <stop offset="28%" stopColor="var(--hlh-glass-hi)" stopOpacity="0.82" />
              <stop offset="50%" stopColor="var(--hlh-glass-warm)" stopOpacity="0.6" />
              <stop offset="74%" stopColor="var(--hlh-glass-cool)" stopOpacity="0.66" />
              <stop offset="100%" stopColor="var(--hlh-glass-hi)" stopOpacity="0.05" />
            </linearGradient>
            <linearGradient id={gHeroBack} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--hlh-glass-fold)" stopOpacity="0" />
              <stop offset="35%" stopColor="var(--hlh-glass-fold)" stopOpacity="0.9" />
              <stop offset="70%" stopColor="var(--hlh-glass-body)" stopOpacity="0.32" />
              <stop offset="100%" stopColor="var(--hlh-glass-fold)" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={gHeroRim} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--hlh-glass-rim)" stopOpacity="0" />
              <stop offset="20%" stopColor="var(--hlh-glass-rim)" stopOpacity="0.9" />
              <stop offset="48%" stopColor="var(--hlh-glass-rim-warm)" stopOpacity="0.85" />
              <stop offset="76%" stopColor="var(--hlh-glass-rim-cool)" stopOpacity="0.82" />
              <stop offset="100%" stopColor="var(--hlh-glass-rim)" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={gPrism} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--hlh-glass-hi)" stopOpacity="0" />
              <stop offset="30%" stopColor="var(--hlh-glass-hi)" stopOpacity="0.64" />
              <stop offset="68%" stopColor="var(--hlh-glass-cool)" stopOpacity="0.46" />
              <stop offset="100%" stopColor="var(--hlh-glass-hi)" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={gPrismW} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--hlh-glass-rim-warm)" stopOpacity="0" />
              <stop offset="42%" stopColor="var(--hlh-glass-rim-warm)" stopOpacity="0.95" />
              <stop offset="100%" stopColor="var(--hlh-glass-rim-warm)" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={gPrismC} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--hlh-glass-rim-cool)" stopOpacity="0" />
              <stop offset="58%" stopColor="var(--hlh-glass-rim-cool)" stopOpacity="0.95" />
              <stop offset="100%" stopColor="var(--hlh-glass-rim-cool)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M-190 190 C 230 65, 620 265, 1020 240 C 1390 218, 1690 40, 2110 215 L 2110 340 C 1690 180, 1405 348, 1010 368 C 610 390, 235 190, -190 318 Z"
            fill={`url(#${gHeroFront})`}
          />
          <path
            d="M-190 318 C 235 190, 610 390, 1010 368 C 1405 348, 1690 180, 2110 340 L 2110 475 C 1680 325, 1390 486, 1005 504 C 595 524, 210 330, -190 456 Z"
            fill={`url(#${gHeroBack})`}
          />
          <path
            d="M-190 190 C 230 65, 620 265, 1020 240 C 1390 218, 1690 40, 2110 215"
            fill="none"
            stroke={`url(#${gHeroRim})`}
            strokeWidth="1.85"
          />
          <path
            d="M-190 318 C 235 190, 610 390, 1010 368 C 1405 348, 1690 180, 2110 340"
            fill="none"
            stroke={`url(#${gHeroRim})`}
            strokeWidth="1.35"
            opacity="0.88"
          />
          <path
            d="M-190 456 C 210 330, 595 524, 1005 504 C 1390 486, 1680 325, 2110 475"
            fill="none"
            stroke={`url(#${gHeroRim})`}
            strokeWidth="0.95"
            opacity="0.52"
          />
          <path
            d="M-140 535 C 320 495, 760 665, 1210 470 C 1545 324, 1810 382, 2080 512 L 2080 568 C 1810 442, 1555 390, 1220 535 C 765 732, 320 558, -140 595 Z"
            fill={`url(#${gPrism})`}
          />
          <path
            d="M-140 535 C 320 495, 760 665, 1210 470 C 1545 324, 1810 382, 2080 512"
            fill="none"
            stroke={`url(#${gPrismW})`}
            strokeWidth="1.45"
          />
          <path
            d="M-140 539 C 320 499, 760 669, 1210 474 C 1545 328, 1810 386, 2080 516"
            fill="none"
            stroke={`url(#${gPrismC})`}
            strokeWidth="1.2"
          />
          {FACET_COORDS.map((f, idx) => (
            <path
              key={idx}
              d={diamondPath(f.x, f.y, f.r * 0.72)}
              transform={`rotate(${f.rot} ${f.x} ${f.y})`}
              fill={f.kind === 'warm' ? 'var(--hlh-glass-rim-warm)' : f.kind === 'cool' ? 'var(--hlh-glass-rim-cool)' : 'var(--hlh-glass-rim)'}
              opacity={idx % 2 === 0 ? '0.68' : '0.42'}
            />
          ))}
        </svg>
      </div>

      {/* GPU Layer 3: Compact 540x540 pointer-following vector prism lens (0 full-screen repaints) */}
      <div ref={lensRef} className="hlh-cursor-lens">
        <svg className="hlh-svg hlh-lens-svg" viewBox="0 0 540 540">
          <defs>
            <radialGradient id={gLensGlow} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="var(--hlh-caustic-warm)" stopOpacity="0.92" />
              <stop offset="44%" stopColor="var(--hlh-caustic-cool)" stopOpacity="0.46" />
              <stop offset="100%" stopColor="var(--hlh-caustic-cool)" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={gLensRing} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--hlh-glass-rim-warm)" stopOpacity="0.72" />
              <stop offset="50%" stopColor="var(--hlh-glass-rim)" stopOpacity="0.18" />
              <stop offset="100%" stopColor="var(--hlh-glass-rim-cool)" stopOpacity="0.72" />
            </linearGradient>
          </defs>
          <circle cx="270" cy="270" r="250" fill={`url(#${gLensGlow})`} />
          <ellipse cx="270" cy="270" rx="188" ry="118" fill="none" stroke={`url(#${gLensRing})`} strokeWidth="1.15" opacity="0.62" />
          <ellipse cx="270" cy="270" rx="134" ry="82" fill="none" stroke={`url(#${gLensRing})`} strokeWidth="0.9" opacity="0.46" transform="rotate(-18 270 270)" />
          <path d={diamondPath(270, 270, 9.5)} fill="var(--hlh-glass-rim)" opacity="0.58" />
        </svg>
      </div>

      {ripples.map(ripple => (
        <span
          key={ripple.id}
          className="hlh-ripple"
          style={{ left: `${ripple.x}px`, top: `${ripple.y}px` }}
        />
      ))}

      <div className="hlh-horizon-fade" />
      <div ref={sheenRef} className="hlh-top-sheen" />
    </div>
  );
}
