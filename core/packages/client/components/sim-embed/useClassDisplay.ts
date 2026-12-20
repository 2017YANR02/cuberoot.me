'use client';

import { useCallback, useEffect, useState, type RefObject } from 'react';

let canRender: boolean | undefined;

function canDraw() {
  try {
    // WebKit can return a context backed by a lost GPU process. Test the
    // first capability three.js needs, then release this short-lived probe.
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return false;
    const usable = !!gl.getShaderPrecisionFormat(gl.VERTEX_SHADER, gl.HIGH_FLOAT) && !gl.isContextLost();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return usable;
  } catch {
    return false;
  }
}

/** Probe once before mounting the simulator. Also fall back if a tab
 * loses its context after a student has started turning. */
export function useClassDisplay(stage: RefObject<HTMLDivElement | null>) {
  const [display, setDisplay] = useState<'sim' | 'diagram'>();
  const showDiagram = useCallback(() => {
    // A new canvas can fail even after a successful first round. Skip
    // further GPU allocations for the rest of this page session.
    canRender = false;
    setDisplay('diagram');
  }, []);
  useEffect(() => {
    canRender ??= canDraw();
    const node = stage.current;
    setDisplay(canRender ? 'sim' : 'diagram');
    node?.addEventListener('webglcontextlost', showDiagram, true);
    return () => node?.removeEventListener('webglcontextlost', showDiagram, true);
  }, [stage, showDiagram]);
  function onMountError(error: unknown) {
    console.warn('Using the interactive cube diagram after a 3D initialization failure.', error);
    showDiagram();
  }
  return { display, onMountError };
}
