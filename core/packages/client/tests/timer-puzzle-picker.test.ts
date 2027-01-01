// @vitest-environment jsdom

import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TIMER_EVENT_PICKER_GROUPS } from '@cuberoot/shared/timer';
import { timerRandomDifficultyCaseLabels } from '@cuberoot/shared/timer/random-difficulty';
import { methodStageLabel, stageMenuLabel } from '@cuberoot/shared/timer/scramble-variants';
import { TIMER_OVERLAY_IDS, TimerPracticeMethodPicker, TimerPuzzlePicker } from '@cuberoot/timer-ui';
import { MethodStagePicker } from '@cuberoot/timer-ui/puzzle-picker';

const GROUPS = [{
  id: 'wca',
  label: 'WCA events',
  items: [
    { id: '333', label: '3×3', iconClass: 'event-333' },
    { id: '222', label: '2×2', iconClass: 'event-222' },
  ],
}];

describe('shared timer puzzle picker', () => {
  let host: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      callback(0);
      return 1;
    });
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
    vi.restoreAllMocks();
  });

  it.each(['memo', undefined] as const)('tracks the UIKit practice picker through selection or dismissal (%s)', async result => {
    const onChange = vi.fn();
    const onOpenChange = vi.fn();
    let resolve!: (id?: string) => void;
    const nativeMenu = () => new Promise<string | undefined>(done => { resolve = done; });
    act(() => root.render(createElement(TimerPracticeMethodPicker, {
      nativeMenu, value: 'train', language: 'zh', recall: true, recognize: true, onChange, onOpenChange,
    })));
    const trigger = host.querySelector<HTMLButtonElement>('[aria-label="练习方式"]')!;
    act(() => trigger.click());
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(onOpenChange).toHaveBeenCalledWith(true);
    await act(async () => resolve(result));
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
    expect(onChange.mock.calls).toEqual(result ? [[result]] : []);
  });

  it('sends both LSLL branches and the current leaf to UIKit and routes the chosen leaf once', async () => {
    const onChange = vi.fn();
    const nativeMenu = vi.fn(async (_anchor: HTMLElement, _menu: unknown) => 'memo:rounds');
    act(() => root.render(createElement(TimerPracticeMethodPicker, {
      nativeMenu, language: 'zh', value: 'train', source: 'cases', recall: true, recognize: false,
      content: { id: 'lsll', set: 'lsll', title: { zh: 'LSLL', en: 'LSLL' }, selectPath: '/alg/lsll' },
      onChange,
    })));
    await act(async () => host.querySelector<HTMLButtonElement>('button')!.click());
    const menu = nativeMenu.mock.calls[0][1] as { groups: { items: { children: { label: string }[] }[] }[] };
    expect(menu.groups[0].items.map(item => item.children.map(child => child.label))).toEqual([
      ['随机训练', '选定情况', '分轮训练'], ['选定情况', '分轮训练'],
    ]);
    expect(menu).toHaveProperty('selected', 'train:cases');
    expect(onChange).toHaveBeenCalledExactlyOnceWith('memo', 'rounds');
  });

  it('skips disabled events and blocks disabled parent menus, including their search results', () => {
    const onSelect = vi.fn();
    const child = { id: 'child', label: 'Child', parentId: 'locked' };
    act(() => root.render(createElement(TimerPuzzlePicker, {
      onSelect, puzzleLabel: 'Puzzle', selectedEvent: 'locked', openSelectedSubmenu: true,
      groups: [{ id: 'events', label: '', items: [
        { id: 'locked', label: 'Locked', disabled: true, children: [child] },
        { id: '333', label: 'Cube' },
        { id: '222', label: 'Disabled', disabled: true },
        { id: '444', label: 'Four' },
      ] }],
      discovery: {
        searchLabel: 'Find', clearLabel: 'Clear', emptyLabel: 'Empty', resultsLabel: 'Matches',
        resolveItem: id => id === 'child' ? child : undefined,
      },
    })));
    act(() => host.querySelector<HTMLButtonElement>('.pp-trigger')!.click());
    const items = host.querySelectorAll<HTMLButtonElement>('.pp-item');
    expect(items).toHaveLength(4);
    expect(items[0].disabled).toBe(true);
    expect(items[2].disabled).toBe(true);
    act(() => { items[0].click(); items[2].click(); });
    items[1].focus();
    act(() => { items[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })); });
    expect(document.activeElement).toBe(items[3]);
    const input = host.querySelector('input')!;
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, 'child');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(host.querySelector<HTMLButtonElement>('.pp-item')!.disabled).toBe(true);
    act(() => { input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); });
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('opens the real menu and emits the selected event', () => {
    const onSelect = vi.fn<(id: string) => void>();
    act(() => {
      root.render(createElement(TimerPuzzlePicker, {
        dataNoTimer: true,
        groups: GROUPS,
        onSelect,
        puzzleLabel: 'Puzzle',
        selectedEvent: '333',
      }));
    });

    const trigger = host.querySelector<HTMLButtonElement>('.pp-trigger');
    expect(trigger?.getAttribute('aria-label')).toBe('3×3');
    expect(trigger?.getAttribute('aria-expanded')).toBe('false');
    expect(host.querySelector('.pp')?.hasAttribute('data-no-timer')).toBe(true);

    act(() => trigger?.click());
    expect(trigger?.getAttribute('aria-expanded')).toBe('true');
    const twoByTwo = [...host.querySelectorAll<HTMLButtonElement>('.pp-item')]
      .find((item) => item.textContent?.includes('2×2'));
    expect(twoByTwo).toBeDefined();

    act(() => twoByTwo?.click());
    expect(onSelect).toHaveBeenCalledWith('222');
    expect(host.querySelector('.pp-popup')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('keeps method and stage identities together without extra trigger decoration', () => {
    const onSelect = vi.fn();
    act(() => root.render(createElement(MethodStagePicker, {
      method: 'std', stage: 'xcross', methods: ['std', 'pseudo', 'length'], isZh: true,
      stagesOf: (method: string) => method === 'length' ? [] : ['cross', 'xcross'], onSelect,
    })));
    const trigger = host.querySelector<HTMLButtonElement>('.pp-trigger')!;
    expect(trigger.textContent).toBe('XC');
    expect(trigger.querySelector('.pp-trigger-chevron')).toBeNull();
    act(() => trigger.click());
    const parents = host.querySelectorAll<HTMLButtonElement>('.pp-group-items > button');
    act(() => parents[1].click());
    act(() => host.querySelectorAll<HTMLButtonElement>('.pp-cascade-options > button')[1].click());
    expect(onSelect).toHaveBeenLastCalledWith('pseudo', 'xcross');
    act(() => trigger.click());
    act(() => host.querySelectorAll<HTMLButtonElement>('.pp-group-items > button')[2].click());
    expect(onSelect).toHaveBeenLastCalledWith('length', '');
  });

  it('unifies half-slot and cross stage labels across menu and summary callers', () => {
    expect(['half_cross', 'half_xcross', 'half_xxcross', 'half_xxxcross'].map(s => stageMenuLabel(s, true))).toEqual(['十字', 'XC', 'XXC', 'XXXC']);
    expect(['half_cross', 'half_xcross', 'half_xxcross', 'half_xxxcross'].map(s => stageMenuLabel(s, false))).toEqual(['Cross', 'XC', 'XXC', 'XXXC']);
    expect(methodStageLabel('half_xcross', 'half_xxcross', true)).toBe('半槽 XXC');
    expect(methodStageLabel('half_xcross', 'half_xxcross', false)).toBe('Half slot XXC');
    expect(methodStageLabel('half_xcross', 'half_cross', true)).toBe('半槽 十字');
    expect(methodStageLabel('half_xcross', 'half_cross', false)).toBe('Half slot Cross');
    expect(methodStageLabel('std', 'cross', true)).toBe('十字');
    expect(methodStageLabel('std', 'cross', false)).toBe('Cross');
    expect(methodStageLabel('std', 'xc', true)).toBe('XC');
    expect(methodStageLabel('eo', 'eoline', true)).toBe('EOLine');
    expect(methodStageLabel('333', '333', true)).toBe('整体');
    expect(timerRandomDifficultyCaseLabels({ variant: 'half_xcross', stage: 'half_xxcross' }, 12, 'zh')).toEqual({
      label: '半槽 XXC', depth: '12 步',
    });
    expect(timerRandomDifficultyCaseLabels({ variant: 'std', stage: 'xcross' }, 6, 'en')).toEqual({
      label: 'XC', depth: '6 moves',
    });
  });

  it('opens both method levels on mouse hover without selecting or stealing focus', () => {
    const onSelect = vi.fn();
    act(() => root.render(createElement(MethodStagePicker, {
      method: 'std', stage: 'cross', methods: ['std', 'pseudo'], isZh: true,
      stagesOf: () => ['cross', 'xcross'], onSelect,
    })));
    const trigger = host.querySelector<HTMLButtonElement>('.pp-trigger')!;
    trigger.focus();
    const enter = (element: Element, pointerType: string) => act(() => {
      const event = new MouseEvent('pointerover', { bubbles: true });
      Object.defineProperty(event, 'pointerType', { value: pointerType });
      element.dispatchEvent(event);
    });
    enter(trigger, 'touch');
    expect(host.querySelector('.pp-popup')).toBeNull();
    enter(trigger, 'mouse');
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(host.querySelectorAll('.pp-cascade-options > button')).toHaveLength(2);
    expect(host.querySelector('.pp-cascade-options .pp-item--active')?.textContent).toBe('十字');
    expect(document.activeElement).toBe(trigger);
    const parents = host.querySelectorAll<HTMLButtonElement>('.pp-group-items > button');
    enter(parents[1], 'mouse');
    expect(parents[1].getAttribute('aria-expanded')).toBe('true');
    expect(host.querySelector('.pp-cascade-options .pp-item--active')).toBeNull();
    expect(document.activeElement).toBe(trigger);
    expect(onSelect).not.toHaveBeenCalled();
    act(() => host.querySelectorAll<HTMLButtonElement>('.pp-cascade-options > button')[1].click());
    expect(onSelect).toHaveBeenCalledWith('pseudo', 'xcross');
    expect(host.querySelector('.pp-popup')).toBeNull();
  });

  it.each([true, false])('protects diagonal travel and allows deliberate switches (openOnHover=%s)', openOnHover => {
    vi.useFakeTimers();
    try {
      act(() => root.render(createElement(MethodStagePicker, {
        openOnHover, method: 'std', stage: 'cross', methods: ['std', 'pseudo'], isZh: true,
        stagesOf: () => ['cross', 'xcross'], onSelect: vi.fn(),
      })));
      const point = (element: Element, x: number, y: number, type = 'pointerover') => act(() => {
        const event = new MouseEvent(type, { bubbles: true, clientX: x, clientY: y });
        Object.defineProperty(event, 'pointerType', { value: 'mouse' });
        element.dispatchEvent(event);
      });
      const trigger = host.querySelector<HTMLButtonElement>('.pp-trigger')!;
      point(trigger, 10, 0);
      if (!openOnHover) {
        expect(host.querySelector('.pp-popup')).toBeNull();
        act(() => trigger.click());
      }
      const [a, b] = host.querySelectorAll<HTMLButtonElement>('.pp-group-items > button');
      const panel = host.querySelector<HTMLElement>('.pp-popup')!;
      panel.style.scale = '0.5';
      point(b, 40, 60);
      expect(a.getAttribute('aria-expanded')).toBe('true');
      panel.style.scale = '';
      const column = host.querySelector<HTMLElement>('.pp-cascade-options')!;
      vi.spyOn(column, 'getBoundingClientRect').mockReturnValue(new DOMRect(200, 0, 120, 250));
      point(a, 40, 20);
      point(b, 100, 60);
      expect(a.getAttribute('aria-expanded')).toBe('true');
      point(column, 210, 100);
      act(() => vi.advanceTimersByTime(350));
      expect(a.getAttribute('aria-expanded')).toBe('true');
      point(a, 40, 20);
      point(b, 100, 60);
      point(b, 130, 80, 'pointermove');
      act(() => vi.advanceTimersByTime(300));
      expect(b.getAttribute('aria-expanded')).toBe('true');
      point(a, 130, 20);
      expect(a.getAttribute('aria-expanded')).toBe('true');
    } finally {
      vi.useRealTimers();
    }
  });

  it('highlights only the expanded family when browsing away from the selected family', () => {
    const onSelect = vi.fn();
    act(() => root.render(createElement(TimerPuzzlePicker, {
      groups: [{ id: 'methods', label: 'Methods', items: [
        { id: 'std', label: 'Standard', children: [{ id: 'std:xcross', label: 'XCross' }] },
        { id: 'pseudo', label: 'Pseudo', children: [{ id: 'pseudo:xcross', label: 'XCross' }] },
      ] }],
      selectedEvent: 'pseudo:xcross', onSelect, puzzleLabel: 'Method',
      showMenuHeadings: false, showSubmenuHeading: false,
    })));
    act(() => host.querySelector<HTMLButtonElement>('.pp-trigger')!.click());
    const parents = host.querySelectorAll<HTMLButtonElement>('.pp-group-items > .pp-item');
    act(() => parents[0].click());
    expect([...parents].filter(item => item.classList.contains('pp-item--active'))).toEqual([parents[0]]);
    expect(host.querySelector('.pp-cascade-options .pp-group-title')).toBeNull();
    expect(host.querySelector('.pp-cascade-options .pp-item--active')).toBeNull();
    expect(onSelect).not.toHaveBeenCalled();
    act(() => parents[1].click());
    expect([...parents].filter(item => item.classList.contains('pp-item--active'))).toEqual([parents[1]]);
    expect(host.querySelectorAll('.pp-cascade-options .pp-item--active')).toHaveLength(1);
  });

  it('closes on Escape and restores trigger focus', () => {
    act(() => {
      root.render(createElement(TimerPuzzlePicker, {
        groups: GROUPS,
        onSelect: vi.fn(),
        puzzleLabel: 'Puzzle',
        selectedEvent: '333',
      }));
    });
    const trigger = host.querySelector<HTMLButtonElement>('.pp-trigger');
    act(() => trigger?.click());
    act(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
    expect(host.querySelector('.pp-popup')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('shows the selected child icon and name while keeping its family active', async () => {
    const onSelect = vi.fn();
    const groups = [{ id: 'families', label: 'Families', items: [{
      id: 'minxes', label: 'Minxes', iconClass: 'event-minx', children: [
        { id: 'kilominx', label: 'Kilominx', iconClass: 'unofficial-kilominx' },
        { id: 'master-kilominx', label: 'Master Kilominx', textLabel: '4×4' },
      ],
    }] }];
    const render = (selectedEvent: string, showItemIcons = true) => act(() => root.render(createElement(TimerPuzzlePicker, {
      groups, selectedEvent, onSelect, showItemIcons, puzzleLabel: 'Puzzle',
    })));
    // Commit the trigger first so React starts loading the non-WCA artwork.
    render('kilominx');
    await act(async () => { await vi.dynamicImportSettled(); });
    const trigger = host.querySelector<HTMLButtonElement>('.pp-trigger')!;
    expect(trigger.getAttribute('aria-label')).toBe('Kilominx');
    expect(trigger.querySelector('.unofficial-kilominx svg')).not.toBeNull();
    expect(trigger.querySelector('.event-minx')).toBeNull();

    act(() => trigger.click());
    const family = host.querySelector<HTMLButtonElement>('.pp-item')!;
    expect(family.classList.contains('pp-item--active')).toBe(true);
    expect(family.getAttribute('aria-current')).toBe('page');
    act(() => family.click());
    expect(onSelect).not.toHaveBeenCalled();
    const options = host.querySelectorAll<HTMLButtonElement>('.pp-cascade-options button');
    expect(options[0].querySelector('.unofficial-kilominx svg')).not.toBeNull();
    expect(options[0].getAttribute('aria-current')).toBe('page');
    expect(options[1].querySelector('.pp-item-tag')?.textContent).toBe('4×4');
    act(() => options[1].click());
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('master-kilominx');
    expect(host.querySelector('.pp-popup')).toBeNull();
    expect(document.activeElement).toBe(trigger);

    render('master-kilominx', false);
    expect(trigger.getAttribute('aria-label')).toBe('Master Kilominx');
    expect(trigger.querySelector('.pp-item-tag')?.textContent).toBe('4×4');
    act(() => trigger.click());
    act(() => host.querySelector<HTMLButtonElement>('.pp-item')!.click());
    expect(host.querySelectorAll('.pp-cascade-options .pp-item-icon')).toHaveLength(0);
  });

  it('uses a child name without inventing an icon from its formula path', () => {
    act(() => root.render(createElement(TimerPuzzlePicker, {
      groups: [{ id: 'training', label: 'Puzzle', items: [{
        id: '333', label: '3×3', children: [
          { id: '/alg/3x3/oll/select', label: 'OLL' },
        ],
      }] }],
      onSelect: vi.fn(), puzzleLabel: 'Puzzle', selectedEvent: '/alg/3x3/oll/select',
    })));
    const trigger = host.querySelector<HTMLButtonElement>('.pp-trigger')!;
    expect(trigger.getAttribute('aria-label')).toBe('OLL');
    expect(trigger.querySelector('.pp-trigger-label')?.textContent).toBe('OLL');
    expect(trigger.querySelector('.pp-item-tag')).toBeNull();
    act(() => trigger.click());
    act(() => host.querySelector<HTMLButtonElement>('.pp-item')!.click());
    const choice = host.querySelector('.pp-cascade-options .pp-item')!;
    expect(choice.textContent).toBe('OLL');
    expect(choice.querySelector('.pp-item-icon')).toBeNull();
  });

  it('opens formula choices without selecting the project and restores focus between levels', () => {
    const onSelect = vi.fn();
    act(() => root.render(createElement(TimerPuzzlePicker, {
      groups: [{ id: 'training', label: 'Puzzle', items: [{
        id: '333', label: '3×3', children: [
          { id: '/alg/3x3/oll/select', label: 'OLL' },
          { id: '/alg/3x3/pll/select', label: 'PLL' },
        ],
      }] }],
      onSelect,
      puzzleLabel: 'Puzzle',
      triggerLabel: 'Training',
      submenuLabel: 'Algorithms',
      showItemIcons: false,
      selectedEvent: '/alg/3x3/pll/select',
    })));
    const trigger = host.querySelector<HTMLButtonElement>('.pp-trigger')!;
    expect(trigger.getAttribute('aria-label')).toBe('Training');
    expect(trigger.querySelector('.pp-trigger-label')?.textContent).toBe('Training');
    expect(trigger.querySelector('.pp-trigger-icon')).toBeNull();
    act(() => trigger.click());
    const puzzle = host.querySelector<HTMLButtonElement>('.pp-item')!;
    act(() => puzzle.click());
    expect(onSelect).not.toHaveBeenCalled();
    expect(puzzle.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement?.textContent).toBe('OLL');
    expect(host.querySelectorAll('.pp-cascade-options .pp-item-icon')).toHaveLength(0);
    act(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
    expect(host.querySelector('.pp-cascade-options')).toBeNull();
    expect(host.querySelector('.pp-popup')).not.toBeNull();
    expect(document.activeElement).toBe(puzzle);
    act(() => puzzle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })));
    act(() => host.querySelector<HTMLButtonElement>('.pp-cascade-options button')!.click());
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('/alg/3x3/oll/select');
    expect(host.querySelector('.pp-popup')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('supports host-controlled close without changing the uncontrolled Web behavior', () => {
    const onOpenChange = vi.fn();
    const render = (open: boolean) => root.render(createElement(TimerPuzzlePicker, {
      groups: GROUPS,
      onOpenChange,
      onSelect: vi.fn(),
      open,
      puzzleLabel: 'Puzzle',
      selectedEvent: '333',
    }));
    act(() => render(true));
    expect(host.querySelector('.pp-popup')).not.toBeNull();

    // A timing surface may consume the press before it bubbles to document.
    document.body.addEventListener('pointerdown', event => {
      event.preventDefault();
      event.stopPropagation();
    }, { once: true });
    act(() => document.body.dispatchEvent(new Event('pointerdown', { bubbles: true, cancelable: true })));
    expect(onOpenChange).toHaveBeenLastCalledWith(false, {
      id: TIMER_OVERLAY_IDS.puzzlePicker,
      reason: 'outside',
    });
    // A controlled component waits for its host instead of racing Android Back.
    expect(host.querySelector('.pp-popup')).not.toBeNull();

    act(() => render(false));
    expect(host.querySelector('.pp-popup')).toBeNull();
    expect(document.activeElement).toBe(host.querySelector('.pp-trigger'));
    act(() => render(true));
    act(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
    expect(onOpenChange).toHaveBeenLastCalledWith(false, {
      id: TIMER_OVERLAY_IDS.puzzlePicker,
      reason: 'escape',
    });
  });

  it('uses a runtime compact layout when the viewport is narrow', () => {
    const width = vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(360);
    act(() => {
      root.render(createElement(TimerPuzzlePicker, {
        groups: GROUPS,
        onSelect: vi.fn(),
        puzzleLabel: 'Puzzle',
        selectedEvent: '333',
      }));
    });
    expect(host.querySelector('.pp')?.classList.contains('pp--compact')).toBe(true);

    width.mockReturnValue(768);
    act(() => window.dispatchEvent(new Event('resize')));
    expect(host.querySelector('.pp')?.classList.contains('pp--compact')).toBe(false);
  });

  it('renders all canonical events with a real SVG or an explicit text badge', () => {
    const groups = TIMER_EVENT_PICKER_GROUPS.map((group) => ({
      id: group.id,
      label: group.nameEn,
      items: group.items.map((item) => ({
        id: item.id,
        label: item.nameEn,
        iconClass: item.iconClass,
        textLabel: item.textLabel,
      })),
    }));
    act(() => {
      root.render(createElement(TimerPuzzlePicker, {
        groups,
        onSelect: vi.fn(),
        puzzleLabel: 'Puzzle',
        selectedEvent: '333',
      }));
    });

    act(() => host.querySelector<HTMLButtonElement>('.pp-trigger')?.click());
    const items = [...host.querySelectorAll<HTMLElement>('.pp-item')];
    expect(items).toHaveLength(89);
    expect(items.filter((item) => item.querySelector('.cubing-icon'))).toHaveLength(66);
    expect(items.filter((item) => item.querySelector('.pp-item-tag'))).toHaveLength(23);
    for (const item of items) {
      const icon = item.querySelector<HTMLElement>('.cubing-icon');
      const tag = item.querySelector<HTMLElement>('.pp-item-tag');
      expect(Boolean(icon) !== Boolean(tag), item.textContent ?? '').toBe(true);
      if (icon) expect(icon.querySelector('svg'), item.textContent ?? '').not.toBeNull();
      if (tag) expect(tag.textContent?.trim().length, item.textContent ?? '').toBeGreaterThan(0);
    }
  });

  it('moves every 3x3 training mode into types while preserving its stored identity', () => {
    const groups = TIMER_EVENT_PICKER_GROUPS.map((group) => ({
      id: group.id, label: group.nameEn,
      items: group.items.map((item) => ({ id: item.id, label: item.nameEn })),
    }));
    const onSelect = vi.fn();
    const render = (selectedEvent: string, disabled = false) => act(() => root.render(createElement(TimerPuzzlePicker, {
      groups, selectedEvent, onSelect, disabled, dataNoTimer: true,
      puzzleLabel: 'Puzzle', scrambleTypeLabel: 'Scramble type',
    })));
    const typeIds = ['333', 'cross', 'f2l', 'll', 'oll', 'pll', 'pll-chain', 'coll', 'cmll', 'zbll', 'cll', 'ell', 'eocp', '2gll', 'ollcp', 'zzll', 'zbls', 'cfzb', 'lse', 'l10p'];
    for (const selectedEvent of typeIds) {
      render(selectedEvent);
      expect(host.querySelector('.pp-trigger')?.getAttribute('aria-label')).toBe('3×3');
      act(() => host.querySelector<HTMLButtonElement>('[aria-label="Scramble type"]')!.click());
      const options = [...document.body.querySelectorAll<HTMLButtonElement>('[role="option"]')];
      expect(options).toHaveLength(typeIds.length);
      expect(options[typeIds.indexOf(selectedEvent)].getAttribute('aria-selected')).toBe('true');
      for (const [index, option] of options.entries()) {
        if (index !== typeIds.indexOf(selectedEvent)) expect(option.getAttribute('aria-selected')).toBe('false');
      }
      act(() => options[typeIds.indexOf(selectedEvent)].click());
      expect(onSelect).toHaveBeenLastCalledWith(selectedEvent);
    }
    act(() => host.querySelector<HTMLButtonElement>('.pp-trigger')!.click());
    expect(host.querySelectorAll('.pp-item')).toHaveLength(70);
    expect([...host.querySelectorAll('.pp-item')].some(item => item.textContent === 'ZBLL')).toBe(false);
    act(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
    render('222');
    expect(host.querySelector('[aria-label="Scramble type"]')).toBeNull();
    render('333');
    expect(host.querySelector('[aria-label="Scramble type"]')?.textContent).toBe('WCA');
    render('zbll', true);
    expect(host.querySelector<HTMLButtonElement>('[aria-label="Scramble type"]')!.disabled).toBe(true);
  });

  it('coordinates the type menu with host Back and restores its trigger focus', () => {
    const onOpenChange = vi.fn();
    const groups = [{ ...GROUPS[0], items: [...GROUPS[0].items, { id: 'zbll', label: 'ZBLL', iconClass: '' }] }];
    const render = (open: boolean) => act(() => root.render(createElement(TimerPuzzlePicker, {
      groups, selectedEvent: 'zbll', onSelect: vi.fn(), open, onOpenChange,
      puzzleLabel: 'Puzzle', scrambleTypeLabel: 'Scramble type',
    })));
    render(false);
    act(() => host.querySelector<HTMLButtonElement>('[aria-label="Scramble type"]')!.click());
    expect(onOpenChange).toHaveBeenLastCalledWith(true, { id: TIMER_OVERLAY_IDS.puzzlePicker, reason: 'trigger' });
    render(true);
    expect(document.body.querySelector('[role="listbox"][aria-label="Scramble type"]')).not.toBeNull();
    expect(host.querySelector('.pp-popup')).toBeNull();
    render(false);
    expect(document.body.querySelector('[role="listbox"][aria-label="Scramble type"]')).toBeNull();
    expect(document.activeElement).toBe(host.querySelector('[aria-label="Scramble type"]'));
  });

  it('preserves WCA selector spellings in filtered multiplayer catalogs', () => {
    act(() => root.render(createElement(TimerPuzzlePicker, {
      groups: [{ ...GROUPS[0], items: [...GROUPS[0].items, { id: '333bf', label: '3BLD', iconClass: 'event-333bf' }] }],
      selectedEvent: '333bf', onSelect: vi.fn(), puzzleLabel: 'Puzzle', scrambleTypeLabel: 'Scramble type',
    })));
    expect(host.querySelector('.pp-trigger')?.getAttribute('aria-label')).toBe('3BLD');
    expect(host.querySelector('[aria-label="Scramble type"]')).toBeNull();
  });
  it('keeps EG and 3x3 training identities under their puzzles in the combined source menu', () => {
    const groups = TIMER_EVENT_PICKER_GROUPS.map((group) => ({
      id: group.id, label: group.nameEn,
      items: group.items.map((item) => ({ id: item.id, label: item.nameEn })),
    }));
    for (const [selectedEvent, puzzle] of [['eg1', '2×2'], ['eg2', '2×2'], ['cross', '3×3'], ['ll', '3×3']]) {
      act(() => root.render(createElement(TimerPuzzlePicker, {
        groups, selectedEvent, onSelect: vi.fn(), puzzleLabel: 'Puzzle',
        scrambleTypeLabel: 'Scramble type', combineScrambleTypes: true,
      })));
      expect(host.querySelector('.pp-trigger')?.getAttribute('aria-label')).toBe(puzzle);
      expect(host.querySelector('[aria-label="Scramble type"]')).toBeNull();
      act(() => host.querySelector<HTMLButtonElement>('.pp-trigger')!.click());
      expect(host.querySelectorAll('.pp-item')).toHaveLength(68);
      act(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
    }
  });

});
