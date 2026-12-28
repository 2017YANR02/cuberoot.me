// @vitest-environment jsdom

import { TimerDeviceCenter } from '@cuberoot/timer-ui';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('TimerDeviceCenter', () => {
  let host: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
  });

  it('sends every simultaneous connection to UIKit and updates only the disconnected row', async () => {
    const nativeMenu = vi.fn(async () => undefined);
    const onSelect = vi.fn();
    const present = async (cube: boolean) => {
      await act(async () => root.render(createElement(TimerDeviceCenter, {
        ariaLabel: 'Devices', menuLabel: 'Devices', triggerLabel: 'Devices', nativeMenu,
        items: [
          { id: 'smart-cube', label: 'Smart cube', active: cube, onSelect },
          { id: 'smart-timer', label: 'Smart timer', active: true, onSelect },
          { id: 'stackmat', label: 'Stackmat', onSelect },
        ],
      })));
      const trigger = host.querySelector('button')!;
      await act(async () => trigger.click());
      expect(nativeMenu).toHaveBeenLastCalledWith(trigger, { groups: [{ label: '', items: [
        expect.objectContaining({ id: 'smart-cube', checked: cube }),
        expect.objectContaining({ id: 'smart-timer', checked: true }),
        expect.objectContaining({ id: 'stackmat', checked: false }),
      ] }] });
    };
    await present(true);
    await present(false);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('only renders registered items and invokes the selected host action', async () => {
    const onSmartCube = vi.fn();
    const onStackmat = vi.fn();
    await act(async () => root.render(createElement(TimerDeviceCenter, {
      ariaLabel: 'Timer devices',
      items: [
        { id: 'smart-cube', kind: 'smart-cube', label: 'Smart cube', onSelect: onSmartCube },
        { id: 'stackmat', kind: 'stackmat', label: 'Stackmat', onSelect: onStackmat },
      ],
      menuLabel: 'Available timer devices',
      triggerLabel: 'Devices',
    })));

    const trigger = document.body.querySelector<HTMLButtonElement>('[aria-haspopup="menu"]')!;
    expect(document.body.textContent).not.toContain('Smart cube');
    const startTouch = (target: Element) => target.dispatchEvent(new Event('touchstart', { bubbles: true, cancelable: true }));
    expect(startTouch(trigger)).toBe(true);
    await act(async () => trigger.click());
    expect(document.body.textContent).toContain('Smart cube');
    expect(document.body.textContent).toContain('Stackmat');

    const item = [...document.body.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')]
      .find((button) => button.textContent?.includes('Smart cube'))!;
    expect(startTouch(item)).toBe(false);
    // Glisse still activates the selected row itself on pointerup.
    await act(async () => item.click());
    expect(onSmartCube).toHaveBeenCalledOnce();
    await vi.waitFor(() => expect(document.body.querySelector('[role="menu"]')).toBeNull());
    expect(onStackmat).not.toHaveBeenCalled();
  });

  it.each([false, true])('opens connected cube controls directly unless disabled=%s', async (disabled) => {
    const onSelect = vi.fn();
    await act(async () => root.render(createElement(TimerDeviceCenter, {
      ariaLabel: 'Timer devices',
      items: [{ id: 'smart-cube', kind: 'smart-cube', label: 'Smart cube', active: true, disabled, onSelect }],
      menuLabel: 'Available timer devices', triggerLabel: 'Devices',
    })));
    const trigger = host.querySelector<HTMLButtonElement>('.shell-device-center-trigger')!;
    expect(trigger.getAttribute('aria-haspopup')).toBe(disabled ? 'menu' : 'dialog');
    await act(async () => trigger.click());
    expect(onSelect).toHaveBeenCalledTimes(disabled ? 0 : 1);
    expect(host.querySelector('[role="menu"]') !== null).toBe(disabled);
    expect(trigger.getAttribute('aria-expanded')).toBe(disabled ? 'true' : null);
  });

  it('keeps other players reachable after the first cube connects', async () => {
    const first = vi.fn();
    const second = vi.fn();
    await act(async () => root.render(createElement(TimerDeviceCenter, {
      ariaLabel: 'Timer devices', menuLabel: 'Timer devices', triggerLabel: 'Devices',
      items: [
        { id: 'p1', kind: 'smart-cube', label: 'Player 1', active: true, onSelect: first },
        { id: 'p2', kind: 'smart-cube', label: 'Player 2', onSelect: second },
      ],
    })));
    await act(async () => host.querySelector<HTMLButtonElement>('.shell-device-center-trigger')!.click());
    const items = host.querySelectorAll<HTMLButtonElement>('[role="menuitem"]');
    expect(items).toHaveLength(2);
    await act(async () => items[1].click());
    expect(second).toHaveBeenCalledOnce();
    expect(first).not.toHaveBeenCalled();
  });

  it('keeps external timers available alongside a connected smart cube', async () => {
    const onSelect = vi.fn();
    await act(async () => root.render(createElement(TimerDeviceCenter, {
      ariaLabel: 'Timer devices', menuLabel: 'Available timer devices', triggerLabel: 'Devices',
      items: [
        { id: 'cube', kind: 'smart-cube', label: 'Smart cube', active: true, onSelect: vi.fn() },
        { id: 'timer', kind: 'smart-timer', label: 'Smart timer', onSelect },
        { id: 'stackmat', kind: 'stackmat', label: 'Stackmat', onSelect: vi.fn() },
      ],
    })));
    const trigger = host.querySelector<HTMLButtonElement>('.shell-device-center-trigger')!;
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
    await act(async () => trigger.click());
    const items = [...host.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')];
    expect(items.map(item => item.textContent)).toEqual(['Smart cube', 'Smart timer', 'Stackmat']);
    await act(async () => items[1].click());
    expect(onSelect).toHaveBeenCalledOnce();
  });

  it.each([false, true])('invokes the sole trainer action synchronously, disabled=%s', async (disabled) => {
    const onSelect = vi.fn();
    await act(async () => root.render(createElement(TimerDeviceCenter, {
      ariaLabel: 'Timer devices', directSingleItem: true,
      items: [{ id: 'cube', kind: 'smart-cube', label: 'Smart cube', disabled, onSelect }],
      menuLabel: 'Available timer devices', triggerLabel: 'Devices',
    })));
    const trigger = host.querySelector<HTMLButtonElement>('.shell-device-center-trigger')!;
    expect(trigger.disabled).toBe(disabled);
    act(() => {
      trigger.click();
      // The browser picker must run before this click loses user activation.
      expect(onSelect).toHaveBeenCalledTimes(disabled ? 0 : 1);
    });
    await vi.waitFor(() => expect(host.querySelector('[role="menu"]')).toBeNull());
  });

  it('closes on Escape and outside pointer-down, returning focus to the trigger', async () => {
    const onMenuOpenChange = vi.fn();
    await act(async () => root.render(createElement(TimerDeviceCenter, {
      onMenuOpenChange, ariaLabel: 'Timer devices',
      items: [{ id: 'smart-cube', kind: 'smart-cube', label: 'Smart cube', onSelect: vi.fn() }],
      menuLabel: 'Available timer devices',
      triggerLabel: 'Devices',
    })));

    const trigger = document.body.querySelector<HTMLButtonElement>('[aria-haspopup="menu"]')!;
    await act(async () => trigger.click());
    expect(onMenuOpenChange).toHaveBeenLastCalledWith(true);
    await act(async () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
    await vi.waitFor(() => expect(document.body.querySelector('[role="menu"]')).toBeNull());
    expect(document.activeElement).toBe(trigger);
    expect(onMenuOpenChange).toHaveBeenLastCalledWith(false);

    await act(async () => trigger.click());
    await act(async () => document.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
    await vi.waitFor(() => expect(document.body.querySelector('[role="menu"]')).toBeNull());
    expect(onMenuOpenChange.mock.calls).toEqual([[true], [false], [true], [false]]);
    await act(async () => trigger.click());
    await act(async () => root.render(null));
    expect(onMenuOpenChange.mock.calls.slice(-2)).toEqual([[true], [false]]);
  });

  it('consumes the outside press that dismisses the menu before it reaches a timing surface', async () => {
    const start = vi.fn();
    await act(async () => root.render(createElement(TimerDeviceCenter, {
      ariaLabel: 'Devices', menuLabel: 'Timer devices', triggerLabel: 'Devices',
      items: [{ id: 'smart-cube', label: 'Cube', onSelect: vi.fn() }],
    })));
    const surface = document.createElement('div');
    surface.className = 'timing-surface';
    surface.addEventListener('pointerdown', start);
    host.append(surface);
    const trigger = host.querySelector<HTMLButtonElement>('.shell-device-center-trigger')!;
    await act(async () => trigger.click());
    const touch = () => surface.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
    await act(async () => { touch(); });
    expect(start).not.toHaveBeenCalled();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    touch();
    expect(start).toHaveBeenCalledOnce();
  });

  it('keeps the fake-cube utility below Stackmat and reachable while a cube is connected', async () => {
    const onFakeCube = vi.fn();
    const onCube = vi.fn();
    await act(async () => root.render(createElement(TimerDeviceCenter, {
      ariaLabel: 'Timer devices', menuLabel: 'Available timer devices', triggerLabel: 'Devices',
      items: [
        { id: 'cube', kind: 'smart-cube', label: 'Smart cube', active: true, onSelect: onCube },
        { id: 'stackmat', kind: 'stackmat', label: 'Stackmat', onSelect: vi.fn() },
        { id: 'fake', label: 'Fake cube', onSelect: onFakeCube },
      ],
    })));
    await act(async () => host.querySelector<HTMLButtonElement>('.shell-device-center-trigger')!.click());
    const items = [...host.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')];
    expect(items.map(item => item.textContent)).toEqual(['Smart cube', 'Stackmat', 'Fake cube']);
    await act(async () => items[2].click());
    expect(onFakeCube).toHaveBeenCalledOnce();
    expect(onCube).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(host.querySelector('[role="menu"]')).toBeNull());
  });
});
