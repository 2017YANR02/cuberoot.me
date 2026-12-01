import { registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import type { InstalledAppHost } from '@cuberoot/app-ui';

type Processing = NonNullable<InstalledAppHost['videoReviewProcessing']>;
type Movie = NonNullable<Awaited<ReturnType<Processing['pick']>>>;
type Options = Parameters<Processing['reconstruct']>[0];
const native = registerPlugin<{
  pick(options: {session: string; source: 'library' | 'camera'}): Promise<Movie | {cancelled: true}>;
  thumbnails(options: {session: string; id: string}): Promise<{images: string[]}>;
  reconstruct(options: Options): ReturnType<Processing['reconstruct']>;
  release(options: {session: string; id?: string}): Promise<void>;
  addListener(event: 'progress', fn: (update: {id: string; value: number}) => void): Promise<PluginListenerHandle>;
}>('TimerVideoReview');

export const nativeVideoReview: Processing = {
  async pick(session, source) {
    const result = await native.pick({session, source});
    if ('id' in result) return result;
  },
  async thumbnails(session, id) { return (await native.thumbnails({session, id})).images; },
  async reconstruct(options, onProgress) {
    const listener = await native.addListener('progress', update => { if (update.id === options.id) onProgress(update.value); });
    try { return await native.reconstruct(options); }
    finally { await listener.remove(); }
  },
  release: (session, id) => native.release({session, id}),
};
