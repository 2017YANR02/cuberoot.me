// @vitest-environment jsdom
import { act, createElement, useImperativeHandle, useLayoutEffect, type ReactNode, type Ref } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import StudioSetupDialog from '@/app/[lang]/tutorial/components/course-template/studio/StudioSetupDialog';
import { blankDocument, newSection, previewDemo, readStudioDocument, sceneCheckpoint, withStartingState } from '@/app/[lang]/tutorial/components/course-template/studio/studio-model';
import { createPieceFocus, paintFill } from '@/app/[lang]/tutorial/components/course-template/piece-focus';
import type { StickerPaint } from '@/app/[lang]/tutorial/components/course-template/lesson';
import { tr } from '@/i18n/tr';

vi.mock('@/components/SettingsDialog', () => ({
  default: ({ children, onClose }: { children: (close: () => void) => ReactNode; onClose: () => void }) =>
    createElement('div', { role: 'dialog' }, children(onClose)),
}));

vi.mock('@/components/AlgPlayer/AlgPlayer', () => ({
  default: ({ ref, onReady, onUserMove, onCubeletTap, stickerColorOverrides }: {
    ref?: Ref<{ applyUserMove(move: string): void }>; onReady?: () => void; onUserMove?: (move: string) => void;
    onCubeletTap?: (selection: { stickerId: string }) => void; stickerColorOverrides?: Record<string, string>;
  }) => {
    useImperativeHandle(ref, () => ({ applyUserMove: move => onUserMove?.(move) }), [onUserMove]);
    useLayoutEffect(() => { onReady?.(); }, [onReady]);
    return createElement('button', {
      type: 'button', 'data-test-sticker': true, 'data-color': stickerColorOverrides?.F5,
      onClick: () => onCubeletTap?.({ stickerId: 'F5' }),
    }, 'F5');
  },
}));

it('commits the starting layout and color, leaving the move sequence in the lesson intact', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  const onClose = vi.fn();
  const section = newSection();
  section.demo.setup = 'R';
  section.scenes[0].moves = "Rw U2";
  const markers = createPieceFocus(4, 'ygrwbo');
  const starting = sceneCheckpoint(section, 0);
  const onApply = vi.fn((setup: string, paint: StickerPaint | undefined) =>
    withStartingState(section, section.scenes[0].id, setup, paint, starting.focus));
  const tap = async (text: string) => {
    const button = [...host.querySelectorAll('button')].find(node => node.textContent === text);
    expect(button).toBeDefined();
    await act(async () => button!.click());
  };

  try {
    await act(async () => root.render(createElement(StudioSetupDialog, {
      setup: starting.setup, focus: starting.focus, rotation: starting.rotation, orientation: "z2 y'",
      moves: ['U'], getStickering: markers.lessonStickering, relocateFocus: markers.relocateFocus, onApply, onClose,
    })));
    await tap('U');
    await tap(tr({ zh: '涂色', en: 'Paint' }));
    await tap('F5');
    expect(host.querySelector<HTMLButtonElement>('[data-test-sticker]')?.dataset.color).toBe(paintFill('U'));
    expect(onApply).not.toHaveBeenCalled();
    await tap(tr({ zh: '应用起始状态', en: 'Apply starting state' }));
    expect(onApply).toHaveBeenCalledWith('R U', { F5: 'U' });
    expect(onClose).toHaveBeenCalledOnce();
    const edited = onApply.mock.results[0].value;
    const course = { ...blankDocument(), chapters: [{ id: 'chapter', title: section.demo.title, sections: [edited] }] };
    const saved = readStudioDocument(JSON.parse(JSON.stringify(course)))!;
    const demo = previewDemo(saved.chapters[0].sections[0], 0);
    expect(demo.setup).toBe('R U');
    expect(demo.stickerPaint).toEqual({ F5: 'U' });
    expect(demo.phases[0].moves).toBe('Rw U2');
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});

