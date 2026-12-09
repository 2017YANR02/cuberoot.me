import { tr } from '@/i18n/tr';

type FullscreenDocument = Document & {
  webkitFullscreenElement?: Element;
  webkitExitFullscreen?: () => void;
};
type FullscreenTarget = HTMLElement & { webkitRequestFullscreen?: () => void };

export function canRequestPageFullscreen(target: FullscreenTarget) {
  return Boolean(target.requestFullscreen ?? target.webkitRequestFullscreen);
}

export function fullscreenElement(doc: FullscreenDocument = document) {
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

export function observeFullscreen(change: () => void) {
  document.addEventListener('fullscreenchange', change);
  document.addEventListener('webkitfullscreenchange', change);
  change();
  return () => {
    document.removeEventListener('fullscreenchange', change);
    document.removeEventListener('webkitfullscreenchange', change);
  };
}

export async function togglePageFullscreen(target: FullscreenTarget | null, onError: (message: string) => void) {
  if (!target) return;
  const doc: FullscreenDocument = target.ownerDocument;
  try {
    if (fullscreenElement(doc) === target) {
      const exit = doc.exitFullscreen ?? doc.webkitExitFullscreen;
      if (exit) { await exit.call(doc); return; }
    } else {
      const enter = target.requestFullscreen ?? target.webkitRequestFullscreen;
      if (enter) { await enter.call(target); return; }
    }
    onError(tr({ zh: '此浏览器不支持页面全屏。', en: 'This browser does not support page fullscreen.' }));
  } catch {
    onError(tr({ zh: '浏览器未能切换全屏，请重试。', en: 'Could not switch fullscreen mode. Please try again.' }));
  }
}
