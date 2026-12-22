// @vitest-environment jsdom

import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TimerPlayersSelect, type TimerPlayersValue } from '@cuberoot/timer-ui';

describe('shared timer players select', () => {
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
    vi.restoreAllMocks();
  });

  it('exposes every player mode and emits the selected value', async () => {
    const onChange = vi.fn<(value: TimerPlayersValue) => void>();
    await act(async () => {
      root.render(createElement(TimerPlayersSelect, {
        ariaLabel: 'Players',
        onlineLabel: 'Online',
        onChange,
        playerLabel: (count) => `${count}P`,
        value: 1,
      }));
    });

    const trigger = host.querySelector<HTMLButtonElement>('.shell-players-select .compact-select-trigger');
    expect(trigger).not.toBeNull();
    expect(host.querySelector('select')).toBeNull();
    expect(trigger!.textContent).toBe('1P');

    await act(async () => trigger!.click());
    const options = [...document.querySelectorAll<HTMLButtonElement>('[role="option"]')];
    expect(options.map((option) => option.textContent)).toEqual(['1P', '2P', '3P', '4P', 'Online']);

    await act(async () => options[2]!.click());
    expect(onChange).toHaveBeenCalledWith(3);

    await act(async () => trigger!.click());
    const online = [...document.querySelectorAll<HTMLButtonElement>('[role="option"]')]
      .find((option) => option.textContent === 'Online')!;
    await act(async () => online.click());
    expect(onChange).toHaveBeenLastCalledWith('net');
  });

  it('renders a non-interactive mode label when a host has not implemented mode switching', () => {
    act(() => {
      root.render(createElement(TimerPlayersSelect, {
        ariaLabel: 'One-player timer',
        onlineLabel: 'Online',
        playerLabel: (count) => `${count}P`,
        readOnly: true,
        value: 1,
      }));
    });

    expect(host.querySelector('select')).toBeNull();
    expect(host.querySelector('.compact-select-trigger')).toBeNull();
    expect(host.querySelector('.shell-players-select--readonly')?.textContent).toBe('1P');
  });
});
