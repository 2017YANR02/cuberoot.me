// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, test, vi } from 'vitest';
import { Player } from '@/app/[lang]/frame-count/film/Player';
import { newClip, type Project } from '@/lib/video-tools/round/project';
import { filmTheme } from '@/lib/video-tools/round/paint';

vi.mock('@/hooks/useT', () => ({ useT: () => (_zh: string, en: string) => en }));
vi.mock('@/lib/video-tools/round/cube', () => ({ filmCube: vi.fn() }));

test('a new attempt waits for metadata, seeks before playing and cancels pending starts', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('URL', class extends URL {
    static createObjectURL() { return 'blob:attempt'; }
    static revokeObjectURL() {}
  });
  const starts: number[] = [];
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(async function(this: HTMLMediaElement) {
    starts.push(this.currentTime);
  });
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const host = document.createElement('div');
  const root = createRoot(host);
  const project: Project = { format: 'Bo2', competition: '', event: '333', person: '', iso2: '', round: '', rank: '', note: '', mute: false,
    clips: [2, 5].map(from => ({ ...newClip({ file: new File([], from + '.mp4'), duration: 12, timeline: null }), score: '3.00', stop: 10, from })) };
  const props = { project, active: true, disabled: false, play: vi.fn(), next: vi.fn(), edit: vi.fn(), art: { ...filmTheme(host), zh: false } };
  const show = async (index: number, playing = true) => act(async () => {
    root.render(createElement(Player, { ...props, key: index, index, playing }));
  });
  const ready = () => host.querySelector('video')!.dispatchEvent(new Event('loadedmetadata'));
  try {
    await show(0);
    expect(starts).toEqual([]);
    ready();
    await show(1);
    expect(starts).toEqual([2]);
    expect(host.querySelector('video')!.currentTime).toBe(0);
    ready();
    ready();
    expect(starts).toEqual([2, 5]);
    await show(0);
    await show(0, false);
    await act(async () => { ready(); });
    expect(starts).toEqual([2, 5]);
    const click = async (text: string) => act(async () => {
      Array.from(host.querySelectorAll('button')).find(button => button.textContent === text)!.click();
    });
    await click('Edit');
    await click('Reset');
    expect(props.edit).toHaveBeenCalledWith({ from: undefined, to: undefined, zoom: 1, rotation: 0,
      flipH: false, flipV: false, x: .5, y: .5 });
  } finally {
    await act(async () => root.unmount());
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
});

test('unmuting or changing a running preview schedules sound without another playing event', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('URL', class extends URL {
    static createObjectURL() { return 'blob:preview'; }
    static revokeObjectURL() {}
  });
  const close = vi.fn();
  vi.stubGlobal('AudioContext', class {
    currentTime = .25;
    async resume() {}
    close = close;
  });
  const sound = vi.fn();
  const { filmCube } = await import('@/lib/video-tools/round/cube');
  vi.mocked(filmCube).mockResolvedValue({ sound, dispose() {} } as unknown as NonNullable<Awaited<ReturnType<typeof filmCube>>>);
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const host = document.createElement('div');
  const root = createRoot(host);
  const clip = { ...newClip({ file: new File([], 'preview.mp4'), duration: 14, timeline: null }),
    score: '3.00', stop: 10, from: 2, replay: { scramble: 'R', solution: "R'" } };
  const props = { index: 0, active: true, disabled: false, playing: true, play: vi.fn(), next: vi.fn(), edit: vi.fn(), art: { ...filmTheme(host), zh: false } };
  const show = async (mute: boolean, to = 12) => act(async () => {
    const project: Project = { format: 'Single', competition: '', event: '333', person: '', iso2: '', round: '', rank: '', note: '',
      mute, clips: [{ ...clip, to }] };
    root.render(createElement(Player, { ...props, project }));
  });
  try {
    await show(true);
    const video = host.querySelector('video')!;
    video.volume = .8;
    Object.defineProperties(video, { paused: { value: false }, readyState: { value: 4 } });
    video.currentTime = 8;
    await show(false);
    expect(sound).toHaveBeenCalledWith(expect.anything(), 7.75, 12);
    expect(video.volume).toBeCloseTo(.8 * .42);
    video.currentTime = 9;
    await show(false, 13);
    expect(sound).toHaveBeenLastCalledWith(expect.anything(), 8.75, 13);
    expect(close).toHaveBeenCalledTimes(1);
    await show(true);
    expect(video.volume).toBe(.8);
    expect(close).toHaveBeenCalledTimes(2);
    sound.mockImplementationOnce(() => { throw new Error('unavailable'); });
    await show(false);
    expect(video.volume).toBe(.8);
  } finally {
    await act(async () => root.unmount());
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
});
