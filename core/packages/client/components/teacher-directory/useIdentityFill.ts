import { useLayoutEffect, useRef, useState } from 'react';
import type { IdentityLayoutSpec } from '@cuberoot/shared/platform';

type Fit = { lead: number; specialties: number };

export function useIdentityFill(spec: IdentityLayoutSpec, contentKey: string, tags: number, emptyBiography: boolean, activeRows?: number) {
  const fill = useRef<HTMLDivElement>(null);
  const probe = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState<{ key: string; fit: Fit }>();

  useLayoutEffect(() => {
    const resources = probe.current;
    const main = fill.current;
    if (!resources || !main) return;
    const measure = () => {
      const { width, height } = main.getBoundingClientRect();
      const gap = parseFloat(getComputedStyle(main).rowGap) || 0;
      const next = { lead: 0, specialties: 0 };
      let available = height;
      const chips = resources.querySelector<HTMLElement>('[data-probe="specialties"]');
      if (chips && spec.fill.includes('specialties') && width > 0) {
        chips.style.inlineSize = `${width}px`;
        const rowHeight = chips.getBoundingClientRect().height;
        if (rowHeight <= available + .25) {
          if (!tags) next.specialties = 1;
          else {
            const elements = [...chips.querySelectorAll<HTMLElement>('[data-chip]')];
            const more = chips.querySelector<HTMLElement>('[data-more]')!;
            const chipGap = parseFloat(getComputedStyle(chips).columnGap) || 0;
            const widths = elements.map(chip => chip.getBoundingClientRect().width + chipGap);
            let needed = widths.reduce((sum, chipWidth) => sum + chipWidth, -chipGap);
            let count = tags;
            while (count > 0) {
              if (count < tags) more.textContent = `+${tags - count}`;
              if (needed + (count < tags ? chipGap + more.getBoundingClientRect().width : 0) <= width + .25) break;
              needed -= widths[--count];
            }
            next.specialties = count || (more.getBoundingClientRect().width <= width ? -1 : 0);
          }
          if (next.specialties) available -= rowHeight + gap;
        }
      }
      const lead = resources.querySelector<HTMLElement>('[data-probe="lead"]');
      if (lead && spec.leadLines && width > 0) {
        lead.style.inlineSize = `${width}px`;
        const style = getComputedStyle(lead);
        const line = parseFloat(style.lineHeight);
        const padding = parseFloat(style.paddingBlockStart) + parseFloat(style.paddingBlockEnd);
        const textHeight = lead.getBoundingClientRect().height - padding;
        const natural = Math.round(textHeight / line);
        const desired = Math.min(spec.leadLines, activeRows ?? (emptyBiography ? 2 : natural));
        if (desired && available - padding + .25 < line && height - padding + .25 >= line) {
          next.specialties = 0;
          available = height;
        }
        next.lead = Math.max(0, Math.min(desired, Math.floor((available - padding + .25) / line)));
      }
      setMeasured(current => current?.key === contentKey && current.fit.lead === next.lead && current.fit.specialties === next.specialties
        ? current : { key: contentKey, fit: next });
    };
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure);
    observer?.observe(main);
    document.fonts?.addEventListener('loadingdone', measure);
    return () => {
      observer?.disconnect();
      document.fonts?.removeEventListener('loadingdone', measure);
    };
  }, [spec.fill, spec.leadLines, contentKey, tags, emptyBiography, activeRows]);

  return { fill, probe, fit: measured?.key === contentKey ? measured.fit : undefined };
}
