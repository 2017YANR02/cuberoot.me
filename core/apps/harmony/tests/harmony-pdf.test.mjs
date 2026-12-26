import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

test('legacy embedded PDF downloads reach the local picker without intercepting other files', async () => {
  const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
  const events = [];
  let click;
  class Anchor {}
  const pdf = new Blob(['%PDF-1.4'], { type: 'application/pdf' });
  const window = { parent: { postMessage: (...args) => events.push(args) } };
  runInNewContext(read('../src/pdf-downloads.js'), {
    window, HTMLAnchorElement: Anchor, URL, MessageChannel, console,
    location: { origin: 'https://cuberoot.me' }, parentOrigins: ['https://localhost'],
    document: { referrer: '', addEventListener: (type, fn) => { if (type === 'click') click = fn; } },
    fetch: async () => ({ blob: async () => pdf }),
  });
  const download = async (href, name) => {
    let intercepted = false;
    await click({ target: Object.assign(new Anchor(), { href, download: name }), preventDefault() { intercepted = true; } });
    return intercepted;
  };
  assert.equal(await download('blob:https://other.invalid/id', 'test.pdf'), false);
  assert.equal(await download('blob:https://cuberoot.me/id', 'test.json'), false);
  assert.equal(await download('blob:https://cuberoot.me/id', '回答.pdf'), true);
  assert.equal(events.length, 1);
  const [[message, origin, [port]]] = events;
  port.postMessage('saved');
  port.close();
  assert.equal(origin, 'https://localhost');
  assert.equal(message.type, 'cuberoot:mobile:pdf-export');
  assert.equal(message.pdf, pdf);
  assert.equal(message.filename, '回答.pdf');
  assert.match(read('../entry/src/main/ets/pages/Index.ets'), /'exportPdfChunk'/);
  assert.match(read('../src/harmony-host.ts'), /bridge\.exportPdfChunk\(/);
});
