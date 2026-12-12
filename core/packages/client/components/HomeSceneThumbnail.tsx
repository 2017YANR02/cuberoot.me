'use client';

import { useEffect, useRef } from 'react';
import type { HomeScene } from '@cuberoot/shared/appearance';
import { createTiles } from './home-tiles';
import { createWater } from './home-water';

export default function HomeSceneThumbnail({ scene, scheme }: { scene: HomeScene; scheme: 'light' | 'dark' }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    // Capture one interaction frame without starting a second animation loop.
    if (scene === 'tide') {
      // Water samples one pixel per 2.5 units, so this yields a 192 × 108 thumbnail.
      const water = createWater(ctx, 480, 270, scheme === 'dark');
      water.input(288, 108, true, 0);
      water.draw(0.22, 0);
    } else {
      const tiles = createTiles(ctx, 288, 162, getComputedStyle(ctx.canvas));
      tiles.input(144, 81, true);
      tiles.draw(0.18);
    }
  }, [scene, scheme]);
  return <canvas ref={canvas} className="home-scene-thumbnail" data-scene={scene} width={128} height={72} aria-hidden="true" />;
}
