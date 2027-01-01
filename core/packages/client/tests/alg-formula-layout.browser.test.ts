// @vitest-environment jsdom
// Real Chromium layout over the production React rows and production CSS.
// No Next server, credentials or remote API; grouping is a fixed projection.
import { act, createElement as h, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Browser, type Page } from '@playwright/test';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import type { AlgEntry, AlgCase } from '@cuberoot/shared/alg';

vi.mock('react-i18next', () => ({ useTranslation: () => ({}) }));
vi.mock('@/i18n/tr', () => ({ tr: (value: { zh: string; en: string }) =>
  document.documentElement.lang === 'zh' ? value.zh : value.en }));
vi.mock('@/components/CubeKeyboardSection', () => ({ default: () => null }));
vi.mock('@/components/AlgMirrorPanel', () => ({ default: () => null, hasMirror: () => false, supportsAlgMirrorPreview: () => false }));
vi.mock('@/components/AlgPlayer', () => ({ default: () => null }));
vi.mock('@/lib/alg-preferred-algs', () => ({
  usePreferredAlgs: (select: (state: unknown) => unknown) => select({ snapshots: {}, load() {}, setPreferred() {} }),
  preferredAlgSlot: () => '1', preferredAlgRef: () => 'ref', findPreferredAlg: () => undefined,
}));
vi.mock('@/lib/alg_scramble', () => ({ caseScramble: () => ({ text: "R U R'", fromInvCase: false }), alignScrambleToSetup: () => null }));
vi.mock('@/lib/f2l-solution-groups', () => ({ groupF2lSolutions: async () => ({
  groups: [{ key: 'pair', prefix: "U' R U R'", sourceIndices: [0, 2], options: [] }], ungrouped: [1],
}) }));
import AlgEditor, { type AlgEditorHandle } from '@/components/AlgEditor';
import { AlgCaseReadRow } from '@/components/AlgCaseRows';
import AlgCaseMetaContent from '@/components/AlgCaseMetaContent';
import AlgInput from '@/components/AlgInput';
import { Shuffle } from '@app-foundation/icons/lucide';
import F2lSolutionGroups from '@/components/F2lSolutionGroups';

import { resetTypingStyleAfterDelete } from '@/lib/alg-editor-dom';

let browser: Browser;
beforeAll(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} unobserve() {} });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  browser = await chromium.launch({ channel: process.env.CI ? undefined : 'chrome' });
});
afterAll(async () => { await browser?.close(); vi.unstubAllGlobals(); });

// globals.css supplies the responsive heading size used by both setup and formula rows.
const css = [
  fileURLToPath(import.meta.resolve('@cuberoot/shared/timer/classic-appearance.css')),
  fileURLToPath(import.meta.resolve('@cuberoot/app-ui/appearance.css')),
  'components/AlgPlayer/alg-sim-player.css',
  'components/page-heading.css', 'app/[lang]/alg/alg.css', 'components/alg-formula-row.css',
  'components/alg-tag-label.css', 'components/alg-input.css',
  fileURLToPath(import.meta.resolve('@cuberoot/timer-ui/compact-select.css')),
].map(path => readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '..', path), 'utf8')).join('\n');
const entries: AlgEntry[] = [
  { alg: "U' R U R' U2 R U' R'", tags: ['beginner', 'mainstream'] },
  { alg: "F2 L' U' L U F2 U R U' R' F R U R' U' F' L U2 L' U2 R U' R'", tags: ['mainstream'] },
  { alg: "U' R U R' U R' F R F'" },
];

it('opens legacy mismatched markup as the visible algorithm and saves that same sequence', async () => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  let editor: AlgEditorHandle | null = null;
  const legacy = { alg: "U F U' F'", algHtml: "U R U' R'<u></u>", altId: 'eo-fl' };
  try {
    await act(async () => root.render(h(AlgCaseReadRow, { entry: legacy, puzzle: '3x3', set: 'zbls' })));
    expect(host.textContent).toBe(legacy.alg);
    await act(async () => root.render(h(AlgEditor, {
      ref: value => { editor = value; }, initialValue: [[legacy]],
    })));
    const input = host.querySelector<HTMLElement>('[contenteditable="true"]')!;
    expect(input.textContent).toBe(legacy.alg);
    expect(editor!.getValue()).toEqual([[{ alg: legacy.alg, altId: legacy.altId }]]);
    await act(async () => { input.focus(); input.blur(); });
    expect(input.textContent).toBe(legacy.alg);
    expect(editor!.getValue()).toEqual([[{ alg: legacy.alg, altId: legacy.altId }]]);
  } finally { await act(async () => root.unmount()); host.remove(); }
});

