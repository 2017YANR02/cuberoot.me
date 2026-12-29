import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { listenForPreviewAudio } from '../src/preview-audio.ts';

test('only muted live camera preview shares focus, including hide, resume and exit', () => {
  const calls = [];
  const listeners = {};
  const parent = { postMessage(data, origin) { assert.equal(origin, 'https://localhost'); calls.push(data.active); } };
  const window = { parent, addEventListener(name, fn) { listeners[name] = fn; } };
  const video = { muted: true };
  let preview = null;
  const document = { hidden: false, querySelector: () => preview, addEventListener: window.addEventListener };
  class MutationObserver { constructor(fn) { listeners.change = fn; } observe() {} }
  const location = { pathname: '/zh/timer', search: '?video=review' };
  runInNewContext(readFileSync(new URL('../entry/src/main/resources/rawfile/preview-audio.js', import.meta.url), 'utf8'),
    { window, document, location, parent, URLSearchParams, MutationObserver });
  listeners.change();
  preview = video;
  listeners.change();
  listeners.change();
  video.muted = false;
  listeners.volumechange();
  video.muted = true;
  listeners.volumechange();
  document.hidden = true;
  listeners.visibilitychange();
  document.hidden = false;
  listeners.visibilitychange();
  preview = null;
  listeners.change();
  assert.deepEqual(calls, [true, false, true, false, true, false]);
});

test('only the trusted review frame can change focus and removing it restores the default', t => {
  const frame = { contentWindow: {}, isConnected: true };
  const calls = [];
  let message, removed;
  const env = {
    document: { querySelector: () => frame },
    window: { addEventListener(name, fn) { if (name === 'message') message = fn; } },
    MutationObserver: class { constructor(fn) { removed = fn; } observe() {} disconnect() {} },
  };
  for (const [key, value] of Object.entries(env)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable: true });
    t.after(() => previous ? Object.defineProperty(globalThis, key, previous) : delete globalThis[key]);
  }
  listenForPreviewAudio({ async setMutedPreview(value) { calls.push(value); } });
  const event = { origin: 'https://cuberoot.me', source: frame.contentWindow,
    data: { type: 'cuberoot:harmony:muted-preview', active: true } };
  message({ ...event, origin: 'https://example.org' });
  message({ ...event, source: {} });
  assert.deepEqual(calls, []);
  message(event);
  frame.isConnected = false;
  removed();
  assert.deepEqual(calls, ['true', 'false']);
});
