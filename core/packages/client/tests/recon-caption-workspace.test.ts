// @vitest-environment jsdom
import { act, createElement, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import ReconCaptionEditor from '@/app/[lang]/video-recon/ReconCaptionDialog';
import type { VideoReviewSurface } from '@/app/[lang]/video-recon/VideoReconClient';
import { paintCaption } from '@/lib/video-tools/recon-captions';
import { useVideoViewport } from '@/hooks/useVideoViewport';
import { downloadBlob } from '@/lib/scramble-dist/download';
import { createCaptionCube } from '@/lib/video-tools/caption-cube';
import { oneHanded } from './fixtures/movie-observation';
import { movieTrack } from '@/lib/video-tools/movie-layout';
import { renderReconVideo } from '@/lib/video-tools/export';

const [cube, cubingCube] = vi.hoisted(() => Array.from({ length: 2 }, () => ({ visibleAt: () => true, capture: vi.fn(), draw: vi.fn(), dispose: vi.fn(), setSolidFoundation: vi.fn() })));
vi.mock('@/lib/video-tools/caption-cube', () => ({
  createCaptionCube: vi.fn((_scramble: string, _solution: string, _cues: unknown, engine: string) => engine === 'cubing' ? cubingCube : cube),
}));
vi.mock('@/lib/video-tools/caption-crop', () => ({ detectCaptionCrop: async () => undefined }));
vi.mock('@/lib/video-tools/recon-captions', async original => ({
  ...await original<typeof import('@/lib/video-tools/recon-captions')>(), paintCaption: vi.fn(),
}));
vi.mock('@/lib/scramble-dist/download', () => ({ downloadBlob: vi.fn() }));
vi.mock('@/lib/video-tools/export', () => ({ renderReconVideo: vi.fn() }));
vi.mock('@/hooks/useT', () => {
  const t = (_zh: string, en: string) => en;
  return { useT: () => t };
});

it('previews and exports the verified cues from one review surface, and drops stale output after reanalysis', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(vi.fn().mockReturnValue({ clearRect: vi.fn(), drawImage: vi.fn() }));
  Object.defineProperty(document, 'fonts', { configurable: true, value: { load: async () => [] } });
  const host = document.createElement('div');
  const root = createRoot(host);
  const overlay = document.createElement('div'), settings = document.createElement('div');
  const playerMenu = document.createElement('div');
  const dialog = document.createElement('dialog');
  dialog.open = true;
  const stage = document.createElement('div');
  stage.className = 'video-recon-stage';
  const frame = document.createElement('div');
  frame.className = 'video-recon-player-frame';
  frame.append(stage);
  stage.append(overlay);
  dialog.append(host, frame, settings, playerMenu);
  document.body.append(dialog);
  const readReviewPlaybackTime = vi.fn((now: number) => 1.2 + now * .25 / 1000);
  const drawExportWireframe = vi.fn(), drawExportHands = vi.fn();
  const workspace = { setPreviewFraming: vi.fn(), readReviewPlaybackTime, drawExportWireframe, drawExportHands } as unknown as VideoReviewSurface['workspace'];
  const file = new File(['movie'], 'source.mp4');
  const output = new File(['encoded'], 'source-sub.mp4');
  const draft = { solution: 'R', cues: [{ text: 'R', start: .6, end: 1.5, marks: [{ start: .78, end: 1.24 }] }] };
  const onUse = vi.fn();
  const onApply = vi.fn();
  const setSolidFoundation = vi.fn();
  let tracking = false;
  let handStatus: number | 'ready' | undefined;
  let solveStart = 0, solveEnd = 2;
  function show(presentedTimestamp: number, recognized = true, cubeEngine: VideoReviewSurface['cubeEngine'] = 'three', solidFoundation = false, running = false, event = '3x3') {
    const view = { presentedTimestamp, running, solveStart, solveEnd, showWireframe: tracking, handStatus, position: 1.9, duration: 2, videoSize: { width: 480, height: 640 } } as VideoReviewSurface['view'];
    return act(async () => root.render(createElement(ReconCaptionEditor, {
      file, solution: '', scramble: "R'", event, recognition: recognized ? draft : undefined, review: { view, workspace, overlay, settings, playerMenu, cubeEngine, solidFoundation, setSolidFoundation }, onUse, onApply: recognized ? onApply : undefined,
    })));
  }
  try {
    vi.mocked(paintCaption).mockReturnValue({ x: 240, y: 180, width: 150, height: 30 });
    for (const event of ['oh', '3bld', 'fmc', 'mbld', '4x4']) {
      await show(.8, true, 'three', false, false, event);
      const eligible = ['oh', '3bld', 'fmc'].includes(event);
      expect(!!playerMenu.querySelector('[aria-label="Animation"]')).toBe(eligible);
      expect(!!overlay.querySelector('.recon-caption-cube-handle')).toBe(eligible);
    }
    await show(.8);
    expect(host.querySelector('video')).toBeNull();
    const layer = overlay.querySelector('.recon-caption-layer') as HTMLCanvasElement;
    expect([layer?.width, layer?.height]).toEqual([480, 640]);
    expect(settings.querySelector('textarea')).toBeNull();
    expect(settings.querySelector('input[type="number"]')).toBeNull();
    const animation = playerMenu.querySelector<HTMLButtonElement>('[aria-label="Animation"]')!;
    expect(settings.querySelector('[aria-label="Animation"]')).toBeNull();
    await act(async () => animation.click());
    expect(overlay.querySelector('.recon-caption-cube-handle')).toBeNull();
    await act(async () => animation.click());
    const caption = overlay.querySelector<HTMLButtonElement>('.recon-caption-text-handle')!;
    const cubeHandle = overlay.querySelector<HTMLButtonElement>('.recon-caption-cube-handle')!;
    const viewportZoom = vi.fn();
    for (const type of ['wheel', 'gesturestart', 'gesturechange', 'gestureend']) {
      overlay.addEventListener(type, viewportZoom);
    }
    const wheel = new WheelEvent('wheel', { ctrlKey: true, deltaY: -100 * Math.log(1.25), bubbles: true, cancelable: true });
    await act(async () => caption.dispatchEvent(wheel));
    expect(wheel.defaultPrevented).toBe(true);
    expect(vi.mocked(paintCaption).mock.lastCall?.[5].size).toBe(80);
    expect(cube.capture.mock.lastCall).toEqual([.8, 149]);
    const gesture = (type: string, scale: number) => {
      const event = new Event(type, { bubbles: true, cancelable: true });
      cubeHandle.dispatchEvent(Object.assign(event, { scale }));
      return event;
    };
    await act(async () => {
      expect(gesture('gesturestart', 1).defaultPrevented).toBe(true);
      expect(gesture('gesturechange', 1.25).defaultPrevented).toBe(true);
      gesture('gestureend', 1.25);
    });
    expect(viewportZoom).not.toHaveBeenCalled();
    overlay.dispatchEvent(new WheelEvent('wheel', { ctrlKey: true, deltaY: -10, bubbles: true }));
    expect(viewportZoom).toHaveBeenCalledOnce();
    expect(cube.capture.mock.lastCall).toEqual([.8, 186]);
    expect(vi.mocked(paintCaption).mock.lastCall?.[5].size).toBe(80);
    const panel = () => overlay.querySelector('[role="dialog"][aria-label="Caption style"]');
    await act(async () => caption.click());
    expect(caption.getAttribute('aria-expanded')).toBe('true');
    expect(panel()?.querySelectorAll('input[type="number"]')).toHaveLength(2);
    await act(async () => panel()?.querySelector<HTMLButtonElement>('[aria-label="Font"]')!.click());
    expect(panel()?.querySelector('[role="option"]')).not.toBeNull();
    await act(async () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })));
    expect(panel()?.querySelector('[role="option"]')).toBeNull();
    await act(async () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })));
    expect(panel()).toBeNull();
    await act(async () => caption.click());
    expect(panel()).not.toBeNull();
    await act(async () => settings.dispatchEvent(new Event('pointerdown', { bubbles: true })));
    expect(panel()).toBeNull();
    cube.dispose.mockClear();
    await show(1.2, true, 'cubing');
    expect(cube.dispose).toHaveBeenCalledOnce();
    expect(cubingCube.capture.mock.lastCall).toEqual([1.2, 186]);
    expect(playerMenu.querySelector('[aria-label="Solid black cube seams"]')).toBeNull();
    const currentCube = overlay.querySelector<HTMLButtonElement>('.recon-caption-cube-handle')!;
    const cubePanel = () => overlay.querySelector('[role="dialog"][aria-label="Cube appearance"]');
    await act(async () => currentCube.click());
    const choices = [...cubePanel()!.querySelectorAll<HTMLButtonElement>('[role="radio"]')];
    expect(choices.map(choice => choice.textContent)).toEqual(['Transparent', 'Black']);
    expect(choices[0].getAttribute('aria-checked')).toBe('true');
    await act(async () => choices[1].click());
    expect(setSolidFoundation).toHaveBeenCalledWith(true);
    await show(1.2, true, 'cubing', true);
    expect(cubingCube.setSolidFoundation).toHaveBeenLastCalledWith(true);
    await act(async () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })));
    expect(cubePanel()).toBeNull();
    expect(document.activeElement).toBe(currentCube);

    const bounds = { width: 480, height: 640, left: 0, top: 0 } as DOMRect;
    vi.spyOn(layer!, 'getBoundingClientRect').mockReturnValue(bounds);
    vi.spyOn(currentCube, 'getBoundingClientRect').mockReturnValue(bounds);
    currentCube.setPointerCapture = vi.fn();
    currentCube.hasPointerCapture = () => true;
    const pointer = (type: string, clientX: number) => currentCube.dispatchEvent(Object.assign(
      new MouseEvent(type, { bubbles: true, clientX, clientY: 20 }), { pointerId: 1, isPrimary: true }));
    await act(async () => {
      pointer('pointerdown', 20);
      pointer('pointermove', 60);
      pointer('pointerup', 60);
      currentCube.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    });
    expect(cubePanel()).toBeNull();
    expect(parseFloat(currentCube.style.left)).toBeGreaterThan(0);
    expect(cubingCube.dispose).not.toHaveBeenCalled();
    expect(overlay.querySelector('.recon-caption-layer') as HTMLCanvasElement).toBe(layer);
    const [, cues, time, , , style] = vi.mocked(paintCaption).mock.lastCall!;
    expect(time).toBe(1.2);
    expect(cues[0].turns[0]).toMatchObject({ from: .78, to: 1.24 });
    // The playhead can stay on the same video frame while the cube renders
    // multiple interpolated positions at the display's refresh rate.
    let tick: FrameRequestCallback | undefined;
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => { tick = callback; return 1; });
    vi.stubGlobal('cancelAnimationFrame', () => { tick = undefined; });
    await show(1.2, true, 'cubing', true, true);
    act(() => tick?.(16));
    expect(cubingCube.capture.mock.lastCall).toEqual([1.204, 186]);
    act(() => tick?.(32));
    expect(cubingCube.capture.mock.lastCall).toEqual([1.208, 186]);
    expect(vi.mocked(paintCaption).mock.lastCall?.[2]).toBe(1.2);
    await show(1.2, true, 'cubing', true);
    expect(cubingCube.capture.mock.lastCall).toEqual([1.2, 186]);

    let finish!: (file: File) => void;
    vi.mocked(renderReconVideo).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
    const button = (text: string) => [...settings.querySelectorAll('button')].find(b => b.textContent === text);
    const selectUse = async (label: string) => {
      await act(async () => settings.querySelector<HTMLButtonElement>('[aria-label="Use video reconstruction"]')!.click());
      const items = [...dialog.querySelectorAll<HTMLButtonElement>('[role="option"]')];
      expect(items.map(item => item.textContent)).toEqual(['Reconstruction only', 'Reconstruction and video']);
      await act(async () => items.find(item => item.textContent === label)!.click());
    };
    await selectUse('Reconstruction only');
    expect(onApply).toHaveBeenCalledOnce();
    expect(renderReconVideo).not.toHaveBeenCalled();
    await act(async () => settings.querySelector<HTMLButtonElement>('[aria-label="Export"]')!.click());
    const fullExport = [...dialog.querySelectorAll<HTMLButtonElement>('[role="option"]')]
      .find(item => item.textContent === 'Full frame and duration with captions');
    await act(async () => { fullExport!.click(); await vi.dynamicImportSettled(); });
    expect(renderReconVideo).toHaveBeenCalledWith(file, cues, expect.objectContaining({ ...style, size: 80, cubeScale: 1.25 }),
      expect.any(Function), expect.any(AbortSignal), cubingCube, undefined, { start: 0, end: 2 }, undefined, undefined);
    const ring = frame.querySelector<HTMLElement>(':scope > [role="progressbar"]');
    const updateProgress = vi.mocked(renderReconVideo).mock.lastCall![3];
    act(() => updateProgress(54));
    expect(ring?.getAttribute('aria-valuenow')).toBe('54');
    expect(ring?.style.getPropertyValue('--ring-progress')).toBe('54%');
    expect(settings.textContent).not.toContain('54%');
    act(() => updateProgress(100));
    expect(ring?.getAttribute('aria-valuenow')).toBe('99');
    expect(downloadBlob).not.toHaveBeenCalled();
    await act(async () => finish(output));
    expect(downloadBlob).toHaveBeenCalledExactlyOnceWith(output.name, output);
    expect(ring?.getAttribute('aria-valuenow')).toBe('100');
    expect(button('Download')).toBeUndefined();
    await selectUse('Reconstruction and video');
    expect(onUse).toHaveBeenCalledExactlyOnceWith(output);
    expect(renderReconVideo).toHaveBeenCalledOnce();
    expect(downloadBlob).toHaveBeenCalledOnce();
    await show(0, false);
    expect(settings.querySelector('[aria-label="Use video reconstruction"]')).toBeNull();
    await show(1.2, true, 'cubing', true);
    vi.mocked(renderReconVideo).mockResolvedValueOnce(output);
    await selectUse('Reconstruction and video');
    expect(renderReconVideo).toHaveBeenCalledTimes(2);
    expect(onUse).toHaveBeenCalledTimes(2);
    expect(downloadBlob).toHaveBeenCalledOnce();

    // Attaching the solve after a full export must discard the old full-length MP4.
    solveStart = .5;
    solveEnd = 1.65;
    await show(1.2, true, 'cubing', true);
    const clip = new File(['clip'], 'solve.mp4');
    vi.mocked(renderReconVideo).mockResolvedValueOnce(clip);
    await selectUse('Reconstruction and video');
    expect(vi.mocked(renderReconVideo).mock.lastCall?.[7]).toEqual({ start: .5, end: 1.65 });
    expect(onUse).toHaveBeenLastCalledWith(clip);
    await act(async () => settings.querySelector<HTMLButtonElement>('[aria-label="Export"]')!.click());
    const solveExport = [...dialog.querySelectorAll<HTMLButtonElement>('[role="option"]')]
      .find(item => item.textContent === 'Solve clip with captions');
    await act(async () => solveExport!.click());
    expect(downloadBlob).toHaveBeenLastCalledWith(clip.name, clip);
    expect(renderReconVideo).toHaveBeenCalledTimes(3);

    // Finishing the scan cannot cancel an export that started without the skeleton.
    handStatus = 31;
    solveStart = .6;
    await show(1.2, true, 'cubing', true);
    expect(settings.textContent).toContain('Tracking hands 31%');
    vi.mocked(renderReconVideo).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
    await selectUse('Reconstruction and video');
    const pending = vi.mocked(renderReconVideo).mock.lastCall!;
    expect(pending[8]).toBeUndefined();
    handStatus = 'ready';
    await show(1.2, true, 'cubing', true);
    expect(pending[4]?.aborted).toBe(false);
    await act(async () => finish(output));
    expect(onUse).toHaveBeenLastCalledWith(output);
    vi.mocked(renderReconVideo).mockResolvedValueOnce(clip);
    await selectUse('Reconstruction and video');
    expect(vi.mocked(renderReconVideo).mock.lastCall![8]).toBeTypeOf('function');

    // Custom exports must not reuse a preview containing tracking layers.
    tracking = true;
    await show(1.2, true, 'cubing', true);
    vi.stubGlobal('URL', class extends URL {
      static createObjectURL() { return 'blob:preview'; }
      static revokeObjectURL() {}
    });
    const customExport = async (includeOverlays: boolean) => {
      vi.mocked(renderReconVideo).mockClear().mockResolvedValueOnce(output);
      await act(async () => settings.querySelector<HTMLButtonElement>('[aria-label="Export"]')!.click());
      await act(async () => [...dialog.querySelectorAll<HTMLButtonElement>('[role="option"]')]
        .find(item => item.textContent === 'Custom trim and crop')!.click());
      const editor = document.querySelector('[aria-label="Custom export"] .recon-caption-editor')!;
      if (!includeOverlays) await act(async () => editor.querySelector<HTMLButtonElement>('[role="switch"]')!.click());
      await act(async () => { editor.querySelector<HTMLButtonElement>('button.btn-primary')!.click(); await vi.dynamicImportSettled(); });
      expect(renderReconVideo).toHaveBeenCalledOnce();
      return vi.mocked(renderReconVideo).mock.lastCall!;
    };
    const withTracking = await customExport(true);
    const ctx = layer.getContext('2d')!;
    withTracking[8]!(ctx, 1.2);
    expect(drawExportWireframe).toHaveBeenCalledWith(ctx, 1.2, undefined);
    expect(drawExportHands).toHaveBeenCalledWith(ctx, 1.2, undefined);
    const clean = await customExport(false);
    expect(clean[1]).toEqual([]);
    expect(clean[5]).toBeUndefined();
    expect(clean[8]).toBeUndefined();

    await show(0, false);
    await act(async () => settings.querySelector<HTMLButtonElement>('[aria-label="Export"]')!.click());
    const exportOptions = [...dialog.querySelectorAll<HTMLButtonElement>('[role="option"]')];
    expect(exportOptions.find(item => item.textContent === 'Full frame and duration with captions')?.disabled).toBe(true);
    expect(exportOptions.find(item => item.textContent === 'Download original file')?.disabled).toBe(false);
  } finally {
    act(() => root.unmount());
    dialog.remove();
    vi.mocked(paintCaption).mockReset();
    Reflect.deleteProperty(document, 'fonts');
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
});

