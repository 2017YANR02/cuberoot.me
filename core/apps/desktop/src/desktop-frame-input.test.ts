import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';

const script = readFileSync(new URL('../src-tauri/src/tools-input.js', import.meta.url), 'utf8');

it.each(['', '-apple-store', '-no-generative-ai'])('forwards account side clicks only after trusted account init (%s)', suffix => {
  const parent = { postMessage: vi.fn() };
  const frame = Object.assign(new EventTarget(), { name: 'cuberoot-mobile-account' + suffix, parent });
  const location = { origin: 'https://cuberoot.me', reload: vi.fn() };
  const origin = 'tauri://localhost';
  new Function('window', 'location', 'parentOrigins', script)(frame, location, [origin]);
  const message = (data: object, from = origin) => frame.dispatchEvent(
    Object.assign(new Event('message'), { source: parent, origin: from, data }));
  const click = (type: string) => frame.dispatchEvent(
    Object.assign(new Event(type, { cancelable: true }), { button: 3 }));
  const init = { type: 'cuberoot:mobile:init', surface: 'account' };
  message(init, 'https://example.com');
  message({ ...init, surface: 'tools' });
  expect(click('mouseup')).toBe(true);
  message(init);
  expect(click('mouseup')).toBe(false);
  expect(click('auxclick')).toBe(false);
  expect(parent.postMessage).toHaveBeenCalledTimes(1);
  expect(parent.postMessage).toHaveBeenCalledWith({ type: 'cuberoot:desktop:tools-input', command: 'back' }, origin);
  message({ type: 'cuberoot:desktop:reload-tool' });
  expect(location.reload).toHaveBeenCalledOnce();
});
