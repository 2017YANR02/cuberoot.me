'use client';

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { publicBackgroundAsset } from './background-asset';
import { WallpaperPicker } from './WallpaperPicker';
import { useWallpaperId } from './wallpaper';
import { SceneOptions } from './scenes/SceneOptions';
import { useDropSound } from './scenes/drop-sound';
import { Check, Monitor, Moon, Sun, Volume2, VolumeX } from 'lucide-react';
import { HexColorPicker } from 'react-colorful';
import { CompactSelect } from '@cuberoot/timer-ui/compact-select';
import { TimerPillToggle } from '@cuberoot/timer-ui';
import BoolToggle from '@cuberoot/timer-ui/bool-toggle';
import LiquidGlassChips from '@cuberoot/timer-ui/liquid-glass-chips';
import {
  ACCENT_COLORS, findAccentColor, PALETTES, HOME_BACKGROUNDS,
  resolveHomeBackground, type AccentId, type AppearancePreferences, type HomeBackgroundChoice,
} from '@cuberoot/shared/appearance';
import '@cuberoot/timer-ui/compact-select.css';
import './app-appearance-settings.css';
import './settings-typography.css';
import { readRememberedAppearanceBackground } from './appearance-storage';

type Language = AppearancePreferences['locale'];
type Patch = Partial<AppearancePreferences>;
type Preview = (patch: Patch | null) => void;

type AppearanceOption = { value: string; name: string; swatch?: string; icon?: string };

// Only the installed Apple settings page requests this model. Keep the web
// picker as the layout anchor and use the same callbacks for both presenters.
function useAppearanceMenu(name: string, options: AppearanceOption[], value: string, select: (value: string) => void) {
  const row = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const host = row.current?.querySelector<HTMLElement>('.accent-color-select-value');
    if (!host || host.dispatchEvent(new Event('cuberoot:appearance-menu:v1', { bubbles: true, cancelable: true }))) return;
    const items = options.map(({ value: key, name: label, swatch, icon = '' }) => ({ key, label, swatch, icon, disabled: false }));
    host.dataset.crMenu = JSON.stringify({ name, items, selected: items.findIndex(item => item.key === value) });
    const choose = (event: Event) => {
      const key = (event as CustomEvent<string>).detail;
      if (items.some(item => item.key === key)) select(key);
    };
    host.addEventListener('cuberoot:appearance-choice', choose);
    return () => {
      host.removeEventListener('cuberoot:appearance-choice', choose);
      delete host.dataset.crMenu;
    };
  });
  return row;
}

export function AppearanceThemeControl({ language, theme, palette, onChange, onPreview }: {
  language: Language; theme: AppearancePreferences['theme']; palette: AppearancePreferences['palette'];
  onChange: (patch: Patch) => void; onPreview?: Preview;
}) {
  const options = [
    { value: 'system', name: { zh: '跟随系统', en: 'System' }[language], icon: 'monitor', image: <Monitor size={18} /> },
    { value: 'dark', name: { zh: '深色', en: 'Dark' }[language], icon: 'moon', image: <Moon size={18} /> },
    { value: 'light', name: { zh: '浅色', en: 'Light' }[language], icon: 'sun', image: <Sun size={18} /> },
    ...PALETTES.map(item => ({ value: item.id, name: item[language], swatch: item.swatch[1],
      image: <i className="accent-color-select-swatch" style={{ background: item.swatch[1] }} aria-hidden="true" /> })),
  ].map(item => ({ ...item, label: <span className="accent-color-label">{item.image}{item.name}</span> }));
  const value = palette ?? theme;
  const patch = (selected: string): Patch => selected === 'system' || selected === 'light' || selected === 'dark'
    ? { theme: selected, palette: null } : { palette: PALETTES.find(item => item.id === selected)!.id };
  const label = { zh: '外观', en: 'Appearance' }[language];
  const select = (selected: string) => onChange(patch(selected));
  const row = useAppearanceMenu(label, options, value, select);
  return <div ref={row} className="accent-color-select"><span>{label}</span>
    <CompactSelect className="accent-color-select-value" popupClassName="settings-typography accent-color-menu"
      ariaLabel={label} value={value} label={options.find(item => item.value === value)?.label}
      mobileSheet showArrow
      items={options.map(item => ({ value: item.value, label: <span className="accent-color-option">
        <Check className="accent-color-check" aria-hidden="true" />{item.label}</span> }))}
      onPreview={selected => onPreview?.(selected === null ? null : patch(selected))}
      onOpenChange={open => { if (!open) onPreview?.(null); }} onChange={select} />
  </div>;
}

