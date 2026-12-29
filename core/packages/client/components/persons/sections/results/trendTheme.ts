import { useEffect, useState } from 'react';
import { readEffective } from '@/lib/theme';

// Canvas does not resolve the site's CSS variables. Read them again after
// palette previews, including transitions within the same light/dark scheme.
function trendTheme(dark: boolean, style?: CSSStyleDeclaration) {
  const text = style?.getPropertyValue('--foreground').trim() || (dark ? '#ededed' : '#171717');
  const panel = style?.getPropertyValue('--popover').trim() || (dark ? '#262626' : '#ffffff');
  const border = style?.getPropertyValue('--muted-foreground').trim() || (dark ? '#a3a3a3' : '#737373');
  const blue = dark ? '#8abbff' : '#145cb2';
  const green = dark ? '#6ae5ae' : '#087653';
  const red = dark ? '#ff898a' : '#bf2339';
  const shadow = { lineStyle: { color: border }, areaStyle: { color: border } };
  return {
    blue, green, red, panel,
    ranks: [blue, dark ? '#cbacff' : '#7034ac', dark ? '#f8da76' : '#936101',
      red, dark ? '#6fdce9' : '#006f83', green] as const,
    tooltip: { confine: true, backgroundColor: panel, borderColor: border, textStyle: { color: text } },
    legend: { textStyle: { color: text }, pageTextStyle: { color: text }, pageIconColor: text, pageIconInactiveColor: border },
    axis: {
      axisLine: { lineStyle: { color: border } }, axisTick: { lineStyle: { color: border } },
      nameTextStyle: { color: text },
    },
    label: { color: text },
    zoom: [
      { type: 'inside', xAxisIndex: 0, start: 0, end: 100 },
      { type: 'slider', xAxisIndex: 0, height: 20, bottom: 20, start: 0, end: 100,
        textStyle: { color: text }, borderColor: border, backgroundColor: panel,
        dataBackground: shadow, selectedDataBackground: shadow,
        handleStyle: { color: panel, borderColor: blue }, moveHandleStyle: { color: blue },
        fillerColor: dark ? 'rgba(138,187,255,0.22)' : 'rgba(20,92,178,0.14)' },
    ],
  };
}

export function useTrendTheme(active: boolean) {
  const [theme, setTheme] = useState(() => trendTheme(false));
  useEffect(() => {
    if (!active) return;
    const root = document.documentElement;
    const update = () => setTheme(trendTheme(readEffective() === 'dark', getComputedStyle(document.body)));
    const transition = (e: TransitionEvent) => {
      if ((e.target === root || e.target === document.body) && e.propertyName.startsWith('--')) update();
    };
    const media = matchMedia('(prefers-color-scheme: dark)');
    const observer = new MutationObserver(update);
    observer.observe(root, { attributes: true,
      attributeFilter: ['data-theme', 'data-palette', 'data-palette-scheme', 'data-contrast', 'data-appearance-preview'] });
    root.addEventListener('transitionend', transition);
    media.addEventListener('change', update);
    update();
    return () => {
      observer.disconnect();
      root.removeEventListener('transitionend', transition);
      media.removeEventListener('change', update);
    };
  }, [active]);
  return theme;
}
