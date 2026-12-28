// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import QuestionEditor, { draftProblem, emptyDraft, toQuizDraft, type EditorDraft } from '@/app/[lang]/quiz/_components/QuestionEditor';

vi.mock('@/i18n/tr', () => ({ tr: ({ en }: { en: string }) => en }));

it.each([[], ['Previous answer']].map(accept => ({ accept })))('keeps raw keyword edits until blur or submit with initial $accept', async ({ accept }) => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  let draft: EditorDraft = { ...emptyDraft(), type: 'open', qEn: 'Name a method', answerEn: 'Roux method', accept };
  function render(next: EditorDraft) {
    draft = next;
    root.render(createElement(QuestionEditor, { draft, onChange: render }));
  }
  try {
    await act(async () => render(draft));
    const input = host.querySelector<HTMLInputElement>('input[placeholder*="Comma"]')!;
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
    async function type(value: string) {
      await act(async () => {
        setValue.call(input, value);
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
      expect(input.value).toBe(value);
    }
    expect(input.value).toBe(accept.join(', '));
    await type('Roux ');
    await type(input.value + 'method, ');
    await type(input.value.slice(0, -1));
    await type(input.value.slice(0, -1));
    await type(input.value + '， 桥式 ,  ，');
    expect(draftProblem(draft)).toBeNull();
    expect(toQuizDraft(draft).accept).toEqual(['Roux method', '桥式']);
    await act(async () => { input.dispatchEvent(new FocusEvent('focusout', { bubbles: true })); });
    expect(input.value).toBe('Roux method, 桥式');
    expect(draft.accept).toEqual(['Roux method', '桥式']);
    await type(' ， ');
    expect(draftProblem(draft)).not.toBeNull();
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
