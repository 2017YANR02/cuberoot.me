import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const script = readFileSync(createRequire(import.meta.url).resolve('@cuberoot/app-ui/embedded-downloads.js'), 'utf8');
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');

test('only a trusted parent receives local downloads, including detached anchors and synthetic clicks', async () => {
  const events = [];
  let click, message;
  class Anchor {
    closest() { return this; }
    addEventListener(type, handler) {
      assert.equal(type, 'click');
      this.listener = handler;
    }
    click() { return this.listener({ target: this, preventDefault() {} }); }
    dispatchEvent(event) { return this.listener({ ...event, target: this, preventDefault() {} }); }
  }
  const file = new Blob(['%PDF-1.4'], { type: 'application/pdf' });
  const window = {
    name: 'cuberoot-mobile-tools',
    parent: { postMessage: (...args) => events.push(args) },
    addEventListener(type, listener) { if (type === 'message') message = listener; },
  };
  const origin = 'https://localhost';
  runInNewContext(script, {
    window, HTMLAnchorElement: Anchor, URL: class extends URL {}, MessageChannel, setTimeout, clearTimeout,
    location: { origin: 'https://cuberoot.me' }, parentOrigins: [origin],
    document: { addEventListener(type, listener) { if (type === 'click') click = listener; } },
    fetch: async () => ({ ok: true, headers: new Headers(), blob: async () => file }),
  });
  const download = async (href, name) => {
    let intercepted = false;
    await click({ target: Object.assign(new Anchor(), { href, download: name }), preventDefault() { intercepted = true; } });
    return intercepted;
  };
  const data = { type: 'cuberoot:mobile:init', surface: 'tools' };
  const url = 'blob:https://cuberoot.me/id';
  message({ source: {}, origin, data });
  message({ source: window.parent, origin: 'https://other.invalid', data });
  assert.equal(await download(url, 'test.pdf'), false);
  message({ source: window.parent, origin, data });
  assert.equal(await download('blob:https://other.invalid/id', 'test.pdf'), false);
  assert.equal(await download('https://other.invalid/download', 'test.zip'), false);
  assert.equal(await download(url, 'test.exe'), false);
  assert.equal(await download(url, '回答.pdf'), true);
  assert.equal(await download('https://cuberoot.me/brand/download.zip', 'logo.zip'), true);
  await Object.assign(new Anchor(), { href: url, download: 'calendar.ics' }).click();
  await Object.assign(new Anchor(), { href: 'data:image/png;base64,iVBORw==', download: '图.png' }).dispatchEvent({ type: 'click' });
  assert.deepEqual(events.map(([payload]) => payload.filename), ['回答.pdf', 'logo.zip', 'calendar.ics', '图.png']);
  for (const [payload, target, [port]] of events) {
    port.postMessage('saved');
    port.close();
    assert.equal(target, origin);
    assert.equal(payload.type, 'cuberoot:mobile:file-export');
    assert.equal(payload.blob, file);
  }
});

test('Harmony injects shared downloads and keeps PDF validation on the bounded binary channel', () => {
  assert.match(read('../vite.config.ts'), /@cuberoot\/app-ui\/embedded-downloads\.js/);
  assert.match(read('../entry/src/main/ets/pages/Index.ets'), /'exportPdfChunk'/);
  assert.match(read('../src/harmony-native.ts'), /bridge\.exportPdfChunk\(/);
  const bridge = read('../entry/src/main/ets/bridge/HarmonyBridge.ets');
  assert.ok(bridge.includes("!== '%PDF-'"));
  assert.ok(bridge.includes('size > 32 * 1024 * 1024'));
});