it('warns before typing in a generated F2L row and keeps a signed half-turn draft pending until undone', async () => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  let editor: AlgEditorHandle | null = null;
  const views: AlgEntry[][] = [[{ alg: "U2 R U2 R'", gen: 'y2', src: { id: 1, ori: 2, i: 0 } }],
    [], [{ alg: "U2 L U2 L'" }], []];
  try {
    await act(async () => root.render(h(AlgEditor, {
      ref: value => { editor = value; }, initialValue: views, reviewGenerated: true,
      mirror: { selfId: 1, selfName: 'A+', partner: { id: 2, name: 'A-', algs: [[], [], [], []] } },
    })));
    const input = host.querySelector<HTMLElement>('[contenteditable="true"]')!;
    await act(async () => input.focus());
    expect(host.textContent).toContain('Source algorithm A+ BL');
    expect(host.querySelector('[role="status"] code')?.textContent).toBe(views[2][0].alg);
    expect(editor!.hasPendingMirrorEdit()).toBe(false);
    await act(async () => {
      input.textContent = "U2 R U2' R'";
      input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: "'" }));
    });
    expect(host.textContent).toContain('Saving is paused');
    expect(Array.from(host.querySelectorAll('[role="status"] code'), el => el.textContent)).toEqual([views[2][0].alg, "U2 R U2' R'"]);
    expect(editor!.hasPendingMirrorEdit()).toBe(true);
    expect(editor!.getValue()[0][0].alg).toBe("U2 R U2' R'");
    await act(async () => host.querySelector<HTMLButtonElement>('[role="status"] button')!.click());
    expect(editor!.hasPendingMirrorEdit()).toBe(false);
    expect(editor!.getValue()[0][0].alg).toBe(views[0][0].alg);
  } finally { await act(async () => root.unmount()); host.remove(); }
});

it.each(['physical', 'virtual'])('clears deleted finger marks on %s keyboard re-entry', async keyboard => {
  const page = await browser.newPage();
  try {
    await page.setContent(`<div contenteditable><u>L</u> <s>U</s> <em>L'</em></div>`);
    const input = page.locator('[contenteditable]');
    await page.addScriptTag({ content: `document.addEventListener('input', event => {
      if (event.inputType.startsWith('delete')) (${resetTypingStyleAfterDelete.toString()})(event.target);
    });` });
    await input.evaluate(el => {
      el.focus();
      getSelection()!.collapse(el.querySelector('s')!.firstChild!, 1);
    });
    if (keyboard === 'physical') {
      await page.keyboard.press('Backspace');
      await page.keyboard.type('U');
    } else {
      await page.evaluate(() => {
        document.execCommand('delete', false);
        document.execCommand('insertText', false, 'U');
      });
    }
    expect((await input.innerHTML()).replaceAll('&nbsp;', ' ')).toBe("<u>L</u> U <em>L'</em>");
    await page.keyboard.press('ControlOrMeta+z');
    await page.keyboard.press('ControlOrMeta+z');
    expect((await input.innerHTML()).replaceAll('&nbsp;', ' ')).toBe("<u>L</u> <s>U</s> <em>L'</em>");
  } finally { await page.close(); }
});