export function AppearanceAccentControl({ language, value, onChange, onPreview }: {
  language: Language; value: AccentId | null; onChange: (value: AccentId | null) => void;
  onPreview?: (value: AccentId | null | undefined) => void;
}) {
  const [customHex, setCustomHex] = useState<string>(value?.startsWith('#') ? value : ACCENT_COLORS[0].swatch);
  const custom = value?.startsWith('#') ?? false;
  useEffect(() => { if (value?.startsWith('#')) setCustomHex(value); }, [value]);
  const options = [
    { value: '', name: { zh: '跟随配色', en: 'Follow color theme' }[language], swatch: 'var(--accent)' },
    ...ACCENT_COLORS.map(color => ({ value: color.id, name: color[language], swatch: color.swatch })),
    { value: 'custom', name: { zh: '自定义', en: 'Custom' }[language], swatch: customHex },
  ];
  const current = options.find(option => option.value === (custom ? 'custom' : value ?? '')) ?? options[0];
  const colorLabel = (option: typeof current) => <span className="accent-color-label">
    <i className="accent-color-select-swatch" style={{ background: option.swatch }} aria-hidden="true" /><span>{option.name}</span>
  </span>;
  const resolve = (selected: string) => findAccentColor(selected === 'custom' ? customHex : selected)?.id ?? null;
  const label = { zh: '强调色', en: 'Accent color' }[language];
  const select = (selected: string) => onChange(resolve(selected));
  const row = useAppearanceMenu(label, options, current.value, select);
  return <div ref={row} className="accent-color-select"><span>{label}</span><div className="accent-color-controls">
    <CompactSelect className="accent-color-select-value" popupClassName="settings-typography accent-color-menu"
      label={colorLabel(current)} value={custom ? 'custom' : value ?? ''} ariaLabel={label}
      mobileSheet showArrow
      items={options.map(option => ({ value: option.value, label: <span className="accent-color-option">
        <Check className="accent-color-check" aria-hidden="true" />{colorLabel(option)}</span> }))}
      onPreview={selected => onPreview?.(selected === null ? undefined : resolve(selected))}
      onOpenChange={open => { if (!open) onPreview?.(undefined); }} onChange={select} />
    {custom && <div className="accent-color-custom">
      <CompactSelect className="accent-color-picker-trigger" popupClassName="settings-typography accent-color-menu accent-color-picker"
        ariaLabel={{ zh: '自定义强调色', en: 'Custom accent color' }[language]}
        label={<i className="accent-color-select-swatch" style={{ background: value ?? customHex }} aria-hidden="true" />}
        items={[]} onChange={() => {}} showArrow={false} unstyledTrigger
        panelContent={<HexColorPicker color={value ?? customHex} onChange={color => onChange(color as AccentId)} />} />
      <input className="accent-color-hex-input" type="text" value={customHex} maxLength={7} spellCheck={false}
        aria-label={{ zh: 'HEX 色值', en: 'HEX color' }[language]} aria-invalid={!findAccentColor(customHex)}
        onChange={event => {
          setCustomHex(event.target.value);
          const color = findAccentColor(event.target.value);
          if (color?.id.startsWith('#')) onChange(color.id);
        }} onBlur={() => setCustomHex(value ?? ACCENT_COLORS[0].swatch)}
        onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur(); }} />
    </div>}
  </div></div>;
}

export function AppearanceBackdropControls({ language, enabled, contrast, onEnabledChange, onContrastChange }: {
  language: Language; enabled: boolean; contrast: AppearancePreferences['contrast'];
  onEnabledChange: (enabled: boolean) => void; onContrastChange: (value: AppearancePreferences['contrast']) => void;
}) {
  const backdropLabel = { zh: '底图', en: 'Backdrop' }[language];
  return <><div className="appearance-background-row"><span>{backdropLabel}</span>
    <LiquidGlassChips
      ariaLabel={backdropLabel}
      value={enabled ? 'image' : 'solid'}
      items={[
        { value: 'solid' as const, label: { zh: '纯色', en: 'Solid color' }[language] },
        { value: 'image' as const, label: { zh: '背景', en: 'Background' }[language] },
      ]}
      onChange={mode => onEnabledChange(mode === 'image')}
    /></div>
    <BoolToggle value={contrast === 'soft'} onChange={enabled => onContrastChange(enabled ? 'soft' : 'normal')}
      renderSwitch={props => <span style={{ display: 'inline-flex' }} data-cr-toggle={props.value}>
        <TimerPillToggle {...props} />
      </span>}
      label={{ zh: '低对比度', en: 'Low contrast' }[language]} />
  </>;
}

