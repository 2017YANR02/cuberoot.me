import { observeFoldFrame, type FoldFrame } from '@cuberoot/timer-ui';

type HarmonyEventDetail = string | boolean;

const updateFold = observeFoldFrame();
window.addEventListener('cuberoot:fold-frame', event => updateFold((event as CustomEvent<FoldFrame>).detail));

const networkListeners = new Set<(connected: boolean) => void>();
const backListeners = new Set<() => void>();

window.addEventListener('cuberoot:network', (event) => {
  const detail = (event as CustomEvent<HarmonyEventDetail>).detail;
  if (typeof detail === 'boolean') networkListeners.forEach((listener) => listener(detail));
});

window.addEventListener('cuberoot:back', () => {
  backListeners.forEach((listener) => listener());
});

export function addNetworkEventListener(listener: (connected: boolean) => void): () => void {
  networkListeners.add(listener);
  return () => networkListeners.delete(listener);
}

export function addBackEventListener(listener: () => void): () => void {
  backListeners.add(listener);
  return () => backListeners.delete(listener);
}
