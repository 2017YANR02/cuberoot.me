import { useEffect, useState, type CSSProperties } from 'react';
import { compareReleaseVersions, fetchAndroidRelease, fetchWindowsRelease } from '@cuberoot/shared/android-release';
import type { AvailableAppUpdate, InstalledAppHost } from './platform';

async function availableUpdate(host: InstalledAppHost, signal: AbortSignal): Promise<AvailableAppUpdate | null> {
  if (host.getAndroidUpdateInfo) {
    const installed = await host.getAndroidUpdateInfo();
    if (installed.channel === 'play') return host.checkStoreUpdate?.() ?? null;
    const release = await fetchAndroidRelease(signal);
    return release.versionCode > installed.versionCode ? release : null;
  }
  if (host.checkStoreUpdate) return host.checkStoreUpdate();
  if (host.getWindowsUpdateInfo) {
    const installed = await host.getWindowsUpdateInfo();
    const release = await fetchWindowsRelease(signal);
    if (compareReleaseVersions(release.versionName, installed.versionName) > 0) {
      return { versionName: release.versionName, url: 'https://cuberoot.me/download#download-windows-title' };
    }
  }
  return null;
}

function deferKey(update: AvailableAppUpdate) {
  return 'cuberoot.update.later:' + [update.url, update.versionCode ?? update.versionName].join('|');
}

function isDeferred(update: AvailableAppUpdate) {
  try {
    const last = Number(localStorage.getItem(deferKey(update)));
    return last > 0 && Date.now() - last < 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
}

const strings = {
  en: { available: 'CubeRoot update available', open: 'Update', later: 'Later', failed: 'Could not open the update page.' },
  zh: { available: 'CubeRoot 有新版本', open: '去更新', later: '稍后', failed: '暂时无法打开更新页面。' },
};

export function StartupUpdateNotice({ host, language, suppressed, bottomInset }: {
  host: InstalledAppHost; language: 'zh' | 'en'; suppressed: boolean; bottomInset: number;
}) {
  const [update, setUpdate] = useState<AvailableAppUpdate | null>(null);
  const [failed, setFailed] = useState(false);
  const copy = strings[language];

  useEffect(() => {
    let request: AbortController | undefined;
    let lastCheck = -Infinity;
    async function check() {
      if (Date.now() - lastCheck < 6 * 60 * 60 * 1000) return;
      lastCheck = Date.now();
      request?.abort();
      const controller = new AbortController();
      request = controller;
      const timeout = setTimeout(() => controller.abort(), 15_000);
      try {
        const result = await availableUpdate(host, controller.signal);
        if (!controller.signal.aborted) {
          setFailed(false);
          setUpdate(result && !isDeferred(result) ? result : null);
        }
      } catch {
        if (!controller.signal.aborted) setUpdate(null);
      } finally {
        clearTimeout(timeout);
      }
    }
    const onResume = () => { if (document.visibilityState === 'visible') void check(); };
    setUpdate(null);
    void check();
    document.addEventListener('visibilitychange', onResume);
    return () => {
      request?.abort();
      document.removeEventListener('visibilitychange', onResume);
    };
  }, [host]);

  if (!update || suppressed) return null;
  function defer(value: AvailableAppUpdate) {
    try {
      localStorage.setItem(deferKey(value), String(Date.now()));
    } catch { /* Dismiss for this session when storage is unavailable. */ }
    setUpdate(null);
  }
  async function openUpdate(url: string) {
    try {
      const destination = language === 'zh' && url === 'https://cuberoot.me/download#download-windows-title'
        ? 'https://cuberoot.me/zh/download#download-windows-title' : url;
      await host.openExternal(destination);
      setUpdate(null);
    } catch {
      setFailed(true);
    }
  }
  return <aside className="timer-info-toast" data-no-timer role="status"
    style={{ '--timer-info-toast-bottom-inset': bottomInset + 'px' } as CSSProperties}>
    <span className="timer-info-toast-message">{failed ? copy.failed : [copy.available, update.versionName].filter(Boolean).join(' ')}</span>
    <button type="button" className="timer-info-toast-secondary" onClick={() => defer(update)}>{copy.later}</button>
    <button type="button" className="timer-info-toast-primary" onClick={() => void openUpdate(update.url)}>{copy.open}</button>
  </aside>;
}