it('scales the review frame by the same pinch ratio as the overlays, once per gesture', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  function Frame() {
    const ref = useRef<HTMLDivElement>(null);
    const viewport = useVideoViewport(ref, true, false, 'modified');
    return createElement('div', { ref, style: viewport.style });
  }
  try {
    act(() => root.render(createElement(Frame)));
    const frame = host.firstElementChild as HTMLElement;
    const pinchWheel = (factor: number) => frame.dispatchEvent(new WheelEvent('wheel', {
      ctrlKey: true, deltaY: -100 * Math.log(factor), bubbles: true, cancelable: true,
    }));
    const gesture = (type: string, scale: number) =>
      frame.dispatchEvent(Object.assign(new Event(type, { bubbles: true, cancelable: true }), { scale }));
    act(() => { pinchWheel(1.25); });
    expect(frame.style.transform).toContain('scale(1.25)');
    act(() => { pinchWheel(1 / 1.25); });
    expect(frame.style.transform).toBe('');
    act(() => {
      gesture('gesturestart', 1);
      gesture('gesturechange', 1.25);
      pinchWheel(1.25);
      gesture('gestureend', 1.25);
    });
    expect(frame.style.transform).toContain('scale(1.25)');
  } finally {
    act(() => root.unmount());
    vi.unstubAllGlobals();
  }
});

