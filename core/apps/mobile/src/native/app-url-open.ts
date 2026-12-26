import { App } from '@capacitor/app';
import { Capacitor, type PluginListenerHandle } from '@capacitor/core';

/**
 * One owner for the Capacitor `appUrlOpen` event. Capacitor retains launch events until the
 * first listener attaches and then stops retaining, so every consumer must not register its own
 * listener late: a notification tap or OAuth callback that lands while startup is still async
 * would be lost. This module registers once, as early as the app asks, buffers recent URLs and
 * replays each of them once per subscriber key.
 */
const MAX_BUFFERED = 10;

interface Entry { seq: number; url: string; delivered: boolean }
interface Subscriber { key: string; listener: (url: string) => void }

let started = false;
let seq = 0;
let launchUrl: Promise<string | undefined> | undefined;
let resolvedLaunchUrl: string | undefined;
let launchEventDeduped = false;
let buffer: Entry[] = [];
const cursors = new Map<string, number>();
const subscribers = new Set<Subscriber>();

function flush(subscriber: Subscriber): void {
  for (const entry of [...buffer]) {
    if (!subscribers.has(subscriber)) return;
    if (entry.seq <= (cursors.get(subscriber.key) ?? 0)) continue;
    cursors.set(subscriber.key, entry.seq);
    entry.delivered = true;
    try { subscriber.listener(entry.url); } catch { /* One consumer must not starve the others. */ }
  }
}

/** Idempotent. Call before anything async at startup; consumers call it too. */
export function startAppUrlOpen(): void {
  if (started || !Capacitor.isNativePlatform()) return;
  started = true;
  void App.addListener('appUrlOpen', ({ url }) => {
    if (!url) return;
    // If App.getLaunchUrl() already delivered this exact cold-start URL, drop the duplicate once.
    if (resolvedLaunchUrl && !launchEventDeduped && url === resolvedLaunchUrl) {
      launchEventDeduped = true;
      return;
    }
    buffer.push({ seq: ++seq, url, delivered: false });
    if (buffer.length > MAX_BUFFERED) buffer = buffer.slice(-MAX_BUFFERED);
    for (const subscriber of [...subscribers]) flush(subscriber);
  }).catch(() => undefined);
  // Read after the listener is attached, once. If the same URL already landed in appUrlOpen
  // (even if an early subscriber already flushed it), suppress the duplicate here so no
  // consumer receives the cold-start URL twice.
  launchUrl = App.getLaunchUrl().then(launch => {
    const url = launch?.url;
    if (!url) return undefined;
    if (buffer.some(entry => entry.url === url)) return undefined;
    resolvedLaunchUrl = url;
    return url;
  }, () => undefined);
}

/** The URL that cold-started the app, cached so each consumer sees the same answer. */
export function getAppLaunchUrl(): Promise<string | undefined> {
  startAppUrlOpen();
  return launchUrl ?? Promise.resolve(undefined);
}

/**
 * Subscribe under a stable key. URLs that arrived before the first subscribe, or while the key
 * was unsubscribed, are replayed once; a re-subscribe never replays what the key already saw.
 */
export function addAppUrlOpenListener(key: string, listener: (url: string) => void): Promise<PluginListenerHandle> {
  startAppUrlOpen();
  const subscriber: Subscriber = { key, listener };
  subscribers.add(subscriber);
  // Replay asynchronously so the caller has its handle before the first callback.
  queueMicrotask(() => flush(subscriber));
  return Promise.resolve({ remove: async () => { subscribers.delete(subscriber); } });
}
