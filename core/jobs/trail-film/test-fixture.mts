import { miniMedia } from './mini-media.mts';
import { queue } from './queue.mts';

// Public test entry only. Never route a fixture to the production API or media folder.
export async function relayFixture(origin: string, key: string, dir: string) {
  if (!/^http:\/\/127\.0\.0\.1:[1-9]\d{0,4}$/.test(origin)
    || !/\/\.tmp\/scratch\/trail-service\/pg\/film-[A-Za-z0-9]+\/mini$/.test(dir)) {
    throw new Error('Isolated film fixture required');
  }
  const media = await miniMedia(dir);
  return { worker: queue(origin, key, true, media), sweep: media.sweep };
}