it('retries a failed frame reader on the next step and reuses the successful reader', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('URL', class extends URL {
    static createObjectURL() { return 'blob:test'; }
    static revokeObjectURL() {}
  });
  Object.defineProperty(document, 'fonts', { configurable: true, value: { load: async () => [] } });
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(vi.fn().mockReturnValue({ clearRect: vi.fn() }));
  const close = vi.fn();
  const frame = (timestamp: number) => ({ timestamp, bitmap: { close: vi.fn() } });
  const open = vi.fn().mockRejectedValueOnce(new Error('Temporary read failure')).mockResolvedValue({
    preview: async (seconds: number) => frame(seconds),
    previewAdjacent: async (seconds: number) => frame(seconds + 0.04),
    close,
  });
  vi.doMock('@/lib/video-recon/engine/frame-stream', () => ({ openVideoFile: open }));
  const host = document.createElement('div');
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(ReconCaptionEditor, {
      file: new File(['movie'], 'source.mp4'), solution: '', scramble: '',
    })));
    const player = host.querySelector('video')!;
    Object.defineProperty(player, 'duration', { value: 3 });
    await act(async () => { player.dispatchEvent(new Event('loadedmetadata')); });
    const next = Array.from(host.querySelectorAll('button')).find(b => b.textContent === 'Next frame')!;
    await act(async () => { next.click(); await vi.dynamicImportSettled(); });
    expect(host.textContent).toContain('Adjacent frames are unavailable');
    await act(async () => { next.click(); await vi.dynamicImportSettled(); });
    expect(host.textContent).not.toContain('Adjacent frames are unavailable');
    expect(player.currentTime).toBeCloseTo(0.04);
    await act(async () => { next.click(); await vi.dynamicImportSettled(); });
    expect(player.currentTime).toBeCloseTo(0.08);
    expect(open).toHaveBeenCalledTimes(2);
  } finally {
    await act(async () => root.unmount());
    vi.doUnmock('@/lib/video-recon/engine/frame-stream');
    Reflect.deleteProperty(document, 'fonts');
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
  expect(close).toHaveBeenCalledOnce();
});

