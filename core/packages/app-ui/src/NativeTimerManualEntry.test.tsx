// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { timerManualEntryCopy } from '@cuberoot/shared/timer';

import { NativeTimerManualEntry, type ManualEntrySheetHost } from './NativeTimerManualEntry';

describe('NativeTimerManualEntry', () => {
  let root: Root;
  let container: HTMLDivElement;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
  });

  function createHost() {
    let listener: Parameters<ManualEntrySheetHost['addListener']>[0] | null = null;
    const present = vi.fn<ManualEntrySheetHost['present']>().mockResolvedValue(true);
    const update = vi.fn<ManualEntrySheetHost['update']>().mockResolvedValue(undefined);
    const dismiss = vi.fn<ManualEntrySheetHost['dismiss']>().mockResolvedValue(undefined);
    const addListener = vi.fn<ManualEntrySheetHost['addListener']>().mockImplementation(async (fn) => {
      listener = fn;
      return { remove: async () => { listener = null; } };
    });
    return {
      host: { present, update, dismiss, addListener } satisfies ManualEntrySheetHost,
      present,
      update,
      dismiss,
      emit: (event: Parameters<NonNullable<typeof listener>>[0]) => listener?.(event),
    };
  }

  it('syncs updated currentScramble placeholder and submits with the live scramble', async () => {
    const { host, present, update, emit } = createHost();
    const onSubmit = vi.fn().mockResolvedValue(true);
    const labels = timerManualEntryCopy('en');

    await act(async () => {
      root.render(
        <NativeTimerManualEntry
          host={host}
          dark
          currentScramble="R U R' U'"
          event="333"
          labels={labels}
          saveError="Save failed"
          onClose={() => undefined}
          onSubmit={onSubmit}
        />,
      );
    });

    expect(present).toHaveBeenCalledOnce();
    const config = present.mock.calls[0][0];
    expect(config.dark).toBe(true);
    expect(config.notesFields.map(field => field.key)).toEqual(['scramble', 'comment']);
    expect(config.notesFields[0].placeholder).toBe("R U R' U'");

    // Scramble updates while the native sheet is open.
    await act(async () => {
      root.render(
        <NativeTimerManualEntry
          host={host}
          dark
          currentScramble="F2 D2 L2 B2"
          event="333"
          labels={labels}
          saveError="Save failed"
          onClose={() => undefined}
          onSubmit={onSubmit}
        />,
      );
    });

    expect(update).toHaveBeenCalledWith(expect.objectContaining({
      id: config.id,
      scramblePlaceholder: 'F2 D2 L2 B2',
    }));

    // Submitting with an empty scramble field uses the latest currentScramble, not the stale initial one.
    await act(async () => {
      emit({
        id: config.id,
        type: 'save',
        revision: 1,
        input: {
          time: '9.87',
          penalty: 'ok',
          scramble: '',
          comment: 'pb',
          fmcSolution: '',
          fmcMoveCount: '',
          mbldSolved: '',
          mbldAttempted: '',
        },
      });
    });

    expect(onSubmit).toHaveBeenCalledOnce();
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      event: '333',
      timeMs: 9870,
      scramble: 'F2 D2 L2 B2',
      comment: 'pb',
    });
  });

  it('omits scramble input for fixedScramble and enforces commentMaxLength', async () => {
    const { host, present, emit } = createHost();
    const onSubmit = vi.fn().mockResolvedValue(true);
    const labels = timerManualEntryCopy('en');

    await act(async () => {
      root.render(
        <NativeTimerManualEntry
          host={host}
          dark={false}
          fixedScramble
          commentMaxLength={5}
          currentScramble="U2 R2 F2"
          event="333"
          labels={labels}
          saveError="Save failed"
          onClose={() => undefined}
          onSubmit={onSubmit}
        />,
      );
    });

    const config = present.mock.calls[0][0];
    expect(config.dark).toBe(false);
    expect(config.notesFields).toEqual([
      expect.objectContaining({ key: 'comment', maxLength: 5 }),
    ]);

    await act(async () => {
      emit({
        id: config.id,
        type: 'save',
        revision: 1,
        input: {
          time: '12.34',
          penalty: 'ok',
          scramble: 'IGNORED',
          comment: '123456789',
          fmcSolution: '',
          fmcMoveCount: '',
          mbldSolved: '',
          mbldAttempted: '',
        },
      });
    });

    expect(onSubmit).toHaveBeenCalledOnce();
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      scramble: 'U2 R2 F2',
      comment: '12345',
    });
  });
});
