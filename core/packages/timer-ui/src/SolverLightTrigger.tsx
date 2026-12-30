'use client';

import { Lightbulb } from 'lucide-react';

export function SolverLightTrigger({ label, expanded, disabled, onClick }: {
  label: string;
  expanded: boolean;
  disabled?: boolean;
  onClick(anchor: HTMLButtonElement): void;
}) {
  return (
    <button type="button" className="solver-panel-head solver-light-trigger" data-no-timer
      aria-label={label} aria-expanded={expanded} data-lit={expanded}
      disabled={disabled} onClick={event => onClick(event.currentTarget)}>
      <Lightbulb size={18} aria-hidden="true" />
    </button>
  );
}
