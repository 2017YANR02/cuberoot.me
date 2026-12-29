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
  const props = { project, active: true, disabled: false, play: vi.fn(), next: vi.fn(), edit: vi.fn(), art: { ...filmTheme(), zh: false } };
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
  } finally {
    await act(async () => root.unmount());
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
});