it('unloads the custom caption font on file change and ignores late imports from the previous video', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(vi.fn().mockReturnValue({ clearRect: vi.fn(), drawImage: vi.fn() }));
  vi.mocked(paintCaption).mockReturnValue({ x: 240, y: 180, width: 150, height: 30 });
  const fonts = { load: async () => [], add: vi.fn(), delete: vi.fn() };
  Object.defineProperty(document, 'fonts', { configurable: true, value: fonts });
  vi.stubGlobal('FontFace', class {
    constructor(readonly family: string) {}
    async load() { return this; }
  });
  const root = createRoot(document.createElement('div'));
  const overlay = document.createElement('div');
  document.body.append(overlay);
  const workspace = { setPreviewFraming: vi.fn() } as unknown as VideoReviewSurface['workspace'];
  const view = { presentedTimestamp: .5, solveStart: 0, solveEnd: 1, duration: 1, videoSize: { width: 480, height: 640 } } as VideoReviewSurface['view'];
  const show = (name: string) => act(async () => root.render(createElement(ReconCaptionEditor, {
    file: new File(['movie'], name), solution: 'R', scramble: '',
    recognition: { solution: 'R', cues: [{ text: 'R', start: 0, end: 1 }] },
    review: { view, workspace, overlay, settings: null, playerMenu: null, cubeEngine: 'three', solidFoundation: false, setSolidFoundation: vi.fn() },
  })));
  const importFont = (arrayBuffer: () => Promise<ArrayBuffer>) => act(async () => {
    const picker = overlay.querySelector('input[type="file"]')!;
    Object.defineProperty(picker, 'files', { configurable: true, value: [{ name: 'Custom.ttf', arrayBuffer }] });
    picker.dispatchEvent(new Event('change', { bubbles: true }));
  });
  try {
    await show('first.mp4');
    await importFont(async () => new ArrayBuffer(8));
    expect(fonts.add).toHaveBeenCalledOnce();
    expect(vi.mocked(paintCaption).mock.lastCall?.[5].font).toMatch(/^ReconFont/);
    let resolve!: (data: ArrayBuffer) => void;
    await importFont(() => new Promise(done => { resolve = done; }));
    await show('second.mp4');
    await act(async () => resolve(new ArrayBuffer(8)));
    expect(fonts.delete).toHaveBeenCalledOnce();
    expect(fonts.add).toHaveBeenCalledOnce();
    expect(vi.mocked(paintCaption).mock.lastCall?.[5].font).toBe('CaptionPixter');
    await act(async () => overlay.querySelector<HTMLButtonElement>('.recon-caption-text-handle')!.click());
    await act(async () => overlay.querySelector<HTMLButtonElement>('[aria-label="Font"]')!.click());
    expect(overlay.textContent).toContain('Pixter Granular Bold');
    expect(overlay.textContent).not.toContain('Custom.ttf');
  } finally {
    act(() => root.unmount());
    overlay.remove();
    vi.mocked(paintCaption).mockReset();
    Reflect.deleteProperty(document, 'fonts');
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
});

