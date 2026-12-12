'use client';

import { useEffect, useRef } from 'react';
import { useHomeScene } from '@/hooks/useHomeBackgroundChoice';
import { mountHomeScene } from './home-scene';

export default function HomeBackground() {
  const [scene] = useHomeScene();
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (canvas.current) return mountHomeScene(canvas.current, scene);
  }, [scene]);
  return <canvas ref={canvas} className="home-scene" data-scene={scene} data-glisse-backdrop="" aria-hidden="true" />;
}
