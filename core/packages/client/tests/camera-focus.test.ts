// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { CameraFocus } from '@/app/[lang]/video-recon/CameraFocus';

vi.mock('@/hooks/useT', () => ({ useT: () => (_zh: string, en: string) => en }));
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

async function mount(accept: boolean) {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers();
  const preview = { current: document.createElement('video') };
  const canvas = { current: document.createElement('canvas') };
  Object.defineProperties(preview.current, { videoWidth: { value: 1600 }, videoHeight: { value: 900 } });
  const bounds = () => new DOMRect(0, 0, 400, 400);
  canvas.current.getBoundingClientRect = preview.current.getBoundingClientRect = bounds;
  const modes = ['continuous', 'single-shot'];
  const settings = { pointsOfInterest: [], exposureCompensation: 0 };
  const apply = vi.fn(async (constraints: MediaTrackConstraints) => {
    if (accept) Object.assign(settings, constraints.advanced!.at(-1));
  });
  const track = {
    getSettings: () => settings, getConstraints: () => ({ advanced: [{ torch: true }] }),
    getCapabilities: () => ({ focusMode: modes, exposureMode: modes, exposureCompensation: { min: -2, max: 2, step: .5 } }),
    applyConstraints: apply,
  } as unknown as MediaStreamTrack;
  const host = document.createElement('div');
  const root = createRoot(host);
  await act(async () => root.render(createElement(CameraFocus, { track, preview, canvas, zoom: 2 })));
  host.querySelector<HTMLElement>('.camera-focus')!.getBoundingClientRect = bounds;
  function pointer(type: string, y = 200, id = 1) {
    const event = new MouseEvent('pointer' + type, { clientX: 300, clientY: y });
    Object.assign(event, { isPrimary: id === 1, pointerId: id });
    canvas.current.dispatchEvent(event);
  }
  return { host, apply, pointer, close: () => act(async () => root.unmount()) };
}

it('excludes black bars and pinches, meters the zoomed source, locks, adjusts exposure and unlocks', async () => {
  const { pointer, apply, host, close } = await mount(true);
  try {
    await act(async () => {
      pointer('down', 40); pointer('up', 40);
      pointer('down'); pointer('down', 220, 2); vi.advanceTimersByTime(550); pointer('up');
    });
    expect(apply).not.toHaveBeenCalled();
    await act(async () => { pointer('down'); vi.advanceTimersByTime(550); pointer('up'); });
    expect(apply.mock.calls[0][0].advanced).toEqual([{ torch: true }, {
      pointsOfInterest: [{ x: .625, y: .5 }], exposureCompensation: 0, focusMode: 'single-shot', exposureMode: 'single-shot',
    }]);
    expect(host.textContent).toContain('AE/AF LOCK');
    await act(async () => { pointer('down'); pointer('move', 95); pointer('up', 95); });
    expect(apply.mock.calls[1][0].advanced?.at(-1)).toMatchObject({ exposureCompensation: 2, focusMode: 'single-shot' });
    await act(async () => { pointer('down'); pointer('up'); });
    expect(apply.mock.calls[2][0].advanced?.at(-1)).toMatchObject({ exposureCompensation: 0, focusMode: 'continuous' });
    expect(host.textContent).toBe('');
  } finally { await close(); }
});

it('does not indicate focus when a browser silently ignores the requested point', async () => {
  const { pointer, apply, host, close } = await mount(false);
  try {
    await act(async () => { pointer('down'); pointer('up'); });
    expect(apply).toHaveBeenCalledOnce();
    expect(host.querySelector('.camera-focus-box')).toBeNull();
  } finally { await close(); }
});