it.each([
  [oneHanded.event, false], ['3bld', false], ['fmc', false], [oneHanded.event, true],
] as const)('keeps the %s movie switch and export in sync (watermark failure: %s)', async (event, failedLogo) => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('URL', class extends URL {
    static createObjectURL() { return 'blob:test'; }
    static revokeObjectURL() {}
  });
  let rejectLogo!: () => void;
  vi.stubGlobal('Image', class {
    async decode() {
      if (failedLogo) await new Promise<void>((_, reject) => { rejectLogo = () => reject(new Error('offline')); });
    }
  });
  Object.defineProperty(document, 'fonts', { configurable: true, value: { load: async () => [] } });
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(vi.fn().mockReturnValue({
    clearRect() {}, drawImage() {}, save() {}, restore() {}, strokeText() {}, fillText() {},
    measureText: (s: string) => ({ width: s.length * 15 }),
  }));
  const host = document.createElement('div');
  const root = createRoot(host);
  const file = new File([], 'test.mp4');
  const movie = { track: movieTrack(oneHanded.frames), start: .6, end: 1.5, startMs: 600, elapsedMs: 900, fps: 30 };
  const show = (scramble: string) => act(async () => root.render(createElement(ReconCaptionEditor, {
    file, event, scramble, recognition: oneHanded, solution: oneHanded.solution, movie,
  })));
  const toggle = () => host.querySelector<HTMLButtonElement>('[aria-label="Cube animation"]')!;
  try {
    await show('');
    const player = host.querySelector('video')!;
    Object.defineProperties(player, { videoWidth: { value: 1000 }, videoHeight: { value: 800 }, duration: { value: 2 } });
    await act(async () => { player.dispatchEvent(new Event('loadedmetadata')); });
    expect(toggle().disabled).toBe(true);
    expect(toggle().getAttribute('aria-checked')).toBe('false');
    if (failedLogo) {
      const button = [...host.querySelectorAll('button')].find(b => b.textContent === 'Export MP4')!;
      expect(button.disabled).toBe(true);
      await act(async () => rejectLogo());
      expect(host.querySelector('[role="alert"]')?.textContent).toContain('without it');
      expect(button.disabled).toBe(false);
    }
    await show(oneHanded.scramble);
    await act(async () => vi.dynamicImportSettled());
    for (const enabled of [true, false]) {
      if (!enabled) await act(async () => toggle().click());
      expect(toggle().getAttribute('aria-checked')).toBe(String(enabled));
      vi.mocked(renderReconVideo).mockClear().mockResolvedValueOnce(new File([], 'movie.mp4'));
      const button = [...host.querySelectorAll('button')].find(b => b.textContent === 'Export MP4')!;
      await act(async () => { button.click(); await vi.dynamicImportSettled(); });
      expect(renderReconVideo).toHaveBeenCalledOnce();
      expect(vi.mocked(renderReconVideo).mock.lastCall![5]).toBe(enabled ? cube : undefined);
      if (failedLogo) expect(vi.mocked(renderReconVideo).mock.lastCall![9]?.logo).toBeNull();
    }
  } finally {
    await act(async () => root.unmount());
    Reflect.deleteProperty(document, 'fonts');
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
});