async function markup(editing: boolean, grouped: boolean, selected: boolean, menuOpen = false, toolsOpen = false, toolsRow = 0) {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const selectedAlgorithms = { 0: selected ? entries[0].alg : null };
  const group = (children: ReactNode, editableRows?: { key: string; node: ReactNode }[]) => h(F2lSolutionGroups, {
    cases: [], entries, setup: '', orientation: 0, onSelect() {}, children,
    selectedAlgorithm: selectedAlgorithms[0], editing, editableRows,
  });
  const add = h('button', { className: 'alg-editor-add' }, '+');
  const rows = entries.map((entry, i) => h(AlgCaseReadRow, {
    key: i, entry, puzzle: '3x3', set: 'f2l', selected: selected && i === 0,
  }));
  try {
    await act(async () => root.render(h('div', {
      className: `alg-root is-f2l-orientation-grid${editing ? ' alg-case-inline-editor' : ''}`,
    }, editing ? h(AlgEditor, {
      initialValue: [entries], caseContext: { puzzle: '3x3', set: 'f2l', caseObj: { name: 'A+', algs: [entries] } as AlgCase }, selectedAlgorithms, oriNames: ['FR'],
      renderRows: grouped ? editable => group(null, editable) : undefined,
      renderOrientation: children => h('div', { className: 'alg-case-detail-ori-algs' }, children),
    }) : h('div', { className: 'alg-case-detail-ori-algs' }, grouped ? group(rows) : rows, add))));
    if (!editing && grouped && selected) await act(async () => host.querySelector<HTMLElement>('.f2l-solution-play')!.click());
    if (editing) expect(host.querySelector('.alg-formula-generator, .alg-editor-gen')).toBeNull();
    if (toolsOpen || menuOpen) await act(async () => host.querySelectorAll<HTMLButtonElement>('.alg-editor-tools-toggle')[toolsRow].click());
    if (menuOpen) {
      const trigger = host.querySelector<HTMLButtonElement>('.alg-tag-select button')!;
      const enter = new MouseEvent('pointerover', { bubbles: true });
      Object.defineProperty(enter, 'pointerType', { value: 'mouse' });
      await act(async () => trigger.dispatchEvent(enter));
      await act(async () => trigger.click());
    }
    return host.innerHTML + (menuOpen ? document.querySelector('.alg-tag-menu')?.outerHTML ?? '' : '');
  } finally { await act(async () => root.unmount()); host.remove(); }
}

async function measure(page: Page) {
  return page.evaluate(() => {
    const rect = (element: Element | null) => {
      if (!element) return null;
      const r = element.getBoundingClientRect();
      return [r.x, r.y, r.width, r.height];
    };
    return {
      rows: [...document.querySelectorAll('.alg-formula-row')].map(row => {
        const value = row.querySelector('.alg-formula-text')!;
        // Read mode wraps the notation in a button. Measure its glyphs, excluding
        // the button line box and live copy status, just as in the editable row.
        const text = document.createRange();
        text.selectNodeContents(value.querySelector('.alg-case-select-formula') ?? value);
        const r = text.getBoundingClientRect();
        return { row: rect(row), value: rect(value), text: [r.x, r.y, r.width, r.height],
          icon: rect(row.querySelector('.alg-formula-body .alg-tag-symbol svg')),
          flames: row.querySelectorAll('.alg-formula-body .lucide-flame').length,
          books: row.querySelectorAll('.alg-formula-body .lucide-book-open').length };
      }).sort((a, b) => a.row![1] - b.row![1]),
      braces: [...document.querySelectorAll('.f2l-solution-brace')].map(rect),
      bottom: document.querySelector('.alg-case-detail-ori-algs')!.getBoundingClientRect().bottom,
    };
  });
}

