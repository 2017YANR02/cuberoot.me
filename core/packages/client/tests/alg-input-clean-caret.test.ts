// @vitest-environment jsdom
import { act, createElement, createRef } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import AlgInput, { type AlgInputHandle } from '@/components/AlgInput';
import { bindAlgPrimeInput } from '@/lib/alg-prime-input';
import { cleanAlgTextCE } from '@/lib/alg-autospace';

vi.mock('@/hooks/useIsMobile', () => ({ useIsMobile: () => false }));

it.each(["'", '’', '′', '＇'].flatMap(apostrophe => [false, true].map(rich => ({ apostrophe, rich }))))(
  'keeps the caret after inserting $apostrophe after U2 (rich text: $rich)', async ({ apostrophe, rich }) => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div'); document.body.append(host);
  const root = createRoot(host), ref = createRef<AlgInputHandle>();
  const onCaretChange = vi.fn();
  try {
    await act(async () => root.render(createElement(AlgInput, {
      ref, markable: true, initialHtml: rich ? "<u>U2</u> R U2 R'" : "U2 R U2 R'", onCaretChange,
    })));
    const el = ref.current!.getElement() as HTMLDivElement;
    el.focus();
    const text = el.lastChild as Text;
    // Model the native DOM insertion before React's input handler runs.
    const offset = rich ? 5 : 7;
    text.insertData(offset, apostrophe);
    document.getSelection()!.setBaseAndExtent(text, offset + 1, text, offset + 1);
    await act(async () => el.dispatchEvent(new InputEvent('input', {
      bubbles: true, inputType: 'insertText', data: apostrophe,
    })));
    expect(ref.current!.getText()).toBe("U2 R U2' R'");
    expect(ref.current!.getCaretIndex()).toBe(8);
    expect(onCaretChange).toHaveBeenLastCalledWith("U2 R U2' R'", 8);
    if (rich) expect(el.querySelector('u')?.textContent).toBe('U2');
  } finally { await act(async () => root.unmount()); host.remove(); vi.unstubAllGlobals(); }
});

it('preserves backward selections across cleaned rich-text nodes', () => {
  const el = document.createElement('div');
  el.innerHTML = '<u>Ｒ中</u> U2’'; document.body.append(el);
  const anchor = el.lastChild!, focus = el.firstChild!.firstChild!;
  const selection = document.getSelection()!;
  selection.setBaseAndExtent(anchor, 4, focus, 2);
  try {
    cleanAlgTextCE(el);
    expect(el.textContent).toBe("R U2'");
    expect(selection.anchorNode).toBe(anchor);
    expect(selection.anchorOffset).toBe(4);
    expect(selection.focusNode).toBe(focus);
    expect(selection.focusOffset).toBe(1);
  } finally { el.remove(); selection.removeAllRanges(); }
});

it.each(['‘’', '“”', "''", '""'].flatMap(pair => [false, true].map(markable => ({ pair, markable }))))(
  'publishes one prime immediately and maps a late native caret move for $pair (contenteditable: $markable)', async ({ pair, markable }) => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    vi.useFakeTimers();
    const host = document.createElement('div'); document.body.append(host);
    const root = createRoot(host), ref = createRef<AlgInputHandle>();
    const onCaretChange = vi.fn();
    try {
      await act(async () => root.render(createElement(AlgInput, {
        ref, markable, initialText: "U L U L'", onCaretChange,
      })));
      const el = ref.current!.getElement()!;
      el.focus();
      const setCaret = (offset: number) => {
        if (el instanceof HTMLTextAreaElement) el.setSelectionRange(offset, offset);
        else document.getSelection()!.setBaseAndExtent(el.firstChild!, offset, el.firstChild!, offset);
      };
      const inserted = `U L U${pair} L'`;
      if (el instanceof HTMLTextAreaElement) el.value = inserted;
      else (el.firstChild as Text).data = inserted;
      setCaret(7);
      await act(async () => el.dispatchEvent(new InputEvent('input', {
        bubbles: true, inputType: 'insertText', data: pair,
      })));
      // The committed text must already be usable even if the IME never repositions.
      expect(ref.current!.getText()).toBe("U L U' L'");
      expect(ref.current!.getHtml()).toBe("U L U' L'");
      expect(ref.current!.getCaretIndex()).toBe(6);
      expect(onCaretChange).toHaveBeenLastCalledWith("U L U' L'", 6);
      // A later native selection adjustment may arrive after any number of paints.
      await act(async () => vi.advanceTimersByTime(2000));
      setCaret(ref.current!.getCaretIndex() - 1);
      await act(async () => { document.dispatchEvent(new Event('selectionchange')); });
      expect(ref.current!.getText()).toBe("U L U' L'");
      expect(ref.current!.getCaretIndex()).toBe(6);
      expect(onCaretChange).toHaveBeenLastCalledWith("U L U' L'", 6);
    } finally { await act(async () => root.unmount()); host.remove(); vi.useRealTimers(); vi.unstubAllGlobals(); }
  },
);

it('records a single native edit and consumes only the paired IME movement', () => {
  const el = document.createElement('textarea');
  document.body.append(el);
  el.focus();
  el.value = "U L U L'";
  el.setSelectionRange(5, 5);
  const listener = bindAlgPrimeInput(el);
  const key = (name: string, keyCode: number) => el.dispatchEvent(new KeyboardEvent('keydown', {
    bubbles: true, cancelable: true, key: name, keyCode,
  }));
  const commit = () => el.dispatchEvent(new InputEvent('beforeinput', {
    bubbles: true, cancelable: true, inputType: 'insertText', data: '‘’',
  }));
  const descriptor = Object.getOwnPropertyDescriptor(document, 'execCommand');
  const insert = vi.fn((_command: string, _showUI: boolean, text: string) => {
    el.setRangeText(text, el.selectionStart, el.selectionEnd, 'end');
    return true;
  });
  Object.defineProperty(document, 'execCommand', { configurable: true, value: insert });
  try {
    // macOS WeType sends a 229 keydown, a paired commit, and a separate ArrowLeft.
    key("'", 229);
    expect(commit()).toBe(false);
    expect(insert).toHaveBeenCalledExactlyOnceWith('insertText', false, "'");
    expect(el.value).toBe("U L U' L'");
    expect(el.selectionStart).toBe(6);
    // Chromium delivers the command's input after the beforeinput handler returns.
    el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: "'" }));
    expect(key('ArrowLeft', 37)).toBe(false);
    expect(key('ArrowLeft', 37)).toBe(true);

    // A direct text insertion without an IME keystroke leaves manual navigation alone.
    el.value = 'U';
    el.setSelectionRange(1, 1);
    expect(commit()).toBe(false);
    expect(key('ArrowLeft', 37)).toBe(true);

    // Re-entering a prime on either side of the existing one is a no-op for undo.
    for (const offset of [1, 2]) {
      el.setSelectionRange(offset, offset);
      expect(commit()).toBe(false);
      expect(el.value).toBe("U'");
      expect(el.selectionStart).toBe(2);
      expect(insert).toHaveBeenCalledTimes(2);
    }

    el.value = 'U // 注释';
    el.setSelectionRange(el.value.length, el.value.length);
    key("'", 229);
    expect(commit()).toBe(true);
    expect(insert).toHaveBeenCalledTimes(2);
    expect(key('ArrowLeft', 37)).toBe(true);
  } finally {
    listener.dispose();
    if (descriptor) Object.defineProperty(document, 'execCommand', descriptor);
    else Reflect.deleteProperty(document, 'execCommand');
    el.remove();
  }
});
