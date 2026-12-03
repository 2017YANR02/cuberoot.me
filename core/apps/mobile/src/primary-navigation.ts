import { registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import type { InstalledAppHost } from '@cuberoot/app-ui';

type NativeNavigation = NonNullable<InstalledAppHost['primaryNavigation']>;
type NavigationId = Parameters<Parameters<NativeNavigation['addSelectListener']>[0]>[0];

const native = registerPlugin<{
  findOnPage(options: { query: string }): Promise<void>;
  setNavigation(options: { state: Parameters<NativeNavigation['render']>[0] }): Promise<{ rendered: boolean; standardTabs?: boolean }>;
  addListener(event: 'searchInput', listener: (event: { active: boolean; query: string }) => void): Promise<PluginListenerHandle>;
  addListener(event: 'select', listener: (event: { id: NavigationId }) => void): Promise<PluginListenerHandle>;
}>('PrimaryNavigation');

export const primaryNavigation: NativeNavigation = {
  findOnPage: query => native.findOnPage({ query }),
  async render(state) {
    const result = await native.setNavigation({ state });
    document.documentElement.toggleAttribute('data-ios-standard-tabs', result.standardTabs === true);
    return result.rendered;
  },
  addSearchInputListener: listener => native.addListener('searchInput', ({ active, query }) => listener(active ? query : null)),
  addSelectListener: listener => native.addListener('select', ({ id }) => listener(id)),
};
