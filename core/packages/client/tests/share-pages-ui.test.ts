// @vitest-environment jsdom
import { act, createElement as h } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SharePages } from '@app-foundation/employee-workspace/share-pages';
import type { ShareChange, SharePage } from '@app-foundation/employee-workspace/share-contract';

let container: HTMLDivElement;
let root: Root;

const t = (_zh: string, en: string) => en;

function makeHtmlFile(name: string, content: string, type = 'text/html') {
  const file = new File([content], name, { type });
  if (typeof file.arrayBuffer !== 'function') {
    Object.defineProperty(file, 'arrayBuffer', {
      value: async () => new TextEncoder().encode(content).buffer,
    });
  }
  return file;
}

function dispatchDrag(target: Element, type: 'dragenter' | 'dragover' | 'dragleave' | 'drop', files: File[]) {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'dataTransfer', {
    value: {
      types: ['Files'],
      files,
      dropEffect: 'none',
    },
  });
  return target.dispatchEvent(event);
}

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

it('previews and publishes an HTML file dropped onto the upload zone', async () => {
  const save = vi.fn(async (_change: ShareChange) => ({ ok: true }));
  const list = vi.fn(async () => ({ pages: [] as SharePage[] }));

  await act(async () => {
    root.render(h(SharePages, { site: 'cuberoot', origin: 'https://cuberoot.me', list, save, t }));
  });

  const dropzone = container.querySelector<HTMLButtonElement>('.esp-dropzone');
  expect(dropzone).not.toBeNull();
  expect(dropzone?.disabled).toBe(false);

  const htmlFile = makeHtmlFile('Demo Report.html', '<!doctype html><html><body><h1>Hello</h1></body></html>');
  await act(async () => {
    dispatchDrag(dropzone!, 'dragover', [htmlFile]);
  });
  expect(dropzone?.getAttribute('data-drag-over')).toBe('true');

  await act(async () => {
    dispatchDrag(dropzone!, 'drop', [htmlFile]);
  });

  const titleInput = container.querySelector<HTMLInputElement>('.esp-draft input');
  expect(titleInput?.value).toBe('Demo Report');
  const iframe = container.querySelector<HTMLIFrameElement>('.esp-draft iframe');
  expect(iframe?.getAttribute('srcdoc')).toContain('<h1>Hello</h1>');

  // Drop a revised file directly onto the open draft to replace the preview
  const revisedFile = makeHtmlFile('Revised.html', '<!doctype html><html><body><h1>Updated</h1></body></html>');
  const draftSection = container.querySelector<HTMLElement>('.esp-draft')!;
  await act(async () => {
    dispatchDrag(draftSection, 'drop', [revisedFile]);
  });
  expect(container.querySelector<HTMLIFrameElement>('.esp-draft iframe')?.getAttribute('srcdoc')).toContain('<h1>Updated</h1>');
});

it('rejects multiple dropped files and non-HTML files cleanly', async () => {
  const save = vi.fn(async () => ({ ok: true }));
  const list = vi.fn(async () => ({ pages: [] as SharePage[] }));

  await act(async () => {
    root.render(h(SharePages, { site: 'cuberoot', origin: 'https://cuberoot.me', list, save, t }));
  });

  const dropzone = container.querySelector<HTMLButtonElement>('.esp-dropzone')!;
  const fileA = makeHtmlFile('a.html', '<p>A</p>');
  const fileB = makeHtmlFile('b.html', '<p>B</p>');

  await act(async () => {
    dispatchDrag(dropzone, 'drop', [fileA, fileB]);
  });
  expect(container.querySelector('[role="alert"]')?.textContent).toContain('Drop one HTML file at a time.');
  expect(container.querySelector('.esp-draft')).toBeNull();

  const textFile = makeHtmlFile('notes.txt', 'hello', 'text/plain');
  await act(async () => {
    dispatchDrag(dropzone, 'drop', [textFile]);
  });
  expect(container.querySelector('[role="alert"]')?.textContent).toContain('Choose an HTML file.');
  expect(container.querySelector('.esp-draft')).toBeNull();
});

it('replaces an existing published page when dropping an HTML file onto its row', async () => {
  const existing: SharePage = {
    id: '11111111-1111-4111-8111-111111111111',
    title: 'Quarterly Summary',
    version: 3,
    updatedAt: Date.now(),
  };
  const save = vi.fn(async (_change: ShareChange) => ({ ok: true }));
  const list = vi.fn(async () => ({ pages: [existing] }));

  await act(async () => {
    root.render(h(SharePages, { site: 'cuberoot', origin: 'https://cuberoot.me', list, save, t }));
  });

  const article = container.querySelector<HTMLElement>(`article[id="${existing.id}"]`)!;
  const replacement = makeHtmlFile('new-version.html', '<!doctype html><html><body><p>V4</p></body></html>');

  await act(async () => {
    dispatchDrag(article, 'dragover', [replacement]);
  });
  expect(article.getAttribute('data-drag-over')).toBe('true');

  await act(async () => {
    dispatchDrag(article, 'drop', [replacement]);
  });

  const titleInput = container.querySelector<HTMLInputElement>('.esp-draft input');
  expect(titleInput?.value).toBe('Quarterly Summary');

  const updateButton = [...container.querySelectorAll<HTMLButtonElement>('button')].find(btn => btn.textContent === 'Update page');
  expect(updateButton).toBeDefined();
  await act(async () => {
    updateButton!.click();
  });

  expect(save).toHaveBeenCalledWith({
    id: existing.id,
    version: 3,
    title: 'Quarterly Summary',
    html: '<!doctype html><html><body><p>V4</p></body></html>',
  });
});