it.each(['oh', '3bld', 'fmc'])('animates %s hand-entered splits without changing exported subtitle timings', async event => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('URL', class extends URL {
    static createObjectURL() { return 'blob:test'; }
    static revokeObjectURL() {}
  });
  Object.defineProperty(document, 'fonts', { configurable: true, value: { load: async () => [] } });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(vi.fn().mockReturnValue({ clearRect() {} }));
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  try {
    vi.mocked(createCaptionCube).mockClear();
    await act(async () => root.render(createElement(ReconCaptionEditor, {
      file: new File([], 'test.mp4'), event, scramble: oneHanded.scramble, solution: 'R U // (1.2)',
    })));
    const player = host.querySelector('video')!;
    Object.defineProperties(player, { videoWidth: { value: 1000 }, videoHeight: { value: 800 }, duration: { value: 2 } });
    await act(async () => { player.dispatchEvent(new Event('loadedmetadata')); });
    expect(createCaptionCube).not.toHaveBeenCalled();
    const start = [...host.querySelectorAll('button')].find(b => b.textContent === 'Use current frame as solve start')!;
    await act(async () => start.click());
    expect(host.textContent).toContain('estimated');
    expect(vi.mocked(createCaptionCube).mock.lastCall![2][0].turns).toMatchObject([{ from: 0, to: .6 }, { from: .6, to: 1.2 }]);
    vi.mocked(renderReconVideo).mockClear().mockResolvedValueOnce(new File([], 'movie.mp4'));
    await act(async () => host.querySelector<HTMLButtonElement>('[aria-label="Export"]')!.click());
    const full = [...document.querySelectorAll<HTMLButtonElement>('[role="option"]')].find(item => item.textContent === 'Full frame and duration with captions')!;
    await act(async () => { full.click(); await vi.dynamicImportSettled(); });
    const [, cues, , , , renderer] = vi.mocked(renderReconVideo).mock.lastCall!;
    expect(renderer).toBe(cube);
    expect(cues[0]).toMatchObject({ start: 0, end: 1.2 });
    expect(cues[0].marks).toBeUndefined();
    expect(cues[0].turns[0].from).toBeNaN();
  } finally {
    await act(async () => root.unmount());
    host.remove();
    Reflect.deleteProperty(document, 'fonts');
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
});

