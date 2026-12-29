import { effectiveMs, formatEventMs, isMbldDnf, mbldPoints, type EventId, type Solve } from '@cuberoot/shared/timer';
import { useWorkspaceText } from '../localization';
import { multiBlindPointsLabel } from '../stats-labels';

// Keep timed/FMC values in the same units as averageOfN. For multi-blind,
// both zero points and a long solve with a high score are valid observations.
export function chartValue(solve: Solve): number {
  const ms = effectiveMs(solve);
  if (solve.event !== '333mbld' || !Number.isFinite(ms)) return ms;
  return isMbldDnf(solve) ? Infinity : mbldPoints(solve) ?? Infinity;
}

export function useChartLabel(event: EventId) {
  const tr = useWorkspaceText();
  return (value: number) => {
    if (event === '333mbld') return tr(multiBlindPointsLabel(Number(value.toFixed(2))));
    const label = formatEventMs(event, value);
    return event === '333fm' ? tr({ en: label + ' moves', zh: label + ' 步' }) : label;
  };
}

// Leave room for the widest tick on narrow viewports (13px tabular digits).
export function tickMargin(...labels: string[]) {
  return Math.max(40, 9 + Math.max(...labels.map(label => label.length)) * 8);
}

export function chartRange(min: number, max: number, event: EventId, fraction: number) {
  if (event === '333mbld' || event === '333fm') {
    const unit = event === '333mbld' ? 1 : 1000;
    const pad = Math.max(unit, Math.ceil((max - min) * fraction / unit) * unit);
    return [Math.max(0, Math.floor(min / unit) * unit - pad), Math.ceil(max / unit) * unit + pad];
  }
  const pad = max === min ? Math.max(min * 0.05, 100) : (max - min) * fraction;
  return [Math.max(0, min - pad), max + pad];
}
