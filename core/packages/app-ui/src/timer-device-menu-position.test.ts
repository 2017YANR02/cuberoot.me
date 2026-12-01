// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';

const styles = document.createElement('style');
const here = dirname(fileURLToPath(import.meta.url));
styles.textContent = readFileSync(new URL(import.meta.resolve('@cuberoot/timer-ui/timer-chrome.css')), 'utf8')
  + readFileSync(new URL(import.meta.resolve('@cuberoot/timer-ui/timer-stage-layout.css')), 'utf8')
  + readFileSync(resolve(here, 'app.css'), 'utf8');

afterEach(() => { styles.remove(); document.body.replaceChildren(); });

describe('installed device menu containing block', () => {
  it('layers the solo toolbar over the stage without native viewport geometry', () => {
    document.head.append(styles);
    const shell = document.createElement('div');
    shell.className = 'app-shell';
    shell.innerHTML = '<header class="shell-topbar timer-solo-topbar"></header><main class="timer-solo-main"></main>';
    document.body.append(shell);
    const toolbar = shell.firstElementChild!;
    expect(document.documentElement.hasAttribute('data-host-viewport')).toBe(false);
    expect(getComputedStyle(toolbar).position).toBe('relative');
    expect(Number(getComputedStyle(toolbar).zIndex)).toBeGreaterThan(0);
  });

  it.each(['timer-stage-footer'])(
    'anchors the absolute menu inside the normal-flow %s trigger', (className) => {
      document.head.append(styles);
      const parent = document.createElement('div');
      parent.className = className;
      parent.innerHTML = '<div class="shell-device-center"><button class="shell-device-center-trigger">Bluetooth</button><div class="shell-device-center-menu">Connect</div></div>';
      document.body.append(parent);
      const center = parent.firstElementChild!;
      const menu = center.lastElementChild!;
      // Static centers let bottom:100% resolve against the viewport (solo) or
      // a distant stage (battle). Relative keeps the menu above the button.
      expect(getComputedStyle(center).position).toBe('relative');
      expect(getComputedStyle(center).inset).toBe('auto');
      expect(getComputedStyle(menu).position).toBe('absolute');
    },
  );
});
