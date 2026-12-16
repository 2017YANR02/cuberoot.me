// Keep startup diagnostics independent so they work even if the app or its imports fail.
function initialLanguage(): 'en' | 'ja' {
  try {
    const saved = localStorage.getItem('yubi-gui.locale.v1');
    if (saved === 'ja' || saved === 'en') return saved;
  } catch {
    // A browser with storage disabled can still use its preferred language.
  }
  for (const language of navigator.languages || [navigator.language]) {
    const code = language.toLowerCase().split('-')[0];
    if (code === 'ja' || code === 'en') return code;
  }
  return 'ja';
}
document.documentElement.lang = initialLanguage();
function startupText(ja: string, en: string) {
  return document.documentElement.lang === 'en' ? en : ja;
}
function report(text: string) {
  let box = document.getElementById('startup-error');
  if (!box) {
    box = document.createElement('div');
    box.id = 'startup-error';
    box.setAttribute('role', 'alert');
    box.style.cssText =
      'position:fixed;top:0;left:0;right:0;z-index:99999;background:#fff0e8;color:#702510;padding:16px;white-space:pre-wrap;overflow-wrap:anywhere';
    document.body.appendChild(box);
  }
  box.textContent = text;
}
const timer = window.setTimeout(() => {
  report(
    startupText(
      '起動用JavaScriptの読み込みが20秒以上続いています。探索はまだ開始していません。',
      'Startup scripts have been loading for over 20 seconds. Search has not started yet.'
    )
  );
}, 20000);
try {
  await import('./app.ts');
  document.getElementById('startup-error')?.remove();
} catch (error) {
  const reason = error instanceof Error ? error.stack || error.message : String(error);
  report(
    startupText(
      'アプリの起動に失敗しました（3D素材の読み込み前）。',
      'The app failed to start before loading 3D assets.'
    ) +
      '\n' +
      reason
  );
} finally {
  window.clearTimeout(timer);
}