for (const { width, touch } of [{ width: 260, touch: true }, { width: 390, touch: true }, { width: 390, touch: false }, { width: 688, touch: false }, { width: 1280, touch: false }]) for (const grouped of [false, true]) for (const selected of [false, true]) {
  it(`keeps read/edit geometry: ${width}px, touch=${touch}, grouped=${grouped}, selected=${selected}`, async () => {
    const page = await browser.newPage({ viewport: { width, height: 1000 }, hasTouch: touch, isMobile: touch });
    // These fixtures must never reach production, including accidental future fetches.
    await page.route('**/*', route => route.abort());
    try {
      const show = async (editing: boolean, toolsOpen = false, rowSelected = selected) => {
        const html = await markup(editing, grouped, rowSelected, false, toolsOpen);
        await page.setContent(`<meta name="viewport" content="width=device-width, initial-scale=1"><style>${css}</style><style>
          body { margin: 16px; font-family: Arial, sans-serif; }
          .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
          .alg-root { max-width: 560px; padding: 0; }
          .alg-case-inline-editor .alg-editor-ori { margin-top: 0; }
          .alg-case-detail-ori-algs > .alg-editor-add { margin-top: 8px; min-height: 32px; }
        </style>${html}`);
        return measure(page);
      };
      const reading = await show(false);
      const normalWeightLayout = selected ? await show(false, false, false) : reading;
      const editing = await show(true);
      expect(editing).toEqual(normalWeightLayout);
      const dots = page.locator('.alg-editor-tools-toggle').first();
      expect(await dots.evaluate(el => getComputedStyle(el).opacity)).toBe(touch ? '1' : '0');
      const input = page.locator('.alg-editor-input').first();
      expect(await input.evaluate(el => getComputedStyle(el).fontWeight)).toBe('300');
      if (!touch) {
        await input.hover();
        expect(await input.evaluate(el => getComputedStyle(el).fontWeight)).toBe('400');
        expect(await dots.evaluate(el => getComputedStyle(el).opacity)).toBe('1');
      }
      expect(reading.rows).toHaveLength(3);
      expect(reading.rows.filter(row => row.icon)).toHaveLength(2);
      const formulaSize = await page.locator('.alg-formula-text').first().evaluate(el => parseFloat(getComputedStyle(el).fontSize));
      expect(reading.rows.filter(row => row.icon).map(row => row.icon!.slice(2))).toEqual(Array(2).fill([formulaSize, formulaSize]));
      expect(reading.rows.map(row => [row.flames, row.books]).sort()).toEqual([[0, 0], [1, 0], [1, 1]]);
      expect(reading.braces).toHaveLength(grouped ? 1 : 0);
      if (width === 390) expect(reading.rows.some(row => row.value![3] > 27)).toBe(true);
      expect(await page.locator('.alg-editor-tools-toggle').count()).toBe(3);
      for (const toolbar of await page.locator('.alg-editor-tools-group').all()) {
        expect(await toolbar.isVisible()).toBe(false);
      }
      expect(await show(true, true)).toEqual(editing);
      expect(await page.locator('.alg-editor-tools-group').first().isVisible()).toBe(true);
      const menuPosition = await page.locator('.alg-editor-tools').first().evaluate(tools => {
        const trigger = tools.querySelector('.alg-editor-tools-toggle')!.getBoundingClientRect();
        const menu = tools.querySelector('.alg-editor-tools-group')!.getBoundingClientRect();
        return { gap: trigger.left - menu.right, offset: menu.top + menu.height / 2 - trigger.top - trigger.height / 2 };
      });
      expect(menuPosition.gap).toBe(6);
      expect(menuPosition.offset).toBeCloseTo(0);
      const dragGap = await page.locator('.alg-formula-row').first().evaluate(row => {
        const remove = row.querySelector('.alg-editor-remove')!.getBoundingClientRect();
        const drag = row.querySelector('.alg-editor-drag-handle')!.getBoundingClientRect();
        return { gap: drag.left - remove.right, sameLine: drag.top === remove.top };
      });
      expect(dragGap.gap).toBeGreaterThanOrEqual(4);
      expect(dragGap.sameLine).toBe(true);
      if (!touch) await page.locator('.alg-editor-tools').first().hover();
      await page.locator('.alg-editor-input').first().focus();
      expect(await measure(page)).toEqual(editing);
    } finally { await page.close(); }
  });
}

for (const width of [390, 1280]) it(`shares icon and text sizes between the portaled menu and toolbar at ${width}px`, async () => {
  const page = await browser.newPage({ viewport: { width, height: 1000 } });
  await page.route('**/*', route => route.abort());
  try {
    await page.setContent(`<style>${css}</style>${await markup(true, false, false, true)}`);
    const sizes = await page.evaluate(() => {
      const dimensions = (selector: string) => [...document.querySelectorAll(selector)].map(el => {
        const box = el.getBoundingClientRect();
        return [box.width, box.height];
      });
      return {
        menu: dimensions('.alg-tag-menu svg'),
        toolbar: dimensions('.alg-editor-tools-group svg'),
        text: [...document.querySelectorAll('.alg-tag-menu [role="option"], .alg-editor-tools button')]
          .map(el => getComputedStyle(el).fontSize),
      };
    });
    expect(sizes.menu).toHaveLength(7);
    expect(sizes.menu).toEqual(Array(7).fill([14, 14]));
    expect(sizes.toolbar.length).toBeGreaterThan(0);
    expect(sizes.toolbar.every(size => size[0] === 14 && size[1] === 14)).toBe(true);
    expect(new Set(sizes.text)).toEqual(new Set(['14px']));
  } finally { await page.close(); }
});