export function AppearanceBackgroundControl({ language, choice, scheme, backgroundAsset = publicBackgroundAsset, onChange, onPreview, dynamicOptions, onApplyPhoto, managePhotos }: {
  language: Language; choice: HomeBackgroundChoice; scheme: 'light' | 'dark'; backgroundAsset?: typeof publicBackgroundAsset; dynamicOptions?: ReactNode;
  managePhotos?: () => void;
  onApplyPhoto: (both: boolean) => void;
  onChange: (choice: HomeBackgroundChoice) => void; onPreview?: (choice: HomeBackgroundChoice | null) => void;
}) {
  const active = useWallpaperId(scheme, choice) || (managePhotos && choice === 'auto') ? undefined : resolveHomeBackground(choice, scheme);
  return <div className="site-background-control" role="group" aria-label={{ zh: '全站背景', en: 'Site background' }[language]}>
    {/* Keep the last preview across the gutters between rows and columns. */}
    <div className="site-background-grid" onPointerLeave={() => onPreview?.(null)}>
      <WallpaperPicker managePhotos={managePhotos} language={language} scheme={scheme} choice={choice} onApply={onApplyPhoto} onPreviewEnd={() => onPreview?.(null)} />
      {dynamicOptions}
      {dynamicOptions && <strong className="site-background-category">{{ zh: '静态', en: 'Static' }[language]}</strong>}
      {HOME_BACKGROUNDS.map(item => <button key={item.id} type="button"
      aria-pressed={active?.id === item.id} className="site-background-option"
      onPointerEnter={event => { if (event.pointerType !== 'touch') onPreview?.(item.id); }}
      onFocus={() => onPreview?.(item.id)} onBlur={() => onPreview?.(null)}
      onClick={() => onChange(item.id)}>
      <img src={backgroundAsset(`${item.id}-thumb`)} alt="" width={160} height={90} loading="lazy" decoding="async" />
      <span className="site-background-caption"><span>{item[language]}</span>
        <span className="site-background-check">{active?.id === item.id && <Check size={13} />}</span></span>
    </button>)}</div>
  </div>;
}

export interface AppearanceSettingsProps {
  value: AppearancePreferences;
  effectiveTheme: 'light' | 'dark';
  onChange: (patch: Patch) => void;
  onPreview?: Preview;
  backgroundAsset?: typeof publicBackgroundAsset;
  onOpenWater?: () => void;
}

/** Controlled controls shared by the website and installed clients; hosts own persistence. */
export function AppearanceSettings({ value, effectiveTheme, onChange, onPreview, backgroundAsset, onOpenWater }: AppearanceSettingsProps) {
  const backgroundKey = effectiveTheme === 'dark' ? 'darkBackground' : 'lightBackground';
  const choice = value[backgroundKey];
  const enabled = choice !== 'none';
  const [sound, toggleSound] = useDropSound();
  const SoundIcon = sound ? Volume2 : VolumeX;
  return <div className="appearance-settings-body">
    <div className="appearance-setting-rows">
      <AppearanceThemeControl language={value.locale} theme={value.theme} palette={value.palette} onChange={onChange} onPreview={onPreview} />
      <AppearanceAccentControl language={value.locale} value={value.accent} onChange={accent => onChange({ accent })}
        onPreview={accent => onPreview?.(accent === undefined ? null : { accent })} />
      <AppearanceBackdropControls language={value.locale} enabled={enabled} contrast={value.contrast}
        onEnabledChange={enabled => onChange({ [backgroundKey]: enabled ? readRememberedAppearanceBackground(effectiveTheme) : 'none' })}
        onContrastChange={contrast => onChange({ contrast })} />
    </div>
    {enabled && <AppearanceBackgroundControl language={value.locale} choice={choice} scheme={effectiveTheme} backgroundAsset={backgroundAsset}
      onApplyPhoto={both => onChange(both ? { lightBackground: 'auto', darkBackground: 'auto' } : { [backgroundKey]: 'auto' })}
      dynamicOptions={<SceneOptions language={value.locale} theme={effectiveTheme} scene={value.homeScene ?? 'tide'} choice={choice}
        onSelect={homeScene => onChange({ [backgroundKey]: 'transparent', homeScene })}
        onPreview={homeScene => onPreview?.(homeScene ? { [backgroundKey]: 'transparent', homeScene } : null)}>
        {onOpenWater && <button type="button" className="scene-demo-link" onClick={onOpenWater}>
          {{ zh: '双源干涉', en: 'Wave interference' }[value.locale]}
        </button>}
        <button type="button" className="water-sound" aria-label={{ zh: '水滴声', en: 'Water drop sounds' }[value.locale]}
          aria-pressed={sound} onClick={toggleSound}><SoundIcon size={18} aria-hidden /></button>
      </SceneOptions>}
      onChange={choice => onChange({ [backgroundKey]: choice })}
      onPreview={choice => onPreview?.(choice === null ? null : { [backgroundKey]: choice })} />}
  </div>;
}
