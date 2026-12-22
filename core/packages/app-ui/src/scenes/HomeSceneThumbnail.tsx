'use client';

import { useEffect, useRef } from 'react';
import type { HomeScene } from '@cuberoot/shared/appearance';
import { createTiles, tilePalette } from './home-tiles';
import { createWater } from './home-water';

export default function HomeSceneThumbnail({ scene, scheme }: { scene: HomeScene; scheme: 'light' | 'dark' }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = canvas.current;
    const ctx = element?.getContext('2d');
    if (!element || !ctx) return;

    // Fixed preview sizes keep the simulation independent of the gallery width.
    const water = scene === 'tide' ? createWater(ctx, 480, 270, scheme === 'dark') : null;
    const tiles = water ? null : createTiles(ctx, 288, 162, tilePalette(getComputedStyle(element)));
    water?.input(207, 108, true, 0);
    water?.input(282, 108, true, 0);
    water?.draw(0.36, 0);
    tiles?.input(144, 81, true);
    tiles?.draw(0.18);

    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false;
    let frame = 0;
    let previous = 0;
    let elapsed = 0;
    const tapInterval = 1;
    let nextTap = tapInterval;
    function draw(now: number) {
      frame = requestAnimationFrame(draw);
      if (now - previous < 1000 / 30 - 1) return;
      const dt = Math.min((now - previous) / 1000, 0.065);
      previous = now;
      elapsed += dt;
      // Water makes its own drops. Demonstrate the tile spring without a pointer.
      if (tiles && elapsed >= nextTap) {
        tiles.input(144 + Math.sin(elapsed * 1.4) * 80, 81 + Math.cos(elapsed) * 35, true);
        nextTap += tapInterval;
      }
      water?.draw(dt, elapsed);
      tiles?.draw(dt);
    }
    function syncPlayback() {
      if (!visible || document.hidden || reduced.matches) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else if (!frame) {
        previous = performance.now();
        frame = requestAnimationFrame(draw);
      }
    }
    const observer = new IntersectionObserver(entries => {
      visible = entries[entries.length - 1].isIntersecting;
      syncPlayback();
    });
    observer.observe(element);
    document.addEventListener('visibilitychange', syncPlayback);
    reduced.addEventListener('change', syncPlayback);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', syncPlayback);
      reduced.removeEventListener('change', syncPlayback);
    };
  }, [scene, scheme]);
  return <canvas ref={canvas} className="home-scene-thumbnail" data-scene={scene} width={128} height={72} aria-hidden="true" />;
}
