'use client';

import { SegmentedControl, TabBar } from 'glisse';
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import './LiquidGlassChips.css';

type Key = string | number;
type Choice<T extends Key> = { value: T; label: ReactNode; title?: string; iconOnly?: boolean; disabled?: boolean };

type Choices<T extends Key> =
  | { items: readonly T[]; getLabel: (item: T) => ReactNode }
  | { items: readonly Choice<T>[]; getLabel?: undefined };

type Props<T extends Key> = Choices<T> & {
  value: NoInfer<T> | null | undefined;
  onChange: (value: T) => void;
  ariaLabel?: string;
  controls?: string;
  className?: string;
  role?: 'tablist';
  onCommit?: () => void;
};

export default function LiquidGlassChips<T extends Key>(props: Props<T>) {
  const options: readonly Choice<T>[] = props.getLabel
    ? props.items.map(item => ({ value: item, label: props.getLabel(item) }))
    : props.items;
  const viewport = useRef<HTMLDivElement>(null);
  const control = useRef<HTMLDivElement>(null);
  const keys = JSON.stringify(options.map(option => option.value));
  useLayoutEffect(() => {
    const host = viewport.current;
    const bar = control.current;
    if (!host || !bar || props.role === 'tablist') return;
    const labels = Array.from(bar.querySelectorAll<HTMLElement>('button .site-segment-label'));
    if (!labels.length) return;
    const nativeWidth = parseFloat(getComputedStyle(bar).getPropertyValue('--lg-tab-width'));
    if (!nativeWidth) return;
    const fit = () => {
      const minimum = Math.ceil(Math.max(...labels.map(label => label.offsetWidth))) + 12;
      const preferred = Math.max(nativeWidth, minimum);
      host.style.width = `${preferred * labels.length}px`;
      if (!host.clientWidth) return;
      const slot = Math.max(minimum, Math.min(preferred, host.clientWidth / labels.length));
      if (slot === nativeWidth) bar.style.removeProperty('--lg-tab-width');
      else bar.style.setProperty('--lg-tab-width', `${slot}px`);
      host.toggleAttribute('data-overflow', minimum * labels.length > host.clientWidth);
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(host);
    labels.forEach(label => observer.observe(label));
    return () => {
      observer.disconnect();
      host.style.removeProperty('width');
      host.removeAttribute('data-overflow');
      bar.style.removeProperty('--lg-tab-width');
    };
  }, [keys, props.role]);
  // Keep the selected choice in the visible part of a narrow toolbar.
  useLayoutEffect(() => {
    const host = viewport.current;
    const button = control.current?.querySelector<HTMLButtonElement>('button[data-selected]');
    if (!host?.hasAttribute('data-overflow') || !button) return;
    const bounds = host.getBoundingClientRect();
    const selected = button.getBoundingClientRect();
    if (selected.left < bounds.left) host.scrollLeft += selected.left - bounds.left;
    else if (selected.right > bounds.right) host.scrollLeft += selected.right - bounds.right;
  }, [keys, props.value]);

  // Glisse 1.0 accepts labels and keys. Preserve the native disabled button
  // state for choices that depend on permissions or available data.
  useLayoutEffect(() => {
    const buttons = control.current?.querySelectorAll('button');
    options.forEach((option, index) => {
      const button = buttons?.[index];
      if (button) button.disabled = !!option.disabled;
    });
  }, [options]);

  const Control = props.role === 'tablist' ? TabBar : SegmentedControl;
  return (
    <div className={['segment-viewport', props.className].filter(Boolean).join(' ')} ref={viewport}>
      <Control
        ref={control}
        data-corner-shape="native"
        aria-label={props.ariaLabel}
        aria-controls={props.controls}
        items={options.map(({ value, label, title, iconOnly, disabled }) => ({
          value: JSON.stringify(value),
          label: <span className="site-segment-label" title={title} data-disabled={disabled || undefined}
            role={iconOnly ? 'img' : undefined} aria-label={iconOnly ? title : undefined}>{label}</span>,
        }))}
        value={props.value == null ? null : JSON.stringify(props.value)}
        onValueChange={key => {
          const option = options.find(item => JSON.stringify(item.value) === key);
          if (option && !option.disabled && !control.current?.closest('fieldset:disabled')) props.onChange(option.value);
        }}
        onClick={props.onCommit && (event => {
          if (!event.defaultPrevented && (event.target as Element).closest('button:enabled')) props.onCommit?.();
        })}
      />
    </div>
  );
}
