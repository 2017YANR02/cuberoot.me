import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { defaultRecordingFormat, type RecordingPreset } from '@cuberoot/timer-ui/video/recording-formats';
import type { ReviewPreview } from '@cuberoot/timer-ui/video/review';
import type { InstalledAppHost } from '@cuberoot/app-ui';

type Processing = NonNullable<InstalledAppHost['videoReviewProcessing']>;
type Movie = NonNullable<Awaited<ReturnType<Processing['pick']>>>;
type Options = Parameters<Processing['reconstruct']>[0];
const native = registerPlugin<{
  prepare(options: {session: string}): Promise<void>;
  pick(options: {session: string; source: 'library' | 'camera'; formats?: RecordingPreset[]; labels?: Parameters<Processing['pick']>[3]; height?: number; rate?: number}): Promise<Movie | {cancelled: true} | {changeFormat: number}>;
  thumbnails(options: {session: string; id: string}): Promise<{images: string[]}>;
  preview(options: {session: string; id: string}): Promise<Partial<ReviewPreview>>;
  reconstruct(options: Options): ReturnType<Processing['reconstruct']>;
  release(options: {session: string; id?: string}): Promise<void>;
  addListener(event: 'progress', fn: (update: {id: string; value: number}) => void): Promise<PluginListenerHandle>;
}>('TimerVideoReview');

const activePicks = new Map<string, symbol>();
export const nativeVideoReview: Processing = {
  prepare: Capacitor.getPlatform() === 'android' ? session => native.prepare({session}) : undefined,
  async pick(session, source, formats, labels) {
    const token = Symbol();
    activePicks.set(session, token);
    let preferred = defaultRecordingFormat;
    try {
      while (activePicks.get(session) === token) {
        const result = await native.pick({ session, source, formats, labels, height: preferred.height, rate: preferred.rate });
        if ('id' in result) return result;
        if (!('changeFormat' in result)) return;
        const next = formats?.[result.changeFormat];
        if (!next) return;
        preferred = next;
      }
    } finally {
      if (activePicks.get(session) === token) activePicks.delete(session);
    }
  },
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
