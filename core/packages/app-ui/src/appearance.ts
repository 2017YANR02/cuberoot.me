/** Browser-only appearance adapter shared by the website and installed shell.
 * Import this entry directly; it does not load the App or timer product. */
export {
  applyAppearanceThemeRoot,
  applyAppearancePaletteRoot,
  applyAppearanceContrastRoot,
  applyAppearancePreferences,
} from './appearance-apply';

export { useHoverDisclosure } from '@app-foundation/ui-controls/hover-disclosure';
export {
  Glass, Button as GlassButton, Slider as GlassSlider, Switch as GlassSwitch,
  SegmentedControl as GlassSegmentedControl, TabBar as GlassTabBar, Toolbar as GlassToolbar,
} from '@app-foundation/ui-controls/glisse';
export { animateGlassMorph } from '@app-foundation/ui-controls/glass-morph';
export { runViewTransition } from './view-transition';
export { setAccentRoot } from './appearance-accent';
export { SceneOptions, HOME_SCENES } from './scenes/SceneOptions';
export { useDropSound } from './scenes/drop-sound';
export { SceneCanvas } from './scenes/SceneCanvas';
export { AppearanceBackground } from './AppearanceBackground';
export { AppearanceSettings, AppearanceThemeControl, AppearanceAccentControl, AppearanceBackgroundControl, AppearanceBackdropControls } from './AppearanceSettings';
export { AppAppearanceSettings } from './AppAppearanceSettings';
export { PrimaryNavigationOptics } from './PrimaryNavigationOptics';

export { APPEARANCE_CHANGE_EVENT, readAppearancePreferences, persistAppearancePreferences, readRememberedAppearanceBackground } from './appearance-storage';

export { WallpaperPicker } from './WallpaperPicker';
export { useWallpaperId } from './wallpaper';
