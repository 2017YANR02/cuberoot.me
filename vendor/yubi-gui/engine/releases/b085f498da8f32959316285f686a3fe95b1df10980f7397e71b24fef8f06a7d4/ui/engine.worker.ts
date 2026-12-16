import { dispatch, messageOf, type Job, type Reply } from './protocol.ts';
const reply = (message: Reply) => self.postMessage(message);
import init, { Engine } from '../dist/yubi_engine.js';
import { loadBundle } from '../../../preference.ts';

let engine: Engine,
  failed = false;
const ready = (async () => {
  const [bundle] = await Promise.all([
    loadBundle(
      new URL('../dist/bundle.json', import.meta.url),
      new URL(import.meta.url).searchParams.get('preference') || 'bld'
    ),
    init(),
  ]);
  engine = new Engine(bundle);
})();
ready.then(
  () => reply({ type: 'ready' }),
  (error) => reply({ type: 'init-error', message: messageOf(error) })
);

self.onmessage = async ({ data }: MessageEvent<Job>) => {
  try {
    if (failed) return;
    await ready;
    reply(dispatch(engine, data));
  } catch (error) {
    if (error instanceof WebAssembly.RuntimeError || error instanceof RangeError) {
      failed = true;
      reply({ type: 'fatal', message: messageOf(error) });
      self.close();
      return;
    }
    // A computation error is returned to the UI, never silently rerun on HTTP.
    reply({ id: data.id, status: 400, body: JSON.stringify({ error: messageOf(error) }) });
  }
};
