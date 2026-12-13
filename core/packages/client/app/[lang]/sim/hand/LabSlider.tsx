import type { CSSProperties } from 'react';

export function Slider({ label, value, onChange, min = 0, max = 100, unit = '%', step = 1, display }: {
  label: string; value: number; onChange(value: number): void; min?: number; max?: number; unit?: string; step?: number; display?: string;
}) {
  return (
    <label className="hl-slider">
      <span>{label}</span>
      <input className="playback-scrubber" type="range" aria-label={label} aria-valuetext={display} min={min} max={max} step={step} value={value}
        style={{ '--pct': ((value - min) / (max - min) * 100) + '%' } as CSSProperties}
        onChange={e => onChange(e.currentTarget.valueAsNumber)} />
      <span>{display ?? value + unit}</span>
    </label>
  );
}
