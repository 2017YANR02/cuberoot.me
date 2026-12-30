import type { SoloLayout } from '@cuberoot/shared/timer';

/** The timer and trainer render the same saved geometry and editor previews. */
export function soloLayoutStyle(soloLayout: SoloLayout) {
  return {
    '--solo-scramble-gap': `${soloLayout.scrambleGap}px`,
    '--solo-source-gap': `${soloLayout.sourceGap}px`,
    '--solo-hint-gap': `${soloLayout.hintGap}px`,
    '--solo-timer-gap': `${soloLayout.timerGap}px`,
    '--solo-cube-gap': `${soloLayout.cubeGap}px`,
    '--solo-scramble-offset-y': `${soloLayout.scrambleOffsetY}px`,
    '--solo-source-offset-y': `${soloLayout.sourceOffsetY}px`,
    '--solo-hint-offset-y': `${soloLayout.hintOffsetY}px`,
    '--solo-timer-offset-y': `${soloLayout.timerOffsetY}px`,
    '--solo-cube-offset-y': `${soloLayout.cubeOffsetY}px`,
    '--solo-source-scale': soloLayout.sourceScale,
    '--solo-hint-scale': soloLayout.hintScale,
    '--solo-cube-scale': soloLayout.cubeScale,
  };
}

const gapProperties = {
  scrambleGap: '--solo-scramble-gap', sourceGap: '--solo-source-gap',
  hintGap: '--solo-hint-gap', timerGap: '--solo-timer-gap', cubeGap: '--solo-cube-gap',
} as const;
const scrambleOffsetLimit = '--solo-scramble-min-offset-y';

/** Also used by the editor's synchronous, reversible candidate measurement. */
export function fitSoloSpacing(stage: HTMLElement, layout: SoloLayout) {
  const entries = Object.entries(gapProperties) as [keyof typeof gapProperties, string][];
  const apply = (fraction: number) => {
    for (const [key, property] of entries) {
      const value = `${Math.floor(layout[key] * fraction)}px`;
      if (stage.style.getPropertyValue(property) !== value) stage.style.setProperty(property, value);
    }
  };
  const fits = () => stage.scrollHeight <= stage.clientHeight;
  // Probe synchronously and restore the final fit before paint. A bounded
  // search handles line wrapping and preview docking without feedback guesses.
  // Position offsets must not take space away from any other region.
  stage.style.setProperty('--solo-apply-offsets', '0');
  try {
    apply(1);
    if (!fits()) {
      apply(0);
      if (fits()) {
        let low = 0, high = 1;
        for (let attempt = 0; attempt < 8; attempt++) {
          const middle = (low + high) / 2;
          apply(middle);
          if (fits()) low = middle;
          else high = middle;
        }
        apply(low);
      }
      // If content itself exceeds the viewport, zero whitespace leaves the
      // existing whole-stage scroller available instead of clipping content.
    }
  } finally {
    stage.style.removeProperty('--solo-apply-offsets');
  }
}

/** Fit saved whitespace to the live stage, including source/footer content and
 * host navigation. Only rendered CSS changes; stored preferences stay intact. */
export function observeSoloSpacing(stage: HTMLElement, layout: SoloLayout) {
  const properties = [...Object.values(gapProperties), scrambleOffsetLimit];
  const originals = properties.map(property => ({
    property, value: stage.style.getPropertyValue(property), priority: stage.style.getPropertyPriority(property),
  }));
  const regions = [stage, ...stage.querySelectorAll<HTMLElement>(
    '.timing-surface, .timing-surface-scramble-top, .timing-surface-core, .timing-surface-sub, .timer-stage-source, .timer-solo-capture-preview, .timer-solo-after-timing, .timer-stage-footer',
  )];
  let frame: number | null = null;
  let lastMeasurement = '';
  const measurement = () => regions.map(element => {
    const rect = element.getBoundingClientRect();
    return `${rect.width},${rect.height},${element.scrollHeight},${element.clientHeight}`;
  }).join(';');
  const fit = () => {
    frame = null;
    if (!stage.clientHeight || measurement() === lastMeasurement) return;
    fitSoloSpacing(stage, layout);
    const scramble = stage.querySelector<HTMLElement>('.training-scramble-status, .scramble-text');
    if (scramble?.getClientRects().length) {
      // Recover the unshifted position inside the scroller after fitting gaps.
      // Keep a saved upward offset from placing any moves above its top edge.
      const offset = Number.parseFloat(getComputedStyle(scramble).top) || 0;
      const clearance = scramble.getBoundingClientRect().top - offset - stage.getBoundingClientRect().top + stage.scrollTop - stage.clientTop;
      stage.style.setProperty(scrambleOffsetLimit, `${-Math.max(0, Math.floor(clearance))}px`);
    }
    // Ignore observer notifications caused by this fit's own final geometry.
    lastMeasurement = measurement();
  };
  const schedule = () => { if (frame === null) frame = requestAnimationFrame(fit); };
  const observer = new ResizeObserver(schedule);
  regions.forEach(element => observer.observe(element));
  fit();
  return () => {
    observer.disconnect();
    if (frame !== null) cancelAnimationFrame(frame);
    originals.forEach(({ property, value, priority }) => {
      if (value) stage.style.setProperty(property, value, priority);
      else stage.style.removeProperty(property);
    });
  };
}
