/** Restrict native audio policy changes to our own video review frame. */
export function listenForPreviewAudio(bridge: Pick<CubeRootHarmonyBridge, 'setMutedPreview'>) {
  let owner: HTMLIFrameElement | undefined;
  const removed = new MutationObserver(() => {
    if (owner && !owner.isConnected) reset();
  });
  function reset() {
    if (!owner) return;
    removed.disconnect();
    owner = undefined;
    void bridge.setMutedPreview('false').catch(() => {});
  }
  window.addEventListener('message', event => {
    if (event.origin !== 'https://cuberoot.me' || event.data?.type !== 'cuberoot:harmony:muted-preview'
      || typeof event.data.active !== 'boolean') return;
    const frame = document.querySelector<HTMLIFrameElement>('iframe[name="cuberoot-timer-video-review"]');
    if (!frame || !event.source || event.source !== frame.contentWindow) return;
    if (!event.data.active) return reset();
    if (owner === frame) return;
    reset();
    owner = frame;
    removed.observe(document, { childList: true, subtree: true });
    void bridge.setMutedPreview('true').catch(() => {});
  });
  window.addEventListener('pagehide', reset);
}
