import { getPushedSet, markPushed, type MonitorId } from './state.js';
import { sendBark, type BarkOpts } from './bark.js';

/** Retry inbox writes independently. Remember an already successful Bark delivery on partial failure. */
export async function deliverBoth(monitor: MonitorId, key: string, message: BarkOpts, inbox: () => Promise<void>) {
  const marker = 'bark:' + key;
  const sent = await getPushedSet(monitor, [marker]);
  const [app, bark] = await Promise.allSettled([
    inbox(), sent.has(marker) ? Promise.resolve(true) : sendBark(message),
  ]);
  const barkDelivered = bark.status === 'fulfilled' && bark.value;
  if (app.status === 'rejected') {
    if (barkDelivered && !sent.has(marker)) await markPushed(monitor, [marker]);
    console.warn('[monitor] inbox pending:', monitor, key);
    return false;
  }
  return barkDelivered;
}
