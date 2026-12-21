import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { observeFoldFrame, setHostViewportLayout, type FoldFrame, type HostViewportLayout } from '@cuberoot/timer-ui';

type Layout = Partial<HostViewportLayout> | FoldFrame;

const viewport = registerPlugin<{
  getLayout(): Promise<Layout>;
  addListener(event: 'keyboardChanged', listener: (state: { top?: number }) => void): Promise<PluginListenerHandle>;
  addListener(event: 'layoutChanged', listener: (layout: Layout) => void): Promise<unknown>;
}>('ViewportLayout');

export function addDockedKeyboardListener(listener: (top: number | null) => void) {
  return viewport.addListener('keyboardChanged', ({ top }) => {
    listener(typeof top === 'number' && Number.isFinite(top) ? top : null);
  });
}

/** Subscribe before requesting the initial frame, including cold launches. */
export async function initializeViewportLayout() {
  const platform = Capacitor.getPlatform();
  if (platform !== 'ios' && platform !== 'android') return;
  const fold = platform === 'android' ? observeFoldFrame() : undefined;
  const apply = (value: Layout) => {
    if ('expanded' in value) fold?.(value);
    else setHostViewportLayout(value.bounds && value.content ? value as HostViewportLayout : null);
  };
  let revision = 0;
  try {
    await viewport.addListener('layoutChanged', value => { revision++; apply(value); });
    const requestRevision = revision;
    const initial = await viewport.getLayout();
    if (revision === requestRevision) apply(initial);
  } catch {
    // Optional geometry must never prevent the offline timer from opening.
    setHostViewportLayout(null);
  }
}
