import { cleanAlgText, inComment } from './alg-autospace';
import { editorCaret, editorText, setEditorCaret, type AlgEditorElement } from './alg-editor-dom';

const quotePairs = new Set(['‘’', '“”', "''", '""']);

/** Some IMEs commit paired punctuation and then move between the two quotes.
 * In algorithm notation both native positions map to the end of one prime. */
export function bindAlgPrimeInput(el: AlgEditorElement) {
  const doc = el.ownerDocument;
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  let selectionListener: AbortController | undefined;
  let primeEnd: number | undefined;
  let imeKey = false;

  function reset() {
    selectionListener?.abort();
    selectionListener = undefined;
    primeEnd = undefined;
  }

  function endInteraction() {
    reset();
    imeKey = false;
  }

  function collapsed() {
    return el instanceof HTMLTextAreaElement
      ? el.selectionStart === el.selectionEnd
      : doc.getSelection()?.isCollapsed && el.contains(doc.getSelection()?.focusNode ?? null);
  }

  function track(end: number) {
    reset();
    primeEnd = end;
    selectionListener = new AbortController();
    doc.addEventListener('pointerdown', endInteraction, { capture: true, signal: selectionListener.signal });
    doc.addEventListener('selectionchange', () => {
      if (doc.activeElement !== el || !collapsed()) { reset(); return; }
      const offset = editorCaret(el);
      if (offset === end) return;
      reset();
      if (offset === end - 1 && editorText(el)[offset] === "'") setEditorCaret(el, end);
    }, { capture: true, signal: selectionListener.signal });
  }

  el.addEventListener('keydown', event => {
    const key = event as KeyboardEvent;
    // WeType delivers its follow-up as a regular ArrowLeft keydown after an
    // IME-processed (229) key. Consume just that one unmodified movement.
    if (primeEnd !== undefined && imeKey && key.key === 'ArrowLeft' && !key.repeat
      && !key.shiftKey && !key.metaKey && !key.altKey && !key.ctrlKey
      && collapsed() && editorCaret(el) === primeEnd && editorText(el)[primeEnd - 1] === "'") key.preventDefault();
    reset();
    imeKey = key.keyCode === 229;
  }, options);

  el.addEventListener('beforeinput', event => {
    const input = event as InputEvent;
    reset();
    if (input.inputType !== 'insertText' || input.isComposing || !input.cancelable
      || !quotePairs.has(input.data ?? '')) return;
    const text = editorText(el);
    const caret = editorCaret(el);
    if (inComment(text, caret)) return;
    if (collapsed() && (text[caret - 1] === "'" || text[caret] === "'")) {
      input.preventDefault();
      const end = text[caret - 1] === "'" ? caret : caret + 1;
      if (end !== caret) setEditorCaret(el, end);
      track(end);
      return;
    }
    // Keep the browser's undo entry the same length as the text we actually
    // insert. Shortening a two-character native edit afterwards breaks undo.
    if (doc.execCommand?.('insertText', false, "'")) {
      input.preventDefault();
      track(editorCaret(el));
    }
  }, options);

  function observeCommit(event: Event) {
    const input = event as InputEvent | CompositionEvent;
    if (event.type === 'input') {
      const edit = input as InputEvent;
      // A single native edit can emit further input events for the inserted
      // prime and automatic spacing. The next beforeinput starts a new edit.
      if (edit.isComposing || !['insertText', 'insertCompositionText', 'insertFromComposition'].includes(edit.inputType)) return;
    }
    // Non-cancelable commits go through AlgInput's normal text cleanup.
    if (!quotePairs.has(input.data ?? '') || !collapsed()) return;
    const raw = editorText(el);
    const offset = editorCaret(el);
    if (raw.slice(offset - 2, offset) === input.data && !inComment(raw, offset)) {
      track(cleanAlgText(raw, offset).cursor);
    }
  }
  el.addEventListener('input', observeCommit, options);
  el.addEventListener('compositionend', observeCommit, options);
  el.addEventListener('compositionstart', reset, options);
  el.addEventListener('blur', endInteraction, options);

  return { reset: endInteraction, dispose() { reset(); listeners.abort(); } };
}
