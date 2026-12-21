'use client';

import { useEffect, useState, type RefObject } from 'react';
import WebGL from 'three/addons/capabilities/WebGL.js';

let canRender: boolean | undefined;

/** Probe once, before mounting the simulator. Some classroom computers disable
 * WebGL. A tab can also lose its context after a student has started turning. */
export function useCubeDisplay(stage: RefObject<HTMLDivElement | null>) {
  const [display, setDisplay] = useState<'sim' | 'diagram'>();
  useEffect(() => {
    canRender ??= WebGL.isWebGL2Available();
    const node = stage.current;
    setDisplay(canRender ? 'sim' : 'diagram');
    function lost() { setDisplay('diagram'); }
    node?.addEventListener('webglcontextlost', lost, true);
    return () => node?.removeEventListener('webglcontextlost', lost, true);
  }, [stage]);
  return display;
}