// Exercise the actual metadata-rich list, not a second hand-written read fixture.
for (const width of [390, 1280]) for (const locale of ['zh', 'en']) for (const colorScheme of ['dark', 'light'] as const)
it(`keeps PLL read/edit row geometry and icons at ${width}px in ${locale} ${colorScheme}`, async () => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const page = await browser.newPage({ viewport: { width, height: 1000 }, locale, colorScheme });
  document.documentElement.lang = locale;
  await page.route('**/*', route => route.abort());
  const caseObj = { id: 1, name: 'Gc', subgroup: '', setup: '', algs: [entries], meta: {} } as AlgCase;
  const show = async (editing: boolean) => {
    await act(async () => root.render(h('div', { className: 'alg-case-detail alg-case-inline-editor' },
      h(AlgCaseMetaContent, {
        caseObj, puzzle: '3x3', set: 'pll', byNo: new Map(), jump: { kind: 'callback', onJump() {} },
        playable: true, editing, renderMetadata: () => null,
        setupEditor: h('label', { className: 'alg-admin-setup-label' },
          h('span', null, h(Shuffle, { size: 16 })),
          // jsdom has no scrollHeight: let Chromium size this one-line fixture naturally.
          h('span', { className: 'alg-admin-setup-input-row' }, h(AlgInput, { initialText: "R U R'", className: 'alg-admin-setup-textarea', multiline: false, rows: 1 }))),
        editorAlgorithms: (_afterPlayer, beforeAlgorithms) => h(AlgEditor, {
          initialValue: [entries], selectedAlgorithms: { 0: entries[0].alg },
          // Match AdminCaseEditor: the player still occupies the first column while editing.
          renderOrientation: rows => h('div', { className: 'alg-case-detail-ori-main alg-player-list-layout' },
            h('div', { className: 'alg-case-detail-ori-player alg-player-list-player' }),
            h('div', { className: 'alg-case-detail-ori-algs alg-player-list-options' }, beforeAlgorithms, rows)),
        }),
      }))));
    await page.setContent(`<html lang="${locale}"><style>${css}</style><style>
      body { margin: 16px; font-family: Arial, sans-serif; background: var(--background); color: var(--foreground); }
      .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; }
    </style>${host.innerHTML}`);
    return page.locator('.alg-formula-row:visible').evaluateAll(rows => rows.map(row => {
      const value = row.querySelector('.alg-formula-text')!;
      const box = value.getBoundingClientRect();
      const iconSizes = [...row.querySelectorAll('.alg-formula-body .alg-tag-symbol svg')].map(icon => {
        const b = icon.getBoundingClientRect(); return [b.width, b.height];
      });
      return { width: box.width, height: box.height, left: box.x, x: box.x - row.getBoundingClientRect().x,
        y: box.y - row.closest('.alg-case-detail-ori-algs')!.getBoundingClientRect().y,
        rowHeight: row.getBoundingClientRect().height, iconSizes, text: value.textContent };
    }));
  };
  try {
    const reading = await show(false);
    expect(reading).toHaveLength(3);
    const heading = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--page-heading-font-size').trim());
    expect(heading).toBeTruthy();
    expect(await page.locator('.alg-formula-text:visible').first().evaluate(el => getComputedStyle(el).fontSize)).toBe(heading);
    expect(await show(true)).toEqual(reading);
  } finally {
    document.documentElement.removeAttribute('lang');
    await act(async () => root.unmount()); host.remove(); await page.close();
  }
});

it('keeps an open toolbar clickable when the pointer crosses the preceding row', async () => {
  const page = await browser.newPage({ viewport: { width: 688, height: 1000 } });
  await page.route('**/*', route => route.abort());
  try {
    await page.setContent(`<style>${css}</style><div style="width:560px;margin:80px 16px">${await markup(true, false, false, false, true, 1)}</div>`);
    await page.locator('.alg-editor-input').first().hover();
    const hits = await page.locator('.alg-editor-tools-group').nth(1).locator('button').evaluateAll(buttons => buttons.map(button => {
      const rect = button.getBoundingClientRect();
      return button.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2));
    }));
    expect(hits.length).toBeGreaterThanOrEqual(4);
    expect(hits.every(Boolean)).toBe(true);
  } finally { await page.close(); }
});
