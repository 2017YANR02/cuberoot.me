// Only the live camera preview, not the subsequent editing or replay screen.
(() => {
  if (window.parent === window || !location.pathname.endsWith('/timer') ||
      new URLSearchParams(location.search).get('video') !== 'review') return;
  let active = false;
  function update() {
    const preview = document.querySelector('.video-recon-page[data-viewfinder] video[muted], .video-recon-page[data-viewfinder] video[autoplay]');
    const next = !!preview && preview.muted && !document.hidden;
    if (next === active) return;
    active = next;
    parent.postMessage({ type: 'cuberoot:harmony:muted-preview', active }, 'https://localhost');
  }
  // The viewfinder mounts before getUserMedia completes. Set focus before autoplay.
  new MutationObserver(update).observe(document, {
    childList: true, subtree: true, attributes: true, attributeFilter: ['data-viewfinder'],
  });
  window.addEventListener('pagehide', () => {
    if (active) parent.postMessage({ type: 'cuberoot:harmony:muted-preview', active: false }, 'https://localhost');
    active = false;
  });
  window.addEventListener('pageshow', update);
  document.addEventListener('volumechange', update, true);
  document.addEventListener('visibilitychange', update);
})();
