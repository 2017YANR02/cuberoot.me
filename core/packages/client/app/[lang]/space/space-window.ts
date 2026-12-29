// WebKit can keep drawing a completely visible window behind another app.
// Use the same suspension path as hidden tabs, including the island and audio.
const activityEvent = 'space:activity';

export function spaceHidden() {
  return document.hidden || (process.env.NEXT_PUBLIC_SPACE_OFFLINE === '1' &&
    document.documentElement.hasAttribute('data-space-inactive'));
}

export function watchSpaceWindow(change: () => void, signal?: AbortSignal) {
  document.addEventListener('visibilitychange', change, { signal });
  if (process.env.NEXT_PUBLIC_SPACE_OFFLINE === '1') {
    document.addEventListener(activityEvent, change, { signal });
  }
  return () => {
    document.removeEventListener('visibilitychange', change);
    document.removeEventListener(activityEvent, change);
  };
}
