'use client';

import { SegmentedControl, TabBar } from '@app-foundation/ui-controls/glisse';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useTimerHaptic } from './timer-haptics';
import { useNativeSegments, type SegmentChoice as Choice } from './useNativeSegments';
import './LiquidGlassChips.css';

type Key = string | number;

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
  const haptic = useTimerHaptic();
  const options: readonly Choice<T>[] = props.getLabel
    ? props.items.map(item => ({ value: item, label: props.getLabel(item) }))
    : props.items;
  const [pending, setPending] = useState<{ from: T | null | undefined; to: T } | null>(null);
  // The hold applies only to the value it was made from, so an external change masks nothing.
  const pendingActive = pending !== null && Object.is(props.value, pending.from)
    && options.some(option => Object.is(option.value, pending.to) && !option.disabled);
  const effectiveValue = pendingActive ? pending.to : props.value;
  useEffect(() => {
    if (pending === null) return;
    if (!pendingActive) {
      setPending(null);
      return;
    }
    // Fall back to the parent's value if a controlled caller declines the selection.
    const timer = window.setTimeout(() => setPending(null), 250);
    return () => window.clearTimeout(timer);
  }, [pending, pendingActive]);
  const viewport = useNativeSegments(options, effectiveValue, props.ariaLabel, props.role);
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
    const updateEdges = () => {
      const remaining = host.scrollWidth - host.clientWidth - host.scrollLeft;
      host.style.setProperty('--segment-left', `${Math.max(0, Math.min(28, host.scrollLeft))}px`);
      host.style.setProperty('--segment-right', `${Math.max(0, Math.min(28, remaining))}px`);
    };
    const fit = () => {
      const minimum = Math.ceil(Math.max(...labels.map(label => label.offsetWidth))) + 12;
      const preferred = Math.max(nativeWidth, minimum);
      const width = `${preferred * labels.length}px`;
      if (host.style.width !== width) host.style.width = width;
      const available = host.clientWidth;
      if (!available) return;
      const slot = Math.max(minimum, Math.min(preferred, available / labels.length));
      if (slot === nativeWidth) bar.style.removeProperty('--lg-tab-width');
      else bar.style.setProperty('--lg-tab-width', `${slot}px`);
      host.toggleAttribute('data-overflow', minimum * labels.length > available);
      updateEdges();
    };
    host.addEventListener('scroll', updateEdges, { passive: true });
    fit();
    // Font changes can resize both the labels and their observed parent.
    // Keep the first layout synchronous, then batch later writes outside observer delivery.
    let frame = 0;
    const observer = new ResizeObserver(() => {
      if (!frame) frame = requestAnimationFrame(() => {
        frame = 0;
        fit();
      });
    });
    observer.observe(host);
    labels.forEach(label => observer.observe(label));
    return () => {
      host.removeEventListener('scroll', updateEdges);
      host.style.removeProperty('--segment-left');
      host.style.removeProperty('--segment-right');
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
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
    const inset = Math.min(28, Math.max(0, (bounds.width - selected.width) / 2));
    if (selected.left < bounds.left + inset) host.scrollLeft += selected.left - bounds.left - inset;
    else if (selected.right > bounds.right - inset) host.scrollLeft += selected.right - bounds.right + inset;
  }, [keys, effectiveValue]);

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
        value={effectiveValue == null ? null : JSON.stringify(effectiveValue)}
        onValueChange={key => {
          const option = options.find(item => JSON.stringify(item.value) === key);
          if (option && !option.disabled && !control.current?.closest('fieldset:disabled')) {
            if (!Object.is(option.value, effectiveValue)) {
              haptic('selection');
              // Hold the target synchronously so Glisse cancels its next-rAF settle
              // even when URL-backed callers (e.g. nuqs) commit on a later frame.
              setPending({ from: props.value, to: option.value });
            }
            props.onChange(option.value);
          }
        }}
        onClick={props.onCommit && (event => {
          if (!event.defaultPrevented && (event.target as Element).closest('button:enabled')) props.onCommit?.();
        })}
      />
    </div>
  );
}