it('imports non-3x3 caption intervals from LLC, CSV and timecodes without filling pauses or losing a valid import on error', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('URL', class extends URL {
    static createObjectURL() { return 'blob:test'; }
    static revokeObjectURL() {}
  });
  Object.defineProperty(document, 'fonts', { configurable: true, value: { load: async () => [] } });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(vi.fn().mockReturnValue({ clearRect() {} }));
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(ReconCaptionEditor, {
      file: new File([], 'non333.mp4'), event: '4x4', scramble: '', solution: "Rw U\nFw R'",
    })));
    const player = host.querySelector('video')!;
    Object.defineProperties(player, { videoWidth: { value: 1000 }, videoHeight: { value: 800 }, duration: { value: 10 } });
    await act(async () => { player.dispatchEvent(new Event('loadedmetadata')); });
    const file = host.querySelector<HTMLInputElement>('.caption-time-import input')!;
    const load = async (name: string, data: string) => {
      Object.defineProperty(file, 'files', { configurable: true, value: [{ name, text: async () => data }] });
      await act(async () => { file.dispatchEvent(new Event('change', { bubbles: true })); await vi.dynamicImportSettled(); });
    };
    const button = (name: string) => [...host.querySelectorAll('button')].find(b => b.textContent === name)!;
    const exportCues = async () => {
      vi.mocked(renderReconVideo).mockClear().mockResolvedValueOnce(new File([], 'movie.mp4'));
      await act(async () => host.querySelector<HTMLButtonElement>('[aria-label="Export"]')!.click());
      const full = [...document.querySelectorAll<HTMLButtonElement>('[role="option"]')].find(b => b.textContent === 'Full frame and duration with captions')!;
      await act(async () => { full.click(); await vi.dynamicImportSettled(); });
      return vi.mocked(renderReconVideo).mock.lastCall![1].map(c => [c.start, c.end, c.text]);
    };
    await load('cuts.llc', '{cutSegments:[{start:1,end:2},{start:4,end:6}]}');
    expect(await exportCues()).toEqual([[1, 2, 'Rw U'], [4, 6, "Fw R'"]]);
    await load('cuts.csv', 'start,end\n0:01.5,3\n5,7');
    await load('cuts.csv', '2,6\n5,7');
    expect(host.querySelector('[role=alert]')?.textContent).toContain('overlap');
    expect(await exportCues()).toEqual([[1.5, 3, 'Rw U'], [5, 7, "Fw R'"]]);
    const input = host.querySelector<HTMLTextAreaElement>('[aria-label="Paste timecodes"]')!;
    for (const [value, end, start] of [['1 2 8', 2, 2], ['1 3\n5 8', 3, 5]] as const) {
      await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(input, value);
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
      await act(async () => button('Apply timecodes').click());
      expect(await exportCues()).toEqual([[1, end, 'Rw U'], [start, 8, "Fw R'"]]);
    }
    await act(async () => button('Undo import').click());
    expect(button('Download ASS subtitles').disabled).toBe(true);
  } finally {
    await act(async () => root.unmount());
    host.remove();
    Reflect.deleteProperty(document, 'fonts');
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
});
