import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { defaultRecordingFormat, recordingHeights, recordingRates, type RecordingPreset } from '@cuberoot/timer-ui/video/recording-formats';
import type { ReviewPreview } from '@cuberoot/timer-ui/video/review';
import { exportNativeFile } from './native-export';
import type { InstalledAppHost } from '@cuberoot/app-ui';

type Processing = NonNullable<InstalledAppHost['videoReviewProcessing']>;
type Movie = NonNullable<Awaited<ReturnType<Processing['pick']>>>;
type Options = Parameters<Processing['reconstruct']>[0];
const qualityKey = 'video-recon-recording-height';

function preferredRecordingFormat() {
  let height = defaultRecordingFormat.height;
  let rate = defaultRecordingFormat.rate;
  try {
    const savedHeight = Number(localStorage.getItem(qualityKey));
    if (recordingHeights.includes(savedHeight)) height = savedHeight;
    const savedRate = Number(localStorage.getItem(qualityKey + '-fps'));
    if (recordingRates.includes(savedRate)) rate = savedRate;
  } catch { /* Storage may be unavailable in a restricted WebView. */ }
  return { height, rate };
}

function rememberRecordingFormat(height: number, rate: number) {
  try {
    if (recordingHeights.includes(height)) localStorage.setItem(qualityKey, String(height));
    if (recordingRates.includes(rate)) localStorage.setItem(qualityKey + '-fps', String(rate));
  } catch { /* Keep the in-memory format if storage is unavailable. */ }
}

const native = registerPlugin<{
  exportReplay(options: {session: string; id: string}): Promise<{completed: boolean}>;
  prepare(options: {session: string}): Promise<void>;
  pick(options: {session: string; source: 'library' | 'camera'; formats?: RecordingPreset[]; labels?: Parameters<Processing['pick']>[3]; height?: number; rate?: number; scrambleAvailable?: boolean; useScramble?: boolean}): Promise<(Movie | {cancelled: true} | {openLibrary: true} | {changeFormat: number}) & {useScramble?: boolean; recordingHeight?: number; recordingRate?: number}>;
  uploadMovie(options: {session: string; id: string; url: string; token: string}): Promise<{status: number}>;
  thumbnails(options: {session: string; id: string}): Promise<{images: string[]}>;
  preview(options: {session: string; id: string}): Promise<Partial<ReviewPreview>>;
  reconstruct(options: Options): ReturnType<Processing['reconstruct']>;
  release(options: {session: string; id?: string}): Promise<void>;
  addListener(event: 'progress', fn: (update: {id: string; value: number}) => void): Promise<PluginListenerHandle>;
  addListener(event: 'importState', fn: (update: {session?: string; importing?: boolean}) => void): Promise<PluginListenerHandle>;
}>('TimerVideoReview');

const activePicks = new Map<string, symbol>();
export const nativeVideoReview: Processing = {
  async exportReplay(session, id) {
    if (!(await native.exportReplay({ session, id })).completed) throw new DOMException('Export cancelled', 'AbortError');
  },
  exportDiagnostic: text => exportNativeFile(text, 'cuberoot-video-review.json', 'application/json'),
  prepare: Capacitor.getPlatform() === 'android' ? session => native.prepare({session}) : undefined,
  async pick(session, source, formats, labels, selection) {
    const entry = source;
    let enabled = selection?.enabled === true;
    const token = Symbol();
    activePicks.set(session, token);
    let preferred = preferredRecordingFormat();
    let importing = false;
    const reportImporting = (next: boolean) => {
      if (importing === next) return;
      importing = next;
      selection?.onImporting?.(next);
    };
    let importListener: PluginListenerHandle | undefined;
    if (selection?.onImporting) {
      try {
        importListener = await native.addListener('importState', update => {
          if (activePicks.get(session) !== token) return;
          if (update.session && update.session !== session) return;
          reportImporting(Boolean(update.importing));
        });
      } catch { /* Older installed bridges may not emit importState. */ }
    }
    try {
      while (activePicks.get(session) === token) {
        const result = await native.pick({ session, source, formats, labels, height: preferred.height, rate: preferred.rate,
          scrambleAvailable: selection?.available, useScramble: enabled });
        reportImporting(false);
        if (activePicks.get(session) !== token) return;
        if (typeof result.useScramble === 'boolean') {
          enabled = result.useScramble;
          selection?.remember(enabled);
        }
        if (typeof result.recordingHeight === 'number' || typeof result.recordingRate === 'number') {
          const nextHeight = typeof result.recordingHeight === 'number' && recordingHeights.includes(result.recordingHeight)
            ? result.recordingHeight : preferred.height;
          const nextRate = typeof result.recordingRate === 'number' && recordingRates.includes(result.recordingRate)
            ? result.recordingRate : preferred.rate;
          preferred = { height: nextHeight, rate: nextRate };
          rememberRecordingFormat(nextHeight, nextRate);
        }
        if ('id' in result) return { ...result, source, useScramble: enabled };
        if ('openLibrary' in result && result.openLibrary) { source = 'library'; continue; }
        if (entry === 'camera' && source === 'library') { source = 'camera'; continue; }
        if (!('changeFormat' in result)) return;
        const next = formats?.[result.changeFormat];
        if (!next) return;
        preferred = next;
        rememberRecordingFormat(next.height, next.rate);
      }
    } finally {
      reportImporting(false);
      if (activePicks.get(session) === token) activePicks.delete(session);
      await importListener?.remove().catch(() => {});
    }
  },
  async uploadMovie(session, id, url, token) { return (await native.uploadMovie({ session, id, url, token })).status; },
  async thumbnails(session, id) { return (await native.thumbnails({session, id})).images; },
  async reconstruct(options, onProgress, onPreview) {
    const listener = await native.addListener('progress', update => { if (update.id === options.id) onProgress(update.value); });
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const poll = async () => {
      try {
        const batch = await native.preview({session: options.session, id: options.id});
        if (!active) return;
        if (batch.frames) onPreview?.({frames: batch.frames, complete: !!batch.complete});
        if (!batch.complete) timer = setTimeout(poll, 80);
      } catch {
        // An older installed bridge can still complete a review during live reload.
        if (active) onPreview?.();
      }
    };
    if (onPreview) timer = setTimeout(poll, 80);
    try { return await native.reconstruct(options); }
    finally { active = false; clearTimeout(timer); await listener.remove(); }
  },
  release(session, id) {
    if (!id) activePicks.delete(session);
    return native.release({session, id});
  },
};
