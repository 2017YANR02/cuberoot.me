// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { ClearButton } from '@cuberoot/timer-ui/clear-button';
import { Tooltip } from '@/components/Tooltip';
import { tabTo } from './_keyboard_focus';

it('waits for a sustained hover, cancels a pending tooltip and opens help immediately on touch click', async () => {
  vi.useFakeTimers();
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(Tooltip, {
      content: 'Coverage explanation', openOnClick: true,
      children: props => createElement('button', { ...props, type: 'button' }, '?'),
    })));
    const button = host.querySelector('button')!;
    // Legacy webviews throw even when :popover-open is only one of several selectors.
    Object.defineProperty(button, 'showPopover', { value: undefined });
    const closest = vi.spyOn(button, 'closest');
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
    const pointer = (type: string, pointerType: string) => {
      const event = new Event(type, { bubbles: true });
      Object.defineProperty(event, 'pointerType', { value: pointerType });
      return event;
    };
    await act(async () => button.dispatchEvent(pointer('pointerover', 'mouse')));
    await act(async () => vi.advanceTimersByTime(499));
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
    await act(async () => button.dispatchEvent(pointer('pointerout', 'mouse')));
    await act(async () => vi.advanceTimersByTime(500));
    expect(document.querySelector('[role="tooltip"]')).toBeNull();

    await act(async () => button.dispatchEvent(pointer('pointerover', 'mouse')));
    await act(async () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })));
    await act(async () => vi.advanceTimersByTime(500));
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
    await act(async () => button.dispatchEvent(pointer('pointerout', 'mouse')));

    await act(async () => button.dispatchEvent(pointer('pointerover', 'mouse')));
    await act(async () => vi.advanceTimersByTime(499));
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
    await act(async () => vi.advanceTimersByTime(1));
    expect(document.querySelector('[role="tooltip"]')?.textContent).toBe('Coverage explanation');
    expect(closest).not.toHaveBeenCalledWith(expect.stringContaining(':popover-open'));
    await act(async () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })));
    await act(async () => button.dispatchEvent(pointer('pointerout', 'mouse')));
    await act(async () => button.dispatchEvent(pointer('pointerover', 'touch')));
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
    // Mobile browsers may focus before click; the first tap must stay open.
    await act(async () => { button.focus(); button.click(); });
    expect(document.querySelector('[role="tooltip"]')).not.toBeNull();
    await act(async () => button.click());
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
    await act(async () => button.click());
    expect(document.querySelector('[role="tooltip"]')).not.toBeNull();
    await act(async () => document.body.dispatchEvent(pointer('pointerdown', 'touch')));
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
  } finally {
    await act(async () => root.unmount());
    host.remove();
    vi.useRealTimers();
  }
});

it('keeps restored focus quiet and lets a later mouse hover end while the button still has focus', async () => {
  vi.useFakeTimers();
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(Tooltip, {
      content: 'Settings',
      children: props => createElement('button', props, 'Open'),
    })));
    const button = host.querySelector('button')!;
    const tip = () => document.querySelector('[role="tooltip"]');
    await act(async () => tabTo(button));
    expect(tip()).not.toBeNull();
    await act(async () => { button.click(); button.blur(); });
    await act(async () => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      button.focus();
    });
    expect(document.activeElement).toBe(button);
    expect(tip()).toBeNull();
    expect(button.hasAttribute('aria-describedby')).toBe(false);

    await act(async () => { button.blur(); button.focus(); button.click(); });
    await act(async () => button.dispatchEvent(new MouseEvent('pointerover', { bubbles: true })));
    await act(async () => vi.advanceTimersByTime(500));
    expect(tip()?.textContent).toBe('Settings');
    await act(async () => button.dispatchEvent(new MouseEvent('pointerout', { bubbles: true })));
    await act(async () => vi.advanceTimersByTime(120));
    expect(document.activeElement).toBe(button);
    expect(tip()).toBeNull();
  } finally {
    await act(async () => root.unmount());
    host.remove();
    vi.useRealTimers();
  }
});

it('portals outside a clipped glass parent, describes the focused trigger, clamps and dismisses with Escape', async () => {
  const host = document.createElement('div');
  host.style.overflow = 'hidden';
  host.style.backdropFilter = 'blur(10px)';
  document.body.append(host);
  const root = createRoot(host);
  const viewport = vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(390);
  const height = vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(720);
  try {
    await act(async () => root.render(createElement(Tooltip, {
      content: 'Dictate',
      children: props => createElement('button', { ...props, type: 'button' }, 'Mic'),
    })));
    const button = host.querySelector('button')!;
    vi.spyOn(button, 'getBoundingClientRect').mockReturnValue({ left: 389, top: 0, bottom: 36, width: 36 } as DOMRect);
    await act(async () => tabTo(button));
    const tooltip = document.querySelector('[role="tooltip"]')!;
    expect(tooltip.parentElement).toBe(document.body);
    expect(button.getAttribute('aria-describedby')).toBe(tooltip.id);
    expect((tooltip as HTMLElement).style.left).toBe('382px');
    expect((tooltip as HTMLElement).style.top).toBe('42px');
    await act(async () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })));
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
    expect(document.activeElement).toBe(button);
    await act(async () => { button.blur(); tabTo(button); });
    expect(document.querySelector('[role="tooltip"]')).not.toBeNull();
  } finally {
    await act(async () => root.unmount());
    host.remove(); viewport.mockRestore(); height.mockRestore();
  }
  expect(document.querySelector('[role="tooltip"]')).toBeNull();
});

it('keeps overflow-only labels conditional and portals inside fullscreen content', async () => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const fullscreen = Object.getOwnPropertyDescriptor(document, 'fullscreenElement');
  Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => host });
  try {
    await act(async () => root.render(createElement(Tooltip, {
      content: 'Full name', onlyWhenOverflow: true,
      children: props => createElement('button', { ...props, type: 'button' }, 'Name'),
    })));
    const button = host.querySelector('button')!;
    await act(async () => tabTo(button));
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
    Object.defineProperty(button, 'scrollWidth', { value: 120 });
    Object.defineProperty(button, 'clientWidth', { value: 60 });
    await act(async () => { button.blur(); tabTo(button); });
    expect(document.querySelector('[role="tooltip"]')?.parentElement).toBe(host);
    await act(async () => document.dispatchEvent(new Event('fullscreenchange')));
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
  } finally {
    await act(async () => root.unmount());
    host.remove();
    if (fullscreen) Object.defineProperty(document, 'fullscreenElement', fullscreen);
    else Reflect.deleteProperty(document, 'fullscreenElement');
  }
});

it('describes inline clear buttons on focus and leaves the standalone close button quiet', async () => {
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  try {
    for (const variant of ['inline', 'standalone'] as const) {
      await act(async () => root.render(createElement(ClearButton, {
        key: variant, variant, ariaLabel: 'Clear', onClick() {},
      })));
      await act(async () => tabTo(host.querySelector('button')!));
      expect(document.querySelector('[role="tooltip"]')?.textContent).toBe(variant === 'inline' ? 'Clear' : undefined);
    }
  } finally {
    await act(async () => root.unmount());
    host.remove();
  }
});
