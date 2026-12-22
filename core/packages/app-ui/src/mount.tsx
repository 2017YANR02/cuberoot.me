import { StrictMode, Suspense, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { COPY } from './copy';
import type { InstalledAppHost } from './platform';

/**
 * Each host already ships its launch screen in index.html. Leave it in place
 * while native startup runs, then mount the ready app in one React commit.
 * Suspending the root for a resolved local import delays the first usable frame.
 */
export async function mountInstalledApp(prepare: () => Promise<InstalledAppHost>, loadingMark?: ReactNode) {
  const container = document.getElementById('root');
  if (!container) throw new Error('Missing #root mount point');
  const root = createRoot(container);
  let host: InstalledAppHost;
  try {
    host = await prepare();
  } catch {
    // Never continue with browser storage if native initialization failed.
    const copy = COPY[navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en'];
    root.render(<main className="recovery-screen">
      <p role="alert">{copy.actionFailed}</p>
      <button className="primary-action" onClick={() => location.reload()}>{copy.retry}</button>
    </main>);
    return;
  }
  root.render(
    <StrictMode>
      <Suspense fallback={<main className="loading-screen">{loadingMark ?? <strong>CubeRoot</strong>}</main>}>
        <App host={host} loadingMark={loadingMark} />
      </Suspense>
    </StrictMode>,
  );
}
