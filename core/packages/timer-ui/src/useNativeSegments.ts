import { useLayoutEffect, useRef, type ReactNode } from 'react';

export type SegmentChoice<T extends string | number> = {
  value: T;
  label: ReactNode;
  title?: string;
  iconOnly?: boolean;
  disabled?: boolean;
};

/** Attach to the viewport wrapping a single group, with one button per choice. */
export function useNativeSegments<T extends string | number>(
  options: readonly SegmentChoice<T>[], value: T | null | undefined, ariaLabel?: string, role?: 'tablist',
) {
  const viewport = useRef<HTMLDivElement>(null);
  // The installed app can request the controlled model across WebKit worlds.
  // Plain web clients never serialize it. Glisse remains the layout and fallback.
  const connected = useRef(false);
  useLayoutEffect(() => {
    const host = viewport.current;
    if (!host) return;
    connected.current = !host.dispatchEvent(new Event('cuberoot:segments:v1', { bubbles: true, cancelable: true }));
    if (!connected.current) return;
    return () => { delete host.dataset.crSegments; };
  }, []);
  useLayoutEffect(() => {
    const host = viewport.current;
    if (!connected.current || !host) return;
    if (role === 'tablist') {
      if (host.dataset.crSegments !== 'web') host.dataset.crSegments = 'web';
      return;
    }
    const labels = options.some(option => typeof option.label !== 'string' || option.iconOnly)
      ? host.querySelectorAll<HTMLElement>('button .site-segment-label') : undefined;
    const selected = options.findIndex(option => option.value === value);
    const items = options.map((option, index) => {
      const element = labels?.[index];
      const icon = option.iconOnly && Array.from(element?.querySelector('svg')?.classList ?? [])
        .find(name => name.startsWith('lucide-'))?.slice(7);
      const label = typeof option.label === 'string' ? option.label : element?.textContent?.trim();
      return {
        key: JSON.stringify(option.value),
        label: option.iconOnly ? option.title : label,
        icon: icon || '', disabled: !!option.disabled,
      };
    });
    const eligible = selected >= 0 && items.length > 1 && items.every(item => item.label);
    const model = eligible ? JSON.stringify({ name: ariaLabel ?? '', items, selected }) : 'web';
    if (host.dataset.crSegments !== model) host.dataset.crSegments = model;
  });
  return viewport;
}
